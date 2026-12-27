import type {AuthenticatedMedusaRequest,MedusaResponse} from "@medusajs/framework/http"
import {Modules} from "@medusajs/framework/utils"
import {connection} from "../../../lib/artwork-content"
import {merchant,orderTable,activeMedusaSkus,auditFlags,type Snapshot} from "../../../lib/shopify-orders"
export async function GET(req:AuthenticatedMedusaRequest,res:MedusaResponse){
 if(!req.auth_context?.actor_id||req.auth_context.actor_type!=="user")return res.status(403).json({error:"forbidden"})
 res.set("Cache-Control","no-store")
 if(process.env.SHOPIFY_ORDER_SYNC!=="enabled")return res.json({enabled:false,rows:[],truncated:false})
 let binding
 try{binding=merchant(process.env)}catch{return res.status(503).json({error:"unconfigured"})}
 const rows=await connection(req.scope)(orderTable).select("snapshot","conflict","received_at").where({shop:binding.shop}).orderBy("source_updated_at","desc").orderBy("order_id","desc").limit(201)
 // A bounded audit of current Medusa snapshots; an incomplete scan never certifies availability.
 const orders=await req.scope.resolve(Modules.ORDER).listOrders({}, {relations:["items"],take:201,order:{created_at:"DESC"}})
 const active=activeMedusaSkus(orders.slice(0,200),binding.allowed)
 return res.json({enabled:true,truncated:rows.length>200||orders.length>200,rows:rows.slice(0,200).map(row=>{
  const snapshot=row.snapshot as Snapshot
  return {snapshot,conflict:row.conflict,receivedAt:row.received_at,
   flags:auditFlags(snapshot,active)}
 })})
}
