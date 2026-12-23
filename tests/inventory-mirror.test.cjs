const test=require("node:test");
const assert=require("node:assert/strict");
const {randomUUID}=require("node:crypto");
const {mirror}=require("../medusa-backend/.medusa/server/src/lib/inventory-mirror.js");
function fixture(){
 const v={sku:'qa',variantId:'gid://shopify/ProductVariant/1',itemId:'gid://shopify/InventoryItem/1'};
 const c={shop:'qa.myshopify.com',sourceLocation:'sloc_qa',locationId:'gid://shopify/Location/1',variants:[v]};
 const state={qty:0,held:0,reads:0,writes:0,status:'DRAFT'};
 const service={listInventoryItems:async()=>[{id:'i',sku:v.sku}],listInventoryLevels:async()=>[{location_id:'sloc_qa',stocked_quantity:1,reserved_quantity:state.held}]};
 const transport=async(url,init)=>{
   assert.equal(url,'https://qa.myshopify.com/admin/api/2026-10/graphql.json');
   assert.equal(init.redirect,'error');
   const {query,variables}=JSON.parse(init.body);
   if(query.startsWith('mutation')){
     state.writes++;
     assert.match(query,/@idempotent/);
     assert.ok(variables.key);
     const [q]=variables.input.quantities;
     assert.equal(q.changeFromQuantity,state.qty);
     if(!state.skip&&!state.reject)state.qty=q.quantity;
     return Response.json({data:{inventorySetQuantities:{userErrors:state.reject?[{}]:[],inventoryAdjustmentGroup:{createdAt:new Date().toISOString()}}}});
   }
   if(++state.reads===2&&state.race)state.qty=1;
   const quantities=['available','reserved','committed'].map(name=>({name,quantity:name==='available'?state.qty:name==='reserved'?state.reserved||0:0}));
   const level={location:{id:c.locationId},quantities};
   return Response.json({data:{productVariant:{id:v.variantId,sku:v.sku,inventoryPolicy:'DENY',product:{status:state.status},inventoryItem:{tracked:true,id:v.itemId,inventoryLevels:{nodes:[level]}}}}});
 };
 return {c,state,run:apply=>mirror(service,c,randomUUID(),apply,transport)};
}
test('preview never mutates',async()=>{const f=fixture();assert.equal((await f.run()).differences,1);assert.equal(f.state.writes,0)});
test('apply verifies stock, repeated run is a no-op, reservation removes availability',async()=>{
 const f=fixture();assert.equal((await f.run(true)).verified,true);assert.equal(f.state.qty,1);
 await f.run(true);assert.equal(f.state.writes,1);
 f.state.held=1;await f.run(true);assert.equal(f.state.qty,0);
});
for(const [name,changes] of Object.entries({active:{status:'ACTIVE'},reserved:{reserved:1},race:{race:true},oversold:{held:2}})){
 test('refuse '+name+' before mutation',async()=>{const f=fixture();Object.assign(f.state,changes);await assert.rejects(f.run(true));assert.equal(f.state.writes,0)});
}
for(const option of ['skip','reject'])test('unverified update fails without retry '+option,async()=>{const f=fixture();f.state[option]=true;await assert.rejects(f.run(true));assert.equal(f.state.writes,1)});
test('duplicate identities and unexpected hosts are refused',async()=>{
 const f=fixture();f.c.variants.push(f.c.variants[0]);await assert.rejects(f.run(true),/Duplicate/);
 f.c.variants.pop();f.c.shop='qa.myshopify.com.invalid';await assert.rejects(f.run(true),/merchant/);assert.equal(f.state.reads,0);
});
