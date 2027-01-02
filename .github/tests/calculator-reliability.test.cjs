const {test}=require('node:test'), assert=require('node:assert/strict'), fs=require('node:fs'), vm=require('node:vm');
const source=fs.readFileSync(require('node:path').join(__dirname,'../../app.js'),'utf8');
const excerpt=(start,end)=>source.slice(source.indexOf(start),source.indexOf(end,source.indexOf(start)));
test('loan schedule compares first, last and total interest on identical terms',()=>{
 const f=vm.runInNewContext(excerpt('function loanCases(','function loanCompare(')+';loanCases');
 const rows=f({p:12000000,r:6,y:1});
 assert.equal(Math.round(rows[0].first),1032797);assert.equal(Math.round(rows[0].interest),393566);
 assert.equal(rows[1].first,1060000);assert.equal(rows[1].last,1005000);assert.equal(rows[1].interest,390000);
 assert.equal(rows[2].first,60000);assert.equal(rows[2].last,12060000);assert.equal(rows[2].interest,720000);
 const single=f({p:12000000,r:6,y:1/12});assert.equal(single[2].first,single[2].last);
 const zero=f({p:12000000,r:0,y:1});assert.equal(zero[0].first,1e6);assert.equal(zero[2].last,12000000);
 const tiny=f({p:12000000,r:1e-12,y:1});assert.equal(Math.round(tiny[0].first),1e6);
 for(const v of [{p:1,r:-2,y:1},{p:1,r:NaN,y:1},{p:0,r:0,y:1},{p:1,r:0,y:300},{p:1,r:0,y:0}])assert.equal(f(v),null);
});
const flush=()=>new Promise(r=>setImmediate(r));
function imageFixture(code){
 const els={},queue=[],events=[];
 const el=id=>els[id]??(els[id]={files:[],textContent:'',replaceChildren(){events.push('clear:'+id)}});
 const ctx=vm.createContext({$:el,SC:{hidden:true},SI:null,scan(){events.push('scan')},icR(){events.push('convert')},loadImgs(files,revoke){assert.equal(revoke,true);return new Promise((resolve,reject)=>queue.push({files,resolve,reject}))},Array});
 vm.runInContext(code,ctx);
 const select=(id,f)=>{el(id).files=[{name:f}];el(id).onchange();return queue.at(-1)};
 return {el,ctx,select,events};
}
test('scan disables saving during decode and ignores an older image completing late',async()=>{
 const h=imageFixture(excerpt('var scanGeneration=','function scan(){'));
 const a=h.select('sf','old.png');const b=h.select('sf','new.png');
 assert.equal(h.el('sdi').disabled,true);assert.equal(h.el('sdp').disabled,true);
 b.reject(Error('invalid'));await flush();a.resolve([{im:{width:1,height:1}}]);await flush();
 assert.equal(h.events.includes('scan'),false);assert.equal(h.ctx.SC.hidden,true);assert.equal(h.el('sdp').disabled,true);
 const c=h.select('sf','good.png');c.resolve([{im:{width:1,height:1}}]);await flush();
 assert.equal(h.ctx.SC.hidden,false);assert.equal(h.el('sdp').disabled,false);
});
test('image converter replaces prior file state and ignores stale decodes',async()=>{
 const h=imageFixture(excerpt('var IC=[],imageGeneration=',"$('ifm').oninput="));
 const a=h.select('if','old.png');const b=h.select('if','new.png');
 b.reject(Error('invalid'));await flush();a.resolve([{im:{},name:'old.png'}]);await flush();
 assert.equal(h.ctx.IC.length,0);assert.equal(h.events.includes('convert'),false);
 const c=h.select('if','good.png');c.resolve([{im:{},name:'good.png'}]);await flush();assert.equal(h.ctx.IC[0].name,'good.png');
});

test('paycheck keeps gross discrepancy separate from actual deposit discrepancy',()=>{
 const f=vm.runInNewContext(excerpt('function readOptionalWon(','function updatePaycheck(')+';({readOptionalWon,paycheckAmounts})');
 const x=f.paycheckAmounts(2156880,150000,2300000,200000,2090000);
 assert.equal(x.expected,2306880);assert.equal(x.grossGap,-6880);assert.equal(x.net,2100000);assert.equal(x.depositGap,-10000);
 const y=f.paycheckAmounts(2156880,null,2156880,null,null);
 assert.equal(y.grossGap,0);assert.equal(y.net,null);assert.equal(y.depositGap,null);
 assert.equal(f.readOptionalWon(''),null);assert.equal(f.readOptionalWon('0'),0);assert.ok(Number.isNaN(f.readOptionalWon('-1')));
});
test('loan budget counts qualifying months, with principal included at maturity',()=>{
 const f=vm.runInNewContext(excerpt('function loanCases(','function loanCompare(')+';({loanCases,loanBudgetInfo})');
 const rows=f.loanCases({p:12000000,r:6,y:1});
 assert.deepEqual(Array.from(rows,(c,k)=>f.loanBudgetInfo(c,k,1050000).count),[0,2,1]);
 assert.equal(f.loanBudgetInfo(rows[0],0,1032797).count,0);assert.equal(f.loanBudgetInfo(rows[0],0,1032796).count,12);
 assert.equal(f.loanBudgetInfo(rows[2],2,12060000).count,0);
 assert.equal(f.loanBudgetInfo(rows[1],1,1050000).first,1);assert.equal(f.loanBudgetInfo(rows[1],1,1050000).max,10000);
 assert.equal(f.loanBudgetInfo(rows[2],2,1050000).first,12);assert.equal(f.loanBudgetInfo(rows[2],2,1050000).max,11010000);
 const one=f.loanCases({p:12000000,r:6,y:1/12});assert.equal(f.loanBudgetInfo(one[2],2,1050000).count,1);
});

test('merged severance calculator gives equivalent results for the same totals and uses higher ordinary wage',()=>{
 const f=vm.runInNewContext(excerpt('function sev(v){','var bf=')+';sev',vm.createContext({f:n=>String(Math.round(n)),usableNumber:(n,min,max)=>Number.isFinite(n)&&n>=min&&n<=max,badRule:title=>({big:title,rows:[]})}));
 const common={bonus:0,leave:0,svc:1095,ord:0,fixed:0,hours:209,day:8};
 const total=f({...common,pm:0,p3:7500000,pd:92});
 const monthly=f({...common,pm:1,a1:2500000,a2:2200000,a3:2800000,d1:31,d2:30,d3:31});
 assert.equal(total.big,'예상 퇴직금 7336957');assert.equal(total.big,monthly.big);
 const dates={...common,pm:2,start:new Date('2024-01-01T00:00:00'),lastDay:new Date('2026-12-31T00:00:00'),pay:2500000,fixed:2500000};
 assert.equal(f(dates).big,'예상 퇴직금 8620305');
 const short=f({...dates,lastDay:new Date('2024-12-30T00:00:00')}); assert.equal(short.big,'예상 퇴직금 0원'); assert.match(short.warn,/1년 미만/);
 assert.equal(f({...common,pm:0,p3:7500000,pd:92,ord:100000}).big,'예상 퇴직금 9000000');
 assert.match(f({...common,pm:0,p3:7500000,pd:0}).big,/확인/);
 assert.match(f({...common,pm:1,a1:2500000,a2:2200000,a3:2800000,d1:0,d2:30,d3:31}).big,/확인/);
});

test('paycheck directs gross and deposit gaps to different checks and handles missing inputs',()=>{
 const f=vm.runInNewContext(excerpt('function paycheckAmounts(','function updatePaycheck(')+';({paycheckAmounts,paycheckNextSteps})');
 function next(gross,deductions,deposit){
   const input=[150000,gross,deductions,deposit];
   return f.paycheckNextSteps(f.paycheckAmounts(2156880,...input),input).join(' ');
 }
 assert.match(next(2300000,200000,2090000),/급여 산정 기간.*나눠 받았다면/);
 assert.match(next(2310000,200000,2200000),/상여금.*별도 입금/);
 assert.match(next(2306880,200000,2106880),/모두 입력한 기준과 일치/);
 assert.match(next(2306880,null,2106880),/공제합계를 넣어/);
 assert.match(next(null,null,null),/세전 지급총액을 찾아/);
});
test('loan compares longer terms without changing principal, rate, repayment kind or budget',()=>{
 const f=vm.runInNewContext(excerpt('function loanCases(','function loanCompare(')+';({loanCases,loanTermComparison,moneyChange})',{f:n=>Math.round(n)+'원'});
 const v={p:12000000,r:6,y:1,kind:0};
 const equal=f.loanTermComparison(v,f.loanCases(v),12,1050000);
 assert.equal(equal.to.n,24);
 assert.equal(Math.round(equal.monthlyBefore),1032797);
 assert.equal(Math.round(equal.monthlyAfter),531847);
 assert.equal(Math.round(equal.to.interest),764336);
 assert.deepEqual([equal.overBefore,equal.overAfter],[0,0]);
 v.kind=1;
 const principal=f.loanTermComparison(v,f.loanCases(v),12,1050000);
 assert.deepEqual([principal.monthlyBefore,principal.monthlyAfter,principal.overBefore,principal.overAfter],[1060000,560000,2,0]);
 v.kind=2;
 const bullet=f.loanTermComparison(v,f.loanCases(v),12,1050000);
 assert.deepEqual([bullet.monthlyBefore,bullet.monthlyAfter,bullet.to.last,bullet.overAfter],[60000,60000,12060000,1]);
 assert.equal(f.loanTermComparison(v,f.loanCases(v),0,1),null);
 v.y=50;
 assert.equal(f.loanTermComparison(v,f.loanCases(v),1,1),null);
 v.y=1;v.r=0;
 const free=f.loanTermComparison(v,f.loanCases(v),1,null);
 assert.equal(free.to.interest,0); assert.equal(free.overAfter,null);
 assert.equal(f.moneyChange(60000,60000),'변화 없음');
 assert.equal(f.moneyChange(1060000,560000),'500000원 감소');
});

test('example labels reflect the original working and borrowing assumptions',()=>{
 const wage=vm.runInNewContext(excerpt('function wageExample(','function textEl(')+';wageExample');
 assert.equal(wage(1,10320,8,5,true,10320),true);
 assert.equal(wage(2,2156880,8,5,true,10320),true);
 assert.equal(wage(1,10500,8,5,true,10320),false);
 assert.equal(wage(1,10320,8,5,false,10320),false);
 const loan=vm.runInNewContext(excerpt('function loanCases(','function loanCompare(')+';({isLoanExample,loanCaseRows,loanCases})',{f:n=>Math.round(n)+'원'});
 const v={p:100000000,r:4.5,y:20,kind:1};
 assert.equal(loan.isLoanExample(v),true);
 assert.equal(loan.isLoanExample({...v,r:3}),false);
 const view=loan.loanCaseRows(loan.loanCases({p:12000000,r:6,y:1})[2],2,1050000);
 assert.equal(view.values[3][1],'1개월');
 assert.equal(view.values[2][1],'720000원');
 assert.equal(view.detail,'첫 12회차 · 최대 11010000원 초과');
});

const labor=()=>vm.runInNewContext(excerpt('var ruleSources=','var L=[P(')+';({dismissalRule,ordinaryRule,maternityRule,insuranceRule,proratedRule,insuranceDefault,insurancePeriods})',{f:n=>Math.round(n).toLocaleString('ko-KR')+'원'});
test('dismissal notice is 30 days or no statutory notice pay; never a sliding scale',()=>{
 const {dismissalRule:f}=labor();
 for(const nd of [0,6,20,29])assert.match(f({ow:82560,nd,exception:0}).big,/2,476,800원/);
 assert.match(f({ow:82560,nd:30,exception:0}).big,/0원/);
 assert.match(f({ow:82560,nd:7,exception:1}).big,/법정 예외/);
 assert.match(f({ow:82560,nd:7,exception:2}).big,/예외가 없을 때 최소/);
 for(const nd of [NaN,-1,15.5]) assert.equal(f({ow:82560,nd,exception:0}).rows.length,0);
});
test('ordinary wage uses daily contractual hours and blocks an impossible divisor',()=>{
 const {ordinaryRule:f}=labor();
 const v={pay:2500000,hrs:209,day:4};
 assert.match(f(v).big,/11,962원/);assert.equal(f(v).rows[0][1],'47,847원');
 for(const hrs of [0,-1,NaN])assert.equal(f({...v,hrs}).rows.length,0);
});
test('maternity distinguishes employer top-up and 60/75-day paid periods, including 100-day leave',()=>{
 const {maternityRule:f}=labor();
 const v={pay:3e6,tw:90,co:0,eligible:1,cap:22e5,flo:2156880};
 assert.match(f(v).big,/8,200,000원/);
 assert.match(f({...v,cap:2250000,flo:2236300}).big,/8,250,000원/);
 assert.equal(f(v).rows[4][1],'1,600,000원');
 assert.match(f({...v,tw:100}).big,/8,933,333원/);
 assert.match(f({...v,tw:120}).big,/10,800,000원/);
 const large=f({...v,tw:100,co:1});
 assert.equal(large.rows[2][1],'40일');assert.equal(large.rows[4][1],'6,000,000원');
 assert.match(f({...v,eligible:0}).big,/6,000,000원/);
 assert.match(f({...v,flo:23e5}).big,/상·하한을 확인/);
});
test('insurance changes rate and bases independently and keeps unconfirmed half-year provisional',()=>{
 const {insuranceRule:f,insuranceDefault:d,insurancePeriods:p}=labor();
 assert.deepEqual(['2026-06-30','2026-07-01','2027-01-01','2027-07-01'].map(d),[0,1,2,3]);
 const calc=(period,pay)=>f({...p[period],period,pay});
 assert.equal(calc(0,8000000).rows[1][1],'302,570원');
 assert.equal(calc(1,8000000).rows[1][1],'313,020원');
 assert.equal(calc(2,8000000).rows[1][1],'329,500원');
 assert.match(calc(2,3000000).warn,/2026년 고시/);
 assert.equal(calc(1,3000000).rows[4][1],'27,000원'); assert.equal(calc(2,3000000).rows[4][1],'30,000원');
 for(const [annual,diff] of [[40000000,11820],[60000000,18110]]){const pay=annual/12-200000,amount=x=>Number(x.big.replace(/[^0-9]/g,''));assert.equal(amount(calc(2,pay))-amount(calc(1,pay)),diff)}
 assert.match(calc(3,3000000).big,/요율만/);
 assert.equal(calc(1,200000).rows[2][1],'10,080원');
 assert.equal(calc(1,200000000).rows[2][1],'4,591,740원');
});
test('proration rejects 0 or impossible days, while allowing no paid days',()=>{
 const {proratedRule:f}=labor();
 assert.match(f({sal:2500000,md:30,wd:15}).big,/1,250,000원/);
 assert.match(f({sal:2500000,md:30,wd:0}).big,/0원/);
 assert.equal(f({sal:2500000,md:0,wd:0}).rows.length,0);
 assert.equal(f({sal:2500000,md:30,wd:31}).rows.length,0);
});

function crossToolAudit(){
 const block=excerpt('var ruleSources=','var REL=');
 const defs=excerpt('function P(i,c,n)','function sev(v)');
 const sev=excerpt('function sev(v)','var ruleSources=');
 const loan=excerpt('function loanCases(','function loanBudgetInfo(');
 const fx=excerpt('function fxValues(','async function fxLoad(');
 const military=excerpt('function militaryServiceResult(','function runGen(');
 return vm.runInNewContext(defs+sev+block+loan+fx+military+';({L,annualRule,annualPeriod,jobBenefitRule,uiLimits,overtimeRule,generalInputIssue,fxValues,ecbRate})',
  {f:n=>Math.round(n).toLocaleString('ko-KR')+'원',statutoryWage:10320,statutoryWages:{2026:10320,2027:10700},wageYear:'2026',koreaDay:'2026-12-04',wageText:n=>String(n)});
}
test('annual leave distinguishes last day of exactly one year, attendance, and 15-hour eligibility',()=>{
 const {annualRule:f,annualPeriod:p}=crossToolAudit(), dt=s=>new Date(s+'T00:00:00');
 const v={start:dt('2025-01-01'),end:dt('2025-12-31'),sz:1,week:1,att:1,full:11};
 assert.match(f(v).big,/11일/);
 assert.match(f({...v,end:dt('2026-01-01')}).big,/15일/);
 assert.match(f({...v,end:dt('2026-01-01'),att:0}).big,/출근율/);
 assert.match(f({...v,end:dt('2026-01-01'),att:2,full:7}).big,/7일/);
 assert.match(f({...v,week:0}).big,/대상 아님/);
 assert.match(f({...v,full:12}).big,/0~11/);
 assert.equal(p(dt('2025-01-31'),dt('2025-02-28')),0);
 assert.equal(p(dt('2025-01-31'),dt('2025-03-01')),1);
});
test('job benefit applies verified hours and year and never silently inverts an entered range',()=>{
 const {jobBenefitRule:f}=crossToolAudit(),v={uy:2026,uh:4,avg:50000,age:0,ins:0};
 assert.match(f(v).big,/3,962,880원/);
 assert.match(f({...v,uh:8}).big,/7,925,760원/);
 assert.match(f({...v,uy:2025,avg:200000}).big,/7,920,000원/);
 assert.match(f({...v,uy:2027,uh:8}).big,/8,217,600원/);
 assert.equal(f({...v,uy:2027,uh:8,avg:200000}).rows[3][1],'70,568원');
 assert.equal(f({...v,uy:2026,uh:8,avg:200000}).rows[3][1],'68,100원');
 assert.match(f({...v,uy:0,cap:NaN,floor:NaN}).big,/확인/);
 assert.match(f({...v,uy:0,cap:50000,floor:60000}).big,/확인/);
});
test('overtime shows premium-only separately and applies night premium to overlapping hours',()=>{
 const {overtimeRule:f}=crossToolAudit();
 const r=f({w:10000,sz:1,ot:2,nt:1,h8:0,h9:0});
 assert.match(r.big,/35,000원/);
 assert.equal(r.rows.at(-1)[1],'15,000원');
 assert.ok(f({w:10000,sz:1,ot:-1,nt:1,h8:0,h9:0}).rows.length===0);
});
test('FX rejects missing or negative inputs and only accepts dated exact-pair observations',()=>{
 const {fxValues:f,ecbRate:e}=crossToolAudit();
 const r=f(1400,1000,1.75,1.75);
 assert.equal(r.buyTotal,1424500);assert.equal(r.sellTotal,1375500);assert.equal(r.spread,49000);
 assert.equal(f(NaN,1000,1.75,1.75),null);assert.equal(f(1400,1000,1.75,101),null);
 assert.equal(e([{base:'EUR',quote:'KRW',date:'2026-12-04',rate:1400}]),null);
 assert.equal(e([{base:'USD',quote:'KRW',date:'',rate:1400}]),null);
 assert.equal(e([{base:'USD',quote:'KRW',date:'2026-12-04',rate:1400}]).date,'2026-12-04');
});
test('all generic calculators avoid throwing, showing NaN or Infinity on ordinary defaults and input mutations',()=>{
 const {L,generalInputIssue:check}=crossToolAudit();
 for(const c of L.filter(x=>typeof x.fn==='function')){
  const v=Object.fromEntries(c.fields.map(([k,,d])=>[k,Array.isArray(d)?d[0][0]:typeof d==='string'?new Date(d+'T00:00:00'):d]));
  function output(inputs){
   const err=check(c,inputs),x=err?{big:err,rows:[]}:c.fn(inputs);
   assert.equal(typeof x.big,'string',c.id);
   assert.doesNotMatch(JSON.stringify(x.big)+JSON.stringify(x.rows),/NaN|Infinity|undefined|∞|Invalid Date/,c.id);
  }
  output(v);
  for(const [k,,d] of c.fields){
   const changes=typeof d==='string'?[new Date(NaN)]:Array.isArray(d)?[0,NaN]:[0,NaN,-1,1e15];
   for(const a of changes)output({...v,[k]:a});
  }
 }
});

test('pending FX response cannot overwrite a manual rate and a failed fetch cannot show a dummy quote',async()=>{
 const el={},handlers={};
 const $=id=>el[id]??(el[id]={value:'',textContent:'',innerHTML:'',disabled:false,addEventListener(t,fn){handlers[id]=fn}});
 let pending, endpoint;
 const ctx=vm.createContext({$,fetch:(u)=>{endpoint=u;return new Promise((resolve,reject)=>pending={resolve,reject})},AbortController,setTimeout,clearTimeout,usableNumber:(n,a,b)=>Number.isFinite(n)&&n>=a&&n<=b,f:n=>String(n)+'원'});
 vm.runInContext(excerpt('var FXL=false','initSiteNavigation();'),ctx);
 const first=ctx.fxLoad();
 assert.match(endpoint,/providers=ecb/);
 $('x_r').value='1350';handlers.x_r();
 pending.resolve({ok:true,json:async()=>[{base:'USD',quote:'KRW',rate:1400,date:'2026-12-04'}]});
 await first;
 assert.equal($('x_r').value,'1350');assert.match($('xst').textContent,/직접 입력/);
 $('x_r').value='';handlers.x_r();
 const second=ctx.fxLoad();pending.reject(Error('unavailable'));await second;
 assert.equal($('x_r').value,'');assert.match($('xres').textContent,/입력하면/);
});

test('extreme image ratios keep positive raster and PDF sizes and preserve A4 margins',()=>{
 const f=vm.runInNewContext(excerpt('function rasterSize(','function whiteRaster(')+';({rasterSize,pdfPlacement})');
 const wide=f.rasterSize(10000,1,2400);
 assert.equal(wide.w,2400);assert.equal(wide.h,1);
 const long=f.pdfPlacement(1,2400,false);
 assert.equal(long.ph,'842.000');assert.ok(Number(long.pw)>0);
 const strip=f.pdfPlacement(2400,1,false);
 assert.equal(strip.pw,'842.000');assert.ok(Number(strip.ph)>0);
 const a4=f.pdfPlacement(100,100,true);
 assert.deepEqual([a4.pw,a4.ph,a4.y],['595.000','842.000','123.500']);
 assert.throws(()=>f.rasterSize(0,100,2400));
});
test('contract blocks invalid dates and impossible shift times without blocking valid overnight work',()=>{
 const f=vm.runInNewContext(excerpt('function kDate(','function kVals(')+';({kCalc,kBlocks})',{statutoryWage:10320});
 const v={st:'22:00',en:'06:00',bk:'60',dp:'5',ty:'기간의 정함이 있음',sd:'2026-12-04',ed:'2027-12-03',bz:'테스트 사업체',wk:'테스트 근로자',pl:'테스트 장소',jb:'테스트 업무',dn:'월~금',am:'12000',pd:'10',pt:'시급'};
 assert.equal(f.kCalc(v).d,7);assert.equal(f.kCalc(v).block,false);
 for(const invalid of [{en:'22:00'},{bk:'480'},{bk:'-1'},{dp:'8'},{ed:'2026-12-03'},{cd:'',am:''}])assert.equal(f.kCalc({...v,...invalid}).block,true);
 const text=f.kBlocks(v).map(r=>r.s).join('\n');
 assert.match(text,/다음 날 06:00/);assert.match(text,/참고용 초안/);
 assert.doesNotMatch(text,/가입하지 않기로/);
});

test('document threshold keeps solid dark ink dark, including the interior of a black rectangle',()=>{
 const f=vm.runInNewContext(excerpt('function scanBW(','function scan(){')+';scanBW');
 assert.equal(f(0,0,.32),0);
 assert.equal(f(230,240,.32),255);
 assert.equal(f(32,240,.32),0);
});
