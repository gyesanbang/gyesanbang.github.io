const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const file=p=>fs.readFileSync(p,'utf8');
test('mobile home exposes real navigation and the same search form before long cards',()=>{
 const h=file('index.html');
 assert.ok(h.indexOf('id="topnav"')<h.indexOf('id="tool-search-form"'));
 assert.ok(h.indexOf('id="tool-search-form"')<h.indexOf('id="pay-feature"'));
 assert.equal((h.match(/id="tool-search-form"/g)||[]).length,1);
 assert.match(h,/href="wage-calculator\/#wage-start">급여 검산/);
 assert.match(h,/href="loan-repayment\/#loan-start">대출·할부/);
 assert.match(h,/method="dialog" role="search"/);
});
test('receipt shows actual qualifiers, and invalid wage inputs hide the receipt context',()=>{
 const h=file('wage-calculator/index.html'),app=file('app.js');
 assert.match(h,/예상 월급 2,156,880원/);
 assert.match(h,/세전 · 주휴 포함/);
 assert.match(app,/receiptContext\.hidden=true/);
 assert.match(app,/jh\?'주휴 포함':'주휴 미포함'/);
 for(const p of ['wage-calculator','card-installment','shopping-budget'])assert.match(file(p+'/index.html'),/이 금액이 나온 이유/);
});
