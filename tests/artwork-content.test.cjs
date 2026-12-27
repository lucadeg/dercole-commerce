const {test}=require('node:test');
const assert=require('node:assert/strict');
const {normalize}=require('../medusa-backend/.medusa/server/src/lib/artwork-content.js');
const {matchFeed,feeds}=require('../medusa-backend/.medusa/server/src/lib/social-feed.js');
const video='https://youtu.be/FixtureCode';
test('allow only recognised video hosts and strip tracking',()=>{
 assert.equal(normalize({youtube:video+'?si=ignored',reviews:[]}).youtube,video);
 for(const youtube of ['javascript:alert(1)','https://example.net/embed/FixtureCode',video+'/other'])assert.throws(()=>normalize({youtube,reviews:[]}));
 assert.throws(()=>normalize({reviews:[{author:'Test',text:'Quote',rating:6,lang:'it'}]}));
});
test('automatic discovery requires one SKU and one clip per platform',()=>{
 const hit={caption:'#DEQ1690',url:video};
 assert.equal(matchFeed('youtube',[hit]).get('q1'),video);
 assert.equal(matchFeed('youtube',[{...hit,caption:'DE-Q-1690 DE-M-1750'}]).size,0);
 assert.equal(matchFeed('youtube',[hit,{...hit,url:'https://youtu.be/OtherClip01'}]).size,0);
 assert.equal(matchFeed('youtube',[{...hit,caption:'untagged'}]).size,0);
});
test('feeds disabled by default, mocked social responses are mapped to SKUs',async()=>{
 assert.deepEqual(feeds({}),{});
 const active=feeds({YOUTUBE_UPLOADS_PLAYLIST:'test',YOUTUBE_ACCESS_TOKEN:'fixture',TIKTOK_ACCESS_TOKEN:'fixture',INSTAGRAM_ACCESS_TOKEN:'fixture',INSTAGRAM_API_VERSION:'v22.0'});
 for(const key of Object.keys(active)){
  const items=await active[key](async(url,init)=>{
   assert.equal(init.redirect,'error');
   const caption='DE-Q-1690';
   return Response.json({
     youtube:{items:[{status:{privacyStatus:'public'},snippet:{title:caption,description:'',resourceId:{videoId:'FixtureCode'}}}]},
     instagram:{data:[{caption,media_type:'VIDEO',media_product_type:'REELS',permalink:'https://www.instagram.com/reel/FixtureCode/'}]},
     tiktok:{data:{videos:[{video_description:caption,share_url:'https://www.tiktok.com/@fixture/video/1234567890123456789'}]}}
   }[key]);
  });
  assert.ok(matchFeed(key,items).get('q1'));
 }
});
