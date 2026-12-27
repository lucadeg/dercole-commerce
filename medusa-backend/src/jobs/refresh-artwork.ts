import type {MedusaContainer} from "@medusajs/framework/types"
import {Modules} from "@medusajs/framework/utils"
import {readFile} from "node:fs/promises"
import {connection,table,skus} from "../lib/artwork-content"
import {feeds,matchFeed} from "../lib/social-feed"
import {mirror} from "../lib/inventory-mirror"

export default async function refresh(container:MedusaContainer){
 const env=process.env
 if(env.MEDUSA_RUNTIME_PROFILE==="isolated-qa"||env.ARTWORK_SYNC!=="enabled")return
 const db=connection(container)
 for(const [provider,feed] of Object.entries(feeds(env))){
  try{
   const matched=matchFeed(provider as "youtube"|"instagram"|"tiktok",await feed(fetch))
   await db.transaction(async trx=>{
    const rows=await trx(table).select("artwork","suggestions","content").forUpdate()
    for(const row of rows){
     const suggestions={...row.suggestions}
     delete suggestions[provider]
     const url=matched.get(row.artwork)
     if(url&&row.content[provider]!==url)suggestions[provider]=url
     await trx(table).where({artwork:row.artwork}).update({suggestions})
    }
   })
  }catch{console.warn("Could not refresh "+provider+" suggestions")}
 }
 if(env.SHOPIFY_MAPPING_PATH&&env.SHOPIFY_ADMIN_TOKEN){
  const cfg=JSON.parse(await readFile(env.SHOPIFY_MAPPING_PATH,"utf8"))
  const inventory=container.resolve(Modules.INVENTORY)
  const preview=await mirror(inventory,cfg,env.SHOPIFY_ADMIN_TOKEN)
  if(preview.plan.some(v=>Object.values(skus).includes(v.sku)&&v.target!==0))throw Error("Archived inventory must be zero")
  if(env.SHOPIFY_MIRROR_MODE==="apply")await mirror(inventory,cfg,env.SHOPIFY_ADMIN_TOKEN,true)
  console.info("Shopify draft differences",preview.differences)
 }
}
export const config={name:"refresh-artwork",schedule:"17 * * * *"}
