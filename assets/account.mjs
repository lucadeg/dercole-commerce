import {createMedusaClient} from "./medusa-store.mjs";
const $=id=>document.getElementById(id);
const locales=window.DERCOLE_COMMERCE_LOCALES;
const selected=new URLSearchParams(location.search).get("lang");
const lang=Object.hasOwn(locales,selected)?selected:"it";
const t=locales[lang];
for(const link of document.querySelectorAll('header a[href="./"]')) link.href="./?lang="+encodeURIComponent(lang);
document.documentElement.lang=lang;
document.documentElement.dir=["ar","he","fa","ur"].includes(lang)?"rtl":"ltr";
document.title="D’Ercole Antichità — "+t.account;
for(const element of document.querySelectorAll("[data-label]"))element.textContent=t[element.dataset.label];
let api;
try{api=createMedusaClient(window.DERCOLE_COMMERCE_CONFIG);$("login").hidden=false}
catch{$("status").textContent=t.account_unavailable}
let busy=false, view=0;
$("login").addEventListener("submit",async event=>{
  event.preventDefault();
  if(busy||!api)return;
  busy=true;
  const current=++view;
  const form=event.currentTarget;
  const fields=new FormData(form);
  const email=String(fields.get("email")), password=String(fields.get("password"));
  form.elements.password.value="";
  $("status").textContent="";
  try{
    await api.login(email,password);
    const orders=await api.listCustomerOrders();
    if(view!==current)return;
    const list=$("order-list");list.replaceChildren();
    if(!orders.length)list.textContent=t.no_orders;
    for(const order of orders){
      const row=document.createElement("article");row.className="line";
      const title=document.createElement("strong");title.textContent="#"+(order.display_id||order.id);
      const amount=document.createElement("p");
      if(Number.isFinite(order.total)&&order.currency_code)amount.textContent=new Intl.NumberFormat(lang,{style:"currency",currency:order.currency_code.toUpperCase()}).format(order.total);
      row.append(title,amount);
      const label=t["status_"+order.status];
      if(label){
        const status=document.createElement("p");
        status.textContent=label;
        row.append(status);
      }
      list.append(row);
    }
    form.reset();form.hidden=true;$("orders").hidden=false;
  }catch{if(view===current){api.logout();$("status").textContent=t.retry}}
  finally{if(view===current)busy=false}
});
function clearAccount(){
  view++;
  busy=false;
  api?.logout();
  $("order-list").replaceChildren();
  $("orders").hidden=true;
  $("login").reset();
  $("login").hidden=!api;
  if(api)$("status").textContent="";
}
$("logout").addEventListener("click",clearAccount);
window.addEventListener("pagehide",clearAccount);
