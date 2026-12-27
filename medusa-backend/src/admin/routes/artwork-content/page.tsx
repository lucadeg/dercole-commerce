import {defineRouteConfig} from "@medusajs/admin-sdk"
import {useEffect,useState} from "react"
import type {Entry} from "../../../lib/artwork-content"

const platforms=["instagram","youtube","tiktok"] as const
type Row={artwork:string;revision:number;content:Entry;suggestions:Partial<Record<typeof platforms[number],string>>}
const endpoint="/admin/artwork-content"
const field="w-full rounded-md border p-2 text-ui-fg-base bg-ui-bg-field"
function Editor({row,sku}:{row:Row;sku:string}){
 const [draft,updateDraft]=useState(row.content)
 const [confirmed,setConfirmed]=useState(false)
 function setDraft(next:Entry){updateDraft(next);setMessage("");setConfirmed(false)}
 const [revision,setRevision]=useState(row.revision)
 const [message,setMessage]=useState("")
 const [busy,setBusy]=useState(false)
 const reviews=draft.reviews
 function change(i:number,values:Partial<Entry["reviews"][number]>){
   setDraft({...draft,reviews:reviews.map((v,n)=>n===i?{...v,...values}:v)})
 }
 return <form className="bg-ui-bg-base rounded-lg p-5 space-y-3" onSubmit={async e=>{
   e.preventDefault()
   if(busy||!confirmed)return
   setBusy(true)
   try{
    const response=await fetch(endpoint,{method:"POST",credentials:"same-origin",headers:{"Content-Type":"application/json"},body:JSON.stringify({artwork:row.artwork,revision,content:draft,confirmed:true})})
    if(!response.ok){setMessage(response.status===409?"Changed elsewhere. Reload before editing.":"Check the URLs, reviews and admin session.");return}
    const saved=await response.json()
    setRevision(saved.revision);setDraft(saved.content);setMessage("Published")
   }catch{setMessage("Could not verify the save. Reload before retrying.")}
   finally{setBusy(false)}
 }}>
 <h2 className="font-semibold">{sku} · {row.artwork}</h2>
 <fieldset disabled={busy} className="space-y-3">
 {platforms.map(key=><div key={key}><label>{key==="instagram"?"Instagram Reel":key==="youtube"?"YouTube full video":"TikTok video"}
 <input className={field} type="url" placeholder="https://" value={draft[key]||""} onChange={e=>setDraft({...draft,[key]:e.target.value})}/></label>
 {row.suggestions[key]&&<button type="button" className="text-ui-fg-interactive" onClick={()=>setDraft({...draft,[key]:row.suggestions[key]!})}>Use suggested URL · {row.suggestions[key]}</button>}</div>)}
 <h3>Reviews and testimonials</h3>
 {reviews.map((review,i)=><div className="space-y-2 border rounded-md p-3" key={i}>
 <label>Public display name<input className={field} required maxLength={60} value={review.author} onChange={e=>change(i,{author:e.target.value})}/></label>
 <label>Original language code<input className={field} required pattern="[a-z]{2}" value={review.lang} onChange={e=>change(i,{lang:e.target.value})}/></label>
 <label>Rating<select className={field} value={review.rating} onChange={e=>change(i,{rating:Number(e.target.value)})}>{[0,1,2,3,4,5].map(n=><option key={n} value={n}>{n||"Unrated testimonial"}</option>)}</select></label>
 <label>Original quotation<textarea className={field} required maxLength={1000} value={review.text} onChange={e=>change(i,{text:e.target.value})}/></label>
 <button type="button" onClick={()=>setDraft({...draft,reviews:reviews.filter((_,n)=>n!==i)})}>Remove</button></div>)}
 <button type="button" disabled={reviews.length>=12} onClick={()=>setDraft({...draft,reviews:[...reviews,{author:"",text:"",lang:"it",rating:0}]})}>+ Add review or testimonial</button>
 <label className="block"><input type="checkbox" required checked={confirmed} onChange={e=>setConfirmed(e.target.checked)}/> I verified the artwork, links and permission to publish the quotations and names.</label>
 <button type="submit" className="rounded-md bg-ui-bg-interactive text-white px-4 py-2">Publish changes</button>
 </fieldset><p role="status">{message}</p></form>
}
function Moderation(){
 const [rows,setRows]=useState<{id:string;artwork:string;review:Entry["reviews"][number]}[]>([])
 const [error,setError]=useState("")
 const [busy,setBusy]=useState(false)
 useEffect(()=>{fetch("/admin/artwork-reviews",{credentials:"same-origin",cache:"no-store"}).then(r=>{if(!r.ok)throw Error();return r.json()}).then(data=>setRows(data.rows)).catch(()=>setError("Could not load review queue."))},[])
 async function decide(id:string,action:"approve"|"reject"){
  if(busy)return
  setBusy(true);setError("")
  try{
   const response=await fetch("/admin/artwork-reviews",{method:"POST",credentials:"same-origin",headers:{"Content-Type":"application/json"},body:JSON.stringify({id,action})})
   if(!response.ok)throw Error()
   setRows(previous=>previous.filter(row=>row.id!==id))
   setError("Decision saved. Reload the artwork editor before editing published reviews.")
  }catch{setError("Could not confirm decision. Reload and retry.")}
  finally{setBusy(false)}
 }
 return <section className="space-y-3">
  <h2 className="font-semibold">Customer review moderation</h2>
  {!rows.length&&!error&&<p>No pending reviews.</p>}
  {rows.map(row=><article key={row.id} className="border rounded-md p-3 space-y-3 break-words">
   <h3>{row.artwork} · {row.review.rating}/5 · {row.review.author}</h3>
   <p dir="auto" lang={row.review.lang}>{row.review.text}</p>
   <div className="flex flex-wrap gap-3">
    <button type="button" disabled={busy} onClick={()=>decide(row.id,"approve")}>Approve and publish</button>
    <button type="button" disabled={busy} onClick={()=>decide(row.id,"reject")}>Reject</button>
   </div>
  </article>)}
  <p role="status">{error}</p>
 </section>
}
export default function ArtworkContent(){
 const [data,setData]=useState<{rows:Row[];skus:Record<string,string>}|null>(null)
 const [error,setError]=useState(false)
 useEffect(()=>{fetch(endpoint,{credentials:"same-origin"}).then(r=>{if(!r.ok)throw Error();return r.json()}).then(setData).catch(()=>setError(true))},[])
 return <main className="space-y-5"><h1 className="text-xl font-semibold">Artwork media</h1>
 <p>Match each film to its SKU. Only published links are visible on the storefront.</p>
 <Moderation/>
 {error?"Check the admin session and content database.":data?data.rows.map(row=><Editor key={row.artwork} row={row} sku={data.skus[row.artwork]}/>):"Loading…"}</main>
}
export const config=defineRouteConfig({label:"Artwork media"})
