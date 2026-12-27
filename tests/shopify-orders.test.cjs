const {test}=require('node:test');
const assert=require('node:assert/strict');
const {createHmac}=require('node:crypto');
const {authentic,merchant,webhookSnapshot,graphSnapshot,decide,digest,pullOrders}=require('../medusa-backend/.medusa/server/src/lib/shopify-orders.js');
const {shop,allowed}=merchant({SHOPIFY_ORDER_SHOP:'qa-fixture.myshopify.com'});
const fixture={admin_graphql_api_id:'gid://shopify/Order/123',updated_at:'2026-12-01T10:00:00Z',test:false,cancelled_at:null,financial_status:'paid',fulfillment_status:null,line_items:[{sku:'DE-Q-1690',quantity:1,current_quantity:1}],email:'fixture@example.invalid',shipping_address:{name:'Private'}};
const graph={id:fixture.admin_graphql_api_id,updatedAt:fixture.updated_at,cancelledAt:null,test:false,displayFinancialStatus:'PAID',displayFulfillmentStatus:'UNFULFILLED',lineItems:{pageInfo:{hasNextPage:false},nodes:[{sku:'DE-Q-1690',quantity:1,currentQuantity:1}]}};
test('HMAC validates exact raw body; changed bytes and missing config fail',()=>{
 const raw=Buffer.from(JSON.stringify(fixture)),secret='fixture-only-long-secret-for-test-1234';
 const signed=createHmac('sha256',secret).update(raw).digest('base64');
 assert.equal(authentic(raw,signed,secret),true);
 assert.equal(authentic(Buffer.concat([raw,Buffer.from(' ')]),signed,secret),false);
 assert.equal(authentic(raw,signed,''),false);
});
test('order projection discards personal fields, uses exact SKUs and normalizes sources',()=>{
 const snapshot=webhookSnapshot(fixture,allowed);
 assert.deepEqual(snapshot,graphSnapshot(graph,allowed));
 assert.ok(!JSON.stringify(snapshot).includes('fixture@example.invalid'));
 assert.deepEqual(webhookSnapshot({...fixture,line_items:[...fixture.line_items,{sku:'other',quantity:1,current_quantity:1}]},allowed).lines,snapshot.lines);
 assert.throws(()=>webhookSnapshot({...fixture,line_items:[{sku:'DE-Q-1690',quantity:1,current_quantity:2}]},allowed));
 assert.throws(()=>graphSnapshot({...graph,lineItems:{...graph.lineItems,pageInfo:{hasNextPage:true}}},allowed));
});
test('stale, duplicate and conflicting snapshots cannot replace the last known state',()=>{
 const snapshot=webhookSnapshot(fixture,allowed),old={source_updated_at:snapshot.updatedAt,digest:digest(snapshot)};
 assert.equal(decide(old,snapshot),'duplicate');
 assert.equal(decide(old,{...snapshot,cancelled:true}),'conflict');
 assert.equal(decide(old,{...snapshot,updatedAt:'2026-11-30T00:00:00Z'}),'stale');
 assert.equal(decide(old,{...snapshot,updatedAt:'2026-12-02T00:00:00Z'}),'replace');
});
test('read-only GraphQL backfill paginates without leaking credentials or personal data',async()=>{
 const saved=[];let calls=0;
 const result=await pullOrders(shop,'fixture-token',allowed,fixture.updated_at,async item=>saved.push(item),async(url,init)=>{
  assert.equal(new URL(url).hostname,shop);assert.equal(init.redirect,'error');
  const body=JSON.parse(init.body);
  assert.match(body.query,/query RecentOrders/);assert.doesNotMatch(body.query,/customer|email|address|mutation/i);
  assert.equal(body.variables.cursor,calls?'cursor1':null);
  return Response.json({data:{orders:{nodes:[graph],pageInfo:{hasNextPage:calls++===0,endCursor:'cursor1'}}}});
 });
 assert.deepEqual(result,{checked:2,complete:true});assert.equal(saved.length,2);
});
test('unknown merchant and repeated pagination cursor fail closed',async()=>{
 assert.throws(()=>merchant({SHOPIFY_ORDER_SHOP:'example.invalid'}));
 await assert.rejects(pullOrders(shop,'fixture-token',allowed,fixture.updated_at,async()=>{},async()=>Response.json({data:{orders:{nodes:[],pageInfo:{hasNextPage:true,endCursor:'same'}}}})),/cursor/);
});
test('overlap audit distinguishes canceled and test orders, and reports unique-quantity anomalies',()=>{
 const {activeMedusaSkus,auditFlags}=require('../medusa-backend/.medusa/server/src/lib/shopify-orders.js');
 const order=(status,is_draft_order=false)=>({id:'order_fixture',status,is_draft_order,items:[{variant_sku:'DE-Q-1690'}]});
 assert.equal(activeMedusaSkus([order('canceled'),order('draft'),order('pending',true)],allowed).size,0);
 const active=activeMedusaSkus([order('completed')],allowed);
 const snapshot=webhookSnapshot(fixture,allowed);
 assert.deepEqual(auditFlags(snapshot,active).map(v=>v.code),['archived_sku','possible_cross_channel_overlap']);
 for(const patch of [{test:true},{cancelled:true}])assert.deepEqual(auditFlags({...snapshot,...patch},active).map(v=>v.code),['archived_sku']);
 assert.ok(auditFlags({...snapshot,lines:[{sku:'DE-Q-1690',quantity:2,current:2}]},active).some(v=>v.code==='multiple_quantity'));
});
