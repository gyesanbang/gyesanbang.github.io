(function(){
'use strict';
const maxWon=1e12, limit=40, won=new Intl.NumberFormat('ko-KR'), dayMS=86400000;
function dateStamp(raw){
 if(typeof raw!=='string'||!/^(19|20)\d{2}-\d{2}-\d{2}$/.test(raw))return NaN;
 const t=Date.parse(raw+'T00:00:00Z');
 return Number.isFinite(t)&&new Date(t).toISOString().slice(0,10)===raw?t:NaN;
}
function amount(raw){
 const s=String(raw??'').trim();
 if(!/^(?:\d+|\d{1,3}(?:,\d{3})+)$/.test(s))return NaN;
 const n=Number(s.replaceAll(',',''));
 return Number.isSafeInteger(n)&&n<=maxWon?n:NaN;
}
function calculateCashCalendar({opening,start,end,salary,order,events}={}){
 const a=dateStamp(start),b=dateStamp(end),base=amount(opening),pay=amount(salary);
 if(!Number.isFinite(a)||!Number.isFinite(b)||a>b||b-a>366*dayMS)throw Error('첫 월급날은 시작일 이후 1년 이내로 입력해 주세요.');
 if(!Number.isFinite(base)||!Number.isFinite(pay))throw Error('시작 잔액과 첫 월급은 0원 이상, 1조 원 이하의 정수로 입력해 주세요.');
 if(!['out-first','in-first'].includes(order)||!Array.isArray(events)||events.length>limit)throw Error('입출금 순서나 일정 개수를 확인해 주세요.');
 const items=events.map((e,i)=>{
  const day=dateStamp(e?.day),sum=amount(e?.amount);
  if(day<a||day>b||!Number.isFinite(day))throw Error((i+1)+'번 일정은 시작일과 첫 월급날 사이여야 해요.');
  if(!Number.isFinite(sum)||sum<=0||!['out','in','maybe'].includes(e?.kind))throw Error((i+1)+'번 일정의 종류와 0원보다 큰 금액을 확인해 주세요.');
  return {day:e.day,kind:e.kind,amount:sum,label:typeof e.label==='string'?e.label.trim().slice(0,40):''};
 });
 if(pay>0)items.push({day:end,kind:'in',amount:pay,label:'새 회사 첫 월급'});
 const evaluate=includeMaybe=>{
  const groups=new Map([[start,[]],[end,[]]]);
  items.forEach(e=>{if(includeMaybe||e.kind!=='maybe'){if(!groups.has(e.day))groups.set(e.day,[]);groups.get(e.day).push(e);}});
  let balance=base,floor=base,floorDay=start,firstShort='',received=0,spent=0;
  const rows=Array.from(groups).sort(([x],[y])=>x.localeCompare(y)).map(([day,list])=>{
   const incoming=list.filter(x=>x.kind!=='out').reduce((s,e)=>s+e.amount,0);
   const outgoing=list.filter(x=>x.kind==='out').reduce((s,e)=>s+e.amount,0);
   const begin=balance;balance+=incoming-outgoing;received+=incoming;spent+=outgoing;
   const dayLow=order==='out-first'?begin-outgoing:Math.min(begin,balance);
   if(dayLow<floor){floor=dayLow;floorDay=day;}
   if(dayLow<0&&!firstShort)firstShort=day;
   return {day,incoming,outgoing,balance,dayLow,labels:list.map(x=>x.label).filter(Boolean)};
  });
  return {rows,firstShort,floor,floorDay,needed:Math.max(0,-floor),endBalance:balance,received,spent};
 };
 const confirmed=evaluate(false);
 return {confirmed,withExpected:items.some(e=>e.kind==='maybe')?evaluate(true):null,days:(b-a)/dayMS+1};
}
// Fixed public example shared by the guide and the calculator. URL input selects it only by ID.
function guideExample(key){
 if(key!=='jan-2027')return null;
 return {opening:'250,000',start:'2027-01-01',end:'2027-01-25',salary:'2,100,000',order:'out-first',events:[
  {day:'2027-01-05',kind:'out',amount:'450,000',label:'월세'},
  {day:'2027-01-12',kind:'out',amount:'320,000',label:'카드값'},
  {day:'2027-01-20',kind:'out',amount:'150,000',label:'생활비'}
 ]};
}
if(typeof module!=='undefined'&&module.exports)module.exports={calculateCashCalendar,dateStamp,guideExample};
if(typeof document==='undefined')return;
const el=id=>document.getElementById(id),form=el('cash-form');
if(!form)return;
const error=el('cash-error'),results=el('cash-results'),rows=el('cash-events'),add=el('cash-add');
const today=new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Seoul',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
const offset=(s,d)=>new Date(dateStamp(s)+d*dayMS).toISOString().slice(0,10);
const currency=n=>won.format(n)+'원';
let example=false,extraVisible=false;const showExtra=el('cash-show-extra');
function updateRowNames(){
 rows.querySelectorAll('.cash-event').forEach((r,i)=>{r.querySelector('legend').textContent='입출금 '+(i+1);r.querySelector('[data-remove]').setAttribute('aria-label',(i+1)+'번 일정 삭제');r.hidden=i>=2&&!extraVisible;});if(showExtra){showExtra.hidden=rows.childElementCount<=2;showExtra.setAttribute('aria-expanded',String(extraVisible));showExtra.textContent=extraVisible?'추가 일정 접기':'추가 일정 '+(rows.childElementCount-2)+'개 포함 · 펼치기';}
 add.disabled=rows.childElementCount>=limit;
 el('cash-row-count').textContent=rows.childElementCount+' / '+limit+'개';
}
function createRow({day='',kind='out',amount='',label=''}={},focus=false){
 if(rows.childElementCount>=limit)return;
 const node=el('cash-event-template').content.firstElementChild.cloneNode(true);
 node.querySelector('[data-day]').value=day;
 node.querySelector('[data-kind]').value=kind;
 node.querySelector('[data-amount]').value=amount;
 node.querySelector('[data-label]').value=label;
 node.querySelector('[data-remove]').addEventListener('click',()=>{
  const adjacent=node.nextElementSibling||node.previousElementSibling;
  node.remove();updateRowNames();invalidate();run(false);(adjacent?.querySelector('[data-day]')||add).focus();
 });
 rows.append(node);updateRowNames();
 if(focus)node.querySelector('[data-day]').focus();
}
function invalidate(){results.hidden=true;error.textContent='';example=false;el('cash-example-state').textContent='';}
function setBlank(){
 invalidate();form.reset();el('cash-start').value=today;rows.replaceChildren();extraVisible=false;createRow();createRow();
}
function setExample(){
 setBlank();const start=today;
 el('cash-opening').value='700,000';el('cash-end').value=offset(start,22);el('cash-salary').value='2,000,000';
 rows.replaceChildren();createRow({day:offset(start,4),amount:'450,000',label:'카드값'});
 createRow({day:offset(start,9),amount:'600,000',label:'월세'});
 createRow({day:offset(start,16),kind:'maybe',amount:'500,000',label:'이전 회사 정산 예정'});
 example=true;
 el('cash-example-state').textContent='예시를 넣었어요. 내 날짜와 금액으로 바꿔 계산해 보세요.';
 run(false);
}
function loadGuideExample(config){
 setBlank();
 for(const field of ['start','end','opening','salary','order'])el('cash-'+field).value=config[field];
 rows.replaceChildren();config.events.forEach(event=>createRow(event));
 example=true;
 el('cash-example-state').textContent='브리핑의 가상 예시를 넣었어요. 실제로 쓸 때는 날짜와 금액을 바꾸거나 비우기를 눌러 주세요.';
 run(false);
}
function run(focus=true){
 try{
  const events=Array.from(rows.children).map(r=>({day:r.querySelector('[data-day]').value,kind:r.querySelector('[data-kind]').value,amount:r.querySelector('[data-amount]').value,label:r.querySelector('[data-label]').value})).filter(e=>e.day||e.amount.trim()||e.label.trim());
  const order=el('cash-order').value;
  const result=calculateCashCalendar({opening:el('cash-opening').value,start:el('cash-start').value,end:el('cash-end').value,salary:el('cash-salary').value||'0',order,events});
  const r=result.confirmed;
  el('cash-needed').textContent=r.needed?'추가로 필요한 시작 잔액 '+currency(r.needed):'입력한 일정에는 잔액 부족이 없어요';
  el('cash-first').textContent=r.firstShort?r.firstShort+' 처음 부족 · '+r.floorDay+' 가장 많이 부족':'부족이 확인된 날 없음';
  el('cash-end-balance').textContent='첫 월급날 마감 잔액 '+currency(r.endBalance);
  el('cash-assumption').textContent=(example?'가상 예시 · ':'')+'확정 입금 기준 · 시작일에는 첫 거래 직전 잔액 · 같은 날 '+(order==='out-first'?'지출 먼저':'입금 먼저')+' 반영';
  const alt=result.withExpected,x=el('cash-alt');
  x.hidden=!alt;x.textContent=alt?'미확정 입금이 입력일에 들어온다면: '+(alt.firstShort?alt.firstShort+' 첫 부족 · '+currency(alt.needed)+' 추가 필요':'이 경우에는 잔액 부족 없음')+' (예정대로 들어온다는 가정)':'';
  el('cash-rows').replaceChildren(...r.rows.map(e=>{
   const tr=document.createElement('tr');if(e.dayLow<0)tr.dataset.short='true';
   for(const [i,v] of [e.day,e.labels.join(' · ')||'—',currency(e.incoming),currency(e.outgoing),currency(e.balance),currency(e.dayLow)].entries()){
    const td=document.createElement(i===0?'th':'td');if(i===0)td.scope='row';td.textContent=v;tr.append(td);
   }return tr;
  }));
  error.textContent='';results.hidden=false;if(focus)el('cash-needed').focus();
 }catch(e){results.hidden=true;error.textContent=e.message;}
}
form.addEventListener('submit',e=>{e.preventDefault();run();});
form.addEventListener('input',()=>{invalidate();run(false)});form.addEventListener('change',()=>{invalidate();run(false)});
showExtra?.addEventListener('click',()=>{extraVisible=!extraVisible;updateRowNames();});
add.addEventListener('click',()=>{extraVisible=true;createRow({},true);invalidate();run(false);});
el('cash-reset').addEventListener('click',()=>{setBlank();el('cash-opening').focus();});
el('cash-example').addEventListener('click',()=>loadGuideExample(guideExample('jan-2027')));
const exampleFromGuide=guideExample(new URLSearchParams(location.search).get('example'));
if(exampleFromGuide)loadGuideExample(exampleFromGuide);else loadGuideExample(guideExample('jan-2027'));
form.querySelectorAll('button').forEach(x=>{if(x.id!=='cash-add')x.disabled=false;});
})();
