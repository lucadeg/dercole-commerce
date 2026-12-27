import {skus} from "./artwork-content";
import {randomUUID} from "node:crypto";
import type {IInventoryService} from "@medusajs/framework/types";

type Mapping={sku:string; variantId:string; itemId:string};
type Config={shop:string; locationId:string; sourceLocation:string; variants:Mapping[]};
type Inventory=Pick<IInventoryService,"listInventoryItems"|"listInventoryLevels">;
const check=(value:unknown,message:string)=>{if(!value)throw Error(message)};
const unique=(values:string[])=>new Set(values).size===values.length;
const validQuantity=(n:unknown)=>n===0||n===1;

export async function availability(source:Inventory,sku:string,location:string){
  const items=await source.listInventoryItems({sku},{take:2});
  check(items.length===1 && items[0].sku===sku,"Medusa SKU missing or ambiguous");
  const levels=await source.listInventoryLevels({inventory_item_id:items[0].id},{take:2});
  check(levels.length===1 && levels[0].location_id===location,"Medusa location mismatch");
  const {stocked_quantity:stock,reserved_quantity:held}=levels[0];
  check(validQuantity(stock)&&validQuantity(held)&&held<=stock,"Invalid unique inventory");
  return stock-held;
}

const readQuery=`query MirrorRead($id:ID!) {
  productVariant(id:$id) {
    id sku inventoryPolicy product {status}
    inventoryItem {id tracked inventoryLevels(first:2) {
      nodes {location {id} quantities(names:["available","committed","reserved"]) {name quantity}}
    }}
  }
}`;
const updateQuery=`mutation MirrorSet($input:InventorySetQuantitiesInput!,$key:String!) {
  inventorySetQuantities(input:$input) @idempotent(key:$key) {
    inventoryAdjustmentGroup {createdAt}
    userErrors {field message}
  }
}`;

// A draft-only Shopify mirror. Never publish or change the source of truth.
export async function mirror(source:Inventory,config:Config,token:string,apply=false,transport:typeof fetch=fetch){
  const {shop,locationId,sourceLocation,variants}=config;
  check(typeof shop==="string"&&/^[a-z0-9][a-z0-9-]*\.myshopify\.com$/.test(shop)&&token?.trim(),"Missing or invalid merchant connection");
  check(/^gid:\/\/shopify\/Location\/[1-9]\d*$/.test(locationId)&&/^sloc_[\w-]+$/.test(sourceLocation),"Invalid warehouse binding");
  check(Array.isArray(variants)&&variants.length>0&&variants.length<=250,"Invalid batch size");
  for(const v of variants){
    check(typeof v.sku==="string"&&v.sku.trim()===v.sku&&v.sku.length>0&&/^gid:\/\/shopify\/ProductVariant\/[1-9]\d*$/.test(v.variantId)&&/^gid:\/\/shopify\/InventoryItem\/[1-9]\d*$/.test(v.itemId),"Invalid variant mapping");
  }
  for(const field of ["sku","variantId","itemId"] as const)check(unique(variants.map(v=>v[field])),"Duplicate inventory binding");
  async function graphql(query:string,variables:Record<string,unknown>){
    const res=await transport("https://"+shop+"/admin/api/2026-10/graphql.json",{
      method:"POST",redirect:"error",signal:AbortSignal.timeout(15000),
      headers:{"Content-Type":"application/json","X-Shopify-Access-Token":token},
      body:JSON.stringify({query,variables})
    });
    if(!res.ok)throw Error("Shopify HTTP "+res.status);
    const result=await res.json();
    check(!result.errors?.length&&result.data,"Shopify query rejected");
    return result.data;
  }
  async function read(v:Mapping){
    const {productVariant:p}=await graphql(readQuery,{id:v.variantId});
    check(p?.id===v.variantId&&p.sku===v.sku&&p.inventoryItem?.id===v.itemId,"Shopify identity mismatch");
    check(p.product?.status==="DRAFT"&&p.inventoryPolicy==="DENY"&&p.inventoryItem.tracked===true,"Unsafe Shopify sales state");
    const levels=p.inventoryItem.inventoryLevels.nodes;
    check(levels.length===1&&levels[0].location.id===locationId,"Shopify location mismatch");
    const qty=(name:string)=>levels[0].quantities.find((q:{name:string})=>q.name===name)?.quantity;
    check(qty("reserved")===0&&qty("committed")===0&&validQuantity(qty("available")),"Shopify inventory already allocated or invalid");
    return qty("available") as number;
  }
  const plan=[];
  for(const v of variants){
    const current=await read(v);
    const target=await availability(source,v.sku,sourceLocation);
    check(!Object.values(skus).includes(v.sku)||target===0,"Archived artwork must have zero stock");
    plan.push({...v,current,target});
  }
  const changes=plan.filter(v=>v.current!==v.target);
  if(apply&&changes.length){
    for(const v of changes){
      check(await read(v)===v.current&&await availability(source,v.sku,sourceLocation)===v.target,"Snapshot changed during preflight");
    }
    const key=randomUUID();
    const input={name:"available",reason:"correction",referenceDocumentUri:"dercole://medusa/inventory/"+key,
      quantities:changes.map(v=>({inventoryItemId:v.itemId,locationId,quantity:v.target,changeFromQuantity:v.current}))};
    const {inventorySetQuantities:r}=await graphql(updateQuery,{key,input});
    check(r?.userErrors?.length===0&&r.inventoryAdjustmentGroup?.createdAt,"Shopify update refused or unconfirmed");
  }
  if(apply)for(const v of plan){
    check(await read(v)===v.target&&await availability(source,v.sku,sourceLocation)===v.target,"Inventory readback mismatch");
  }
  return {mode:apply?"apply":"preview",checked:plan.length,differences:changes.length,verified:apply,plan};
}
