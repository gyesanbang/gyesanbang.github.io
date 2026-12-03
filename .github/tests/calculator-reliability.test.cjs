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
 const f=vm.runInNewContext(excerpt('function sev(v){','var bf=')+';sev',vm.createContext({f:n=>String(Math.round(n))}));
 const common={bonus:0,leave:0,svc:1095,ord:0};
 const total=f({...common,pm:0,p3:7500000,pd:92});
 const monthly=f({...common,pm:1,a1:2500000,a2:2200000,a3:2800000,d1:31,d2:30,d3:31});
 assert.equal(total.big,'예상 퇴직금 7336957');assert.equal(total.big,monthly.big);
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
