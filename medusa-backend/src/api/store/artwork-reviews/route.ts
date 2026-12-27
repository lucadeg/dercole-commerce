import type {AuthenticatedMedusaRequest,MedusaResponse} from "@medusajs/framework/http"
import {connection} from "../../../lib/artwork-content"
import {reviewTable,ownedArtworks,reviewPayload} from "../../../lib/artwork-reviews"
import {randomUUID} from "node:crypto"
export async function GET(req:AuthenticatedMedusaRequest,res:MedusaResponse){
 const customer=req.auth_context?.actor_id
 if(!customer||req.auth_context.actor_type!=="customer")return res.status(403).json({error:"forbidden"})
 res.set("Cache-Control","no-store")
 const choices=await ownedArtworks(req.scope,customer,String(req.query.order_id||""))
 const existing=await connection(req.scope)(reviewTable).where({customer_id:customer}).whereIn("artwork",choices.map(c=>c.artwork)).pluck("artwork")
 return res.json({choices:choices.filter(c=>!existing.includes(c.artwork))})
}
export async function POST(req:AuthenticatedMedusaRequest<{order_id:string;artwork:string}>,res:MedusaResponse){
 const customer=req.auth_context?.actor_id
 if(!customer||req.auth_context.actor_type!=="customer")return res.status(403).json({error:"forbidden"})
 res.set("Cache-Control","no-store")
 let review
 try{review=reviewPayload(req.body)}catch{return res.status(400).json({error:"invalid_review"})}
 const {order_id,artwork}=req.body
 if(typeof order_id!=="string"||!(await ownedArtworks(req.scope,customer,order_id)).some(c=>c.artwork===artwork))return res.status(403).json({error:"ineligible"})
 const [row]=await connection(req.scope)(reviewTable).insert({id:randomUUID(),customer_id:customer,order_id,artwork,review,status:"pending"}).onConflict(["customer_id","artwork"]).ignore().returning("id")
 return row?res.status(201).json({status:"pending"}):res.status(409).json({error:"already_submitted"})
}
