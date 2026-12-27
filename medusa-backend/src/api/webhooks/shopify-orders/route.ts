import type {MedusaRequest,MedusaResponse} from "@medusajs/framework/http"
import {connection} from "../../../lib/artwork-content"
import {authentic,merchant,persist,webhookSnapshot} from "../../../lib/shopify-orders"
const topics=new Set(["orders/create","orders/updated","orders/paid","orders/fulfilled","orders/partially_fulfilled","orders/cancelled"])
export async function POST(req:MedusaRequest,res:MedusaResponse){
 if(process.env.SHOPIFY_ORDER_SYNC!=="enabled")return res.status(503).json({error:"disabled"})
 let binding
 try{binding=merchant(process.env)}catch{return res.status(503).json({error:"unconfigured"})}
 const raw=(req as MedusaRequest&{rawBody?:Buffer}).rawBody
 if(req.get("x-shopify-shop-domain")!==binding.shop||!topics.has(req.get("x-shopify-topic")||"")||!authentic(raw,req.get("x-shopify-hmac-sha256"),process.env.SHOPIFY_ORDER_WEBHOOK_SECRET))return res.status(401).json({error:"unauthorized"})
 let snapshot
 try{snapshot=webhookSnapshot(JSON.parse(raw!.toString("utf8")),binding.allowed)}catch{return res.status(422).json({error:"invalid_snapshot"})}
 await persist(connection(req.scope),binding.shop,snapshot)
 return res.status(200).json({received:true})
}
