import type {MedusaContainer} from "@medusajs/framework/types"
import {Modules} from "@medusajs/framework/utils"
import {skus,normalize,type Entry} from "./artwork-content"

export const reviewTable="dercole_artwork_reviews"
export type Review=Entry["reviews"][number]
export function eligibleArtworks(order:{status:string;is_draft_order?:boolean;items?:{variant_sku?:string|null}[]}|undefined){
 if(!order||order.status!=="completed"||order.is_draft_order)return []
 return Object.entries(skus).filter(([,sku])=>order.items?.some(item=>item.variant_sku===sku)).map(([artwork,sku])=>({artwork,sku}))
}
export async function ownedArtworks(scope:MedusaContainer,customer:string,order:string){
 if(!/^order_[\w-]{1,120}$/.test(order))return []
 const orders=await scope.resolve(Modules.ORDER).listOrders({id:order,customer_id:customer},{relations:["items"],take:1})
 return eligibleArtworks(orders[0])
}
export function reviewPayload(value:unknown){
 const body=value as {review:Review;confirmed:boolean}
 if(body?.confirmed!==true)throw Error("Consent required")
 const review=normalize({instagram:"",youtube:"",tiktok:"",reviews:[body.review]}).reviews[0]
 if(review.rating<1)throw Error("Rating required")
 return review
}
