import {messages} from "./messages"
export type Locale=keyof typeof messages
export type MessageKey=keyof typeof messages.en
export type Translator=(key:MessageKey)=>string
export const locales=Object.keys(messages) as Locale[]
export const rtl=new Set<Locale>(["ar","he","fa","ur"])
export function resolveLocale(value:unknown):Locale{
 if(typeof value!=="string")return "en"
 const key=value.toLowerCase().split(/[-_]/)[0]
 return Object.hasOwn(messages,key)?key as Locale:"en"
}
export function translate(locale:Locale):Translator{
 return key=>messages[locale][key]
}
export function statusMessage(status:string):MessageKey{
 if(status==="pending")return "status_pending"
 if(status==="partial")return "partially_fulfilled"
 const known:MessageKey[]=["authorized","partially_paid","paid","partially_refunded","refunded","voided","expired","unfulfilled","fulfilled","partially_fulfilled","restocked","pending_fulfillment","in_progress","on_hold","open","scheduled","request_declined"]
 return known.includes(status as MessageKey)?status as MessageKey:"unknown"
}
export function flagMessage(code:string):MessageKey{
 const mapping:Record<string,MessageKey>={archived_sku:"archived_artwork",multiple_quantity:"multiple_quantity",possible_cross_channel_overlap:"overlap"}
 return Object.hasOwn(mapping,code)?mapping[code]:"unknown"
}
