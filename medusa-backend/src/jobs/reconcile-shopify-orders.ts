import type {MedusaContainer} from "@medusajs/framework/types"
import {connection} from "../lib/artwork-content"
import {merchant,persist,pullOrders} from "../lib/shopify-orders"
export default async function reconcile(container:MedusaContainer){
 const env=process.env
 if(env.MEDUSA_RUNTIME_PROFILE==="isolated-qa"||env.SHOPIFY_ORDER_SYNC!=="enabled"||!env.SHOPIFY_ADMIN_TOKEN)return
 const {shop,allowed}=merchant(env)
 const days=Number(env.SHOPIFY_ORDER_LOOKBACK_DAYS||3)
 if(!Number.isInteger(days)||days<1||days>60)throw Error("Invalid order reconciliation window")
 const since=new Date(Date.now()-days*86400000).toISOString()
 const result=await pullOrders(shop,env.SHOPIFY_ADMIN_TOKEN,allowed,since,snapshot=>persist(connection(container),shop,snapshot))
 if(!result.complete)throw Error("Shopify order reconciliation incomplete; reduce the window and backfill")
 console.info("Shopify order snapshots checked",result.checked)
}
export const config={name:"reconcile-shopify-orders",schedule:"37 * * * *"}
