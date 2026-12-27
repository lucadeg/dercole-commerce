import {defineRouteConfig} from "@medusajs/admin-sdk"
import {useEffect,useState} from "react"
import {AdminLanguage,useAdminLocale} from "../../i18n/use-admin-locale"
import {flagMessage,statusMessage} from "../../i18n/locale"
import type {Snapshot} from "../../../lib/shopify-orders"
type Data={enabled:boolean;truncated:boolean;rows:{snapshot:Snapshot;conflict:boolean;receivedAt:string;flags:{sku:string;code:string}[]}[]}
export default function ShopifyOrders(){
 const language=useAdminLocale(),{locale,dir,t}=language
 const format=(value:string)=>new Date(value).toLocaleString(locale)
 const [data,setData]=useState<Data|null>(null),[error,setError]=useState(false),[revision,setRevision]=useState(0)
 useEffect(()=>{
  const controller=new AbortController()
  setError(false);setData(null)
  fetch("/admin/shopify-orders",{credentials:"same-origin",cache:"no-store",signal:controller.signal}).then(r=>{if(!r.ok)throw Error();return r.json()}).then(setData).catch(()=>{if(!controller.signal.aborted)setError(true)})
  return ()=>controller.abort()
 },[revision])
 return <main lang={locale} dir={dir} className="space-y-4 min-w-0 break-words">
  <div className="flex flex-wrap justify-between gap-3"><h1 className="text-xl font-semibold">{t("reconciliation")}</h1><AdminLanguage {...language}/></div>
  <p>{t("read_only")}</p>
  <button type="button" className="border rounded-md p-2" onClick={()=>setRevision(v=>v+1)}>{t("refresh")}</button>
  {error?<p role="alert">{t("load_failed")}</p>:!data?<p role="status">{t("loading")}</p>:!data.enabled?<p>{t("disabled")}</p>:<>
   {data.truncated&&<p role="alert">{t("partial")}</p>}
   {!data.rows.length&&<p>{t("no_snapshots")}</p>}
   {data.rows.map(({snapshot:s,conflict,receivedAt,flags})=><article key={s.orderId} className="border rounded-lg p-4 space-y-2 break-words">
    <h2 className="font-semibold">{s.orderId.split("/").pop()} {s.test?"· "+t("test"):""}</h2>
    <p>{t(s.cancelled?"status_canceled":"not_canceled")} · {t(statusMessage(s.financial))} · {t(statusMessage(s.fulfillment))}</p>
    <p>{format(s.updatedAt)} · {t("received")} {format(receivedAt)}</p>
    {s.lines.map(line=><p key={line.sku}>{line.sku} · {t("ordered")} {line.quantity.toLocaleString(locale)} · {t("current")} {line.current.toLocaleString(locale)}</p>)}
    {conflict&&<p role="alert">{t("conflict")}</p>}
    {flags.map(flag=><p key={flag.sku+flag.code} role="status">{flag.sku} · {t(flagMessage(flag.code))}</p>)}
   </article>)}
  </>}
 </main>
}
export const config=defineRouteConfig({label:"Shopify orders"})
