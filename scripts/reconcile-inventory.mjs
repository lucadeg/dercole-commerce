import { readFile } from "node:fs/promises";
import { pathToFileURL } from "node:url";

/**
 * Read-only gate. Inputs are authenticated merchant exports normalized by the
 * platform operator; no synthetic counts or direct platform writes.
 * "sellable" must mean public availability on an enabled sales channel.
 */
export function reconcileInventory({authority,expected,shopify,medusa}) {
  if(!["shopify","medusa"].includes(authority)) throw new Error("Choose exactly one inventory authority");
  if(!Array.isArray(expected)||!expected.length||expected.some(x=>typeof x.sku!=="string"||!x.sku||typeof x.artworkId!=="string")||new Set(expected.map(x=>x.sku)).size!==expected.length||new Set(expected.map(x=>x.artworkId)).size!==expected.length) throw new Error("Invalid canonical SKU mapping");
  const errors=[], rows=[];
  const snapshots={shopify,medusa};
  for(const [key,record] of Object.entries(snapshots)){
    if(!record||!Array.isArray(record.variants)||!record.sourceId||!record.readAt||!Number.isFinite(Date.parse(record.readAt))) throw new Error("Missing authoritative snapshot: "+key);
    const age=Date.now()-Date.parse(record.readAt);
    if(age< -60000||age>30*60*1000) errors.push({platform:key,code:"stale_snapshot"});
    if(record.variants.some(v=>!v.id||!v.sku))errors.push({platform:key,code:"invalid_identity"});
  }
  for(const e of expected){
    const row={artworkId:e.artworkId,sku:e.sku,shopify:null,medusa:null};
    const present={};
    for(const [key,record] of Object.entries(snapshots)){
      const matches=record.variants.filter(v=>v.sku===e.sku);
      if(matches.length>1){errors.push({platform:key,sku:e.sku,code:"duplicate_sku"});continue}
      const v=matches[0];
      if(!v){if(key===authority)errors.push({platform:key,sku:e.sku,code:"missing_authority_variant"});continue}
      present[key]=v;row[key]=v.id;
      if(typeof v.sellable!=="boolean"||typeof v.inventoryTracked!=="boolean"||typeof v.allowBackorder!=="boolean"||!Number.isInteger(v.available)||v.available<0||!Number.isInteger(v.stocked)||v.stocked<0||v.available>v.stocked||!Number.isInteger(v.priceMinor)||v.priceMinor<0||!/^[A-Z]{3}$/.test(v.currency||"")) errors.push({platform:key,sku:e.sku,code:"invalid_snapshot_fields"});
      if(key===authority){
        if(!v.inventoryTracked||v.allowBackorder||v.stocked>1)errors.push({platform:key,sku:e.sku,code:"unique_inventory_violation"});
        if(v.sellable&&v.available!==1)errors.push({platform:key,sku:e.sku,code:"sellability_mismatch"});
      }else if(v.sellable)errors.push({platform:key,sku:e.sku,code:"secondary_channel_sellable"});
    }
    if(present.shopify&&present.medusa&&(present.shopify.currency!==present.medusa.currency||present.shopify.priceMinor!==present.medusa.priceMinor))errors.push({sku:e.sku,code:"price_mismatch"});
    rows.push(row);
  }
  return {authority,expected:expected.length,matched:rows.filter(r=>r[authority]).length,rows,errors,releaseEligible:errors.length===0};
}
if(process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href){
  try{
    if(process.argv.length!==3)throw new Error("Usage: node scripts/reconcile-inventory.mjs <normalized-export.json>");
    const result=reconcileInventory(JSON.parse(await readFile(process.argv[2],"utf8")));
    console.log(JSON.stringify(result,null,2));if(!result.releaseEligible)process.exitCode=2;
  }catch(e){console.error(e.message);process.exitCode=1}
}
