import type {MedusaRequest,MedusaResponse} from "@medusajs/framework/http"
import {connection,table} from "../../../lib/artwork-content"
export async function GET(req:MedusaRequest,res:MedusaResponse){
 const rows=await connection(req.scope)(table).select("artwork","content")
 res.set("Cache-Control","private, max-age=60")
 return res.json(Object.fromEntries(rows.map(row=>[row.artwork,row.content])))
}
