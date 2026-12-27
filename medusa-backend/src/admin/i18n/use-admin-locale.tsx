import {useState} from "react"
import {locales,resolveLocale,rtl,translate,type Locale} from "./locale"
const storageKey="dercole.admin.locale"
const initial=()=>{
 try{return resolveLocale(globalThis.localStorage?.getItem(storageKey)||globalThis.navigator?.language)}catch{return resolveLocale(globalThis.navigator?.language)}
}
export function useAdminLocale(){
 const [locale,setLocale]=useState<Locale>(initial)
 const change=(value:string)=>{
  const next=resolveLocale(value)
  setLocale(next)
  try{globalThis.localStorage?.setItem(storageKey,next)}catch{/* Language choice remains in memory. */}
 }
 return {locale,change,t:translate(locale),dir:rtl.has(locale)?"rtl" as const:"ltr" as const}
}
export function AdminLanguage({locale,change,t}:ReturnType<typeof useAdminLocale>){
 return <label className="flex flex-wrap items-center gap-2 min-w-0">
  <span>{t("language")}</span>
  <select value={locale} onChange={e=>change(e.target.value)} className="max-w-full min-h-11 rounded-md border p-2 text-ui-fg-base bg-ui-bg-field" dir="auto">
   {locales.map(code=>{
    let name:string=code
    try{name=new Intl.DisplayNames([code],{type:"language"}).of(code)||code}catch{/* retain code */}
    return <option key={code} value={code} lang={code}>{name}</option>
   })}
  </select>
 </label>
}
