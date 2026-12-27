import { createMedusaClient, normalizeSelection, CommerceError } from "./medusa-store.mjs";
const $=id=>document.getElementById(id);
const query=new URLSearchParams(location.search);
const locales=window.DERCOLE_COMMERCE_LOCALES;
const language=Object.hasOwn(locales,query.get("lang"))?query.get("lang"):"it";
const t=locales[language];
for(const link of document.querySelectorAll('header a[href="./"]')) link.href="./?lang="+encodeURIComponent(language);
document.documentElement.lang=language;
document.documentElement.dir=["ar","he","fa","ur"].includes(language)?"rtl":"ltr";
document.title="D’Ercole Antichità — "+t.checkout;
for(const element of document.querySelectorAll("[data-label]")) element.textContent=t[element.dataset.label];
const config=window.DERCOLE_COMMERCE_CONFIG;
let api,cart,storeKey,active=false,completed=false,orderAttempted=false;
let stripe,card,clientSecret;
async function loadStripe(){
  if(!window.Stripe){
    await new Promise((resolve,reject)=>{
      const script=document.createElement("script");
      script.src="https://js.stripe.com/v3/";
      script.async=true;
      const timer=setTimeout(()=>reject(new CommerceError("stripe_load_timeout")),15000);
      script.onload=()=>{clearTimeout(timer);resolve()};
      script.onerror=()=>{clearTimeout(timer);reject(new CommerceError("stripe_load_failed"))};
      document.head.append(script);
    });
  }
  if(typeof window.Stripe!=="function") throw new CommerceError("stripe_load_failed");
  return window.Stripe(api.configuration.stripeTestPublishableKey);
}
function clearStripe(){if(card){card.destroy();card=undefined}clientSecret=undefined; $("stripe-card").hidden=true;}

const status=message=>{$("status").textContent=message};
const money=(value,currency)=>Number.isFinite(value)&&currency?new Intl.NumberFormat(language,{style:"currency",currency:currency.toUpperCase()}).format(value):"—";
function showError(error){
  if(orderAttempted){
    status(t.order_pending);
    $("retry").hidden=true;
    return;
  }
  status(error?.code==="shipping_unavailable" ? t.shipping_unavailable :
    error?.code==="empty_selection" ? t.cart_empty : t.unavailable);
  $("retry").hidden=error?.code==="shipping_unavailable";
}
function setBusy(value){
  active=value;
  for(const control of document.querySelectorAll("main button,main input,main select")) control.disabled=value||orderAttempted;
}
async function run(action){
  if(active||completed)return;
  setBusy(true);$("retry").hidden=true;status("");
  try{await action()}catch(error){showError(error)}finally{setBusy(false)}
}
const hidePayment=()=>{clearStripe();$("payment-form").hidden=true;$("shipping-form").hidden=true};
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
  const requested=normalizeSelection((query.get("items")||"").split(",").filter(Boolean));
  if(requested.some(id=>config.soldOut?.includes(id))){status(t.sold_out);return}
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
  if(cart.items.some(line=>config.soldOut?.some(id=>api.configuration.variants[id] && api.configuration.variants[id]===line.variant_id))){
    status(t.sold_out);return;
  }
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
$("shipping-options").addEventListener("change",()=>{clearStripe();$("payment-form").hidden=true});
$("shipping-form").addEventListener("submit",event=>{
  event.preventDefault();
  run(async()=>{
    if(orderAttempted)throw new CommerceError("order_confirmation_pending");
    cart=await api.chooseShipping(cart.id,$("shipping-options").value);
    clearStripe();
    $("payment-form").reset();
    if(api.configuration.stripeTestPublishableKey){
      const prepared=await api.prepareStripePayment(cart.id);
      cart=prepared.cart;clientSecret=prepared.clientSecret;
      stripe ||= await loadStripe();
      const supported=["ar","bg","cs","da","de","el","en","es","et","fi","fr","he","hr","hu","id","it","ja","ko","lt","lv","ms","mt","nb","nl","pl","pt","ro","ru","sk","sl","sv","th","tr","vi","zh"];
      const localeCode=language==="no"?"nb":language;
      card=stripe.elements({locale:supported.includes(localeCode)?localeCode:"auto"}).create("card",{hidePostalCode:true});
      $("payment-description").textContent=t.stripe_test;
      $("payment-confirmation").textContent=t.stripe_test;
      $("payment-form").hidden=false;$("stripe-card").hidden=false;
      card.mount($("stripe-card"));
    }else{
      cart=await api.prepareManualPayment(cart.id);
      $("payment-description").textContent=t.manual;
      $("payment-confirmation").textContent=t.manual;
      $("payment-form").hidden=false;
    }
    render();
  });
});
$("payment-form").addEventListener("submit",event=>{
  event.preventDefault();
  run(async()=>{
    // A failed or ambiguous payment/completion is never retried automatically.
    if(orderAttempted)throw new CommerceError("order_confirmation_pending");
    orderAttempted=true;
    sessionStorage.setItem(storeKey+"_pending",cart.id);
    let order;
    if(api.configuration.stripeTestPublishableKey){
      if(!stripe||!card||!clientSecret)throw new CommerceError("invalid_payment_session");
      const result=await stripe.confirmCardPayment(clientSecret,{payment_method:{card}});
      if(result.error||!["requires_capture","succeeded"].includes(result.paymentIntent?.status)||result.paymentIntent?.livemode!==false)throw new CommerceError("stripe_confirmation_failed");
      order=await api.completeStripeOrder(cart.id);
    }else order=await api.completeManualOrder(cart.id);
    completed=true;sessionStorage.removeItem(storeKey);sessionStorage.removeItem(storeKey+"_pending");
    $("checkout-content").hidden=true;$("order").hidden=false;
    $("order").textContent=t.order_received+" — "+(order.display_id||order.id);
  });
});
$("retry").addEventListener("click",()=>{
  if(orderAttempted){status(t.order_pending);return}
  location.reload();
});
run(init);
