const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const file=p=>fs.readFileSync(p,'utf8');
test('home exposes actual category and calculator navigation before featured and latest content',()=>{
 const h=file('index.html');
 const nav=h.match(/<nav class="menu"[^>]*>([\s\S]*?)<\/nav>/);
 assert.ok(nav);
 for(const route of ['topics/pay','topics/leave','topics/loan','topics/save','calculators']){
  assert.ok(nav[1].includes('href="/'+route+'/"'),route);
  assert.ok(fs.existsSync(route+'/index.html'),route);
 }
 const feature=h.indexOf('<section class="wrap lead">'),latest=h.indexOf('<section class="latest">'),tools=h.indexOf('<section class="tools">');
 assert.ok(feature>=0&&latest>feature&&tools>latest);
 assert.ok(nav.index<feature);
 const grid=h.slice(tools);
 assert.match(grid,/href="\/calculators\/">전체 19개/);
 for(const route of ['net-salary','severance-pay','unemployment-benefit','weekly-holiday-pay','loan-repayment','rent-conversion'])assert.ok(grid.includes('href="/'+route+'/"'),route);
 assert.doesNotMatch(h,/id="tool-search-form"|src="[^"]*app\.js/);
});
test('receipt shows actual qualifiers, and invalid wage inputs hide the receipt context',()=>{
 const h=file('wage-calculator/index.html'),app=file('assets/legacy-calculators.js');
 assert.match(h,/예상 월급 2,236,300원/);
 assert.match(h,/세전 · 주휴 포함/);
 assert.match(h,/209시간 \(공식 월 환산 기준\)/);
 assert.match(h,/적용 시급<\/dt><dd>10,700원/);
 assert.match(h,/src="\/assets\/legacy-calculators\.js"/);
 assert.match(app,/receiptContext\.hidden=true/);
 assert.match(app,/jh\?'주휴 포함':'주휴 미포함'/);
 for(const p of ['wage-calculator','card-installment'])assert.match(file(p+'/index.html'),/이 금액이 나온 이유/);
});
