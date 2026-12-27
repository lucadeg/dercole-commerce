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
function reviewForm(host,order,choice,current){
  const form=document.createElement("form");
  const heading=document.createElement("strong");heading.textContent=t.review_text+" · "+choice.sku;
  form.append(heading);
  const field=(tag,label,name)=>{
    const wrapper=document.createElement("label"),input=document.createElement(tag);
    wrapper.textContent=label;input.name=name;input.required=true;
    wrapper.append(input);form.append(wrapper);return input;
  };
  const author=field("input",t.review_name,"author");author.maxLength=60;
  const rating=field("select",t.review_rating,"rating");
  for(let n=5;n>=1;n--){const option=document.createElement("option");option.value=n;option.textContent=n+"/5";rating.append(option)}
  const quote=field("textarea",t.review_text,"text");quote.maxLength=1000;quote.rows=4;
  const consent=field("input",t.review_consent,"confirmed");consent.type="checkbox";consent.parentElement.className="confirm";
  const send=document.createElement("button");send.type="submit";send.textContent=t.review_send;
  const status=document.createElement("p");status.setAttribute("role","status");form.append(send,status);
  form.onsubmit=async e=>{
    e.preventDefault();if(send.disabled||!consent.checked||view!==current)return;
    send.disabled=true;status.textContent="";
    try{
      await api.submitReview(order.id,choice.artwork,{author:author.value,text:quote.value,lang,rating:Number(rating.value)});
      if(view!==current)return;
      const notice=document.createElement("p");notice.setAttribute("role","status");notice.textContent=t.review_received;
      form.replaceWith(notice);
    }catch{if(view===current){status.textContent=t.retry;send.disabled=false}}
  };
  host.append(form);
}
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
      if(order.status==="completed"){
        const reviewHost=document.createElement("div");list.append(reviewHost);
        const load=document.createElement("button");load.type="button";load.textContent=t.review_text;reviewHost.append(load);
        load.onclick=async()=>{
          load.disabled=true;
          try{
            const {choices}=await api.reviewChoices(order.id);
            if(view!==current)return;
            reviewHost.replaceChildren();
            for(const choice of choices)reviewForm(reviewHost,order,choice,current);
          }catch{if(view===current){load.disabled=false;$("status").textContent=t.retry}}
        };
      }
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
