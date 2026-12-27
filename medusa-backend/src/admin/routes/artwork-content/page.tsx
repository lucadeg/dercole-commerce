import {defineRouteConfig} from "@medusajs/admin-sdk"
import {useEffect,useState} from "react"
import {AdminLanguage,useAdminLocale} from "../../i18n/use-admin-locale"
import type {MessageKey,Translator} from "../../i18n/locale"
import type {Entry} from "../../../lib/artwork-content"

const platforms=["instagram","youtube","tiktok"] as const
type Row={artwork:string;revision:number;content:Entry;suggestions:Partial<Record<typeof platforms[number],string>>}
const endpoint="/admin/artwork-content"
const field="w-full min-w-0 min-h-11 rounded-md border p-2 text-ui-fg-base bg-ui-bg-field"
function Editor({row,sku,t}:{row:Row;sku:string;t:Translator}){
 const [draft,updateDraft]=useState(row.content)
 const [confirmed,setConfirmed]=useState(false)
 function setDraft(next:Entry){updateDraft(next);setMessage("");setConfirmed(false)}
 const [revision,setRevision]=useState(row.revision)
 const [message,setMessage]=useState<MessageKey|"">("")
 const [busy,setBusy]=useState(false)
 const reviews=draft.reviews
 function change(i:number,values:Partial<Entry["reviews"][number]>){
   setDraft({...draft,reviews:reviews.map((v,n)=>n===i?{...v,...values}:v)})
 }
 return <form className="bg-ui-bg-base rounded-lg p-3 sm:p-5 space-y-3 min-w-0" onSubmit={async e=>{
   e.preventDefault()
   if(busy||!confirmed)return
   setBusy(true)
   try{
    const response=await fetch(endpoint,{method:"POST",credentials:"same-origin",headers:{"Content-Type":"application/json"},body:JSON.stringify({artwork:row.artwork,revision,content:draft,confirmed:true})})
    if(!response.ok){setMessage(response.status===409?"reload":"save_failed");return}
    const saved=await response.json()
    setRevision(saved.revision);setDraft(saved.content);setMessage("published")
   }catch{setMessage("save_failed")}
   finally{setBusy(false)}
 }}>
 <h2 className="font-semibold">{sku} · {row.artwork}</h2>
 <fieldset disabled={busy} className="space-y-3 min-w-0">
 {platforms.map(key=><div key={key}><label>{key==="instagram"?"Instagram · "+t("short_video"):key==="youtube"?"YouTube · "+t("full_video"):"TikTok · "+t("short_video")}
 <input className={field} type="url" dir="ltr" placeholder="https://" value={draft[key]||""} onChange={e=>setDraft({...draft,[key]:e.target.value})}/></label>
 {row.suggestions[key]&&<button type="button" className="text-ui-fg-interactive break-all text-start min-h-11 max-w-full" onClick={()=>setDraft({...draft,[key]:row.suggestions[key]!})}>{t("suggestion")} · <bdi>{row.suggestions[key]}</bdi></button>}</div>)}
 <h3>{t("reviews")}</h3>
 {reviews.map((review,i)=><div className="space-y-2 border rounded-md p-3" key={i}>
 <label>{t("review_name")}<input className={field} dir="auto" required maxLength={60} value={review.author} onChange={e=>change(i,{author:e.target.value})}/></label>
 <label>{t("original_language")}<input className={field} required pattern="[a-z]{2}" value={review.lang} onChange={e=>change(i,{lang:e.target.value})}/></label>
 <label>{t("review_rating")}<select className={field} value={review.rating} onChange={e=>change(i,{rating:Number(e.target.value)})}>{[0,1,2,3,4,5].map(n=><option key={n} value={n}>{n||t("unrated")}</option>)}</select></label>
 <label>{t("review_text")}<textarea className={field} dir="auto" required maxLength={1000} value={review.text} onChange={e=>change(i,{text:e.target.value})}/></label>
 <button type="button" className="min-h-11 text-start" onClick={()=>setDraft({...draft,reviews:reviews.filter((_,n)=>n!==i)})}>{t("remove")}</button></div>)}
 <button type="button" className="min-h-11 text-start" disabled={reviews.length>=12} onClick={()=>setDraft({...draft,reviews:[...reviews,{author:"",text:"",lang:"it",rating:0}]})}>+ {t("add_review")}</button>
 <label className="block"><input type="checkbox" required checked={confirmed} onChange={e=>setConfirmed(e.target.checked)}/> {t("verified")}</label>
 <button type="submit" className="rounded-md bg-ui-bg-interactive text-white px-4 py-2 min-h-11 max-w-full whitespace-normal">{t("publish")}</button>
 </fieldset><p role="status">{message&&t(message)}</p></form>
}
function Moderation({t}:{t:Translator}){
 const [rows,setRows]=useState<{id:string;artwork:string;review:Entry["reviews"][number]}[]>([])
 const [error,setError]=useState<MessageKey|"">("")
 const [busy,setBusy]=useState(false)
 const [loading,setLoading]=useState(true)
 useEffect(()=>{fetch("/admin/artwork-reviews",{credentials:"same-origin",cache:"no-store"}).then(r=>{if(!r.ok)throw Error();return r.json()}).then(data=>setRows(data.rows)).catch(()=>setError("load_failed")).finally(()=>setLoading(false))},[])
 async function decide(id:string,action:"approve"|"reject"){
  if(busy)return
  setBusy(true);setError("")
  try{
   const response=await fetch("/admin/artwork-reviews",{method:"POST",credentials:"same-origin",headers:{"Content-Type":"application/json"},body:JSON.stringify({id,action})})
   if(!response.ok)throw Error()
   setRows(previous=>previous.filter(row=>row.id!==id))
   setError("decision_saved")
  }catch{setError("reload")}
  finally{setBusy(false)}
 }
 return <section className="space-y-3">
  <h2 className="font-semibold">{t("moderation")}</h2>
  {loading?<p role="status">{t("loading")}</p>:!rows.length&&!error&&<p>{t("no_reviews")}</p>}
  {rows.map(row=><article key={row.id} className="border rounded-md p-3 space-y-3 break-words">
   <h3>{row.artwork} · {row.review.rating}/5 · {row.review.author}</h3>
   <p dir="auto" lang={row.review.lang}>{row.review.text}</p>
   <div className="flex flex-wrap gap-3">
    <button type="button" className="min-h-11 text-start" disabled={busy} onClick={()=>decide(row.id,"approve")}>{t("approve")}</button>
    <button type="button" className="min-h-11 text-start" disabled={busy} onClick={()=>decide(row.id,"reject")}>{t("reject")}</button>
   </div>
  </article>)}
  <p role="status">{error&&t(error)}</p>
 </section>
}
export default function ArtworkContent(){
 const language=useAdminLocale(),{t,locale,dir}=language
 const [data,setData]=useState<{rows:Row[];skus:Record<string,string>}|null>(null)
 const [error,setError]=useState(false)
 useEffect(()=>{fetch(endpoint,{credentials:"same-origin"}).then(r=>{if(!r.ok)throw Error();return r.json()}).then(setData).catch(()=>setError(true))},[])
 return <main lang={locale} dir={dir} className="space-y-5 min-w-0 break-words"><div className="flex flex-wrap justify-between gap-3"><h1 className="text-xl font-semibold">{t("media")}</h1><AdminLanguage {...language}/></div>
 <p>{t("sku_hint")}</p>
 <Moderation t={t}/>
 {error?t("load_failed"):data?data.rows.map(row=><Editor key={row.artwork} row={row} sku={data.skus[row.artwork]} t={t}/>):t("loading")}</main>
}
export const config=defineRouteConfig({label:"Artwork media"})
