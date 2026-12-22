import { createMedusaClient, normalizeSelection, CommerceError } from "./medusa-store.mjs";
const $=id=>document.getElementById(id);
const query=new URLSearchParams(location.search);
const locales=window.DERCOLE_COMMERCE_LOCALES;
const language=Object.hasOwn(locales,query.get("lang"))?query.get("lang"):"it";
const t=locales[language];
document.documentElement.lang=language;
document.documentElement.dir=["ar","he","fa","ur"].includes(language)?"rtl":"ltr";
document.title="D’Ercole Antichità — "+t.checkout;
for(const element of document.querySelectorAll("[data-label]")) element.textContent=t[element.dataset.label];
const config=window.DERCOLE_COMMERCE_CONFIG;
let api,cart,storeKey,active=false,completed=false,orderAttempted=false;
const status=message=>{$("status").textContent=message};
const money=(value,currency)=>Number.isFinite(value)&&currency?new Intl.NumberFormat(language,{style:"currency",currency:currency.toUpperCase()}).format(value):"—";
function showError(){status(t.unavailable);$("retry").hidden=false}
function setBusy(value){
  active=value;
  for(const control of document.querySelectorAll("main button,main input,main select")) control.disabled=value;
}
async function run(action){
  if(active||completed)return;
  setBusy(true);$("retry").hidden=true;status("");
  try{await action()}catch{showError()}finally{setBusy(false)}
}
const hidePayment=()=>{$("payment-form").hidden=true;$("shipping-form").hidden=true};
function render(){
  const lines=$("cart-lines");lines.replaceChildren();
  if(!cart.items.length){lines.textContent=t.cart_empty;hidePayment();$("address-form").hidden=true}
  else $("address-form").hidden=false;
  for(const item of cart.items){
    const row=document.createElement("article");row.className="line";
    const text=document.createElement("div");
    const title=document.createElement("strong");title.textContent=item.product_title||item.title||item.variant_id;
    const price=document.createElement("p");price.textContent=money(item.total??item.subtotal,cart.currency_code);
    text.append(title,price);
    const remove=document.createElement("button");remove.type="button";remove.textContent=t.remove;
    remove.setAttribute("aria-label",t.remove+" "+title.textContent);
    remove.addEventListener("click",()=>run(async()=>{
      if(orderAttempted)throw new CommerceError("order_confirmation_pending");
      cart=await api.removeLine(cart.id,item.id);hidePayment();render();
    }));
    row.append(text,remove);lines.append(row);
  }
  $("cart-total").textContent=t.total+": "+money(cart.total,cart.currency_code);
}
async function init(){
  api=createMedusaClient(config);
  storeKey="dercole_medusa_"+api.configuration.baseUrl+"_"+api.configuration.regionId;
  const region=await api.region();
  if(!region?.countries?.length)throw new CommerceError("invalid_region");
  const selected=normalizeSelection((query.get("items")||"").split(",").filter(Boolean));
  if(selected.some(artwork=>!api.configuration.variants[artwork]))throw new CommerceError("unmapped_artwork");
  if(sessionStorage.getItem(storeKey+"_pending")) { orderAttempted=true; throw new CommerceError("order_confirmation_pending"); }
  const cached=sessionStorage.getItem(storeKey);
  if(cached){
    try{cart=await api.retrieveCart(cached)}
    catch(error){if(error.status!==404)throw error;sessionStorage.removeItem(storeKey)}
  }
  if(!cart){if(!selected.length)throw new CommerceError("empty_selection");cart=await api.createCart();sessionStorage.setItem(storeKey,cart.id)}
  for(const artwork of selected)cart=await api.addArtwork(cart.id,artwork);
  const countries=$("address-form").elements.country_code;
  countries.replaceChildren();
  const names=new Intl.DisplayNames([language],{type:"region"});
  for(const country of region.countries){
    if(!country.iso_2)continue;
    const opt=document.createElement("option");opt.value=country.iso_2.toLowerCase();opt.textContent=names.of(country.iso_2.toUpperCase())||country.display_name||country.iso_2;countries.append(opt);
  }
  if(!countries.options.length)throw new CommerceError("invalid_region");
  // Preserve the cart identifier, not personal data. Remove the import from the URL.
  history.replaceState(null,"",location.pathname+"?lang="+encodeURIComponent(language));
  $("checkout-content").hidden=false;
  render();
}
$("address-form").addEventListener("input",hidePayment);
$("address-form").addEventListener("submit",event=>{
  event.preventDefault();
  const fields=Object.fromEntries(new FormData(event.currentTarget));
  run(async()=>{
    if(orderAttempted)throw new CommerceError("order_confirmation_pending");
    hidePayment();
    const {email,...address}=fields;
    cart=await api.updateAddress(cart.id,email,address);
    const options=await api.shippingOptions(cart.id);
    if(!options.length)throw new CommerceError("shipping_unavailable");
    const select=$("shipping-options");select.replaceChildren();
    for(const option of options){
      const opt=document.createElement("option");opt.value=option.id;opt.textContent=option.name+" — "+money(option.amount,cart.currency_code);select.append(opt);
    }
    $("shipping-form").hidden=false;render();
  });
});
$("shipping-options").addEventListener("change",()=>{$("payment-form").hidden=true});
$("shipping-form").addEventListener("submit",event=>{
  event.preventDefault();
  run(async()=>{
    if(orderAttempted)throw new CommerceError("order_confirmation_pending");
    cart=await api.chooseShipping(cart.id,$("shipping-options").value);
    cart=await api.prepareManualPayment(cart.id);
    $("payment-form").reset();
    $("payment-form").hidden=false;
    render();
  });
});
$("payment-form").addEventListener("submit",event=>{
  event.preventDefault();
  run(async()=>{
    // Only the explicit manual payment option is supported. A failed or ambiguous
    // completion is never retried automatically and never shown as an order.
    if(orderAttempted)throw new CommerceError("order_confirmation_pending");
    orderAttempted=true;
    sessionStorage.setItem(storeKey+"_pending",cart.id);
    const order=await api.completeManualOrder(cart.id);
    completed=true;sessionStorage.removeItem(storeKey);sessionStorage.removeItem(storeKey+"_pending");
    $("checkout-content").hidden=true;$("order").hidden=false;
    $("order").textContent=t.order_received+" — "+(order.display_id||order.id);
  });
});
$("retry").addEventListener("click",()=>{
  if(orderAttempted){status(t.unavailable);return}
  location.reload();
});
run(init);
