import type {AuthenticatedMedusaRequest,MedusaResponse} from "@medusajs/framework/http"
import {connection,table,skus,normalize,type Entry} from "../../../lib/artwork-content"
export async function GET(req:AuthenticatedMedusaRequest,res:MedusaResponse){
 if(!req.auth_context?.actor_id||req.auth_context.actor_type!=="user")return res.sendStatus(403)
 res.set("Cache-Control","no-store")
 const rows=await connection(req.scope)(table).select("artwork","content","suggestions","revision").orderBy("artwork")
 return res.json({rows,skus})
}
export async function POST(req:AuthenticatedMedusaRequest<{artwork:string;revision:number;content:Entry;confirmed:boolean}>,res:MedusaResponse){
 if(!req.auth_context?.actor_id||req.auth_context.actor_type!=="user")return res.sendStatus(403)
 const {artwork,revision,content,confirmed}=req.body
 if(!Object.hasOwn(skus,artwork)||!Number.isInteger(revision)||confirmed!==true)return res.sendStatus(400)
 let clean:Entry
 try{clean=normalize(content)}catch{return res.sendStatus(400)}
 const db=connection(req.scope)
 const [row]=await db(table).where({artwork,revision}).update({content:clean,revision:revision+1,updated_by:req.auth_context.actor_id,updated_at:db.fn.now()}).returning(["artwork","content","suggestions","revision"])
 if(!row)return res.sendStatus(409)
 return res.json(row)
}
