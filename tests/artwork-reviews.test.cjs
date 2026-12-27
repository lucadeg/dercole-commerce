const {test}=require('node:test');
const assert=require('node:assert/strict');
const {eligibleArtworks,reviewPayload}=require('../medusa-backend/.medusa/server/src/lib/artwork-reviews.js');
test('review eligibility requires completed order and exact historic SKU',()=>{
 const items=[{variant_sku:'DE-Q-1690'},{variant_sku:'DE-Q-1690'},{variant_sku:'OTHER'}];
 assert.deepEqual(eligibleArtworks({status:'completed',items}),[{artwork:'q1',sku:'DE-Q-1690'}]);
 for(const order of [undefined,{status:'pending',items},{status:'canceled',items},{status:'completed',is_draft_order:true,items}])assert.deepEqual(eligibleArtworks(order),[]);
});
test('review payload requires explicit authorization and rating',()=>{
 const review={author:' Test ',text:' Text ',rating:5,lang:'en'};
 assert.deepEqual(reviewPayload({review,confirmed:true}),{author:'Test',text:'Text',rating:5,lang:'en'});
 for(const payload of [{review},{review,confirmed:false},{confirmed:true,review:{...review,rating:0}},{confirmed:true,review:{...review,text:' '.repeat(5)}}])assert.throws(()=>reviewPayload(payload));
});
