import type {MedusaContainer} from "@medusajs/framework/types"
import {ContainerRegistrationKeys} from "@medusajs/framework/utils"
import type {Knex} from "knex"

export const skus = {q1:"DE-Q-1690",q2:"DE-Q-1855",m1:"DE-M-1750",m2:"DE-M-1820",s1:"DE-S-1670",s2:"DE-S-1790",o1:"DE-O-1965",o2:"DE-O-1780"}
export const table="dercole_artwork_content"
export function connection(container:MedusaContainer):Knex {
  return container.resolve(ContainerRegistrationKeys.PG_CONNECTION)
}
export type Entry={instagram:string;youtube:string;tiktok:string;reviews:{author:string;text:string;lang:string;rating:number}[]}
const patterns={
 instagram:/^https:\/\/(?:www\.)?instagram\.com\/(?:reel|p)\/[\w-]{5,32}\/?$/,
 youtube:/^https:\/\/(?:(?:www\.)?youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)[\w-]{11}$/,
 tiktok:/^https:\/\/(?:www\.)?tiktok\.com\/@[\w.-]+\/video\/\d{15,22}$/
}
export function normalize(body:Entry):Entry{
 const result:Entry={instagram:"",youtube:"",tiktok:"",reviews:[]}
 for(const provider of Object.keys(patterns) as (keyof typeof patterns)[]){
   const value=body[provider]?.trim()||""
   if(!value)continue
   const url=new URL(value)
   const clean=url.origin+url.pathname+(url.pathname==="/watch"?"?v="+url.searchParams.get("v"):"")
   if(!patterns[provider].test(clean))throw Error("Invalid video URL")
   result[provider]=clean
 }
 if(!Array.isArray(body.reviews)||body.reviews.length>12)throw Error("Invalid reviews")
 for(const item of body.reviews){
   const author=item.author.trim(), text=item.text.trim()
   if(!author||!text||author.length>60||text.length>1000||!(/^[a-z]{2}$/).test(item.lang)||!Number.isInteger(item.rating)||item.rating<0||item.rating>5)throw Error("Invalid review")
   result.reviews.push({author,text,lang:item.lang,rating:item.rating})
 }
 return result
}
