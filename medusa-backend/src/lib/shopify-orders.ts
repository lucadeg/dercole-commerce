import {createHash,createHmac,timingSafeEqual} from "node:crypto"
import type {Knex} from "knex"
import {skus} from "./artwork-content"

export const orderTable="dercole_shopify_orders"
export type Snapshot={orderId:string;updatedAt:string;cancelled:boolean;test:boolean;financial:string;fulfillment:string;lines:{sku:string;quantity:number;current:number}[]}
const orderId=/^gid:\/\/shopify\/Order\/[1-9]\d{0,30}$/
const shopName=/^[a-z0-9][a-z0-9-]*\.myshopify\.com$/
const date=(v:unknown)=>typeof v==="string"&&/^\d{4}-\d{2}-\d{2}T/.test(v)&&Number.isFinite(Date.parse(v))?new Date(v).toISOString():undefined
const count=(v:unknown):v is number=>Number.isSafeInteger(v)&&Number(v)>=0&&Number(v)<=100000
const status=(v:unknown,allowed:string[],fallback="unknown")=>typeof v==="string"&&allowed.includes(v.toLowerCase())?v.toLowerCase():fallback
const financial=["pending","authorized","partially_paid","paid","partially_refunded","refunded","voided","expired"]
const fulfillment=["unfulfilled","fulfilled","partial","partially_fulfilled","restocked","pending_fulfillment","in_progress","on_hold","open","scheduled","request_declined"]
export function merchant(env:NodeJS.ProcessEnv){
 const shop=env.SHOPIFY_ORDER_SHOP||""
 if(!shopName.test(shop))throw Error("Merchant binding required")
 const allowed=new Set<string>(Object.values(skus))
 for(const sku of (env.SHOPIFY_ORDER_SKUS||"").split(",").filter(Boolean)){
  if(!/^[A-Z0-9][A-Z0-9_-]{0,63}$/.test(sku)||allowed.size>=250)throw Error("Invalid tracked SKU configuration")
  allowed.add(sku)
 }
 return {shop,allowed}
}
export function authentic(raw:unknown,signature:unknown,secret:unknown){
 if(!Buffer.isBuffer(raw)||raw.length>1048576||typeof signature!=="string"||!/^[-A-Za-z0-9+/]{43}=$/.test(signature)||typeof secret!=="string"||secret.length<32)return false
 const expected=createHmac("sha256",secret).update(raw).digest()
 const actual=Buffer.from(signature,"base64")
 return actual.length===expected.length&&timingSafeEqual(expected,actual)
}
function project(input:any,allowed:Set<string>):Snapshot{
 if(!orderId.test(input.id)||!date(input.updatedAt)||typeof input.test!=="boolean"||!(input.cancelledAt===null||date(input.cancelledAt))||!Array.isArray(input.items)||input.items.length>250)throw Error("Invalid order snapshot")
 const lines=new Map<string,{sku:string;quantity:number;current:number}>()
 for(const item of input.items){
  if(typeof item?.sku!=="string"||!allowed.has(item.sku))continue
  if(!count(item.quantity)||!count(item.currentQuantity)||item.currentQuantity>item.quantity)throw Error("Invalid line quantity")
  const old=lines.get(item.sku)||{sku:item.sku,quantity:0,current:0}
  old.quantity+=item.quantity;old.current+=item.currentQuantity
  lines.set(item.sku,old)
 }
 return {orderId:input.id,updatedAt:date(input.updatedAt)!,cancelled:input.cancelledAt!==null,test:input.test,
 financial:status(input.financial,financial),fulfillment:status(input.fulfillment==="partial"?"partially_fulfilled":input.fulfillment,fulfillment,input.fulfillment===null?"unfulfilled":"unknown"),
 lines:[...lines.values()].sort((a,b)=>a.sku.localeCompare(b.sku)).map(v=>{if(!count(v.quantity)||!count(v.current))throw Error("Invalid aggregate quantity");return v})}
}
export function webhookSnapshot(body:any,allowed:Set<string>){
 return project({id:body?.admin_graphql_api_id,updatedAt:body?.updated_at,cancelledAt:body?.cancelled_at,test:body?.test,financial:body?.financial_status,fulfillment:body?.fulfillment_status,items:Array.isArray(body?.line_items)?body.line_items.map((v:any)=>({sku:v?.sku,quantity:v?.quantity,currentQuantity:v?.current_quantity})):undefined},allowed)
}
export function graphSnapshot(body:any,allowed:Set<string>){
 if(body?.lineItems?.pageInfo?.hasNextPage!==false)throw Error("Incomplete order lines")
 return project({id:body.id,updatedAt:body.updatedAt,cancelledAt:body.cancelledAt,test:body.test,financial:body.displayFinancialStatus,fulfillment:body.displayFulfillmentStatus,items:body.lineItems.nodes},allowed)
}
export function digest(snapshot:Snapshot){return createHash("sha256").update(JSON.stringify(snapshot)).digest("hex")}
export function decide(existing:{source_updated_at:string|Date;digest:string}|undefined,next:Snapshot){
 if(!existing)return "insert"
 const before=new Date(existing.source_updated_at).getTime(),after=Date.parse(next.updatedAt)
 if(after<before)return "stale"
 if(after>before)return "replace"
 return existing.digest===digest(next)?"duplicate":"conflict"
}
// Persist a projection only. No raw order, name, addresses, contact data or payment details.
export async function persist(db:Knex,shop:string,snapshot:Snapshot){
 return db.transaction(async trx=>{
  const key={shop,order_id:snapshot.orderId}
  const row={...key,source_updated_at:snapshot.updatedAt,digest:digest(snapshot),snapshot,conflict:false,received_at:trx.fn.now()}
  // Insert before locking to serialize the first concurrent delivery.
  if(snapshot.lines.length){
   const inserted=await trx(orderTable).insert(row).onConflict(["shop","order_id"]).ignore().returning("order_id")
   if(inserted.length)return "insert"
  }
  const old=await trx(orderTable).where(key).forUpdate().first()
  if(!old)return "irrelevant"
  const action=decide(old,snapshot)
  if(action==="replace")await trx(orderTable).where(key).update(row)
  if(action==="conflict")await trx(orderTable).where(key).update({conflict:true,received_at:trx.fn.now()})
  return action
 })
}
const orderQuery=`query RecentOrders($cursor:String,$query:String!){
 orders(first:10,after:$cursor,query:$query,sortKey:UPDATED_AT){
  pageInfo{hasNextPage endCursor}
  nodes{id updatedAt cancelledAt test displayFinancialStatus displayFulfillmentStatus
   lineItems(first:25){pageInfo{hasNextPage} nodes{sku quantity currentQuantity}}
  }
 }
}`
export async function pullOrders(shop:string,token:string,allowed:Set<string>,since:string,save:(s:Snapshot)=>Promise<unknown>,transport:typeof fetch=fetch){
 if(!shopName.test(shop)||!token.trim()||!date(since))throw Error("Invalid order pull configuration")
 let cursor:string|null=null,checked=0
 const seen=new Set<string>()
 for(let page=0;page<50;page++){
  const response:Response=await transport("https://"+shop+"/admin/api/2026-10/graphql.json",{method:"POST",redirect:"error",signal:AbortSignal.timeout(15000),headers:{"Content-Type":"application/json","X-Shopify-Access-Token":token},body:JSON.stringify({query:orderQuery,variables:{cursor,query:"updated_at:>='"+date(since)+"'"}})})
  if(!response.ok)throw Error("Shopify order read failed")
  const value:any=await response.json()
  const orders:any=value.data?.orders
  if(value.errors?.length||!Array.isArray(orders?.nodes)||orders.nodes.length>10||typeof orders.pageInfo?.hasNextPage!=="boolean")throw Error("Invalid Shopify order page")
  for(const order of orders.nodes){await save(graphSnapshot(order,allowed));checked++}
  if(!orders.pageInfo.hasNextPage)return {checked,complete:true}
  cursor=orders.pageInfo.endCursor
  if(typeof cursor!=="string"||!cursor||seen.has(cursor))throw Error("Invalid Shopify cursor")
  seen.add(cursor)
 }
 return {checked,complete:false}
}

export type MedusaOrderSummary={id:string;status:string;is_draft_order?:boolean;items?:{variant_sku?:string|null}[]}
export function activeMedusaSkus(orders:MedusaOrderSummary[],allowed:Set<string>){
 const active=new Set<string>()
 for(const order of orders){
  if(order.is_draft_order||order.status==="draft"||order.status==="canceled")continue
  for(const item of order.items||[])if(item.variant_sku&&allowed.has(item.variant_sku))active.add(item.variant_sku)
 }
 return active
}
export function auditFlags(snapshot:Snapshot,active:Set<string>){
 const archived=new Set<string>(Object.values(skus))
 return snapshot.lines.flatMap(line=>{
  const warnings:string[]=[]
  if(archived.has(line.sku))warnings.push("archived_sku")
  if(line.quantity>1)warnings.push("multiple_quantity")
  if(!snapshot.test&&!snapshot.cancelled&&line.current>0&&active.has(line.sku))warnings.push("possible_cross_channel_overlap")
  return warnings.map(code=>({sku:line.sku,code}))
 })
}
