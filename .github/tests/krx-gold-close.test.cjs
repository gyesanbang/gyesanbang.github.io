const {test} = require('node:test');
const assert = require('node:assert/strict');
const make = (...item) => ({response:{header:{resultCode:'00'},body:{items:{item}}}});
const row = (basDt, clpr, itmsNm = '금 99.99_1kg') => ({basDt,clpr,itmsNm});
test('selects only the newest valid KRX 1kg close and outputs public fields', async () => {
  const {selectClose}=await import('../scripts/update-krx-gold.mjs');
  const q=selectClose(make(row('20261217','160000'),row('20261218','159000','미니금 99.99_100g'),row('20261219','200000'),row('20261216','159000','금 99.99')), '2026-12-18','2026-12-04');
  assert.equal(q.tradeDate,'2026-12-17');
  assert.equal(q.krwPerGram,160000);
  assert.equal(q.krwPerGram*3.75,600000);
  assert.deepEqual(Object.keys(q).sort(),['instrument','krwPerGram','license','source','sourceUrl','tradeDate','version']);
});
test('refuses missing, invalid, or conflicting prices instead of replacing the last verified close',async()=>{
  const {selectClose}=await import('../scripts/update-krx-gold.mjs');
  for(const d of [{},make(row('20261217','0')),make(row('20261217','12.5')),make(row('20261217','160000'),row('20261217','159000')),make(row('20261201','160000'))]) {
    assert.throws(()=>selectClose(d,'2026-12-18','2026-12-04'));
  }
});
