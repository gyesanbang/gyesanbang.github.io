const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const file=p=>fs.readFileSync(p,'utf8');
const app=file('app.js'),part=(a,b)=>app.slice(app.indexOf(a),app.indexOf(b));
test('forms cannot send calculator input before JS is ready, even on native submit',()=>{
 for(const path of ['card-installment','shopping-budget']){
  const html=file(path+'/index.html'),js=file(path+'/calculator.js');
  assert.match(html,/<form [^>]*method="dialog"/);
  assert.match(html,/<button type="submit" disabled>/);
  assert.ok(js.indexOf('.disabled = false;')>js.indexOf("form.addEventListener('submit'"));
 }
 assert.match(file('index.html'),/<form hidden id="tool-search-form" method="dialog"/);
});
test('weekly rest uses the comparable employee schedule, not the users schedule',()=>{
 const get=vm.runInNewContext(part('function basicWorkHoursIssue(', 'function calc(){')+part('function weeklyRestResult(', 'function calcH(){')+';weeklyRestResult');
 assert.equal(get(10320,5,6,true,true,5).pay,61920);
 assert.equal(get(10320,5,6,true,true,6).pay,51600);
 for(const path of ['wage-calculator','weekly-holiday-pay'])assert.match(file(path+'/index.html'),/같은 업무의 통상근로자 주 근무일수/);
});
test('benefits keep annual example limits and the unemployment base visible and correct',()=>{
 const unemployment=file('unemployment-benefit/index.html');
 assert.match(unemployment,/통상임금이 높으면 통상임금이 기준/);
 assert.match(unemployment,/for="f_avg">1일 기초임금일액/);
 const estimate=vm.runInNewContext(part('function uiLimits(', 'function overtimeRule(')+';jobBenefitRule',{f:x=>String(Math.round(x)),usableNumber:(x,min,max)=>Number.isFinite(x)&&x>=min&&x<=max});
 assert.equal(estimate({avg:120000,age:0,ins:0,uy:2026,uh:8}).rows.find(([label])=>label==='1일 구직급여')[1],'68100');
 assert.match(app,/'flo','본인에게 적용될 하한 \(30일 기준\)',2156880/);
 assert.match(file('maternity-leave-pay/index.html'),/2026년 주 40시간 예시/);
});
test('advertising component excluded on file tools and legal pages without altering homepage verification',()=>{
 for(const path of ['scan-converter','image-converter','pdf-converter','about','privacy','contact','terms','labor-contract']){
  assert.doesNotMatch(file(path+'/index.html'),/pagead2\.googlesyndication\.com/);
 }
 assert.match(file('index.html'),/pagead2\.googlesyndication\.com/);
 assert.match(file('privacy/index.html'),/웹 비콘, IP 주소나 기타 식별자/);
});
test('canonical sitemap has no unverified modification dates, without losing submitted URLs',()=>{
 const xml=file('sitemap.xml'),urls=[...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map(m=>m[1]);
 assert.equal(urls.length,42);
 assert.equal(new Set(urls).size,42);
 assert.equal(urls.filter(u=>!new URL(u).pathname.startsWith('/money/')).length,37);
 for(const p of ['','2027-01/','pay-stub/','first-payday/','installment-cost/'])assert.ok(urls.includes('https://gyesanbang.com/money/'+p));
 assert.doesNotMatch(xml,/<lastmod>/);
 assert.match(file('usd-cash-rate/index.html'),/<h1>달러[^<]*엔화[^<]*<\/h1>/);
 assert.ok(urls.includes('https://gyesanbang.com/parental-leave-pay/'));
});
