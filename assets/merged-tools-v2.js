/* Inline merged calculator math preserved from the original calculator rules. */
(function(){
'use strict';
const f=n=>Math.round(n).toLocaleString('ko-KR')+'원';
const usableNumber=(n,min,max)=>Number.isFinite(n)&&n>=min&&n<=max;
const badRule=title=>({big:title,rows:[]});
function ordinaryRule(v){
 if(!usableNumber(v.pay,1,1e12)||!usableNumber(v.hrs,0.01,744)||!usableNumber(v.day,0.01,24))
  return badRule('월 통상임금과 근로시간을 확인해 주세요');
 var h=v.pay/v.hrs;
 return {big:'통상시급 '+f(h),rows:[['1일 통상임금 ('+v.day+'시간)',f(h*v.day)],['통상시급 × 1.5',f(h*1.5)],['통상시급 × 2',f(h*2)]],warn:'가산 예시는 배율만 보여줘요. 실제 가산율은 사업장과 근무조건에 따라 달라요.'};
}
function dismissalRule(v){
 if(!Number.isSafeInteger(v.nd)||v.nd<0||!usableNumber(v.ow,1,1e12))return badRule('1일 통상임금과 예고 일수를 확인해 주세요');
 if(v.nd>=30)return{big:'이 기준의 예고수당 0원',rows:[['해고 예고 기간',v.nd+'일']],warn:'적법한 해고 예고를 30일 이상 전에 한 것으로 가정했어요. 해고가 정당했는지와는 별개예요.'};
 if(v.exception===1)return{big:'법정 예외를 선택했어요',rows:[],warn:'제26조 예외에 해당한다면 이 조항의 지급 의무가 없어요. 예외 해당 여부가 확실하지 않으면 고용노동부에 확인하세요.'};
 return {big:(v.exception===2?'예외가 없을 때 최소 ':'해고예고수당 최소 ')+f(v.ow*30),
 rows:[['해고 예고 기간',v.nd+'일'],['지급 산정 일수','30일'],['1일 통상임금',f(v.ow)]],
 warn:'적법한 예고가 30일 미만이고 법정 예외가 없다는 기준이에요. 30일에서 예고 기간을 빼지 않아요.'};
}
function proratedRule(v){
 if(!usableNumber(v.sal,1,1e12)||!Number.isInteger(v.md)||v.md<1||v.md>31||!Number.isInteger(v.wd)||v.wd<0||v.wd>v.md)
  return badRule('월 기준 일수와 지급 대상 일수를 확인해 주세요');
 return{big:'일할 급여 '+f(v.sal/v.md*v.wd),rows:[['1일 급여',f(v.sal/v.md)],['지급 대상 일수',v.wd+'일 / '+v.md+'일']]};
}
function annualPeriod(start,end){
 var m=(end.getFullYear()-start.getFullYear())*12+end.getMonth()-start.getMonth();
 // If there is no matching date in a month, the period expires on that month's last day.
 var y=start.getFullYear(),mo=start.getMonth()+m,d=start.getDate();
 var trigger=d>new Date(y,mo+1,0).getDate()?new Date(y,mo+1,1):new Date(y,mo,d);
 return m-(end<trigger?1:0);
}
function annualRule(v){
 var s=v.start,e=v.end;
 if(!Number.isFinite(+s)||!Number.isFinite(+e)||e<s)return badRule('입사일과 기준일을 확인해 주세요');
 var m=annualPeriod(s,e),y=Math.floor(m/12),period=y+'년 '+(m%12)+'개월';
 if(!v.sz||!v.week)return{big:'이 계산의 법정 연차 적용 대상 아님',rows:[['근속 기간',period]],warn:!v.sz?'상시근로자 5인 미만 기준이에요. 계약서에 별도 휴가가 있으면 따로 확인하세요.':'4주 평균 주 소정근로시간이 15시간 미만이면 근로기준법의 연차 조항이 적용되지 않아요.'};
 if(y>=1&&v.att===0)return{big:'직전 1년 출근율을 선택해 주세요',rows:[['근속 기간',period]],warn:'80% 기준에 따라 연차 산정 방식이 달라요.'};
 if(y>=1&&v.att===1){
  var days=Math.min(25,15+Math.floor((y-1)/2));
  return {big:'가장 최근 입사 기념일에 발생한 연차 '+days+'일',rows:[['근속 기간',period],['직전 1년 출근율','80% 이상']],warn:'입사일 기준이며, 앞서 생긴 연차나 사용한 일수를 합산한 잔여 연차가 아니에요.'};
 }
 var max=y>=1?12:Math.min(11,m);
 if(v.full===-1)return {big:'개근한 달 수를 입력해 주세요',rows:[['근속 기간',period],['입력 가능한 개근 달 수','0~'+max+'개월']],warn:y>=1?'80% 미만일 때는 직전 1년 중 개근한 달마다 1일로 계산해요.':'1년 미만은 개근으로 월 단위 발생 조건을 채운 달만 계산해요.'};
 if(!Number.isInteger(v.full)||v.full<0||v.full>max)return badRule('개근 달 수는 0~'+max+'개월로 입력해 주세요');
 return{big:'해당 기간에 발생한 연차 '+v.full+'일',rows:[['근속 기간',period],['개근 달 수',v.full+'개월']],warn:'개근한 달에 대한 발생 일수예요. 이전 발생분과 사용·소멸 여부는 따로 확인하세요.'};
}
function overtimeRule(v){
 if(!usableNumber(v.w,1,1e12)||!['ot','nt','h8','h9'].every(function(k){return usableNumber(v[k],0,744)}))
  return badRule('통상시급과 근로시간을 확인해 주세요');
 var basic=v.w*(v.ot+v.h8+v.h9),extra=v.sz?v.w*(v.ot*.5+v.nt*.5+v.h8*.5+v.h9):0;
 return{big:'기본임금 포함 '+f(basic+extra),rows:[['연장·휴일 시간의 기본임금',f(basic)],['연장근로 가산',f(v.sz?v.w*v.ot*.5:0)],['야간근로 가산',f(v.sz?v.w*v.nt*.5:0)],['휴일근로 가산',f(v.sz?v.w*(v.h8*.5+v.h9):0)],['가산분만 합계',f(extra)]],warn:v.sz?'야간 칸은 가산분만 계산하고, 평일 연장 칸과 휴일 칸에 같은 시간을 중복 입력하지 않아요.':'이 계산은 근로기준법 제56조 일반 가산을 적용하지 않는 경우예요. 단시간근로자 초과근로·계약에 따른 가산은 별도 확인하세요.'};
}
const rules={ordinary:ordinaryRule,dismissal:dismissalRule,prorated:proratedRule,annual:annualRule,overtime:overtimeRule,
 leave:v=>!usableNumber(v.hd,0.01,24)?badRule('1일 소정근로시간을 확인해 주세요'):{big:'연차미사용수당 '+f(v.w*v.hd*v.dy),rows:[['1일 통상임금',f(v.w*v.hd)],['미사용 일수',v.dy+'일']]},
 idle:v=>{const a=v.avg*.7,d=Math.min(a,v.ord);return{big:'휴업수당 '+f(d*v.dy),rows:[['평균임금 70%',f(a)],['1일 통상임금',f(v.ord)],['1일 적용 금액',f(d)],['휴업 일수',v.dy+'일']],warn:a>v.ord?'평균임금의 70%가 통상임금보다 커서 통상임금을 적용했어요.':''}},
 average:v=>{if(!(v.days>0))return badRule('3개월 총 일수를 입력해 주세요');const b=v.bonus/4,l=v.leave/4,avg=(v.pay+b+l)/v.days;return{big:'1일 평균임금 '+f(Math.max(avg,v.ord)),rows:[['3개월 임금 (별도 입력분 제외)',f(v.pay)],['상여금 가산(연간 × 3/12)',f(b)],['연차수당 가산(× 3/12)',f(l)],['계산된 평균임금(1일)',f(avg)],['1일 통상임금',f(v.ord)]],warn:avg<v.ord?'평균임금이 통상임금보다 낮아서 통상임금을 평균임금으로 봤어요.':''}},
 dc:v=>{if(!usableNumber(v.yrs,1/12,100)||!usableNumber(v.r,-100,100))return badRule('기간과 수익률 범위를 확인해 주세요');const r=v.r/100,c=v.pay/12,fv=r?c*(Math.pow(1+r,v.yrs)-1)/r:c*v.yrs;return{big:'예상 적립금 '+f(fv),rows:[['연 부담금(연 임금총액의 1/12)',f(c)],['총 납입액',f(c*v.yrs)],['예상 운용수익',f(fv-c*v.yrs)]]}},
 late:v=>{if(!Number.isInteger(v.days)||v.rate>100)return badRule('지연일수와 이자율을 확인해 주세요');const i=v.amt*v.rate/100*v.days/365;return{big:'지연이자 '+f(i),rows:[['체불 금액',f(v.amt)],['원금+이자',f(v.amt+i)]]}}
};
function valuesValid(type,v){
 return Object.entries(v).every(([key,n])=>{
  if(n===-1&&type==='annual'&&key==='full')return true;
  if(n instanceof Date)return Number.isFinite(+n);
  if(type==='dc'&&key==='r')return usableNumber(n,-100,100);
  return usableNumber(n,0,1e12);
 });
}
const DAY=86400000;
function utc(str){
 if(!/^\d{4}-\d{2}-\d{2}$/.test(str||''))return NaN;
 const n=Date.parse(str+'T00:00:00Z');return Number.isFinite(n)&&new Date(n).toISOString().slice(0,10)===str?n:NaN;
}
function monthsBefore(ms,n){const q=new Date(ms),y=q.getUTCFullYear(),m=q.getUTCMonth()-n;return Date.UTC(y,m,Math.min(q.getUTCDate(),new Date(Date.UTC(y,m+1,0)).getUTCDate()));}
function severanceV2({start,lastDay,pay,fixed,bonus,moneyMonths,hours=209,day=8,ord=0}){
 const from=utc(start),out=utc(lastDay)+DAY,days=(out-from)/DAY;
 if(!Number.isInteger(days)||days<=0)return {error:'date'};
 if(monthsBefore(out,12)<from)return {error:'short',days};
 const total3=moneyMonths ? moneyMonths.reduce((a,b)=>a+b,0) : pay*3;
 const days3=(out-monthsBefore(out,3))/DAY;
 if(!(total3>0)||!(days3>0)||!usableNumber(fixed,0,1e12)||!usableNumber(bonus,0,1e12)||!usableNumber(hours,.01,744)||!usableNumber(day,.01,24)||!usableNumber(ord,0,1e12)||!(moneyMonths?moneyMonths.every(n=>usableNumber(n,0,1e12)):usableNumber(pay,0,1e12)))return{error:'pay',days};
 const average=(total3+bonus/4)/days3;
 const ordinary=ord||(moneyMonths?fixed:Math.min(fixed,total3/3))/hours*day;
 return {days,days3,average,ordinary,total:Math.max(average,ordinary)*30*days/365};
}
if(typeof module!=='undefined'&&module.exports)module.exports={rules,severanceV2,valuesValid};
if(typeof document==='undefined')return;
const q=(root,s)=>root.querySelector(s);
const money=input=>{const x=input.value.trim().replaceAll(',','');return x===''?NaN:Number(x)};
function showOutput(root,r){
 const out=q(root,'.result');if(!out)return;
 const big=document.createElement('div');big.className='big';big.textContent=r.big;out.replaceChildren(big);
 if(r.rows?.length){const dl=document.createElement('dl');dl.className='rows';for(const [key,val] of r.rows){const dt=document.createElement('dt'),dd=document.createElement('dd');dt.textContent=key;dd.textContent=val;dl.append(dt,dd)}out.append(dl);}
 if(r.warn){const warn=document.createElement('div');warn.className='warn';warn.textContent=r.warn;out.append(warn);}
}
const kstDay=new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Seoul',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
document.querySelectorAll('[data-merged-rule]').forEach(root=>{
 const type=root.dataset.mergedRule;
 const fields=Array.from(root.querySelectorAll('[data-key]'));
 if(type==='annual')q(root,'[data-key=end]').value=kstDay;
 const defaults=fields.map(x=>x.value);
 const run=()=>{
 const v={};for(const e of fields){v[e.dataset.key]=e.type==='date'?new Date(e.value+'T00:00:00'):e.value!==''?money(e):type==='annual'&&e.dataset.key==='full'?-1:NaN;}
 if(type==='annual'){
  const applies=v.sz&&v.week,valid=Number.isFinite(+v.start)&&Number.isFinite(+v.end)&&v.end>=v.start;
  const y=valid?Math.floor(annualPeriod(v.start,v.end)/12):0;
  q(root,'[data-key=att]').closest('.fr').hidden=!applies||!valid||y<1;
  q(root,'[data-key=full]').closest('.fr').hidden=!applies||!valid||y>=1&&v.att!==2;
 }
 showOutput(root,valuesValid(type,v)?rules[type](v):badRule('빈칸 또는 입력 범위를 확인해 주세요'));
 };
 root.addEventListener('input',run);root.addEventListener('change',run);
 q(root,'[data-reset]')?.addEventListener('click',()=>{fields.forEach((e,i)=>e.value=defaults[i]);run()});run();
});
const sev=document.querySelector('[data-severance-v2]');
if(sev){
 const x=id=>q(sev,'[name='+id+']'),check=q(sev,'#varied-pay');
 const uniform=q(sev,'#uniform-pay'),varied=q(sev,'#monthly-pay-fields');
 const out=k=>q(sev,'[data-out='+k+']');
 let activated=false;
 function run(){
  uniform.hidden=check.checked;varied.hidden=!check.checked;
  if(check.checked&&!activated){['month1','month2','month3'].forEach(k=>x(k).value=x('pay').value);activated=true;}
  const payFields=check.checked?['month1','month2','month3']:['pay'];
  if(payFields.some(k=>x(k).value.trim()==='')){
   q(sev,'dl').hidden=true;out('total').textContent='월급을 입력해 주세요';out('note').textContent='퇴직 전 세전 월급을 입력하면 예상 퇴직금을 계산해요.';return;
  }
  const r=severanceV2({start:x('start').value,lastDay:x('lastDay').value,pay:money(x('pay')),fixed:money(x('fixed')),bonus:x('bonus').value===''?0:money(x('bonus')),moneyMonths:check.checked?['month1','month2','month3'].map(k=>money(x(k))):null,hours:money(x('hours')),day:money(x('day')),ord:x('ord').value===''?0:money(x('ord'))});
  q(sev,'dl').hidden=!!r.error;
  if(r.error){out('total').textContent=r.error==='date'?'날짜를 확인해 주세요':'0원';out('note').textContent=r.error==='date'?'입사일과 마지막 근무일을 확인해 주세요.':r.error==='short'?'일한 기간이 1년이 안 돼서 법정 퇴직금이 생기지 않아요.':'임금과 통상임금 산정시간을 확인해 주세요.';return;}
  out('total').textContent=f(r.total);out('days').textContent=r.days.toLocaleString('ko-KR')+'일';out('average').textContent=f(r.average);out('ordinary').textContent=f(r.ordinary);out('note').textContent=r.ordinary>r.average?'통상임금이 평균임금보다 커서 통상임금으로 계산했어요.':'평균임금이 통상임금보다 커서 평균임금으로 계산했어요.';
 }
 sev.addEventListener('input',run);sev.addEventListener('change',run);
 check.addEventListener('change',run);run();
}
function openHash(){
 let id;try{id=decodeURIComponent(location.hash.slice(1))}catch{return}
 if(!id)return;
 if(id==='severance-pay-detail')id='monthly';
 const el=document.getElementById(id);if(!el)return;
 if(id==='monthly'&&sev){const c=q(sev,'#varied-pay');c.checked=true;c.dispatchEvent(new Event('change',{bubbles:true}));}
 let parent=el;while(parent){if(parent.tagName==='DETAILS')parent.open=true;parent=parent.parentElement;}
 requestAnimationFrame(()=>el.scrollIntoView({block:'start'}));
}
window.addEventListener('hashchange',openHash);openHash();
const wageLabel=document.getElementById('lblMain');
if(wageLabel){
 const clean=()=>{if(wageLabel.firstChild?.nodeType===3)wageLabel.firstChild.nodeValue=wageLabel.firstChild.nodeValue.replace('(원, 세전)','(세전)').replace('(원)','').trim();};
 for(const id of ['m1','m2'])document.getElementById(id)?.addEventListener('click',clean);clean();
}
})();
