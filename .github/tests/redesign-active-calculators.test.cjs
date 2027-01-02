const {test}=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'../..');
const common=path.join(root,'assets/gsb.js');
const read=p=>fs.readFileSync(path.join(root,p),'utf8');
const legacy=read('assets/legacy-calculators.js');
function ctx(){const c={console,document:{addEventListener(){},querySelectorAll(){return[]},querySelector(){return null}}}; c.window=c; vm.createContext(c); vm.runInContext(read('assets/rates.js'),c);return c}
function gsb(){const c=ctx();vm.runInContext(fs.readFileSync(common,'utf8'),c);vm.runInContext(read('assets/tax-table.js'),c);vm.runInContext(read('assets/new-calculators.js'),c);return c}
const excerpt=(a,b)=>legacy.slice(legacy.indexOf(a),legacy.indexOf(b,legacy.indexOf(a)));
const f=n=>Math.round(n).toLocaleString('ko-KR')+'원';
test('Net-salary displayed comparison equals actual calculator 8 rows',()=>{
 const c=gsb(),page=read('net-salary/index.html');
 for(let annual=30e6;annual<=100e6;annual+=10e6){
  const v=c.GSB_NET_SALARY(annual),label=annual===100e6?'1억 원':(annual/10000).toLocaleString('ko-KR')+'만 원';
  assert.ok(page.includes('<th scope="row">'+label+'</th><td>'+f(v.net)+'</td><td>'+f(v.deductions)+'</td>'));
  assert.equal(v.gross,v.net+v.deductions);
 }
 assert.equal(c.GSB_NET_SALARY(40e6).net,2923983);
});
test('rent example 5.25 with 10m, freelancer 2.2% or 3.3%',()=>{
 const c=gsb(),page=read('rent-conversion/index.html');
 assert.ok(page.includes('value="5.25"'));assert.ok(page.includes('43,750원'));assert.equal(c.GSB.calc.rentChange(1e7,5.25),43750);
 assert.equal(c.GSB.calc.freelancer(5e5).net,489000);
 assert.equal(c.GSB.calc.freelancer(1e6).net,978000);
 assert.equal(c.GSB.calc.freelancer(3e6).net,2934000);
 assert.equal(c.GSB.calc.freelancer(1e6,'exception').net,967000);
 assert.equal(c.GSB.calc.freelancer(1e6,'prior').net,967000);
 assert.equal(c.GSB.calc.freelancer(12345).tax,240);
 assert.equal(c.GSB.calc.freelancer(12345).local,20);
});
test('insurance periods and exact long-term ratio, UI official historical values retained',()=>{
 const c=ctx();c.f=f;
 const o=vm.runInContext(excerpt('function usableNumber','function generalInputIssue')+';({insuranceRule,insurancePeriods,jobBenefitRule,uiLimits,maternityRule})',c);
 assert.equal(o.insurancePeriods[2].lt,13.9);
 assert.match(o.insuranceRule({period:2,pay:3e6,np:5,hi:3.595,lt:13.9,ei:1}).big,/302,840/);
 assert.match(o.insuranceRule({period:2,pay:200e6,np:5,hi:3.595,lt:13.9,ei:1}).rows.find(x=>x[0]==='건강보험')[1],/4,715,790/);
 assert.equal(o.uiLimits(2027,8).cap,70568);assert.equal(o.uiLimits(2027,8).floor,68480);
 assert.equal(o.uiLimits(2026,8).cap,68100);assert.equal(o.uiLimits(2026,8).floor,66048);
 assert.match(o.maternityRule({pay:3e6,tw:90,co:0,eligible:1,cap:225e4,flo:2236300}).big,/8,250,000/);
});
test('parental 2027 law identical, automatic input listener',()=>{
 const c=ctx();delete c.document;c.module={exports:{}};vm.runInContext(read('assets/parental.js'),c);
 assert.equal(c.module.exports.calculateParentalLeave({wage:'3,000,000',used:0,months:6}).total,13500000);
 assert.equal(c.module.exports.calculateParentalLeave({wage:'3,000,000',used:6,months:6}).total,9600000);
 const page=read('parental-leave-pay/index.html');
 assert.ok(page.includes('2027년 일반 육아휴직'));assert.equal(page.includes('월별 급여 확인하기'),false);
 assert.ok(read('assets/parental.js').includes("form.addEventListener('input', calculate)"));
});
test('loan one live comparison table; 1200만원 6% 12개월; no retired tools',()=>{
 const c=ctx();const loan=vm.runInContext(excerpt('function loanCases','function loanBudgetInfo')+';loanCases',c);
 assert.equal(Math.round(loan({p:12e6,r:6,y:1})[0].first),1032797);
 const page=read('loan-repayment/index.html');assert.ok(page.includes('loan-compare-body'));assert.ok(page.includes('loan-compare-cards'));assert.match(read('assets/loan-v3.css'),/\.loan-compare-cards\{display:none\}/);assert.match(read('assets/loan-v3.css'),/\.loan-compare-table\{display:none\}/);assert.ok(!page.includes('위 대출 조건'));
 for(const n of ['loan-repayment','card-installment','interest-rate']){
 const page=read(n+'/index.html');assert.ok(!page.includes('>구매 예산'));assert.ok(!page.includes('>금 환산'));assert.ok(!page.includes('>달러 환전'));assert.ok(!page.includes('class="tabs"'));
 }
});
test('replaced default tables, 2027 week minimum wage, labor mobile and save note',()=>{
 const slugs='net-salary freelancer-tax rent-conversion insurance weekly-holiday-pay unemployment-benefit maternity-leave-pay parental-leave-pay loan-repayment card-installment interest-rate compound-interest severance-tax labor-contract'.split(' ');
 for(const n of slugs){assert.ok(!read(n+'/index.html').includes('기본 입력값 계산 결과'))}
 const week=read('weekly-holiday-pay/index.html');assert.match(week,/2027년 최저시급 10,700원/);assert.match(week,/85,600원/);assert.match(week,/42,800원/);
 assert.ok(read('labor-contract/index.html').includes('필수 항목을 채우면 저장할 수 있어요.'));
 assert.ok(read('labor-contract/index.html').includes('시급 10,700원'));
 assert.match(read('assets/other-calculators-v2.css'),/calc-form\{order:-1/);
 for(const n of ['net-salary','freelancer-tax','rent-conversion','parental-leave-pay']) assert.match(read(n+'/index.html'),/fonts.googleapis.com\/css2\?family=IBM\+Plex\+Sans\+KR/);
});
test('card installment same formula',()=>{
 const c={module:{exports:{}}};vm.runInNewContext(read('assets/installment.js'),c);
 assert.equal(c.module.exports.estimateCardInstallment(600000,6,0).first,100000);
 const a=c.module.exports.estimateCardInstallment(600000,6,15);assert.match(read('card-installment/index.html'),new RegExp(f(a.first)));assert.match(read('card-installment/index.html'),new RegExp(f(a.fees)));
});

const {rules,severanceV2}=require('../../assets/merged-tools-v2.js');
const {calculateCashCalendar,guideExample}=require('../../assets/cash-inline-v2.js');
test('severance base and short 1y',()=>{
const v={start:'2024-01-01',lastDay:'2026-12-31',pay:2500000,fixed:2500000,bonus:0};
assert.equal(Math.round(severanceV2(v).total),8620305);
assert.equal(severanceV2({...v,start:'2026-01-02'}).error,'short');
assert.equal(severanceV2({...v,moneyMonths:[1000000,2000000,6000000]}).average,9000000/92);
assert.equal(severanceV2({...v,moneyMonths:[2500000,2500000,2500000]}).total,severanceV2(v).total);
});
test('dismiss 2027',()=>{const v={ow:85600,nd:0,exception:0};assert.equal(rules.dismissal(v).big,'해고예고수당 최소 2,568,000원');assert.equal(rules.dismissal({...v,nd:30}).big,'이 기준의 예고수당 0원')});
test('annual default and below 80%',()=>{const v={start:new Date('2025-01-01'),end:new Date('2027-01-02'),sz:1,week:1,att:1,full:-1};assert.match(rules.annual(v).big,/15일/);assert.match(rules.annual({...v,att:2,full:7}).big,/7일/);assert.match(rules.annual({...v,end:new Date('2025-06-01'),full:5}).big,/5일/)});
test('inline calculation outputs',()=>{
 assert.match(rules.average({pay:9000000,bonus:0,leave:0,days:92,ord:85600}).big,/97,826원/);
 assert.match(rules.dc({pay:36000000,yrs:5,r:3}).big,/15,927,407원/);
 assert.match(rules.prorated({sal:2500000,md:30,wd:15}).big,/1,250,000원/);
 assert.match(rules.ordinary({pay:2500000,hrs:209,day:8}).big,/11,962원/);
 assert.match(rules.leave({w:10700,hd:8,dy:5}).big,/428,000원/);
 assert.match(rules.idle({avg:90000,ord:85600,dy:10}).big,/630,000원/);
 assert.match(rules.late({amt:3000000,days:60,rate:20}).big,/98,630원/);
 assert.match(rules.overtime({w:10700,sz:1,ot:10,nt:0,h8:0,h9:0}).big,/160,500원/);
});
test('cash exact original example',()=>{
const r=calculateCashCalendar(guideExample('jan-2027')).confirmed;assert.equal(r.needed,670000);assert.equal(r.endBalance,1430000)
});
test('HTML same-page/no iframe/anchors',()=>{
const ids={'severance-pay':['average-wage','retirement-pension-dc','monthly'],'wage-calculator':['prorated-pay'],'overtime-pay':['ordinary-wage'],'annual-leave-days':['annual-leave-pay'],'dismissal-pay':['business-suspension-pay','late-payment-interest'],'money/first-payday':['first-payday-calculator']};
for(const [route,list] of Object.entries(ids)){
 const h=fs.readFileSync(path.join(root,route,'index.html'),'utf8');assert(!h.includes('<iframe'));assert(!h.includes('기본 입력값 계산 결과'));for(const id of list)assert(h.includes('id="'+id+'"'),route+' missing '+id);
}
});

test('minimum wage source is active and historical years are retained',()=>{
 const c=ctx(),rates=c.window.GSB_RATES;
 assert.equal(rates[2026].minWage,10320);
 assert.equal(rates[2027].minWage,10700);
 for(const slug of ['wage-calculator','weekly-holiday-pay','unemployment-benefit','overtime-pay','labor-contract']){
   const html=read(slug+'/index.html');
   assert.match(html,/src=["']\/assets\/rates\.js/);
   assert.match(html,/src=["']\/assets\/(?:legacy-calculators|merged-tools-v2)\.js/);
   assert.doesNotMatch(html,/src=["']\/app\.js/);
 }
 assert.match(legacy,/Object\.entries\(window\.GSB_RATES\)/);
});
