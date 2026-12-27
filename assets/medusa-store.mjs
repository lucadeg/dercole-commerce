const ID = /^[A-Za-z0-9_-]+$/;
const ARTWORKS = new Set(["q1","q2","m1","m2","s1","s2","o1","o2"]);
const MANUAL_PROVIDER = "pp_system_default";
const STRIPE_PROVIDER = "pp_stripe_stripe";
const id = value => {
  if (typeof value !== "string" || !ID.test(value)) throw new TypeError("Invalid resource ID");
  return encodeURIComponent(value);
};
function positiveQuantity(value) {
  if (!Number.isSafeInteger(value) || value !== 1) throw new RangeError("Unique artwork quantity must be one");
  return value;
}
export class CommerceError extends Error {
  constructor(code, status = 0) { super(code); this.name = "CommerceError"; this.code = code; this.status = status; }
}
export function normalizeSelection(values) {
  if (!Array.isArray(values) || values.length > 8 || values.some(value => !ARTWORKS.has(value))) throw new CommerceError("invalid_selection");
  return [...new Set(values)];
}
export function validateConfig(config) {
  if (config?.provider !== "medusa") throw new CommerceError("disabled");
  const m = config.medusa;
  if (!m?.baseUrl || typeof m.publishableKey !== "string" || !m.publishableKey.startsWith("pk_") || typeof m.regionId !== "string" || !m.regionId.startsWith("reg_")) throw new CommerceError("not_configured");
  let url;
  try { url = new URL(m.baseUrl); } catch { throw new CommerceError("not_configured"); }
  if (url.protocol !== "https:" && !(url.protocol === "http:" && ["localhost","127.0.0.1"].includes(url.hostname))) throw new CommerceError("insecure_backend");
  if (url.username || url.password || url.search || url.hash || url.pathname !== "/") throw new CommerceError("invalid_backend");
  if (!ID.test(m.regionId) || (m.salesChannelId && !/^sc_[A-Za-z0-9_-]+$/.test(m.salesChannelId))) throw new CommerceError("not_configured");
  if (!m.variants || typeof m.variants !== "object" || Object.keys(m.variants).some(key => !ARTWORKS.has(key))) throw new CommerceError("not_configured");
  const variants = Object.values(m.variants);
  if (!variants.length || variants.some(value => typeof value !== "string" || !/^variant_[A-Za-z0-9_-]+$/.test(value)) || new Set(variants).size !== variants.length) throw new CommerceError("invalid_variants");
  const stripeKey = m.stripeTestPublishableKey || "";
  if (stripeKey && (typeof stripeKey !== "string" || !/^pk_test_[A-Za-z0-9_]+$/.test(stripeKey))) throw new CommerceError("stripe_test_key_required");
  if (stripeKey && m.manualPayments === true) throw new CommerceError("ambiguous_payment_mode");
  return { ...m, baseUrl:url.origin, variants:{...m.variants}, stripeTestPublishableKey:stripeKey, manualPayments:m.manualPayments === true };
}
export function createMedusaClient(config, fetcher = globalThis.fetch) {
  const m = validateConfig(config);
  let token = "";
  let session = 0;
  async function request(path, {method = "GET", body, authenticated = false} = {}) {
    if (authenticated && !token) throw new CommerceError("authentication_required", 401);
    const headers = {"Accept":"application/json","x-publishable-api-key":m.publishableKey};
    if (body !== undefined) headers["Content-Type"] = "application/json";
    if (token) headers.Authorization = "Bearer " + token;
    const signal = AbortSignal.timeout(20000);
    let response, data;
    try {
      response = await fetcher(m.baseUrl + path, { method, headers, body:body === undefined ? undefined : JSON.stringify(body), signal, credentials:"omit", cache:"no-store", redirect:"error" });
      data = await response.json();
    } catch { throw new CommerceError("network_or_response"); }
    if (!response.ok) throw new CommerceError("request_failed", response.status);
    return data;
  }
  const cartFrom = result => {
    if (!result?.cart?.id || !Array.isArray(result.cart.items)) throw new CommerceError("invalid_cart");
    return result.cart;
  };
  const path = cartId => "/store/carts/" + id(cartId);
  const api = {
    configuration:m,
    async region(){ return (await request("/store/regions/" + id(m.regionId))).region; },
    async createCart(){
      const body = {region_id:m.regionId};
      if (m.salesChannelId) body.sales_channel_id = m.salesChannelId;
      return cartFrom(await request("/store/carts",{method:"POST",body}));
    },
    async retrieveCart(cartId){ return cartFrom(await request(path(cartId))); },
    async addArtwork(cartId, artworkId){
      const variant = m.variants[artworkId];
      if (!ARTWORKS.has(artworkId) || !variant) throw new CommerceError("unmapped_artwork");
      const cart = await api.retrieveCart(cartId);
      const existing = cart.items.find(item => item.variant_id === variant);
      if (existing) { positiveQuantity(existing.quantity); return cart; }
      return cartFrom(await request(path(cartId)+"/line-items",{method:"POST",body:{variant_id:variant,quantity:1}}));
    },
    async removeLine(cartId,lineId){
      await request(path(cartId)+"/line-items/"+id(lineId),{method:"DELETE"});
      return api.retrieveCart(cartId);
    },
    async updateLine(cartId,lineId,quantity){
      if (quantity === 0) return api.removeLine(cartId,lineId);
      return cartFrom(await request(path(cartId)+"/line-items/"+id(lineId),{method:"POST",body:{quantity:positiveQuantity(quantity)}}));
    },
    async updateAddress(cartId,email,address){
      if (typeof email !== "string" || !email.includes("@")) throw new CommerceError("invalid_email");
      const required = ["first_name","last_name","address_1","city","postal_code","country_code"];
      if (!address || required.some(key => typeof address[key] !== "string" || !address[key].trim()) || !/^[a-z]{2}$/.test(address.country_code)) throw new CommerceError("invalid_address");
      const clean = Object.fromEntries([...required,"province","phone","address_2"].filter(key=>typeof address[key]==="string" && address[key].trim()).map(key=>[key,address[key].trim()]));
      return cartFrom(await request(path(cartId),{method:"POST",body:{email:email.trim(),shipping_address:clean,billing_address:clean}}));
    },
    async shippingOptions(cartId){
      const result = await request("/store/shipping-options?cart_id="+id(cartId));
      if (!Array.isArray(result.shipping_options)) throw new CommerceError("invalid_shipping_options");
      const options = await Promise.all(result.shipping_options.map(async option=>{
        if (option.price_type !== "calculated") return option;
        const calculated = await request("/store/shipping-options/"+id(option.id)+"/calculate",{method:"POST",body:{cart_id:cartId}});
        return calculated.shipping_option;
      }));
      return options.filter(option=>option?.id && Number.isFinite(option.amount));
    },
    async chooseShipping(cartId,optionId){
      const options = await api.shippingOptions(cartId);
      if (!options.some(option=>option.id===optionId)) throw new CommerceError("invalid_shipping_option");
      return cartFrom(await request(path(cartId)+"/shipping-methods",{method:"POST",body:{option_id:optionId}}));
    },
    async paymentProviders(){ return (await request("/store/payment-providers?region_id="+id(m.regionId))).payment_providers || []; },
    async prepareManualPayment(cartId){
      if (!m.manualPayments || !(await api.paymentProviders()).some(item=>item.id===MANUAL_PROVIDER)) throw new CommerceError("manual_unavailable");
      const cart = await api.retrieveCart(cartId);
      if (!cart.items.length || !cart.shipping_methods?.length || !cart.email || !cart.shipping_address?.country_code) throw new CommerceError("checkout_incomplete");
      if (cart.items.some(item=>item.quantity!==1 || !Object.values(m.variants).includes(item.variant_id))) throw new CommerceError("invalid_cart");
      const collection = cart.payment_collection || (await request("/store/payment-collections",{method:"POST",body:{cart_id:cartId}})).payment_collection;
      if (!collection?.id) throw new CommerceError("invalid_payment_collection");
      const result = await request("/store/payment-collections/"+id(collection.id)+"/payment-sessions",{method:"POST",body:{provider_id:MANUAL_PROVIDER}});
      if (!result.payment_collection?.id) throw new CommerceError("invalid_payment_collection");
      return api.retrieveCart(cartId);
    },
    async prepareStripePayment(cartId){
      if (!m.stripeTestPublishableKey || !(await api.paymentProviders()).some(item=>item.id===STRIPE_PROVIDER)) throw new CommerceError("stripe_unavailable");
      const cart = await api.retrieveCart(cartId);
      if (!cart.items.length || !cart.shipping_methods?.length || !cart.email || !cart.shipping_address?.country_code) throw new CommerceError("checkout_incomplete");
      if (cart.items.some(item=>item.quantity!==1 || !Object.values(m.variants).includes(item.variant_id))) throw new CommerceError("invalid_cart");
      const collection = cart.payment_collection || (await request("/store/payment-collections",{method:"POST",body:{cart_id:cartId}})).payment_collection;
      if (!collection?.id) throw new CommerceError("invalid_payment_collection");
      const result = await request("/store/payment-collections/"+id(collection.id)+"/payment-sessions",{method:"POST",body:{provider_id:STRIPE_PROVIDER}});
      const session=result.payment_collection?.payment_sessions?.find(s=>s.provider_id===STRIPE_PROVIDER && ["pending","requires_more"].includes(s.status));
      const secret=session?.data?.client_secret;
      if (typeof secret!=="string" || !/^pi_[A-Za-z0-9]+_secret_[A-Za-z0-9]+$/.test(secret)) throw new CommerceError("invalid_payment_session");
      return {clientSecret:secret,cart:await api.retrieveCart(cartId)};
    },
    async completeStripeOrder(cartId){
      if (!m.stripeTestPublishableKey) throw new CommerceError("stripe_unavailable");
      const result = await request(path(cartId)+"/complete",{method:"POST"});
      if (result.type !== "order" || !result.order?.id) throw new CommerceError("order_not_confirmed");
      return result.order;
    },
    async completeManualOrder(cartId){
      if (!m.manualPayments) throw new CommerceError("manual_unavailable");
      const result = await request(path(cartId)+"/complete",{method:"POST"});
      if (result.type !== "order" || !result.order?.id) throw new CommerceError("order_not_confirmed");
      return result.order;
    },
    async login(email,password){
      token = "";
      const attempt = ++session;
      if (!email || !password) throw new CommerceError("authentication_required");
      const result = await request("/auth/customer/emailpass",{method:"POST",body:{email,password}});
      if (typeof result.token !== "string" || !result.token) throw new CommerceError("authentication_failed");
      if (attempt !== session) throw new CommerceError("authentication_required");
      token = result.token;
    },
    logout(){ session++; token = ""; },
    async reviewChoices(orderId){
      return request("/store/artwork-reviews?order_id="+id(orderId),{authenticated:true});
    },
    async submitReview(orderId,artwork,review){
      normalizeSelection([artwork]);
      return request("/store/artwork-reviews",{method:"POST",authenticated:true,body:{order_id:orderId,artwork,review,confirmed:true}});
    },
    async listCustomerOrders(){
      const active = session, orders = [], seen = new Set();
      let count;
      do {
        const path = orders.length ? "/store/orders?offset="+orders.length : "/store/orders";
        const page = await request(path,{authenticated:true});
        if(active !== session) throw new CommerceError("authentication_required");
        if(!Array.isArray(page.orders)) throw new CommerceError("invalid_order_history");
        if(count === undefined) count = page.count ?? page.orders.length;
        if(!Number.isSafeInteger(count) || count < 0 || count > 10000 ||
           (page.count !== undefined && count !== page.count) ||
           (page.offset !== undefined && page.offset !== orders.length) ||
           (!page.orders.length && count > orders.length)) throw new CommerceError("invalid_order_history");
        for(const order of page.orders){
          if(!order?.id || seen.has(order.id) || orders.length >= count) throw new CommerceError("invalid_order_history");
          seen.add(order.id);
          orders.push(order);
        }
      } while(orders.length < count);
      return orders;
    }
  };
  return api;
}
export function checkoutUrl(selection, language="it", base="./checkout.html"){
  const chosen=normalizeSelection(selection);
  const target=new URL(base,globalThis.location?.href || "https://example.invalid/");
  if (target.protocol !== "https:" && !(target.protocol==="http:" && ["localhost","127.0.0.1"].includes(target.hostname))) throw new CommerceError("insecure_checkout");
  if (target.username || target.password) throw new CommerceError("insecure_checkout");
  target.searchParams.set("items",chosen.join(","));
  target.searchParams.set("lang",language);
  return target.href;
}
