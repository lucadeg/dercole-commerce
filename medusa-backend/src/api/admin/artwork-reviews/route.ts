import type {AuthenticatedMedusaRequest,MedusaResponse} from "@medusajs/framework/http"
import {connection,table,normalize,type Entry} from "../../../lib/artwork-content"
import {reviewTable} from "../../../lib/artwork-reviews"
export async function GET(req:AuthenticatedMedusaRequest,res:MedusaResponse){
 if(!req.auth_context?.actor_id||req.auth_context.actor_type!=="user")return res.status(403).json({error:"forbidden"})
 res.set("Cache-Control","no-store")
 return res.json({rows:await connection(req.scope)(reviewTable).select("id","artwork","review").where({status:"pending"}).orderBy("created_at").limit(100)})
}
export async function POST(req:AuthenticatedMedusaRequest<{id:string;action:string}>,res:MedusaResponse){
 const actor=req.auth_context?.actor_id
 if(!actor||req.auth_context.actor_type!=="user")return res.status(403).json({error:"forbidden"})
 const {id,action}=req.body||{}
 if(typeof id!=="string"||!["approve","reject"].includes(action))return res.status(400).json({error:"invalid_action"})
 const db=connection(req.scope)
 const result=await db.transaction(async trx=>{
  const row=await trx(reviewTable).where({id,status:"pending"}).forUpdate().first()
  if(!row)return "conflict"
  if(action==="approve"){
   const artwork=await trx(table).where({artwork:row.artwork}).forUpdate().first()
   if(!artwork||artwork.content.reviews.length>=12)return "conflict"
   const content=normalize({...artwork.content,reviews:[...artwork.content.reviews,row.review]} as Entry)
   await trx(table).where({artwork:row.artwork}).update({content,revision:artwork.revision+1,updated_by:actor,updated_at:trx.fn.now()})
  }
  await trx(reviewTable).where({id}).update({status:action==="approve"?"approved":"rejected",moderated_at:trx.fn.now()})
  return "ok"
 })
 return result==="ok"?res.json({status:result}):res.status(409).json({error:result})
}
