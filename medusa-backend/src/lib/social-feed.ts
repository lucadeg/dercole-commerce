import {skus,normalize} from "./artwork-content"
type Network="youtube"|"instagram"|"tiktok"
type Clip={caption:string;url:string}
type Feed=(fetcher:typeof fetch)=>Promise<Clip[]>
export function matchFeed(key:Network,clips:Clip[]){
 const found=new Map<string,string>()
 const ambiguous=new Set<string>()
 for(const {caption,url} of clips){
  if(typeof caption!=="string"||!url)continue
  const tokens=new Set(caption.toUpperCase().split(/[^A-Z0-9_-]+/))
  const hits=Object.entries(skus).filter(([,sku])=>tokens.has(sku)||tokens.has(sku.replaceAll("-","")))
  if(hits.length!==1)continue
  const id=hits[0][0]
  try{
   const link=normalize({instagram:"",tiktok:"",youtube:"",reviews:[],[key]:url})[key]
   if(!link)continue
   if(found.has(id)&&found.get(id)!==link)ambiguous.add(id)
   found.set(id,link)
  }catch{continue}
 }
 for(const id of ambiguous)found.delete(id)
 return found
}
export function feeds(env:NodeJS.ProcessEnv){
 const result:Partial<Record<Network,Feed>>={}
 async function read(fetcher:typeof fetch,url:string,token:string,body?:object){
   const response=await fetcher(url,{method:body?"POST":"GET",headers:{Authorization:"Bearer "+token,...(body?{"Content-Type":"application/json"}:{})},body:body?JSON.stringify(body):undefined,signal:AbortSignal.timeout(12000),redirect:"error"})
   if(!response.ok)throw Error("Feed unavailable")
   return response.json()
 }
 if(env.YOUTUBE_UPLOADS_PLAYLIST && env.YOUTUBE_ACCESS_TOKEN)result.youtube=async f=>{
   const value=await read(f,"https://www.googleapis.com/youtube/v3/playlistItems?part=snippet,status&maxResults=50&playlistId="+encodeURIComponent(env.YOUTUBE_UPLOADS_PLAYLIST!),env.YOUTUBE_ACCESS_TOKEN!)
   return value.items.filter((v:any)=>v.status?.privacyStatus==="public").map((v:any)=>({caption:v.snippet.title+" "+v.snippet.description,url:"https://youtu.be/"+v.snippet.resourceId.videoId}))
 }
 if(env.INSTAGRAM_ACCESS_TOKEN && /^v\d+\.\d+$/.test(env.INSTAGRAM_API_VERSION||""))result.instagram=async f=>{
   const value=await read(f,"https://graph.instagram.com/"+env.INSTAGRAM_API_VERSION+"/me/media?fields=caption,permalink,media_type,media_product_type&limit=50",env.INSTAGRAM_ACCESS_TOKEN!)
   return value.data.filter((v:any)=>v.media_type==="VIDEO"&&v.media_product_type==="REELS").map((v:any)=>({caption:v.caption,url:v.permalink}))
 }
 if(env.TIKTOK_ACCESS_TOKEN)result.tiktok=async f=>{
   const value=await read(f,"https://open.tiktokapis.com/v2/video/list/?fields=id,share_url,video_description",env.TIKTOK_ACCESS_TOKEN!,{max_count:20})
   return value.data.videos.map((v:any)=>({caption:v.video_description,url:v.share_url}))
 }
 return result
}
