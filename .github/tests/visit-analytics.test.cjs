const test=require('node:test'), assert=require('node:assert/strict');
const {pageInfo,mayCollect}=require('../../visit-analytics.js');
const u='https://gyesanbang.com';
test('only canonical paths are sent, excluding URL query, anchors, origin mismatch and legal pages',()=>{
 for (const suffix of ['/?value=88399#yen','/index.html?payload=abc#raw']) {
  assert.deepEqual(pageInfo(u+'/usd-cash-rate/',u+'/usd-cash-rate'+suffix),{page_location:u+'/usd-cash-rate/',page_title:'usd-cash-rate',page_referrer:''});
 }
 assert.equal(pageInfo(u+'/privacy/',u+'/privacy/'),null);
 assert.equal(pageInfo(u+'/',u+'/not-found/'),null);
 assert.equal(pageInfo(u+'/', 'https://unrelated.test/'),null);
 assert.equal(pageInfo(u+'/?query=private',u+'/'),null);
});
test('measurement disabled without owner stream or prior choice, and honors browser privacy signals',()=>{
 assert.equal(mayCollect('','yes',false,''),false);
 assert.equal(mayCollect('G-ABCDEF0123','',false,''),false);
 assert.equal(mayCollect('G-ABCDEF0123','no',false,''),false);
 assert.equal(mayCollect('G-ABCDEF0123','yes',true,''),false);
 assert.equal(mayCollect('G-ABCDEF0123','yes',false,'1'),false);
 assert.equal(mayCollect('G-ABCDEF0123','yes',false,''),true);
});
