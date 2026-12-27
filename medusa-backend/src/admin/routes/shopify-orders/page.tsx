import {defineRouteConfig} from "@medusajs/admin-sdk"
import {useEffect,useState} from "react"
import type {Snapshot} from "../../../lib/shopify-orders"
type Data={enabled:boolean;truncated:boolean;rows:{snapshot:Snapshot;conflict:boolean;receivedAt:string;flags:{sku:string;code:string}[]}[]}
const labels:Record<string,string>={archived_sku:"Archived artwork",multiple_quantity:"Multiple quantities",possible_cross_channel_overlap:"Possible cross-channel overlap"}
export default function ShopifyOrders(){
 const [data,setData]=useState<Data|null>(null),[error,setError]=useState(false),[revision,setRevision]=useState(0)
 useEffect(()=>{
  const controller=new AbortController()
  setError(false);setData(null)
  fetch("/admin/shopify-orders",{credentials:"same-origin",cache:"no-store",signal:controller.signal}).then(r=>{if(!r.ok)throw Error();return r.json()}).then(setData).catch(()=>{if(!controller.signal.aborted)setError(true)})
  return ()=>controller.abort()
 },[revision])
 return <main className="space-y-4">
  <h1 className="text-xl font-semibold">Shopify order reconciliation</h1>
  <p>Read-only snapshots. Investigate flags in both stores before changing inventory, completing fulfillment or refunding an order.</p>
  <button type="button" className="border rounded-md p-2" onClick={()=>setRevision(v=>v+1)}>Refresh</button>
  {error?<p role="alert">Could not load the reconciliation audit.</p>:!data?<p role="status">Loading…</p>:!data.enabled?<p>Shopify order sync is disabled.</p>:<>
   {data.truncated&&<p role="alert">Partial audit: only 200 recent orders per source are inspected.</p>}
   {!data.rows.length&&<p>No tracked order snapshots.</p>}
   {data.rows.map(({snapshot:s,conflict,receivedAt,flags})=><article key={s.orderId} className="border rounded-lg p-4 space-y-2 break-words">
    <h2 className="font-semibold">{s.orderId.split("/").pop()} {s.test?"· Test":""}</h2>
    <p>{s.cancelled?"Canceled":"Not canceled"} · {s.financial} · {s.fulfillment}</p>
    <p>{new Date(s.updatedAt).toLocaleString()} · Received {new Date(receivedAt).toLocaleString()}</p>
    {s.lines.map(line=><p key={line.sku}>{line.sku} · Ordered {line.quantity} · Current {line.current}</p>)}
    {conflict&&<p role="alert">Conflicting snapshots at the same source timestamp. Manual review required.</p>}
    {flags.map(flag=><p key={flag.sku+flag.code} role="status">{flag.sku} · {labels[flag.code]||flag.code}</p>)}
   </article>)}
  </>}
 </main>
}
export const config=defineRouteConfig({label:"Shopify orders"})
