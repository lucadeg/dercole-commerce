import metadata from './generated/meta.json';

export type CategoryId = 'quadri' | 'mobili' | 'statue' | 'oggetti';
export interface LocalizedArtwork {
  available: boolean;
  id: string;
  cat: CategoryId;
  img: string;
  title: string;
  epoch: string;
  short: string;
  story: string;
  priceEur: number;
  specs: Record<string, string>;
  timeline: [string, string][];
  videoScript: string;
}
interface Locale {
  native: string;
  dir: string;
  labels: Record<string, string>;
  cats: Record<CategoryId, string>;
  roomTitles: Record<CategoryId,string>;
  chapters: {eyebrow:string;title:string;quote:string;bio:string}[];
  pills:string[];
  items: LocalizedArtwork[];
  blog: {tag:string;title:string;desc:string}[];
  faq: {q:string;a:string}[];
  video:string[][];
  hours:string;
  pm:string;
}
const LOCALES = new Map<string, Locale>();
const modules = import.meta.glob(['./generated/*.json','!./generated/meta.json'],{import:'default'});
export interface LangMeta {code:string;native:string;dir:'ltr'|'rtl'}
export const LANGUAGES = metadata as LangMeta[];
export const categories: CategoryId[] = ['quadri','mobili','statue','oggetti'];
export async function loadLocale(code:string):Promise<void> {
  if(!LANGUAGES.some(l=>l.code===code)) throw new Error('Unsupported locale');
  if(!LOCALES.has(code)) LOCALES.set(code,await modules['./generated/'+code+'.json']() as Locale);
}
export function locale(code:string):Locale {
  const value=LOCALES.get(code);
  if(!value) throw new Error('Locale not loaded: '+code);
  return value;
}
export function translate(code:string,key:string):string {
  const result=locale(code).labels[key];
  if (!result) throw new Error('Missing translation: '+code+'/'+key);
  return result;
}
export function formatPrice(amount:number, lang:LangMeta):string {
  return new Intl.NumberFormat(lang.code,{style:'currency',currency:'EUR'}).format(amount);
}
export function assetUrl(path:string):string {
  const base=(import.meta.env.VITE_EXHIBITION_ASSET_BASE || import.meta.env.BASE_URL+'assets/').replace(/\/?$/,'/');
  return base+path.replace(/^\/?assets\//,'');
}
