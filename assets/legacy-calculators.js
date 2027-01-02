(function(){
// Effective minimum wage (Korea). Official notice 2026-60.
var koreaDay=new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Seoul',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
var wageYear=koreaDay.slice(0,4), statutoryWages=Object.fromEntries(Object.entries(window.GSB_RATES).map(([year,rate])=>[year,rate.minWage])), statutoryWage=statutoryWages[wageYear] || statutoryWages[Object.keys(statutoryWages).sort().filter(function(y){return y<=wageYear;}).pop()];
var wageText=function(n){return Number(n).toLocaleString('en-US');};

var NUL=document.createElement("canvas");NUL.appendChild(document.createTextNode(""));var $=function(i){return document.getElementById(i)||NUL};var PG=document.body.getAttribute("data-page")||"home",BASE="/",SLUG={"wage": "wage-calculator", "holiday": "weekly-holiday-pay", "ordinary": "ordinary-wage", "ot": "overtime-pay", "annual": "annual-leave-days", "avgw": "average-wage", "loan": "loan-repayment", "cardinst": "card-installment", "shopbudget": "shopping-budget", "cashgap": "first-paycheck-calendar", "leave": "annual-leave-pay", "idle": "business-suspension-pay", "mat": "maternity-leave-pay", "parental": "parental-leave-pay", "daily": "prorated-pay", "dismiss": "dismissal-pay", "late": "late-payment-interest", "sev1": "severance-pay", "dc": "retirement-pension-dc", "sevtax": "severance-tax", "ui": "unemployment-benefit", "ins4": "insurance", "comp": "compound-interest", "rate": "interest-rate", "fx": "usd-cash-rate", "gold": "gold-price", "army": "military-service", "scan": "scan-converter", "imgconv": "image-converter", "pdfconv": "pdf-converter", "contract": "labor-contract", "privacy": "privacy", "terms": "terms", "about": "about", "contact": "contact"},U=function(i){return i==="home"?(BASE||"./"):BASE+SLUG[i]+"/"};
var ids=["home","wage","holiday","gen","scan","imgconv","pdfconv","contract","fx","cardinst","shopbudget","cashgap","privacy","terms","about","contact"],ttl={fx:"달러·엔화 환전 예상액 계산기 · 계산방",parental:"육아휴직급여 예상액 계산기 · 계산방",contract:"근로계약서 자동작성 · 계산방",imgconv:"이미지 변환 · 계산방",pdfconv:"PDF 변환 · 계산방",scan:"스캔 변환 · 계산방",holiday:"주휴수당 계산기 · 계산방",home:"계산방 · 생활 계산기 모음",wage:"임금 계산기 (시급·월급) · 계산방",privacy:"개인정보처리방침 · 계산방",terms:"이용약관 · 계산방",about:"운영자 소개 · 계산방",contact:"문의하기 · 계산방"};
function route(){
 var h=PG,c=L.find(function(x){return x.id===h}),id=c&&!c.page?'gen':ids.indexOf(h)>0&&h!=='gen'?h:'home';
 if(id==='gen')renderGen(c);
 ids.forEach(function(i){$(i).hidden=i!==id});
 var sb=document.getElementById('sb');
 if(sb){
  sb.innerHTML=id==='gen'?(c.ex||''):(SB[id]||'');
  var outer=sb.closest('.tool-explainer');if(outer)outer.hidden=!sb.innerHTML.trim();
 }
 if(id==='wage'){$('main').value=wageText(statutoryWage);$('minw').value=wageText(statutoryWage);calc()}
 if(id==='holiday'){if($('hMain').value===$('hMain').defaultValue)$('hMain').value=wageText(statutoryWage);calcH()}
 if(id==='fx')fxInit();
}


var mode=1,f=function(n){return Math.round(n).toLocaleString("ko-KR")+"원"};
var wageModeAmounts={};
function setMode(m){if(mode===m)return;wageModeAmounts[mode]=$('main').value;mode=m;$("m1").setAttribute("aria-pressed",m===1);$("m2").setAttribute("aria-pressed",m===2);
$("lblMain").firstChild.nodeValue=m===1?"시급 (원)":"월급 (원, 세전)";$("main").value=Object.hasOwn(wageModeAmounts,m)?wageModeAmounts[m]:m===1?wageText(statutoryWage):wageText(statutoryWage*209);calc()}
function readOptionalWon(raw){
  if(raw.trim()==='')return null;
  var n=gsbNumeric(raw);
  return Number.isSafeInteger(n)&&n>=0&&n<=1000000000000?n:NaN;
}
function paycheckAmounts(base,extra,gross,deductions,deposit){
  var expected=Math.round(base)+(extra===null?0:extra);
  return {expected:expected,grossGap:gross===null?null:gross-expected,net:gross===null||deductions===null?null:gross-deductions,depositGap:gross===null||deductions===null||deposit===null?null:deposit-(gross-deductions)};
}
function paycheckNextSteps(a,inputs){
 var steps=[];
 if(a.grossGap<0)steps.push('세전 금액이 적다면: 명세서의 급여 산정 기간과 기본급부터 확인하세요. 같은 기간을 비교했다면 별도 지급되는 주휴·연장·야간·휴일수당이 지급 항목에 들어갔는지 보세요.');
 if(a.grossGap>0)steps.push('세전 금액이 많다면: 명세서에 상여금·식대·별도 수당이 더해졌는지 보세요. 위 월급에 이미 들어간 항목은 별도 지급액에 다시 넣지 마세요.');
 if(a.depositGap<0)steps.push('입금액이 적다면: 같은 급여일의 입금 내역을 먼저 확인하세요. 여러 계좌나 여러 건으로 나눠 받았다면 합산하고, 그래도 차이가 나면 명세서의 공제합계와 차인지급액으로 급여 담당자에게 확인하세요.');
 if(a.depositGap>0)steps.push('입금액이 많다면: 급여 외 별도 입금(출장비 정산 등)이 섞였는지 확인하고, 같은 달 급여에 해당하는 입금만 합산하세요.');
 if(a.grossGap===null)steps.push('명세서에서 세전 지급총액을 찾아 넣으면 예상액과 비교할 수 있어요.');
 else if(a.depositGap===null&&inputs[3]!==null)steps.push('실제 입금액과 비교하려면 명세서의 공제합계를 넣어 주세요. 공제 항목이 없다면 0원을 입력하세요.');
 else if(a.depositGap===null)steps.push('실제 입금도 확인하려면 같은 급여일의 공제합계와 입금액을 넣어 주세요.');
 if(a.grossGap===0&&a.depositGap===0)steps.push('세전 지급총액과 입금액이 모두 입력한 기준과 일치해요. 수당이나 공제 항목의 적정성까지 확인한 것은 아니에요.');
 return steps;
}
function wageExample(mode,amount,hours,days,includeHoliday,minimum){
 return amount===(mode===1?minimum:minimum*209)&&hours===8&&days===5&&includeHoliday;
}
function textEl(tag,text,className){
 var e=document.createElement(tag);if(text!==null)e.textContent=text;if(className)e.className=className;return e;
}
function updatePaycheck(base,example){
 var out=document.getElementById('paycheck-result');if(!out)return;
 var inputs=['pc-extra','pc-gross','pc-deductions','pc-deposit'].map(function(i){var field=$(i);return field.validity.badInput?NaN:readOptionalWon(field.value)});
 out.replaceChildren();
 var msg=!Number.isFinite(base)?'위에서 계산한 시급·월급과 근무시간을 먼저 확인해 주세요.':inputs.some(Number.isNaN)?'금액은 0원 이상, 1조 원 이하의 원 단위 정수로 입력해 주세요.':'';
 if(msg){out.appendChild(textEl('p',msg,'warn'));return}
 var a=paycheckAmounts(base,inputs[0],inputs[1],inputs[2],inputs[3]);
 function gap(n){return n===0?'차이 없음':f(Math.abs(n))+(n>0?' 많음':' 적음')}
 function card(title,summary,detail){
  var item=textEl('div',null,'paycheck-card');
  item.append(textEl('h3',title),textEl('strong',summary),textEl('p',detail));
  out.appendChild(item);
 }
 out.appendChild(textEl('p',(example?'예시 근무조건':'입력한 근무조건')+' 기준 세전 예상액: '+f(a.expected)+' (월급 '+f(base)+' + 별도 지급액 '+f(inputs[0]||0)+')','result-badge paycheck-basis'));
 card('세전 지급액 차이',a.grossGap===null?'미입력':gap(a.grossGap),a.grossGap===null?'명세서에서 세전 지급총액을 입력해 주세요.':'명세서 '+f(inputs[1])+' · 예상 '+f(a.expected));
 var invalidNet=a.net!==null&&a.net<0;
 card('통장 입금액 차이',invalidNet?'입력 확인':a.depositGap===null?'미입력':gap(a.depositGap),
   invalidNet?'공제합계가 지급총액보다 커요. 명세서의 두 금액을 확인해 주세요.':a.depositGap===null?'명세서 공제합계와 실제 입금액을 입력해 주세요.':'실제 입금 '+f(inputs[3])+' · 명세서상 실수령 '+f(a.net));
 var next=textEl('div',null,'paycheck-card paycheck-next'),list=textEl('ul',null);
 next.append(textEl('h3','다음으로 확인할 항목'),list);
 var steps=paycheckNextSteps(invalidNet?Object.assign({},a,{depositGap:null}):a,inputs);
 if(invalidNet)steps=steps.filter(function(t){return !t.includes('공제합계')}).concat('입금액 비교 전에 명세서의 지급총액과 공제합계를 맞춰 주세요.');
 steps.forEach(function(t){list.appendChild(textEl('li',t))});out.appendChild(next);
}
function basicWorkHoursIssue(h,d){
 if(!(h>0)||!Number.isInteger(d)||d<1||d>7)return '하루 시간과 주 근무일수를 확인해 주세요.';
 if(h>8||h*d>40)return '이 계산기는 하루 8시간·주 40시간 이내의 정규 근무를 기준으로 해요. 연장근로와 휴게시간을 뺀 계약서상 소정근로시간을 입력해 주세요.';
 return '';
}
function restHours(weekly,ordinaryDays){return weekly/([5,6].includes(ordinaryDays)?ordinaryDays:5)}
function calc(){
var v=gsbNumeric($("main").value),h=gsbNumeric($("hpd").value),d=gsbNumeric($("dpw").value),mw=gsbNumeric($("minw").value);
var big=$("big"),rows=$("rows"),warn=$("warn");warn.hidden=true;
var receiptContext=document.getElementById('wage-result-context'),receiptExplain=document.getElementById('wage-result-explain');
var ordinaryDays=gsbNumeric($("wage-rest-days").value)||5;
var example=ordinaryDays===5&&wageExample(mode,v,h,d,$("jh").checked,statutoryWage),badge=document.getElementById('wage-basis');
if(badge)badge.textContent=example?'예시 결과 · 시급과 근무시간을 내 조건으로 바꿔 보세요.':'입력한 근무조건으로 계산한 결과';
var inputIssue=!(Number.isSafeInteger(v)&&v>0&&v<=1000000000000)?'0원 초과, 1조 원 이하의 금액을 원 단위로 입력해 주세요.':basicWorkHoursIssue(h,d);
if(inputIssue){if(receiptContext)receiptContext.hidden=true;if(receiptExplain)receiptExplain.hidden=true;big.textContent="근무조건을 다시 확인해 주세요";rows.innerHTML="";warn.hidden=false;warn.textContent=inputIssue;if(badge)badge.textContent='';updatePaycheck(null);return}
var wk=h*d,jh=($("jh").checked&&wk>=15)?restHours(wk,ordinaryDays):0;
var standard=wk===40&&jh===8,mo=standard?209:(wk+jh)*365/7/12,hourly;
if(mode===1){hourly=v;big.textContent="예상 월급 "+f(v*mo)}else{hourly=v/mo;big.textContent="환산 시급 "+f(hourly)}
if(receiptContext){receiptContext.hidden=false;receiptContext.textContent='세전 · '+(jh?'주휴 포함':'주휴 미포함')}
if(receiptExplain)receiptExplain.hidden=false;
rows.innerHTML="<dt>주 소정근로시간</dt><dd>"+wk.toFixed(1)+"시간</dd><dt>주휴시간</dt><dd>"+jh.toFixed(1)+"시간</dd><dt>월 환산시간</dt><dd>"+(standard?"209시간 (공식 월 환산 기준)":mo.toFixed(1)+"시간 (월평균)")+"</dd><dt>주급"+(jh?"(주휴 포함)":"(주휴 미포함)")+"</dt><dd>"+f(hourly*(wk+jh))+"</dd><dt>연봉 환산(세전)</dt><dd>"+f(hourly*mo*12)+"</dd><dt>적용 시급</dt><dd>"+f(hourly)+"</dd>";
updatePaycheck(mode===1?v*mo:v,example);
if(mw>0&&hourly<mw){warn.hidden=false;warn.textContent="적용 시급이 기준 최저시급("+f(mw)+")보다 낮아요. 비교용 환산값이에요. 실제 최저임금 적용 여부는 아래 공식 모의계산과 대조해 보세요."}}
["main","hpd","dpw","minw","jh","wage-rest-days","pc-extra","pc-gross","pc-deductions","pc-deposit"].forEach(function(i){$(i).addEventListener("input",calc)});
$("m1").onclick=function(){setMode(1)};$("m2").onclick=function(){setMode(2)};
var CATS=['급여·노동','퇴직·실업','세금·보험','투자·금융','병역','문서 도구'],G;
function P(i,c,n){return{id:i,cat:c,name:n,page:1}}function S(c,n){return{cat:c,name:n,soon:1}}function D(i,c,n,fl,fn,nt,inf,ex,gd){return{id:i,cat:c,name:n,fields:fl,fn:fn,note:nt,info:inf,ex:ex,gd:gd}}
var KK='<svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true"><path fill="#191919" d="M12 3C6.5 3 2 6.6 2 11c0 2.8 1.8 5.3 4.6 6.7l-1 3.7c-.1.3.3.6.6.4l4.3-2.8c.5.1 1 .1 1.5.1 5.5 0 10-3.6 10-8S17.5 3 12 3z"/></svg>';
var SH='<div class="share"><button type="button" class="kk">'+KK+'카카오톡 공유</button><button type="button" class="cp">링크 복사</button></div>';
var SB={home:'<h3>'+wageYear+'년 기준 숫자</h3><p>최저시급 '+wageText(statutoryWage)+'원<br>일급 '+wageText(statutoryWage*8)+'원 (8시간)<br>월 환산 '+wageText(statutoryWage*209)+'원 (주 40시간, 209시간)</p><h3>4대보험 근로자 부담 요율</h3><p>국민연금 5.00%<br>건강보험 3.595%<br>고용보험 1.0%</p><h3>많이 찾는 계산기</h3><div class="qk"><a href="#wage">임금 계산</a><a href="#holiday">주휴수당</a><a href="#ordinary">통상임금</a><a href="#sev1">퇴직금</a><a href="#ui">실업급여</a><a href="#ins4">4대보험료</a><a href="#comp">복리 계산</a><a href="#fx">달러 환전 예상액</a></div><p style="font-size:12px">요율과 기준액은 매년 바뀌어요. 공식 기관 안내와 함께 확인하세요.</p>',fx:'<h3>계산 방법</h3><p>살 때 환율 = 기준환율 × (1 + 살 때 스프레드)<br>팔 때 환율 = 기준환율 × (1 − 팔 때 스프레드)</p><h3>계산 예시</h3><p>기준환율 1,400원, 스프레드 1.75% → 살 때 1,424.5원, 팔 때 1,375.5원</p>',contract:'<h3>작성 순서</h3><p>사업장과 근로자 정보, 근로 조건, 임금을 입력하면 오른쪽 아래 미리보기가 바로 바뀌어요. 확인한 뒤 PDF나 텍스트로 저장해 양쪽이 서명하세요.</p><h3>꼭 확인하세요</h3><p>이 계약서는 참고용 양식이에요. 실제 사용 전에 내용을 꼼꼼히 읽고 필요하면 노무사 등 전문가의 검토를 받으세요.</p>',imgconv:'<h3>사용 방법</h3><p>이미지 선택, 형식 선택, 필요하면 가로 크기 줄이기, 저장 순서예요.</p>',pdfconv:'<h3>사용 방법</h3><p>이미지를 여러 장 고르고, 순서를 정한 뒤 PDF로 저장하세요. 선택한 순서대로 한 페이지씩 들어가요.</p>',scan:'<h3>사용 방법</h3><p>사진 선택, 변환 방식 선택, 이미지 또는 PDF로 저장하는 순서예요.</p>',wage:'<h3>계산 방법</h3><p>월 환산시간 = (주 소정근로시간 + 주휴시간) × 365 ÷ 7 ÷ 12</p><h3>계산 예시</h3><p>시급 '+wageText(statutoryWage)+'원, 주 40시간이면 '+wageText(statutoryWage)+' × 209시간 = '+wageText(statutoryWage*209)+'원</p>',holiday:'<h3>계산 방법</h3><p>주휴시간 = 주 소정근로시간 ÷ 40 × 8 (최대 8시간)<br>주휴수당 = 시급 × 주휴시간</p><h3>계산 예시</h3><p>시급 '+wageText(statutoryWage)+'원, 주 5일 8시간이면 '+wageText(statutoryWage)+' × 8 = '+wageText(statutoryWage*8)+'원</p>'};
function sev(v){
 var monthly=v.pm===1,dated=v.pm===2,whole=function(n,min,max){return Number.isSafeInteger(n)&&n>=min&&n<=max};
 var money=function(n){return whole(n,0,1000000000000)},DAY=86400000;
 var d=monthly?v.d1+v.d2+v.d3:v.pd,p=monthly?v.a1+v.a2+v.a3:v.p3,svc=v.svc,short=false;
 if(dated){
  function utc(x){return Number.isFinite(+x)?Date.UTC(x.getFullYear(),x.getMonth(),x.getDate()):NaN}
  function monthsBefore(ms,n){var q=new Date(ms),y=q.getUTCFullYear(),m=q.getUTCMonth()-n;return Date.UTC(y,m,Math.min(q.getUTCDate(),new Date(Date.UTC(y,m+1,0)).getUTCDate()))}
  var from=utc(v.start),out=utc(v.lastDay)+DAY;
  svc=(out-from)/DAY;
  if(!whole(svc,1,36500)||!money(v.pay)||v.pay<=0)return badRule('입사일·마지막 근무일·월급을 확인해 주세요');
  short=monthsBefore(out,12)<from;
  d=(out-monthsBefore(out,3))/DAY;p=v.pay*3;
 }else{
  if(!(monthly?[v.d1,v.d2,v.d3].every(function(x){return whole(x,1,31)})&&[v.a1,v.a2,v.a3].every(money):whole(v.pd,1,92)&&money(v.p3)))return badRule('최근 3개월 임금·일수를 확인해 주세요');
  short=svc<365;
 }
 if(d>92||d<=0||p<=0||!whole(svc,1,36500)||![v.bonus,v.leave,v.ord,v.fixed].every(money)||!usableNumber(v.hours,0.01,744)||!usableNumber(v.day,0.01,24))
  return{big:'임금과 기간을 확인해 주세요',rows:[],warn:'임금은 원 단위, 일수는 양의 정수로 입력해 주세요. 최근 3개월 총일수는 92일 이하여야 해요.'};
 if(short)return{big:'예상 퇴직금 0원',rows:[['재직일수',svc+'일']],warn:'계속근로기간이 1년 미만이라 법정 퇴직금 지급 요건을 충족하지 않아요.'};
 var avg=(p+v.bonus/4+v.leave/4)/d,ordinary=v.ord||v.fixed/v.hours*v.day,applied=Math.max(avg,ordinary),estimate=applied*30*svc/365,notes=[];
 if(v.ord===0&&v.fixed>0)notes.push('월 통상임금과 근로시간으로 1일 통상임금을 추산했어요.');
 if(ordinary>avg)notes.push('통상임금이 평균임금보다 높아 통상임금으로 계산했어요.');
 if(ordinary===0)notes.push('통상임금이 모두 0원이므로 평균임금으로만 추산했어요. 통상임금과 근로시간을 확인해 입력하세요.');
 notes.push('주 15시간 이상 등 지급 요건 충족을 가정해요. 날짜 방식은 최근 3개월 임금이 같은 경우의 예시예요.');
 return{big:'예상 퇴직금 '+f(estimate),rows:[['최근 3개월 임금 합계',f(p)],['최근 3개월 일수',d+'일'],['1일 평균임금',f(avg)],['1일 통상임금',f(ordinary)],['적용 1일 임금',f(applied)],['재직일수',svc+'일']],warn:notes.join(' ')};
}
var bf=[['bonus','산정에 포함되는 연간 상여금',0,'원'],['leave','산정에 포함되는 연간 연차수당',0,'원'],['svc','재직일수',1095,'일'],['fixed','월 통상임금(기본급·해당 수당)',2500000,'원'],['hours','월 통상임금 산정 기준시간',209,'시간'],['day','1일 소정근로시간',8,'시간'],['ord','1일 통상임금 (직접 알고 있을 때, 우선 적용)',0,'원']];
var ruleSources={
 labor:'https://www.law.go.kr/lsLinkCommonInfo.do?chrClsCd=010202&lsJoLnkSeq=1027156649',
 ordinary:'https://www.moel.go.kr/info/lawinfo/instruction/view.do?bbs_seq=20250200285',
 court:'https://www.scourt.go.kr/portal/news/NewsViewAction.work?gubun=6&pageIndex=1&searchOption=&searchWord=&seqnum=2743',
 maternity:'https://www.work24.go.kr/cm/c/f/1100/selecSystInfo.do?systClId=SC00000246&systId=SI00000406',
 pension:'https://www.nps.or.kr/pnsinfo/ntpsklg/getOHAF0016M0.do?menuId=MN24001108',
 pensionLimits:'https://nps.or.kr/pnsinfo/ntpsklg/getOHAF0038M0.do?menuId=MN24001113&tab=tab5',
 healthLimits:'https://www.law.go.kr/admRulLsInfoP.do?admRulSeq=2100000270472',
 healthRate:'https://www.mohw.go.kr/gallery.es?act=view&bid=0003&list_no=380402&mid=a10607030000',
 careRate:'https://www.mohw.go.kr/gallery.es?act=view&bid=0003&list_no=380579&mid=a10606030000'
};
function usableNumber(n,min,max){return Number.isFinite(n)&&n>=min&&n<=max}
function badRule(title){return{big:title,rows:[]}}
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
function maternityRule(v){
 if(![90,100,120].includes(v.tw)||![0,1].includes(v.co)||![0,1].includes(v.eligible)||
  !usableNumber(v.pay,1,1e12)||!usableNumber(v.cap,1,1e12)||!usableNumber(v.flo,0,v.cap))
  return badRule('통상임금과 고용보험 상·하한을 확인해 주세요');
 var initial=v.tw===120?75:60,rest=v.tw-initial,d=v.pay/30,benefit=Math.min(Math.max(v.pay,v.flo),v.cap)/30;
 var gDays=v.eligible?(v.co?rest:v.tw):0,gFirst=v.eligible&&!v.co?benefit*initial:0;
 var gRest=v.eligible?benefit*rest:0,company=Math.max(0,d*initial-gFirst);
 return{big:'휴가 기간 예상 지급 합계 '+f(gFirst+gRest+company),
 rows:[['전체 휴가',v.tw+'일'],['최초 유급 구간',initial+'일'],['고용보험 지원 기간',gDays+'일'],
 ['최초 '+initial+'일 · 고용보험',f(gFirst)],['최초 '+initial+'일 · 회사 부담',f(company)],
 ['이후 '+rest+'일 · 고용보험',f(gRest)]],
 warn:v.eligible?'지원 요건을 충족한다는 가정이에요. 회사의 대위 신청이나 지급 일정에 따라 통장에 들어오는 방식은 달라질 수 있어요.':'고용보험 지원 없이 회사의 최초 유급기간만 계산했어요. 계약에 따른 추가 지급은 포함하지 않아요.'};
}
var rates=window.GSB_RATES;
function insPeriod(year,label,limits,note){var r=rates[year];return {label:label,period:label.split(' (')[0],np:r.pension*100,hi:r.health*100,lt:+(r.care*100).toFixed(5),ei:r.employment*100,npLo:limits&&limits.min,npHi:limits&&limits.max,healthMin:r.healthMin,healthMax:r.healthMax,note:note||''}}
var insurancePeriods=[
 insPeriod(2026,'2026년 1~6월',rates[2026].pensionJanJun),
 insPeriod(2026,'2026년 7~12월',{min:rates[2026].pensionMin,max:rates[2026].pensionMax}),
 insPeriod(2027,'2027년 1~6월',{min:rates[2027].pensionMin,max:rates[2027].pensionMax}),
 insPeriod(2027,'2027년 7~12월 (요율 참고)',null,'2027년 하반기 국민연금 상·하한은 고시 확인 전이에요.')
];
function insuranceDefault(iso){
 var ym=Number(iso.slice(0,7).replace('-',''));
 if(ym>=202607&&ym<=202612)return 1;
 if(ym>=202701&&ym<=202706)return 2;
 if(ym>=202707&&ym<=202712)return 3;
 return ym<202607?0:3;
}
function insuranceRule(v){
 var k=insurancePeriods[v.period];
 if(!k)return badRule('보험료 적용 시기를 골라 주세요');
 var rates=[['국민연금 근로자 부담률',v.np+'%'],['건강보험 근로자 부담률',v.hi+'%'],['장기요양보험료율 (건강보험료 대비)',v.lt+'%'],['고용보험 근로자 부담률',v.ei+'%']];
 if(!['np','hi','lt','ei'].every(function(key){return usableNumber(v[key],0,100)}))
  return badRule('요율은 0~100% 사이로 입력해 주세요');
 if(k.npLo===null)return{big:'확인된 요율만 표시',rows:[['보험료 적용 기간',k.period]].concat(rates),warn:k.note};
 if(!usableNumber(v.pay,1,1e12))return badRule('월 보수를 확인해 주세요');
 var bp=Math.floor(Math.min(k.npHi,Math.max(k.npLo,v.pay))/1000)*1000;
 var cut10=function(n){return Math.floor(n/10+1e-6)*10};
 var a=cut10(bp*v.np/100),h=v.hi?cut10(Math.max(k.healthMin,Math.min(k.healthMax,v.pay*v.hi/100))):0,l=cut10(h*v.lt/100),e=cut10(v.pay*v.ei/100),t=a+h+l+e;
 return {big:'월 근로자 부담 합계 '+f(t),rows:[['보험료 적용 기간',k.period],['국민연금',f(a)],['건강보험',f(h)],['장기요양보험',f(l)],['고용보험',f(e)],
 ['공제 후 참고 금액 (세금 제외)',f(v.pay-t)],['국민연금 기준소득월액 범위',f(k.npLo)+' ~ '+f(k.npHi)]],
 warn:[k.note,'직장가입자 근로자분의 추정치로, 보험료별 절사나 실제 신고 보수에 따라 달라질 수 있어요.'].filter(Boolean).join(' ')};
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
function uiLimits(year,hours){
 if(!Number.isInteger(hours)||hours<1||hours>8)return null;
 var r=window.GSB_RATES[year];if(!r||!r.jobless)return null;
 return {cap:r.jobless.max,floor:r.minWage*hours*r.jobless.minRate};
}
function jobBenefitRule(v){
 if(!usableNumber(v.avg,1,1e12))return badRule('1일 기초임금일액을 확인해 주세요');
 var A=[120,150,180,210,240],B=[120,180,210,240,270],dd=(v.age?B:A)[v.ins],k=uiLimits(v.uy,v.uh);
 var cap=k?k.cap:v.cap,floor=k?k.floor:v.floor;
 if(!dd||!usableNumber(cap,1,1e12)||!usableNumber(floor,0,cap))return badRule('공식 1일 상한·하한을 확인해 주세요');
 var day=Math.min(cap,Math.max(floor,v.avg*.6));
 return {big:'예상 구직급여 '+f(day*dd),rows:[['수치 기준',k?v.uy+'년 이직 · 1일 '+v.uh+'시간':'직접 입력한 상·하한'],['입력한 1일 기초임금일액',f(v.avg)],['적용 하한 / 상한',f(floor)+' / '+f(cap)],['1일 구직급여',f(day)],['소정급여일수',dd+'일']],warn:'고용보험 수급자격을 인정받았다는 가정이에요. 1일 소정근로시간은 최종 이직 사업장의 인정 시간을 넣으세요.'};
}
function overtimeRule(v){
 if(!usableNumber(v.w,1,1e12)||!['ot','nt','h8','h9'].every(function(k){return usableNumber(v[k],0,744)}))
  return badRule('통상시급과 근로시간을 확인해 주세요');
 var basic=v.w*(v.ot+v.h8+v.h9),extra=v.sz?v.w*(v.ot*.5+v.nt*.5+v.h8*.5+v.h9):0;
 return{big:'기본임금 포함 '+f(basic+extra),rows:[['연장·휴일 시간의 기본임금',f(basic)],['연장근로 가산',f(v.sz?v.w*v.ot*.5:0)],['야간근로 가산',f(v.sz?v.w*v.nt*.5:0)],['휴일근로 가산',f(v.sz?v.w*(v.h8*.5+v.h9):0)],['가산분만 합계',f(extra)]],warn:v.sz?'야간 칸은 가산분만 계산하고, 평일 연장 칸과 휴일 칸에 같은 시간을 중복 입력하지 않아요.':'이 계산은 근로기준법 제56조 일반 가산을 적용하지 않는 경우예요. 단시간근로자 초과근로·계약에 따른 가산은 별도 확인하세요.'};
}
function generalInputIssue(c,v){
 var optional=c.id==='sev1'?(v.pm===2?['p3','pd','a1','a2','a3','d1','d2','d3','svc']:v.pm===1?['p3','pd','start','lastDay','pay']:['a1','a2','a3','d1','d2','d3','start','lastDay','pay']).concat(['bonus','leave','ord']):c.id==='annual'?['full']:c.id==='ui'?['cap','floor']:[];
 var negativeReturn=['comp','dc'].includes(c.id);
 for(var field of c.fields){
  var key=field[0],val=v[key];if(optional.includes(key))continue;
  if(typeof field[2]==='string'){if(!Number.isFinite(+val))return '날짜를 확인해 주세요';continue}
  if(Array.isArray(field[2])){if(!field[2].some(function(p){return p[0]===val}))return '선택한 항목을 확인해 주세요';continue}
  var min=negativeReturn&&key==='r'?-100:0;
  if(!Number.isFinite(val)||val<min||val>1e12)return '빈칸 또는 입력 범위를 확인해 주세요';
 }
 if((c.id==='comp'||c.id==='dc')&&(v.r>100||!usableNumber(v.y??v.yrs,1/12,100)))return '기간과 수익률 범위를 확인해 주세요';
 if(c.id==='rate'&&(!Number.isInteger(v.mo)||v.mo<1||v.mo>1200||v.r>100||v.tax>100))return '개월 수·금리·세율을 확인해 주세요';
 if(c.id==='gold'&&(v.b>100||v.s>100))return '가산율과 차감율은 0~100%로 입력해 주세요';
 if(c.id==='leave'&&!usableNumber(v.hd,0.01,24))return '1일 소정근로시간을 확인해 주세요';
 if(c.id==='late'&&(!Number.isInteger(v.days)||v.rate>100))return '지연일수와 이자율을 확인해 주세요';
 if(c.id==='sevtax'&&!usableNumber(v.y,0.01,100))return '근속연수를 확인해 주세요';
 return '';
}

var ruleNames={dismiss:'해고예고수당 계산기',ordinary:'통상임금 계산기',mat:'출산전후휴가 급여 계산기',ins4:'4대보험료 계산기',daily:'급여 일할 계산'};
var ruleAttrs={
 annual:{basis:'근로기준법 제18조·제60조 · 2026.12.04 확인',links:[['근로기준법 연차 기준','https://www.law.go.kr/LSW/lsLinkCommonInfo.do?chrClsCd=010202&lsJoLnkSeq=1027161139'],['고용노동부 1년 계약 연차 해석','https://www.moel.go.kr/news/enews/report/enewsView.do?news_seq=13052'],['법제처 80% 미만 개근 기준','https://law.go.kr/expcInfoP.do?expcSeq=338795']]},
 ui:{basis:'2025~2027년 이직자 일반 근로자 기준 · 2027.01.02 확인',links:[['고용보험법 시행령 제68조(2027년 시행)','https://www.law.go.kr/법령/고용보험법시행령/제68조'],['고용노동부 연도·근로시간별 기준','https://1350.moel.go.kr/rtmview.do?id=1000324861']]},
 ot:{basis:'근로기준법 제56조 · 2026.12.04 확인',links:[['고용노동부 연장·야간·휴일 안내','https://1350.moel.go.kr/rtmview.do?id=1000321957']]},
 dismiss:{basis:'근로기준법 제26조 · 2026.12.04 확인',links:[['근로기준법 제26조',ruleSources.labor],['고용노동부 해고예고 안내','https://moel.go.kr/faq/faqView.do?seqRepeat=58']]},
 ordinary:{basis:'대법원 2024.12.19 전원합의체 및 2025.02.06 개정 지침 · 2026.12.04 확인',links:[['대법원 판결',ruleSources.court],['고용노동부 통상임금 지침',ruleSources.ordinary]]},
 mat:{basis:'근로기준법 제74조·고용보험법·고용노동부고시 제2026-118호 · 2027.01.02 확인',links:[['2027년 출산전후휴가 급여 상한 고시','https://www.moel.go.kr/info/lawinfo/instruction/view.do?bbs_seq=20261201811'],['정부 2027년 변경 안내','https://www.econedu.go.kr/mec/ots/dif/view.do?comBaseCd=DIFTYPCD&difField1=DIFFIELD26&difSer=bd56f92a-bcd8-420a-a9ac-d8229d09b00d&temp=2027&temp2=HALF001'],['고용24 출산전후휴가 안내',ruleSources.maternity]]},
 ins4:{basis:'선택한 보험료 적용 기간 기준 · 고용보험 2027.01.02 확인',links:[['국민연금 요율',ruleSources.pension],['국민연금 기준소득월액',ruleSources.pensionLimits],['건강보험 상·하한 고시',ruleSources.healthLimits],['건강보험 요율',ruleSources.healthRate],['장기요양 요율',ruleSources.careRate],['고용산재보험료징수법 시행령 제12조(2027년 시행)','https://www.law.go.kr/법령/고용보험및산업재해보상보험의보험료징수등에관한법률시행령/제12조']]},
 daily:{basis:'입력한 월급·일수로 단순 환산 · 2026.12.04 계산 확인',links:[]}
};
function ruleBasis(id){
 var b=ruleAttrs[id];if(!b)return'';
 return '<div class="rule-basis"><strong>적용 기준</strong> '+b.basis+(b.links.length?'<ul>'+b.links.map(function(a){return '<li><a href="'+a[1]+'">'+a[0]+'</a></li>'}).join('')+'</ul>':'')+'</div>';
}

var L=[P('wage',0,'임금 계산기 (시급·월급)'),P('holiday',0,'주휴수당 계산기'),
D('ordinary',0,ruleNames.ordinary,[['pay','월 통상임금',2500000,'원'],['hrs','월 통상임금 산정 기준시간',209,'시간'],['day','1일 소정근로시간',8,'시간']],ordinaryRule,'월 통상임금과 적용되는 시간 수를 넣으세요. 이 도구는 수당이 통상임금에 해당하는지 자동으로 판단하지 않아요.',null,null,[['어떤 임금을 입력하나요?','2024년 12월 19일 대법원 전원합의체는 통상임금 판단에서 고정성을 제외했어요. 소정근로의 대가로 정기적·일률적으로 지급하기로 한 임금인지 확인해야 해요. 예를 들어 정기상여금에 재직조건이 붙었다는 이유만으로 제외하면 안 돼요.'],['계산 방법','월 통상임금 ÷ 월 산정 기준시간 = 통상시급. 통상시급 × 본인의 1일 소정근로시간 = 1일 통상임금. 예를 들어 월 250만원, 209시간, 하루 8시간이면 통상시급 약 11,962원, 1일 약 95,694원이에요.']]),
D('ot',0,'연장·야간·휴일수당',[['w','통상시급',statutoryWage,'원'],['sz','사업장 규모',[[1,'상시근로자 5인 이상'],[0,'상시근로자 5인 미만']]],['ot','휴일을 뺀 연장근로 시간',10,'시간'],['nt','전체 야간근로 시간 (22시~06시)',0,'시간'],['h8','휴일별 첫 8시간을 합한 시간',0,'시간'],['h9','휴일별 8시간 초과분을 합한 시간',0,'시간']],overtimeRule,'급여명세서에 기본임금이 이미 있다면 가산분만 비교하세요. 야간 시간은 연장·휴일과 겹쳐도 넣지만 같은 시간을 연장과 휴일에 중복 입력하지 않아요.',null,null,[['연장과 야간이 겹친다면','통상시급 1만원에 휴일이 아닌 연장 2시간, 그중 야간 1시간이면 기본임금 2만원과 연장 가산 1만원, 야간 가산 5천원을 합쳐 3만 5천원이에요. 가산분만 보면 1만 5천원이에요.'],['휴일근로 시간은 날짜별로 나눠요','휴일마다 첫 8시간과 초과시간을 나눈 뒤 각각 합산하세요. 상시 5인 이상 사업장 일반 근로자 기준으로 첫 8시간은 50%, 초과는 100%를 가산해요.']]),
D("leave",0,"연차미사용수당",[["w", "통상시급", statutoryWage, "원"], ["hd", "1일 소정근로시간", 8, "시간"], ["dy", "미사용 연차 일수", 5, "일"]],function(v){var d=v.w*v.hd;return{big:'연차미사용수당 '+f(d*v.dy),rows:[['1일 통상임금',f(d)],['미사용 일수',v.dy+'일']]}},"사용하지 못한 연차휴가는 일수만큼 통상임금(또는 취업규칙에 정한 평균임금)으로 정산해요(근로기준법 제60조).",null,"<h3>계산 방법</h3><p>연차미사용수당 = 1일 통상임금 × 미사용 연차 일수</p><h3>계산 예시</h3><p>통상시급 "+wageText(statutoryWage)+"원, 8시간, 5일 → "+wageText(statutoryWage*8)+" × 5 = "+wageText(statutoryWage*40)+"원</p>",[["연차미사용수당이란", "근로자가 연차휴가를 쓰지 못한 채 휴가 사용 기간이 끝나거나 퇴사하면, 쓰지 못한 연차 일수만큼 돈으로 줘야 해요. 보통 통상임금으로 계산하고, 취업규칙에 정하면 평균임금으로 줄 수도 있어요."], ["받지 못하는 경우", "회사가 정해진 절차로 연차 사용을 권고했는데도 근로자가 쓰지 않았다면 수당 지급 의무가 없어질 수 있어요(근로기준법 제61조). 그리고 연차는 근속 1년 미만이거나 5인 미만 사업장이면 적용이 다를 수 있으니 계약서와 사업장 규모를 확인하세요."]]),
D('annual',0,'연차 발생일수 계산기',[['start','입사일','2025-01-01'],['end','기준일 또는 마지막 재직일',koreaDay],['sz','사업장 규모',[[1,'상시근로자 5인 이상'],[0,'상시근로자 5인 미만']]],['week','4주 평균 주 소정근로시간',[[1,'15시간 이상'],[0,'15시간 미만']]],['att','직전 1년 출근율 (1년 이상만)',[[0,'선택해 주세요'],[1,'80% 이상'],[2,'80% 미만']]],['full','개근한 달 수 (해당할 때만)',0,'개월']],annualRule,'입사일 기준으로 최근에 발생한 연차를 계산해요. 잔여 연차나 회계연도 기준이 아니에요.',null,null,[['딱 1년 근무했다면?','예를 들어 1월 1일 입사 후 12월 31일이 마지막 재직일이면 다음 해의 15일은 발생하지 않아요. 첫해 중 개근한 달에 대해 최대 11일이 생길 수 있어요. 다음 해 1월 1일에도 근로관계가 있고 첫해 출근율이 80% 이상이면 그날 15일이 발생해요.'],['개근 달 수는 언제 쓰나요?','1년 미만이면 기준일까지 월 단위로 조건을 충족한 개근 달 수를 넣어요. 1년 이상이지만 80% 미만이면 직전 산정 1년의 개근 달 수를 넣으세요. 개근 여부나 사용·소멸 조건을 자동 판정하지 않아요.']]),
D("idle",0,"휴업수당",[["avg", "1일 평균임금", 90000, "원"], ["ord", "1일 통상임금", statutoryWage*8, "원"], ["dy", "휴업 일수", 10, "일"]],function(v){var a=v.avg*0.7,d=Math.min(a,v.ord),t=d*v.dy;return{big:'휴업수당 '+f(t),rows:[['평균임금 70%',f(a)],['1일 통상임금',f(v.ord)],['1일 적용 금액',f(d)],['휴업 일수',v.dy+'일']],warn:a>v.ord?'평균임금의 70%가 통상임금보다 커서 통상임금을 적용했어요.':''}},"회사 귀책사유로 쉬게 됐다면 평균임금의 70% 이상을 줘야 해요. 그 금액이 통상임금을 넘으면 통상임금을 줄 수 있어요(근로기준법 제46조).",null,"<h3>계산 방법</h3><p>1일 휴업수당 = 평균임금 × 70% (통상임금보다 크면 통상임금)<br>휴업수당 = 1일 금액 × 휴업 일수</p><h3>계산 예시</h3><p>평균임금 90,000원, 통상임금 82,560원, 10일 → 63,000 × 10 = 630,000원</p>",[["휴업수당이란", "경영상 이유, 설비 고장, 원자재 부족처럼 회사 책임으로 근로자가 일하지 못하면 평균임금의 70% 이상을 휴업수당으로 줘야 해요(근로기준법 제46조). 근로자의 잘못이나 천재지변으로 쉰 경우는 대상이 다를 수 있어요."], ["통상임금과 비교하는 이유", "평균임금의 70%가 통상임금보다 크면 통상임금만 줘도 되도록 정해 둬서, 이 계산기는 두 금액 중 작은 값을 1일 금액으로 써요. 일부만 쉬고 임금을 일부 받았다면 차액 기준으로 정산하니 정확한 금액은 노동청에 확인하세요."]]),
D('mat',0,ruleNames.mat,[['pay','월 통상임금',3000000,'원'],['tw','출산 유형',[[90,'일반 단태아 (90일)'],[100,'미숙아 (100일)'],[120,'다태아 (120일)']]],['co','기업 구분',[[0,'우선지원대상기업'],[1,'대규모기업']]],['eligible','고용보험 급여 지원 요건',[[1,'충족한다고 가정'],[0,'충족하지 않음']]],['cap','고용보험 상한 (30일 기준)',rates[2027].maternity.max,'원'],['flo','본인에게 적용될 하한 (30일 기준)',rates[2027].minWage*rates[2027].maternity.monthlyStandardHours,'원']],maternityRule,'기본값은 2027년 상한 225만 원(30일)과 주 40시간 월 최저임금 2,236,300원(209시간) 예시예요. 2026년 기간은 상한 220만 원, 같은 근로시간의 하한 2,156,880원으로 직접 바꿔 주세요. 하한은 휴가 시작일의 최저임금과 본인 소정근로시간에 따라 달라요. 연도를 걸치는 휴가는 1월 1일 이후의 상한만 변경되므로 고용24에서 일할 적용을 확인하세요. 이 계산기는 입력한 한 세트를 휴가 전체에 적용해요.',null,null,[['누가 얼마를 지급하나요?','최초 60일(다태아는 75일)은 유급이에요. 우선지원대상기업은 정부 급여가 통상임금보다 적다면 회사가 최초 유급기간 차액을 지급하고, 대규모기업은 해당 기간 통상임금을 전액 지급해요. 이후 30일(미숙아 40일·다태아 45일)은 요건을 충족하면 고용보험에서 지원하며 회사의 법정 차액 지급 의무는 없어요.'],['월 300만원을 받는 우선지원대상기업 예시','2027년 일반 단태아 90일, 정부지원 요건 충족, 월 상한 225만원이면 고용보험 675만원과 최초 60일 회사 차액 150만원을 더해 총 825만원으로 계산해요.']]),
D("avgw",0,"평균임금 계산기",[["pay", "직전 3개월 임금 (아래 별도 입력분 제외)", 9000000, "원"], ["bonus", "직전 12개월 상여금 (안분 대상)", 0, "원"], ["leave", "평균임금에 포함할 연차수당 (안분 대상)", 0, "원"], ["days", "3개월 총 일수 (달력 기준)", 92, "일"], ["ord", "1일 통상임금", statutoryWage*8, "원"]],function(v){if(!(v.days>0))return{big:'3개월 총 일수를 입력해 주세요',rows:[]};var b=v.bonus*3/12,l=v.leave*3/12,avg=(v.pay+b+l)/v.days,use=Math.max(avg,v.ord);return{big:'1일 평균임금 '+f(use),rows:[['3개월 임금 (별도 입력분 제외)',f(v.pay)],['상여금 가산(연간 × 3/12)',f(b)],['연차수당 가산(× 3/12)',f(l)],['계산된 평균임금(1일)',f(avg)],['1일 통상임금',f(v.ord)]],warn:avg<v.ord?'평균임금이 통상임금보다 낮아서 통상임금을 평균임금으로 봤어요.':''}},"평균임금은 사유가 생긴 날 이전 3개월 동안 받은 임금 총액을 그 기간의 총일수로 나눈 금액이에요. 퇴직금, 휴업수당 등을 계산할 때 써요(근로기준법 제2조).",null,"<h3>계산 방법</h3><p>평균임금 = (별도 입력분을 뺀 3개월 임금 + 안분 대상 상여금 × 3/12 + 안분 대상 연차수당 × 3/12) ÷ 3개월 총일수<br>평균임금이 통상임금보다 낮으면 통상임금을 평균임금으로 봐요.</p><h3>계산 예시</h3><p>3개월 임금 9,000,000원, 총 92일 → 약 97,826원</p>",[["평균임금이란", "근로자의 평균임금은 평균임금을 계산해야 할 사유(퇴직, 휴업 등)가 생긴 날 이전 3개월 동안 지급된 임금의 총액을 그 기간의 총일수로 나눈 금액이에요(근로기준법 제2조). 퇴직금은 평균임금 30일분에 근속연수를 곱해 구해요."], ["포함되는 돈, 따로 계산하는 돈", "기본급과 해당 기간 임금에 포함되는 수당을 합산해요. 별도 칸에 넣을 상여금·연차수당이 3개월 명세서에도 잡혀 있다면 3개월 합계에서 그 항목을 먼저 제외해 주세요. 아래 별도 칸에 넣은 대상 금액은 이 도구가 3/12만 더해요. 휴직 등 계산에서 제외할 기간이나 어떤 연차수당이 포함되는지가 불분명하면 고용노동부 1350에 확인하세요."]]),
D('daily',0,ruleNames.daily,[['sal','월급',2500000,'원'],['md','월 기준 일수',30,'일'],['wd','지급 대상 일수',15,'일']],proratedRule,'달력일 기준과 소정근로일 기준 등 회사의 산정 방식에 맞춰 두 일수를 같은 기준으로 입력하세요.',null,null,[['계산 방법','월급 ÷ 월 기준 일수 × 지급 대상 일수. 예를 들어 월 250만원, 기준 30일 중 15일이면 125만원이에요. 기지급액·세금·수당은 따로 계산해야 해요.']]),
D('dismiss',0,ruleNames.dismiss,[['ow','1일 통상임금',statutoryWage*8,'원'],['nd','해고를 미리 알린 일수',0,'일'],['exception','근로기준법상 예외',[[0,'해당 없음으로 계산'],[1,'해당함'],[2,'모르겠음 (예외가 없을 때 금액)']]]],dismissalRule,'적어도 30일 전에 예고해야 해요. 법정 예외 없이 30일에 못 미치면 부족한 일수만 따지지 않고 통상임금 30일분 이상이 기준이에요.',null,null,[['20일 전에 알렸다면?','예외가 없고 1일 통상임금이 82,560원이라면 20일 전에 알렸더라도 최소 2,476,800원(82,560원 × 30일)이에요. 적법한 예고가 30일 이상이면 이 조항에 따른 수당은 0원이에요.'],['예외는 언제인가요?','계속 근로기간 3개월 미만, 천재·사변 등으로 사업을 계속하기 불가능한 경우, 근로자가 고의로 중대한 피해를 입힌 경우 중 법령이 정한 경우가 예외예요. 구체적인 사정은 고용노동부 1350에 확인하세요.']]),
D('late',0,'체불 지연이자',[['amt','체불 금액',3000000,'원'],['days','지연일수',60,'일'],['rate','연 이자율',20,'%']],function(v){var i=v.amt*v.rate/100*v.days/365;return{big:'지연이자 '+f(i),rows:[['체불 금액',f(v.amt)],['원금+이자',f(v.amt+i)]]}},'체불액과 지연일수를 넣어 이자를 계산해요. 재직·퇴직 여부에 따라 지연일수의 시작일이 달라져요.',null,'<h3>계산 방법</h3><p>지연이자 = 체불액 × 연 20% × 지연일수 ÷ 365</p><h3>계산 예시</h3><p>체불액 3,000,000원, 60일 지연 → 3,000,000 × 20% × 60 ÷ 365 = 약 98,630원</p>',[['체불 지연이자란','퇴직한 근로자의 임금과 퇴직금은 퇴직 후 14일 이내에 지급해야 해요. 이 기한을 넘기면 기한 다음 날부터 지급하는 날까지 연 20%의 지연이자가 붙어요(근로기준법 제37조, 시행령 제17조). 계산식은 체불액 × 20% × 지연일수 ÷ 365예요.'],['지연일수 세는 법','퇴직일로부터 14일이 지난 다음 날이 첫날이에요. 3월 1일에 퇴직했다면 3월 15일까지가 지급기한이고 3월 16일부터 이자가 붙어요. 당사자 사이에 합의로 기한을 연장했다면 그 기한이 기준이에요.'],['재직 중 체불은?','2025년 10월 23일 시행 이후 지연이자 지급사유가 생긴 재직 근로자의 정기 지급 임금에도 연 20%가 적용될 수 있어요. 적용 대상이면 정기 지급일 다음 날부터 계산해요. 시행 전 체불이나 예외 사유에 해당하는지는 고용노동부 1350에 확인하세요.'],['체불됐을 때 할 일','근로계약서, 급여명세서, 통장 입금 내역, 출퇴근 기록, 메신저 대화를 모아 관할 노동청에 진정을 낼 수 있어요. 임금채권은 3년이 지나면 시효로 소멸하니 서두르세요. 사업주가 도산한 경우에는 고용노동부의 대지급금 제도로 일부를 먼저 받을 수도 있어요. 문의는 고용노동부 1350이에요.']]),
D('sev1',1,'퇴직금 계산기',[['pm','임금 입력 방식',[[2,'입사일·마지막 근무일 입력'],[0,'3개월 합계 입력'],[1,'월별로 나눠 입력']]],['start','입사일','2024-01-01'],['lastDay','마지막 근무일','2026-12-31'],['pay','최근 3개월 각각의 월급(동일할 때)',2500000,'원'],['p3','최근 3개월 임금 총액',7500000,'원'],['pd','최근 3개월 총일수',92,'일'],['a1','3개월 전 임금',2500000,'원'],['a2','2개월 전 임금',2500000,'원'],['a3','직전 기간 임금',2500000,'원'],['d1','3개월 전 해당 기간 일수',31,'일'],['d2','2개월 전 해당 기간 일수',30,'일'],['d3','직전 기간 일수',31,'일']].concat(bf),sev,'퇴직금 = 1일 평균임금 × 30일 × 재직일수 ÷ 365. 통상임금이 평균임금보다 크면 통상임금을 기준으로 해요.',null,'<h3>계산 방법</h3><p>1일 평균임금 = (3개월 임금 + 상여·연차수당의 3/12) ÷ 3개월 총일수<br>퇴직금 = 평균임금과 통상임금 중 큰 값 × 30 × 재직일수 ÷ 365</p><h3>계산 예시</h3><p>2024년 1월 1일 입사, 2026년 12월 31일 마지막 근무, 월급과 월 통상임금 각 250만원, 주 40시간·월 209시간 → 약 8,620,305원</p>',[['퇴직금 지급 대상','계속근로기간 1년 이상이고 4주 평균 주 15시간 이상 일한 근로자가 퇴직하면 사용자는 계속근로기간 1년당 30일분 이상의 평균임금을 퇴직금으로 줘야 해요(근로자퇴직급여 보장법 제4조). 정규직·계약직·아르바이트 구분 없이 같은 요건이 적용됩니다.'],['평균임금 계산 방법','평균임금은 퇴직일 이전 3개월 동안 지급받은 임금 총액을 그 기간의 총 일수로 나눈 금액이에요. 3개월분 상여금과 연차수당은 연간 금액의 3/12을 더해요. 평균임금이 통상임금보다 낮으면 통상임금을 평균임금으로 봅니다(근로기준법 제2조).'],['재직일수 세는 법','입사일부터 퇴직일까지 계속근로기간을 일수로 세요. 휴직 기간과 수습 기간도 원칙적으로 포함돼요. 중간에 퇴직금을 정산하지 않았다면 처음 입사일부터 이어서 계산합니다.'],['퇴직금 받는 시기와 못 받았을 때','퇴직금은 퇴직일로부터 14일 이내에 지급해야 해요(보장법 제9조). 늦어지면 연 20% 지연이자가 붙으니 체불 지연이자 계산기로 확인할 수 있어요. 받지 못했다면 노동청에 진정을 낼 수 있고, 퇴직금 청구권의 시효는 3년이에요.'],['퇴직연금 가입 회사라면','DB형이면 평균임금 기준으로 계산한 금액이, DC형이면 연 임금총액의 1/12이 매년 계좌에 쌓여요. 퇴직금 제도와 계산이 다르니 가입 유형은 회사에 확인하세요.']]),
D('dc',1,'퇴직연금(DC형)',[['pay','연간 임금총액',36000000,'원'],['yrs','근속연수',5,'년'],['r','연 운용수익률',3,'%']],function(v){var r=v.r/100,c=v.pay/12,fv=r?c*(Math.pow(1+r,v.yrs)-1)/r:c*v.yrs;return{big:'예상 적립금 '+f(fv),rows:[['연 부담금(연 임금총액의 1/12)',f(c)],['총 납입액',f(c*v.yrs)],['예상 운용수익',f(fv-c*v.yrs)]]}},'연 1회 연말 납입을 가정한 추정치예요. 실제 수익률은 운용 결과에 따라 달라집니다.',null,'<h3>계산 방법</h3><p>연 부담금 = 연 임금총액 ÷ 12<br>적립금 = 부담금 × ((1+수익률)^년수 − 1) ÷ 수익률</p><h3>계산 예시</h3><p>연 3,600만 원 → 부담금 연 300만 원<br>연 3%, 5년 → 약 15,927,000원</p>',[['DB형과 DC형의 차이','DB형(확정급여형)은 급여 산정 기준이 미리 정해져 있고, 운용 책임은 회사에 있어요. 퇴직일 기준 일시금은 계속근로기간 1년당 30일분 이상의 평균임금이어야 해요(<a href="https://www.law.go.kr/LSW/lsLinkCommonInfo.do?chrClsCd=010202&amp;lsJoLnkSeq=1033846183">근로자퇴직급여 보장법 제15조</a>). DC형(확정기여형)은 회사가 매년 연 임금총액의 1/12 이상을 내 계좌에 넣어 주고, 운용 결과에 따라 받는 금액이 달라지며 운용 책임은 근로자에게 있어요.'],['DC형 부담금 계산','연간 부담금은 가입자의 연간 임금총액의 12분의 1 이상이에요(근로자퇴직급여 보장법 제20조). 연 임금총액이 3,600만 원이면 연간 최소 부담금은 300만 원이에요. 이 계산기는 연봉이 일정하다고 가정해요.'],['운용 수익률의 영향','같은 부담금이라도 연 수익률이 3%인 경우와 0%인 경우는 5년 뒤 적립금이 크게 달라요. 수익률 칸에 여러 값을 넣어 차이를 확인해 보세요. 원금 손실 가능성이 있는 상품에서는 수익률이 마이너스가 될 수도 있어요.'],['중도인출과 수령','퇴직연금은 주택 구입, 6개월 이상 요양 같은 법으로 정한 사유가 있을 때만 중도인출할 수 있어요. 퇴직 후 받을 때는 일시금보다 연금으로 받는 쪽이 세금 부담이 줄 수 있으니 퇴직소득세 계산기와 함께 비교해 보세요.']]),
D('sevtax',1,'퇴직소득세',[['inc','퇴직소득금액',50000000,'원'],['y','근속연수',10,'년']],function(v){var y=Math.max(1,Math.ceil(v.y)),cd=y<=5?1e6*y:y<=10?5e6+2e6*(y-5):y<=20?15e6+2.5e6*(y-10):4e7+3e6*(y-20),cv=Math.max(0,v.inc-cd)*12/y,ad=cv<=8e6?cv:cv<=7e7?8e6+(cv-8e6)*.6:cv<=1e8?45.2e6+(cv-7e7)*.55:cv<=3e8?61.7e6+(cv-1e8)*.45:151.7e6+(cv-3e8)*.35,tb=Math.max(0,cv-ad),T=[[14e6,.06,0],[5e7,.15,1.26e6],[8.8e7,.24,5.76e6],[1.5e8,.35,15.44e6],[3e8,.38,19.94e6],[5e8,.4,25.94e6],[1e9,.42,35.94e6],[1/0,.45,65.94e6]],t=T.find(function(x){return tb<=x[0]}),tx=Math.max(0,(tb*t[1]-t[2])*y/12);return{big:'퇴직소득세 '+f(tx),rows:[['근속연수공제',f(cd)],['환산급여',f(cv)],['환산급여공제',f(ad)],['과세표준',f(tb)],['적용 기본세율 구간',Math.round(t[1]*100)+'%'],['누진공제',f(t[2])],['환산산출세액',f(Math.max(0,tb*t[1]-t[2]))],['지방소득세(10%)',f(tx*.1)],['세금 합계',f(tx*1.1)]]}},'근속연수공제와 환산급여공제를 적용한 간이 계산이에요. 2012년 이전 근속분 특례 등은 반영하지 않았어요.',null,'<h3>계산 방법</h3><p>환산급여 = (퇴직소득 − 근속연수공제) × 12 ÷ 근속연수<br>환산산출세액 = 과세표준 × 해당 세율 − 누진공제<br>퇴직소득세 = 환산산출세액 × 근속연수 ÷ 12</p><h3>계산 예시</h3><p>퇴직소득 5,000만 원, 10년 근속 → 약 68만 원, 지방소득세 약 6.8만 원</p>',[['퇴직소득세 계산 순서','퇴직소득금액에서 근속연수공제를 빼고 12를 곱한 뒤 근속연수로 나눠 환산급여를 구해요. 환산급여에서 환산급여공제를 빼 과세표준을 구해요. 과세표준에 해당 구간의 기본세율을 곱하고 누진공제액을 빼면 환산산출세액이에요. 이 금액에 근속연수 ÷ 12를 곱하면 퇴직소득세가 되고, 계산한 소득세의 10%를 지방소득세로 따로 표시해요.'],['근속연수공제 표','근속연수 5년 이하는 연 100만 원, 5년 초과 10년 이하는 500만 원에 5년 초과분 연 200만 원, 10년 초과 20년 이하는 1,500만 원에 10년 초과분 연 250만 원, 20년 초과는 4,000만 원에 20년 초과분 연 300만 원을 공제해요. 근속연수는 1년 미만 끝수를 1년으로 올림해요.'],['퇴직소득세를 줄이려면','퇴직금을 연금계좌(IRP 등)로 받는 경우 과세 시점과 최종 세금은 일시금으로 받을 때와 다를 수 있어요. 이 계산기의 결과에는 연금으로 나눠 받을 때 적용되는 별도 규칙을 넣지 않았어요.'],['이 계산기가 반영하지 않는 것','2012년 이전에 입사해 근속한 기간에 대한 특례, 임원 퇴직소득 한도 등은 반영하지 않았어요. 실제 신고 세액과 차이가 날 수 있으니 중요한 금액이면 회사 급여 담당자나 세무사에게 확인하세요.']]),
D('ui',1,'실업급여(구직급여) 계산기',[['uy','이직 시기',[[2027,'2027년 이직'],[2026,'2026년 이직'],[2025,'2025년 이직'],[0,'그 외 연도 · 공식 상·하한 직접 입력']]],['uh','1일 소정근로시간 (인정 시간)',[8,7,6,5,4,3,2,1].map(function(n){return[n,n+'시간']})],['avg','1일 기초임금일액',100000,'원'],['age','연령',[[0,'50세 미만'],[1,'50세 이상·장애인']]],['ins','고용보험 가입기간',[[0,'1년 미만'],[1,'1년~3년 미만'],[2,'3년~5년 미만'],[3,'5년~10년 미만'],[4,'10년 이상']]],['cap','직접 입력 · 1일 상한액',0,'원'],['floor','직접 입력 · 1일 하한액',0,'원']],jobBenefitRule,'근로자 구직급여 모의계산이에요. 2027년 1월 1일 이후 이직자부터 상한은 최저임금×8시간×1.374×60%로 산정해요. 계산값은 70,568.64원이며 이 도구는 원 미만을 버린 약 70,568원으로 추산해요. 공식 단수 처리 확인 전에는 실제 지급액과 차이가 날 수 있어요. 확인하지 않은 연도는 직접 입력을 선택하세요.',null,null,[['왜 1일 근로시간이 필요한가요?','2027년 이직자는 1일 인정 시간 4시간이면 하한 34,240원, 8시간이면 68,480원이에요. 2026년 이직자는 기존 하한 33,024원(4시간), 66,048원(8시간), 상한 68,100원이 유지돼요. 최종 이직 사업장에서 인정된 소정근로시간을 넣어야 하고 실제 근무시간의 단순 평균과 다를 수 있어요.'],['신청 자격과 예상 금액은 달라요','피보험단위기간이나 이직 사유 등의 자격은 이 계산기가 판정하지 않아요. 고용24와 고용센터에서 확인하세요.']]),
D('ins4',2,ruleNames.ins4,[['period','보험료 적용 시기',insurancePeriods.map(function(k,i){return [i,k.label]})],['pay','월 보수 (비과세 제외)',3000000,'원'],['np','국민연금 근로자 부담률',rates[2027].pension*100,'%'],['hi','건강보험 근로자 부담률',rates[2027].health*100,'%'],['lt','장기요양 (건강보험료 대비)',+(rates[2027].care*100).toFixed(5),'%'],['ei','고용보험 근로자 부담률',rates[2027].employment*100,'%']],insuranceRule,'시기를 선택하면 기본 요율이 바뀌어요. 필요할 때만 요율을 수정하세요. 산재보험은 근로자 공제에서 제외하고, 소득세·지방소득세는 계산하지 않아요.',null,null,[['연도별 요율과 적용 기간','국민연금 근로자 부담은 2026년 4.75%, 2027년 5.00%예요. 건강보험 근로자 부담은 두 해 모두 3.595%, 장기요양은 건강보험료 대비 2026년 13.14%, 2027년 13.90%예요. 고용보험 근로자 부담은 2027년 1월부터 0.9%에서 1.0%로 올라요. 비과세 제외 월 보수 300만 원이면 27,000원에서 30,000원으로 월 3,000원 늘어요.'],['요율과 상·하한은 언제 바뀌나요?','국민연금 기준소득월액은 2026년 1~6월 40만원~637만원, 2026년 7월~2027년 6월 41만원~659만원이에요. 건강보험 상·하한은 보험료 금액의 한도이며 국민연금의 기준소득월액 한도와는 달라요. 2026년 보수월액 건강보험료 근로자 부담 기준은 월 10,080원~4,591,740원으로 계산해요. 2027년은 월 10,080원~4,715,790원으로 계산해요.']]),
D('comp',3,'복리 계산기',[['p','원금',10000000,'원'],['m','월 적립액',300000,'원'],['r','연 수익률',5,'%'],['y','기간',10,'년']],function(v){var i=v.r/1200,n=v.y*12,g=Math.pow(1+i,n),fv=v.p*g+(i?v.m*(g-1)/i:v.m*n),put=v.p+v.m*n;return{big:'최종 금액 '+f(fv),rows:[['총 납입 원금',f(put)],['이자 수익',f(fv-put)]]}},'월복리, 매월 말 적립을 가정한 세전 금액이에요.',null,'<h3>계산 방법</h3><p>월 이자율 i = 연 수익률 ÷ 12, 개월수 n<br>최종금액 = 원금 × (1+i)^n + 월 적립액 × ((1+i)^n − 1) ÷ i</p><h3>계산 예시</h3><p>원금 1,000만 원, 월 30만 원, 연 5%, 10년 → 총 납입 4,600만 원, 최종금액 약 6,305만 원 (이자 수익 약 1,705만 원)</p>',[['복리란','이자에 다시 이자가 붙는 방식이에요. 이자를 원금에 더해 다음 기간 이자를 계산하니 기간이 길수록 단리와의 차이가 커져요. 같은 5%라도 10년이면 원금의 약 1.6배, 30년이면 약 4.3배가 돼요.'],['월 적립과 거치를 함께 계산','이 계산기는 처음 넣는 원금과 매월 추가로 넣는 적립액을 함께 계산해요. 원금만 굴리려면 월 적립액을 0으로, 적립만 하려면 원금을 0으로 두세요. 적립은 매월 말에 한다고 가정했어요.'],['72의 법칙','복리로 원금이 2배가 되는 기간은 대략 72를 연 수익률(%)로 나눈 햇수예요. 연 6%면 약 12년, 연 3%면 약 24년이에요. 어림셈이라 실제와 조금 다를 수 있어요.'],['꼭 알아두세요','이 계산 결과는 세금과 수수료를 떼기 전 금액이에요. 투자 상품의 수익률은 해마다 달라지고 원금을 잃을 수도 있는데, 이 계산기는 매년 같은 수익률이 이어진다는 가정이에요. 투자 판단의 근거가 아닌 참고용으로만 쓰세요. 물가가 오르면 같은 금액의 실질 가치는 줄어든다는 점도 같이 생각해 보세요.']]),
D('rate',3,'금리 계산기(예·적금)',[['p','예치금(적금은 월 납입액)',10000000,'원'],['r','연 이자율',3.5,'%'],['mo','기간',12,'개월'],['kind','종류',[[0,'예금'],[1,'적금(매월 납입)']]],['tax','이자과세',15.4,'%']],function(v){var i=v.kind?v.p*v.r/100*(v.mo*(v.mo+1)/2)/12:v.p*v.r/100*v.mo/12,t=i*v.tax/100,put=v.kind?v.p*v.mo:v.p;return{big:'세후 이자 '+f(i-t),rows:[['세전 이자',f(i)],['이자과세',f(t)],['원금',f(put)],['만기 수령액',f(put+i-t)]]}},'단리 기준이에요. 일반 과세 15.4%를 기본으로 했어요.',null,'<h3>계산 방법</h3><p>예금 이자 = 예치금 × 연 이자율 × 개월수 ÷ 12<br>적금 이자 = 월 납입액 × 연 이자율 × n(n+1)/2 ÷ 12<br>세후 이자 = 이자 × (1 − 세율)</p><h3>계산 예시</h3><p>1,000만 원, 연 3.5%, 12개월 예금 → 세전 35만 원, 세금 약 5.4만 원, 세후 약 29.6만 원</p>',[['예금과 적금의 차이','예금은 목돈을 한 번에 맡기고 만기에 이자를 받아요. 적금은 매월 일정 금액을 넣어서 납입 시점마다 이자가 붙는 기간이 달라요. 그래서 같은 이율이면 적금 이자는 원금 총액 기준으로 예금보다 적게 나와요.'],['적금 이자가 생각보다 적은 이유','12개월 적금에서 첫 달에 넣은 돈은 12개월치 이자를 받지만 마지막 달에 넣은 돈은 1개월치만 받아요. 평균적으로 총 납입액의 절반 정도 기간만 이자가 붙는 셈이에요. 표면 금리와 실제 받는 이자가 달라 보일 때 이 때문일 수 있어요.'],['이자소득세','일반 과세에서는 이자소득세 14%와 지방소득세 1.4%를 합친 15.4%가 원천징수돼요. 세금우대나 비과세 종합저축 같은 제도를 쓰면 세율이 달라지니 이 계산기의 이자과세 칸을 고쳐서 계산하세요.'],['단리 계산기임을 기억하세요','이 계산기는 만기까지 이자를 원금에 더하지 않는 단리로 계산해요. 이자를 다시 굴리는 월복리 방식은 복리 계산기를 쓰세요. 금융상품의 우대금리 조건과 중도해지 이율은 반영하지 않았으니 가입 전에 상품 설명서를 꼭 확인하세요.']]),
D("loan",3,"대출 이자·상환 계산기",[["p", "대출 금액", 100000000, "원"], ["r", "연 금리", 4.5, "%"], ["y", "대출 기간", 20, "년"], ["kind", "상환 방식", [[0, "원리금균등"], [1, "원금균등"], [2, "만기일시"]]]],function(v){var cases=loanCases(v);
if(!cases)return{big:'대출 금액·금리·기간을 확인해 주세요',rows:[],warn:'대출 금액은 0원보다 크게, 연 금리는 0~100%, 기간은 1개월~50년으로 입력해 주세요.'};
var k=+v.kind,c=cases[k]||cases[0],n=c.n,rows,big;
if(k===1){big='첫 달 상환액 '+f(c.first);rows=[['첫 달 상환액',f(c.first)],['마지막 달 상환액',f(c.last)],['매월 원금',f(v.p/n)]]}
else if(k===2){big='원금 상환 전 월 이자 '+f(c.regular);rows=[['원금 상환 전 월 이자',f(c.regular)],['만기일에 내는 금액 (원금+마지막 달 이자)',f(c.last)]]}
else{big='월 상환액 '+f(c.first);rows=[['월 상환액(매월 같음)',f(c.first)]]}
rows.push(['총 이자',f(c.interest)],['총 상환액',f(v.p+c.interest)],['상환 횟수',n+'회']);return{big:big,rows:rows,cases:cases,warn:'고정금리·매월 상환 가정입니다. 거치 기간과 수수료는 포함하지 않았어요.'}},"대출 금액, 금리, 기간으로 월 상환액과 총 이자를 계산해요. 원리금균등, 원금균등, 만기일시 세 방식을 비교해 보세요.",null,"<h3>계산 방법</h3><p>원리금균등: 월 상환액 = 원금 × 월이율 × (1+월이율)^개월 ÷ ((1+월이율)^개월 − 1)<br>원금균등: 매월 원금 = 대출금 ÷ 개월, 이자는 남은 원금에 따라 줄어요<br>만기일시: 매월 이자만 내고 만기에 원금 상환</p><h3>계산 예시</h3><p>1억 원, 연 4.5%, 20년 원리금균등 → 월 약 63만 2천 원</p>",[["상환 방식 세 가지", "원리금균등은 매월 갚는 총액이 같아서 계획 세우기가 쉽고, 원금균등은 처음 부담이 크지만 총이자는 더 적어요. 만기일시상환은 매월 이자만 내다가 만기에 원금을 한 번에 갚는 방식이라 월 부담이 가장 작지만 총이자는 가장 커요."], ["계산 결과를 볼 때 주의할 점", "금리는 변동형이면 시간이 지나며 바뀌고, 은행에 따라 우대금리와 수수료가 달라요. 중도상환수수료, 거치 기간, 대출 취급 수수료는 이 계산기에 넣지 않았어요. 실제 대출 조건은 은행 상담이나 금융기관 안내로 꼭 확인하세요."]]),
P('cardinst',3,'카드 할부 계산기'),
P('shopbudget',3,'구매 예산 계산기'),
P('cashgap',3,'이직 첫 월급 현금 달력'),
P('fx',3,'달러·엔화 환전 예상액 계산기'),
P('parental',0,'육아휴직급여 예상액 계산기'),
D('gold',3,'금 환산 계산기',[['usd','국제 금 시세 (달러/트로이온스)',4000,'달러'],['krw','원/달러 환율',1400,'원'],['b','살 때 가산율',10,'%'],['s','팔 때 차감율',5,'%'],['q','수량',1,'돈']],function(v){if(!(v.usd>0&&v.krw>0))return{big:'시세와 환율을 입력해 주세요',rows:[]};var g=v.usd/31.1035*v.krw,d=g*3.75,b=1+v.b/100,s=1-v.s/100,q=v.q>0?v.q:0;return{big:'1돈 살 때 '+f(d*b)+' / 팔 때 '+f(d*s),rows:[['국제 금 환산가 (1g)',f(g)],['국제 금 환산가 (1돈, 3.75g)',f(d)],['살 때 1g',f(g*b)],['팔 때 1g',f(g*s)],[q+'돈을 살 때 필요한 금액',f(d*b*q)],[q+'돈을 팔 때 받는 금액',f(d*s*q)]]}},'입력한 국제 금 시세와 환율로 원화 가격을 환산한 참고용 계산이에요. 시세 기본값은 예시이니 최신 값으로 바꿔 입력하세요.',null,'<h3>계산 방법</h3><p>1g 가격 = 달러 시세 ÷ 31.1035 × 환율<br>1돈 가격 = 1g 가격 × 3.75<br>살 때 = 환산가 × (1 + 가산율), 팔 때 = 환산가 × (1 − 차감율)</p><h3>계산 예시</h3><p>시세 4,000달러, 환율 1,400원 → 1g 약 180,044원, 1돈 약 675,165원</p>',[['국제 금 시세 단위','국제 금 가격은 보통 트로이온스(1트로이온스 = 약 31.1035g) 기준 달러로 표시돼요. 한국에서는 1돈(3.75g)이나 1g 단위로 거래해서, 달러 시세를 환율로 원화로 바꾼 뒤 무게 단위를 맞춰 계산해야 해요.'],['살 때와 팔 때 가격이 다른 이유','금을 살 때는 부가가치세와 제작·판매 수수료가 붙을 수 있고, 팔 때는 매입 수수료나 감가가 적용될 수 있어요. 어떤 형태(골드바, 장신구 등)로 어디에서 거래하는지에 따라 달라서, 이 계산기는 가산율과 차감율을 직접 넣게 했어요.'],['가산율과 차감율 기본값','기본값 10%와 5%는 설명용 예시예요. 실제 금액은 거래하는 은행이나 금은방, 거래소의 고시 가격과 수수료 안내를 꼭 확인해서 입력하세요.'],['이 계산기를 쓸 때 주의하세요','국제 가격을 환산한 값이라 국내에서 실제로 거래되는 시세와 차이가 날 수 있어요. 한국 금 시장의 가격에는 환율, 수급, 거래 방식에 따른 차이가 반영되기 때문이에요. 투자나 거래 결정의 근거가 아니라 대략적인 가격을 가늠하는 참고용으로만 쓰세요.']]),
D('army',4,'전역일 계산기',[['start','입영일 또는 소집일','2025-03-10'],['svc','복무기간',[[18,'육군·해병대 18개월'],[20,'해군 20개월'],[21,'공군 21개월'],[121,'사회복무요원 21개월']]]],militaryServiceResult,'기본 복무기간 기준이며 복무 단축·가산 등은 반영하지 않았어요.',null,'<h3>계산 방법</h3><p>복무 종료일: 마지막 달의 해당 날짜 전날, 해당 날짜가 없으면 그달 말일<br>진행률 = 경과일수 ÷ 총 복무일수 × 100</p><h3>계산 예시</h3><p>2025-03-10 입영, 18개월 → 전역 예정일 2026-09-09<br>2025-08-31 입영, 18개월 → 전역 예정일 2027-02-28</p>',[['전역일 계산법','입영일(사회복무요원은 소집일)을 첫날로 세어요. 마지막 달에 시작일과 같은 날짜가 있으면 그 전날, 해당 날짜가 없으면 그달 말일을 복무 종료 예정일로 계산해요.'],['복무기간','현역병은 육군·해병대 18개월, 해군 20개월, 공군 21개월을 적용해요. 사회복무요원은 21개월이며, 소집해제 예정일로 표시해요. 본인에게 적용되는 기간은 <a href="https://www.mma.go.kr/seoul/contents.do?mc=usr0000041">병무청 병역이행안내</a>를 참고하세요.'],['진행률과 남은 일수','한국 날짜를 기준으로 시작일을 포함해 세어요. 복무 시작 전에는 경과일수가 0일, 복무 종료 후에는 총 복무일수까지만 표시돼요.'],['정확한 전역일 확인','복무기간의 가산·제외 등 개인별 사유는 반영하지 않아요. 실제 전역일 또는 소집해제일은 소속 부대·복무기관이나 병무청에서 확인하세요.']]),
P('scan',5,'스캔 변환'),P('imgconv',5,'이미지 변환'),P('pdfconv',5,'PDF 변환'),P('contract',5,'근로계약서 자동작성')];
var REL={ordinary:['wage','ot'],ot:['ordinary','wage','holiday'],leave:['annual','ordinary','avgw'],annual:['leave','avgw','sev1'],idle:['avgw','ordinary','dismiss'],mat:['parental','ordinary','ins4'],parental:['mat','ordinary','cashgap'],avgw:['sev1','idle','ui'],daily:['wage','cashgap','ordinary'],dismiss:['ordinary','ui','sev1'],late:['wage','avgw','sev1'],sev1:['avgw','sevtax','dc'],dc:['sev1','sevtax','comp'],sevtax:['sev1','dc'],ui:['avgw','sev1','dismiss'],ins4:['wage','sev1'],comp:['rate','loan','dc'],rate:['comp','loan','gold'],loan:['rate','comp','ins4'],gold:['fx','rate','comp']};
function relHtml(id){
 var links=(REL[id]||[]).map(function(key){return L.find(function(x){return x.id===key})}).filter(Boolean);
 if(!links.length)return'';
 return '<h2>함께 쓰는 계산기</h2><div class="flow-related">'+links.slice(0,3).map(function(t){return'<a href="'+U(t.id)+'">'+t.name+'</a>'}).join('')+'</div>';
}
function bindLoanForm(c,gen){
 $('go').onclick=function(){
  runGen();var out=$('gres');out.focus({preventScroll:true});out.scrollIntoView({block:'start'});
 };
 $('rs').onclick=function(){
  c.fields.forEach(function(x){$('f_'+x[0]).value=Array.isArray(x[2])?x[2][0][0]:x[2]});
  $('loan-month-budget').value='';$('loan-term-extra').value='12';runGen();$('f_p').focus();
 };
 gen.oninput=runGen;
 runGen();
}
function gsbNumeric(raw){return Number(String(raw).replace(/,/g,''))}
function renderGen(c){
 G=c;var gen=$("gen");
 if(c.id==='loan'&&gen.hasAttribute('data-loan-static')){bindLoanForm(c,gen);return}
 var form=gen.querySelector('.form'), h='';
 c.fields.forEach(function(x){
   var d=x[2],i;
   if(Array.isArray(d)) i='<select id="f_'+x[0]+'">'+d.map(function(o){return'<option value="'+o[0]+'">'+o[1]+'</option>'}).join('')+'</select>';
   else if(typeof d==='string') i='<input id="f_'+x[0]+'" type="date" value="'+d+'">';
   else if(x[3]==='원') i='<input id="f_'+x[0]+'" type="text" inputmode="numeric" data-comma value="'+wageText(d)+'">';
   else i='<input id="f_'+x[0]+'" type="number" value="'+d+'" step="any" inputmode="decimal">';
   h+='<div class="fr"><label for="f_'+x[0]+'">'+x[1]+'</label><div>'+i+(x[3]?'<span class="u">'+x[3]+'</span>':'')+'</div></div>';
 });
 form.innerHTML=h;
 $('go').hidden=true;$('go').onclick=runGen;
 $('rs').onclick=function(){renderGen(c)};
 gen.oninput=function(e){if(c.id==='ins4'&&e.target.id==='f_period')applyInsuranceRates();runGen()};
 if(c.id==='ins4'){$('f_period').value=insuranceDefault(koreaDay);applyInsuranceRates()}
 if(c.id==='ui'&&!Object.hasOwn(window.GSB_RATES,wageYear))$('f_uy').value='0';
 if(c.id==='annual')$('f_full').value='';
 if(c.id==='ui'){$('f_cap').value='';$('f_floor').value=''}
 if(c.id==='sev1'&&location.hash==='#monthly')$('f_pm').value='1';
 runGen();
}
function loanCases(v){
  var P=v.p,n=Math.round(v.y*12),r=v.r/1200;
  if(![P,v.r,v.y].every(Number.isFinite)||P<=0||v.r<0||v.r>100||n<1||n>600)return null;
  var pr=P/n,monthly=r?P*r/-Math.expm1(-n*Math.log1p(r)):pr,regular=P*r;
  return [{name:'원리금균등',first:monthly,last:monthly,interest:Math.max(0,monthly*n-P),n:n},
    {name:'원금균등',first:pr+regular,last:pr+pr*r,interest:regular*(n+1)/2,n:n},
    {name:'만기일시',first:n===1?P+regular:regular,last:P+regular,regular:regular,interest:regular*n,n:n}];
}
function loanBudgetInfo(c,kind,budget){
 var count=0,first=0,max=0,n=c.n;
 for(var i=0;i<n;i++){
  var payment=kind===2?(i===n-1?c.last:c.regular):kind===1&&n>1?c.first-(c.first-c.last)*i/(n-1):c.first;
  var over=Math.round(payment)-budget;
  if(over>0){count++;if(!first)first=i+1;max=Math.max(max,over)}
 }
 return {count:count,first:first,max:max};
}
function loanTermComparison(v,cases,months,budget){
 if(!cases||!Number.isInteger(months)||months<1)return null;
 var kind=+v.kind,from=cases[kind];
 if(!from||from.n+months>600)return null;
 var to=loanCases({p:v.p,r:v.r,y:(from.n+months)/12})[kind];
 return {from:from,to:to,kind:kind,monthlyBefore:kind===2?from.regular:from.first,monthlyAfter:kind===2?to.regular:to.first,overBefore:Number.isFinite(budget)?loanBudgetInfo(from,kind,budget).count:null,overAfter:Number.isFinite(budget)?loanBudgetInfo(to,kind,budget).count:null};
}
function moneyChange(before,after){
 var d=Math.round(after)-Math.round(before);
 return d===0?'변화 없음':f(Math.abs(d))+(d>0?' 증가':' 감소');
}
function loanMoneyText(el,text){
 String(text).split(/([0-9][0-9,]*원)/g).forEach(function(t,i){if(t)el.appendChild(i%2?textEl('span',t,'loan-money'):document.createTextNode(t))});return el;
}
function loanTermView(v,cases,budget){
 var out=$('loan-term-result'),choice=$('loan-term-extra');if(!out||!choice)return;
 out.replaceChildren();
 function line(t){var p=document.createElement('p');p.textContent=t;out.appendChild(p)}
 if(!cases){line('대출 조건을 확인하면 기간을 비교할 수 있어요.');return}
 var more=+choice.value,c=loanTermComparison(v,cases,more,budget);
 if(!c){var left=600-cases[0].n;line(left>0?'현재 조건에서는 최대 '+left+'개월까지 더 비교할 수 있어요. 더 짧은 기간을 골라 주세요.':'계산기에서 지원하는 최대 기간(50년)이에요.');return}
 line(c.from.name+' · '+c.from.n+'개월 → '+c.to.n+'개월');
 var rows=document.createElement('dl');rows.className='loan-term-results';
 function row(k,s){var r=textEl('div',null,'loan-term-row'),d=textEl('dt',k),a=loanMoneyText(textEl('dd',null),s);r.append(d,a);rows.appendChild(r)}
 function compare(k,b,a){row(k,f(b)+' → '+f(a));row(k+' 변화',moneyChange(b,a))}
 compare(c.kind===0?'월 상환액':c.kind===1?'첫 달 상환액':'만기 전 월 이자',c.monthlyBefore,c.monthlyAfter);
 if(c.kind===2)row('만기 상환액',f(c.from.last)+' → '+f(c.to.last));
 compare('총 이자',c.from.interest,c.to.interest);
 if(c.overBefore!==null)row('월 예산을 넘는 달',c.overBefore+'개월 → '+c.overAfter+'개월');
 out.appendChild(rows);
}
function loanCaseRows(c,kind,budget){
 var info=Number.isFinite(budget)?loanBudgetInfo(c,kind,budget):null;
 var values=[['첫 달',f(c.first)],['마지막 달',f(c.last)],['총 이자',f(c.interest)]];
 if(info)values.push(['예산 초과',!info.count?'없음':info.count+'개월']);
 return {values:values,detail:info&&info.count?'첫 '+info.first+'회차 · 최대 '+f(info.max)+' 초과':''};
}
function isLoanExample(v){
 return v.p===100000000&&v.r===4.5&&v.y===20;
}
function loanCompare(cases,v){
 var body=document.getElementById('loan-compare-body');if(!body)return;
 var cards=document.getElementById('loan-compare-cards'),table=body.closest('table');
 body.replaceChildren();table.hidden=!cases;
 if(cards){cards.replaceChildren();cards.hidden=!cases}
 var input=document.getElementById('loan-month-budget'),status=document.getElementById('loan-budget-status');
 var budget=input&&!input.validity.badInput?readOptionalWon(input.value):NaN,active=Number.isFinite(budget);
 var budgetCol=document.getElementById('loan-budget-col');if(budgetCol)budgetCol.hidden=!active;
 if(status)status.textContent=!cases?'대출 조건을 확인하면 상환 방식을 비교할 수 있어요.':(isLoanExample(v)?'예시 조건 · ':'')+(active?'월 '+f(budget)+'을 초과하는 달을 표시해요.':Number.isNaN(budget)?'월 상환 예산은 0원 이상, 1조 원 이하의 원 단위 정수로 입력해 주세요.':'월 상환 예산을 넣으면 예산을 넘는 달을 확인할 수 있어요.');
 loanTermView(v,cases,budget);
 if(!cases)return;
 cases.forEach(function(c,k){
  var data=loanCaseRows(c,k,budget),row=textEl('tr',null),th=textEl('th',c.name);th.scope='row';row.appendChild(th);
  data.values.forEach(function(pair,i){var cell=loanMoneyText(textEl('td',null,i<3?'loan-money':'loan-budget-cell'),pair[1]);if(i===3&&data.detail)cell.appendChild(loanMoneyText(textEl('small',null,'loan-budget-detail'),data.detail));row.appendChild(cell)});
  body.appendChild(row);
  if(cards){
   var card=textEl('div',null,'loan-case'),dl=textEl('dl',null,'rows');
   card.append(textEl('h3',c.name),dl);
   data.values.forEach(function(pair,i){var dd=loanMoneyText(textEl('dd',null),pair[1]);if(i===3&&data.detail)dd.appendChild(loanMoneyText(textEl('small',null,'loan-budget-detail'),data.detail));dl.append(textEl('dt',pair[0]),dd)});
   cards.appendChild(card);
  }
 });
}
function applyInsuranceRates(){
 var values=insurancePeriods[gsbNumeric($('f_period').value)];
 if(values)['np','hi','lt','ei'].forEach(function(k){$('f_'+k).value=values[k]});
}
function goldBasisNote(v){
 return [v.usd===4000,v.krw===1400,v.b===10,v.s===5].some(Boolean)
  ?'기본 예시값이 포함된 환산 결과 · 실시간 시세가 아니에요.'
  :'입력한 값으로 환산한 결과 · 실시간 시세가 아니에요.';
}
function militaryServiceResult(v,now){
 if(!v.start||!Number.isFinite(v.start.getTime()))return{big:'입영일 또는 소집일을 입력해 주세요',rows:[]};
 const isSocial=v.svc===121, months=isSocial?21:v.svc;
 if(![18,20,21].includes(months))return{big:'복무기간을 확인해 주세요',rows:[]};
 const y=v.start.getFullYear(),month=v.start.getMonth(),day=v.start.getDate();
 // Calendar dates are compared at UTC midnight to avoid daylight-saving offsets.
 const utcDay=(year,mon,d)=>{const t=new Date(0);t.setUTCFullYear(year,mon,d);return t.getTime();};
 const start=utcDay(y,month,day),last=utcDay(y,month+months+1,0);
 const end=day>new Date(last).getUTCDate()?last:utcDay(y,month+months,day-1);
 const parts=new Intl.DateTimeFormat('en',{timeZone:'Asia/Seoul',year:'numeric',month:'numeric',day:'numeric'}).formatToParts(now??new Date());
 const kst=Object.fromEntries(parts.map(x=>[x.type,+x.value]));
 const today=utcDay(kst.year,kst.month-1,kst.day);
 const total=(end-start)/864e5+1,elapsed=Math.min(total,Math.max(0,(today-start)/864e5+1));
 return{big:(isSocial?'소집해제 예정일 ':'전역 예정일 ')+new Date(end).toLocaleDateString('ko-KR',{timeZone:'UTC'}),rows:[
  ['복무일수',total+'일'],['경과일수',elapsed+'일'],['남은 일수',(total-elapsed)+'일'],['진행률',(elapsed/total*100).toFixed(1)+'%']
 ]};
}

function runGen(){
 if(G.id==='sev1'){
  var mode=gsbNumeric($('f_pm').value), groups=mode===2?['start','lastDay','pay']:mode===1?['a1','a2','a3','d1','d2','d3','svc']:['p3','pd','svc'];
  ['p3','pd','a1','a2','a3','d1','d2','d3','svc','start','lastDay','pay'].forEach(function(id){var group=$('f_'+id).closest('.fr');if(group)group.hidden=!groups.includes(id)});
 }
 var v={};G.fields.forEach(function(x){
  var key=x[0],e=$('f_'+key);
  v[key]=typeof x[2]==='string'?new Date(e.value+'T00:00:00'):e.value!==''?gsbNumeric(e.value):
   G.id==='annual'&&key==='full'?-1:G.id==='sev1'&&['bonus','leave','ord'].includes(key)?0:NaN;
 });
 if(G.id==='ui'){
  ['cap','floor'].forEach(function(k){$('f_'+k).closest('.fr').hidden=v.uy!==0});
  $('f_uh').closest('.fr').hidden=v.uy===0;
 }
 if(G.id==='annual'){
  var applies=v.sz&&v.week,valid=Number.isFinite(+v.start)&&Number.isFinite(+v.end)&&v.end>=v.start;
  var y=valid?Math.floor(annualPeriod(v.start,v.end)/12):0;
  $('f_att').closest('.fr').hidden=!applies||!valid||y<1;
  $('f_full').closest('.fr').hidden=!applies||!valid||y>=1&&v.att!==2;
 }
 var err=generalInputIssue(G,v),r=err?badRule(err):G.fn(v);if(G.id==='loan')loanCompare(r.cases,v);var sampleRule=ruleAttrs[G.id]&&r.rows.length&&(G.id==='ins4'?v.pay===3000000&&v.period<3:G.fields.every(function(x){return v[x[0]]===(Array.isArray(x[2])?x[2][0][0]:x[2])}));$('gres').innerHTML=(G.id==='gold'&&r.rows.length?'<div class="result-badge">'+goldBasisNote(v)+'</div>':'')+(sampleRule?'<div class="result-badge">기본 입력값으로 계산한 예시</div>':'')+(G.id==='loan'&&r.cases?'<div class="result-badge">'+(isLoanExample(v)?'예시 결과 · 대출 조건을 내 조건으로 바꿔 보세요.':'입력한 대출 조건으로 계산한 결과')+'</div>':'')+'<div class="big">'+r.big+'</div>'+(r.rows.length>0?'<p class="receipt-detail-title">이 금액이 나온 이유</p>':'')+'<dl class="rows">'+r.rows.map(function(a){return'<dt>'+a[0]+'</dt><dd>'+a[1]+'</dd>'}).join('')+'</dl>'+(r.warn?'<div class="warn">'+r.warn+'</div>':'')}
function initSiteNavigation(){
 if(PG!=='home')return;
 var toolSection=document.getElementById('tools'),catalog=document.getElementById('tool-catalog');
 if(!toolSection||!catalog)return;
 var heading=toolSection.querySelector('h2'),menu=document.querySelector('#topnav [data-open-tools]');
 function showDirectory(focus){
  catalog.open=true;
  if(focus){toolSection.scrollIntoView({block:'start'});if(heading)heading.focus({preventScroll:true})}
 }
 function syncDirectory(){
  if(location.hash==='#tools'){showDirectory(false);if(menu)menu.setAttribute('aria-current','location')}
  else if(menu)menu.removeAttribute('aria-current');
 }
 document.querySelectorAll('[data-open-tools]').forEach(function(link){
  link.addEventListener('click',function(e){
   if(e.button!==0||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;
   // If we are already on this hash, native navigation may not do anything.
   showDirectory(false);
   if(location.hash==='#tools'){e.preventDefault();showDirectory(true)}
   else requestAnimationFrame(function(){showDirectory(true)});
  });
 });
 window.addEventListener('hashchange',syncDirectory);
 syncDirectory();
}
document.addEventListener('click',function(e){var b=e.target.closest('.kk,.cp');if(!b)return;var u=document.body.hasAttribute("data-embed")&&window.parent!==window?window.parent.location.href:location.href;if(b.classList.contains('kk')&&navigator.share&&/^https?:$/.test(location.protocol)){navigator.share({title:document.title,url:u}).catch(function(){});return}var ok=function(){b.textContent='링크를 복사했어요'},no=function(){b.textContent='주소창의 링크를 복사해 주세요'};try{navigator.clipboard.writeText(u).then(ok,no)}catch(x){no()}});
var SI=null,SC=$('sc'),SG=SC.getContext('2d',{willReadFrequently:true});
function dl(b,n){var fb=function(){var a=document.createElement('a');a.href=URL.createObjectURL(b);a.download=n;document.body.appendChild(a);a.click();a.remove()};
try{if(window.claude&&claude.use){claude.use('downloads').then(function(d){if(d){d.save({filename:n,data:b}).catch(function(){})}else fb()},fb);return}}catch(e){}fb()}
function rasterSize(w,h,max){
 if(![w,h,max].every(Number.isFinite)||w<=0||h<=0||max<1)throw Error('invalid image dimensions');
 var scale=Math.min(1,max/Math.max(w,h));
 return {w:Math.max(1,Math.round(w*scale)),h:Math.max(1,Math.round(h*scale))};
}
function pdfPlacement(w,h,a4){
 var s=842/Math.max(w,h),pw=a4?595:w*s,ph=a4?842:h*s,k=Math.min(pw/w,ph/h),iw=w*k,ih=h*k;
 function p(n){return Math.max(0,n).toFixed(3)}
 return {pw:p(pw),ph:p(ph),iw:p(iw),ih:p(ih),x:p((pw-iw)/2),y:p((ph-ih)/2)};
}
function whiteRaster(im,max){
 var size=rasterSize(im.naturalWidth||im.width,im.naturalHeight||im.height,max),canvas=document.createElement('canvas');
 canvas.width=size.w;canvas.height=size.h;
 var g=canvas.getContext('2d');if(!g)throw Error('canvas missing');
 g.fillStyle='#fff';g.fillRect(0,0,size.w,size.h);g.drawImage(im,0,0,size.w,size.h);
 return canvas;
}
async function canvasJpegPage(canvas,a4,quality){
 var blob=await new Promise(function(resolve,reject){canvas.toBlob(function(b){if(b&&b.type==='image/jpeg'&&b.size)resolve(b);else reject(Error('image export failed'))},'image/jpeg',quality)});
 return Object.assign({j:new Uint8Array(await blob.arrayBuffer()),w:canvas.width,h:canvas.height},pdfPlacement(canvas.width,canvas.height,a4));
}
var scanGeneration=0;
function scanState(message,ready){
 $('scan-status').textContent=message;$('sdi').disabled=!ready;$('sdp').disabled=!ready;SC.hidden=!ready;
}
$('sf').onchange=function(){
 var generation=++scanGeneration,file=this.files[0];this.value='';SI=null;
 scanState(file?'사진을 불러오는 중이에요.':'문서 사진을 선택해 주세요.',false);
 if(!file)return;
 loadImgs([file],true).then(function(files){
   if(generation!==scanGeneration)return;
   SI=files[0].im;scan();scanState('미리보기가 준비됐어요. 이미지 또는 PDF로 저장할 수 있어요.',true);
 }).catch(function(){if(generation!==scanGeneration)return;SI=null;scanState('이 사진을 열 수 없어요. JPG나 PNG 파일을 다시 선택해 주세요.',false)});
};
$('sm').oninput=$('st').oninput=function(){if(SI)scan()};
function scanBW(pixel,mean,strength){return pixel<=Math.max(3,mean*(1-strength))?0:255}
function scan(){var m=gsbNumeric($('sm').value),t=(32-$('st').value)/100,sz=rasterSize(SI.naturalWidth||SI.width,SI.naturalHeight||SI.height,2000),w=sz.w,h=sz.h;SC.width=w;SC.height=h;SG.fillStyle='#fff';SG.fillRect(0,0,w,h);SG.drawImage(SI,0,0,w,h);var im=SG.getImageData(0,0,w,h),d=im.data,n=w*h,g=new Uint8Array(n),H=new Uint32Array(256),i,v,c=0,lo=0,hi=255;
for(i=0;i<n;i++){v=(d[i*4]*77+d[i*4+1]*150+d[i*4+2]*29)>>8;g[i]=v;H[v]++}
for(;lo<255&&(c+=H[lo])<n*.01;lo++);c=0;for(;hi>0&&(c+=H[hi])<n*.01;hi--);if(hi<=lo+10){lo=0;hi=255}
var k=255/(hi-lo),q=function(x){x=(x-lo)*k;return x<0?0:x>255?255:x};
if(m===2){for(i=0;i<n;i++){d[i*4]=q(d[i*4]);d[i*4+1]=q(d[i*4+1]);d[i*4+2]=q(d[i*4+2])}}
else if(m===1){for(i=0;i<n;i++){v=q(g[i]);d[i*4]=d[i*4+1]=d[i*4+2]=v}}
else{var W=w+1,I=new Float64Array(W*(h+1)),x,y,s2,r=Math.max(8,Math.round(Math.min(w,h)/30));for(y=0;y<h;y++){s2=0;for(x=0;x<w;x++){s2+=g[y*w+x];I[(y+1)*W+x+1]=I[y*W+x+1]+s2}}
for(y=0;y<h;y++){var y0=Math.max(0,y-r),y1=Math.min(h,y+r+1);for(x=0;x<w;x++){var x0=Math.max(0,x-r),x1=Math.min(w,x+r+1),a=(I[y1*W+x1]-I[y0*W+x1]-I[y1*W+x0]+I[y0*W+x0])/((x1-x0)*(y1-y0));v=scanBW(g[y*w+x],a,t);i=(y*w+x)*4;d[i]=d[i+1]=d[i+2]=v}}}
SG.putImageData(im,0,0);SC.hidden=false}
$('sdi').onclick=function(){if(!SI)return;var generation=scanGeneration;SC.toBlob(function(b){if(b&&SI&&generation===scanGeneration)dl(b,'scan.png')})};
$('sdp').onclick=async function(){
 if(!SI||this.disabled)return;
 var generation=scanGeneration,btn=this,copy;
 btn.disabled=true;
 try{copy=whiteRaster(SC,2000);var p=await canvasJpegPage(copy,false,.9);if(SI&&generation===scanGeneration)dl(mkpdf2([p]),'scan.pdf')}
 catch(e){if(generation===scanGeneration)scanState('PDF 저장에 실패했어요. 이미지를 먼저 저장하거나 작은 사진으로 다시 시도해 주세요.',!!SI)}
 finally{if(copy){copy.width=0;copy.height=0}if(generation===scanGeneration)btn.disabled=!SI}
};
function loadImgs(fs,revokeAfterDecode){return Promise.all([].map.call(fs,function(f){return new Promise(function(ok,no){var im=new Image(),src=URL.createObjectURL(f);function release(){if(revokeAfterDecode)URL.revokeObjectURL(src)}im.onload=function(){release();ok({im:im,name:f.name})};im.onerror=function(e){release();no(e)};im.src=src})}))}
function kb(n){return n>1048576?(n/1048576).toFixed(1)+'MB':Math.round(n/1024)+'KB'}
var IC=[],imageGeneration=0,imageRender=0;
function imageState(s){$('image-status').textContent=s}
$('if').onchange=function(){
 var generation=++imageGeneration,files=Array.from(this.files),box=$('ilist');this.value='';IC=[];imageRender++;box.replaceChildren();
 imageState(files.length?'이미지를 불러오는 중이에요.':'이미지 파일을 선택해 주세요.');
 if(!files.length)return;
 loadImgs(files,true).then(function(list){
   if(generation!==imageGeneration)return;
   IC=list;imageState(list.length+'개 이미지를 불러왔어요. 파일별로 저장할 수 있어요.');icR();
 }).catch(function(){if(generation===imageGeneration)imageState('열 수 없는 이미지가 있어요. JPG·PNG 등 브라우저가 읽을 수 있는 파일을 다시 선택해 주세요.')});
};
$('ifm').oninput=$('ifq').oninput=$('ifw').oninput=function(){if(IC.length)icR()};
function icR(){var fm=$('ifm').value,q=$('ifq').value/100,mw=gsbNumeric($('ifw').value),box=$('ilist'),tk=++imageRender;box.replaceChildren();
IC.forEach(function(o){var w=o.im.width,h=o.im.height,row=document.createElement('div');row.style.cssText='display:flex;gap:12px;align-items:center;justify-content:space-between;border:1px solid var(--line);background:var(--surface);padding:10px 14px;margin-bottom:6px';var nm=document.createElement('span');nm.style.cssText='overflow:hidden;text-overflow:ellipsis;white-space:nowrap;min-width:0';nm.textContent=o.name+' 변환 중...';row.appendChild(nm);box.appendChild(row);
if(mw>0&&w>mw){h=Math.round(h*mw/w);w=mw}var c=document.createElement('canvas');c.width=w;c.height=h;var g=c.getContext('2d');if(fm!=='image/png'){g.fillStyle='#fff';g.fillRect(0,0,w,h)}g.drawImage(o.im,0,0,w,h);
c.toBlob(function(b){if(tk!==imageRender)return;if(!b){row.textContent=o.name+' 변환에 실패했어요. 다른 형식이나 작은 크기로 다시 시도해 주세요.';return;}var ex=b.type==='image/png'?'png':b.type==='image/webp'?'webp':'jpg',out=o.name.replace(/\.[^.]+$/,'')+'.'+ex;nm.textContent=out+' ('+w+'×'+h+', '+kb(b.size)+')';var bt=document.createElement('button');bt.type='button';bt.textContent='저장';bt.style.cssText='padding:8px 18px;border:0;border-radius:4px;background:var(--bar);color:#fff;font:inherit;font-weight:700;cursor:pointer';bt.onclick=function(){if(tk===imageRender)dl(b,out)};row.appendChild(bt)},fm,q)})}
var PF=[],pfGeneration=0,pfJob=0;
function pfStatus(message,canSave){$('pf-status').textContent=message;$('pgo').disabled=!canSave}
$('pf').onchange=function(){
  var generation=++pfGeneration,files=Array.from(this.files);pfJob++;
  // The list, not the file input, now owns this selection. Allow selecting the same files again.
  this.value='';
  PF=[];
  if(files.length>30){$('plist').replaceChildren();pfStatus('한 번에 30장까지 합칠 수 있어요. 30장 이하로 다시 선택해 주세요.',false);return}
  if(!files.length){pfR();return}
  $('plist').innerHTML='';
  pfStatus('이미지를 불러오는 중이에요.',false);
  loadImgs(files,true).then(function(a){
    if(generation!==pfGeneration)return;
    PF=a;pfR();
  },function(){
    if(generation!==pfGeneration)return;
    pfStatus('열 수 없는 이미지가 있어요. JPG나 PNG로 저장한 뒤, 합칠 파일을 모두 다시 선택해 주세요.',false);
  });
};
function pfR(){var box=$('plist');box.innerHTML='';pfStatus(PF.length?'이미지 '+PF.length+'장을 선택했어요.':'먼저 이미지를 선택해 주세요.',PF.length>0);PF.forEach(function(o,i){var row=document.createElement('div');row.style.cssText='display:flex;gap:8px;align-items:center;justify-content:space-between;border:1px solid var(--line);background:var(--surface);padding:8px 14px;margin-bottom:6px';var nm=document.createElement('span');nm.style.cssText='overflow:hidden;text-overflow:ellipsis;white-space:nowrap;min-width:0;flex:1';nm.textContent=(i+1)+'. '+o.name;row.appendChild(nm);
[['위로',-1],['아래로',1],['삭제',0]].forEach(function(a){var b=document.createElement('button');b.type='button';b.textContent=a[0];b.style.cssText='padding:6px 10px;border:1px solid var(--line);border-radius:4px;background:var(--soft);color:var(--ink);font:inherit;font-size:13px;cursor:pointer';b.disabled=a[1]===-1&&i===0||a[1]===1&&i===PF.length-1;b.onclick=function(){pfJob++;if(a[1]===0)PF.splice(i,1);else{var j=i+a[1];if(j<0||j>=PF.length)return;var t=PF[i];PF[i]=PF[j];PF[j]=t}pfR()};row.appendChild(b)});box.appendChild(row)})}
function mkpdf2(pg){var en=new TextEncoder(),P=[],o=0,X=[],n=pg.length,i,k;function ad(x){var b=typeof x==='string'?en.encode(x):x;P.push(b);o+=b.length}function ob(id,s){X[id]=o;ad(id+' 0 obj\n'+s+'\nendobj\n')}
ad('%PDF-1.4\n');ob(1,'<</Type/Catalog/Pages 2 0 R>>');var kids=[];for(k=0;k<n;k++)kids.push((3+3*k)+' 0 R');ob(2,'<</Type/Pages/Kids['+kids.join(' ')+']/Count '+n+'>>');
for(k=0;k<n;k++){var p=pg[k],pid=3+3*k,iid=4+3*k,cid=5+3*k;ob(pid,'<</Type/Page/Parent 2 0 R/MediaBox[0 0 '+p.pw+' '+p.ph+']/Resources<</XObject<</I '+iid+' 0 R>>>>/Contents '+cid+' 0 R>>');
X[iid]=o;ad(iid+' 0 obj\n<</Type/XObject/Subtype/Image/Width '+p.w+'/Height '+p.h+'/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/DCTDecode/Length '+p.j.length+'>>\nstream\n');ad(p.j);ad('\nendstream\nendobj\n');
var c='q '+p.iw+' 0 0 '+p.ih+' '+p.x+' '+p.y+' cm /I Do Q';ob(cid,'<</Length '+c.length+'>>\nstream\n'+c+'\nendstream')}
var N=3+3*n,x=o,t='xref\n0 '+N+'\n0000000000 65535 f \n';for(i=1;i<N;i++)t+=('0000000000'+X[i]).slice(-10)+' 00000 n \n';ad(t+'trailer\n<</Size '+N+'/Root 1 0 R>>\nstartxref\n'+x+'\n%%EOF');return new Blob(P,{type:'application/pdf'})}
$('pfs').onchange=function(){pfJob++;if(PF.length)pfR()};
$('pgo').onclick=async function(){
 if(!PF.length||this.disabled)return;
 var job=++pfJob,files=PF.slice(),a4=$('pfs').value==='a4',pg=[];
 try{
  for(var i=0;i<files.length;i++){
   if(job!==pfJob)return;
   pfStatus('PDF 만드는 중 · '+(i+1)+' / '+files.length+'장',false);
   var canvas=whiteRaster(files[i].im,2400);
   try{pg.push(await canvasJpegPage(canvas,a4,.88))}finally{canvas.width=0;canvas.height=0}
  }
  if(job!==pfJob)return;
  dl(mkpdf2(pg),'images.pdf');pfStatus(PF.length+'장 PDF 만들기가 끝났어요. 브라우저의 다운로드를 확인하세요.',true);
 }catch(e){if(job===pfJob)pfStatus('PDF를 만들지 못했어요. 사진을 줄이거나 JPG·PNG로 바꾼 뒤 다시 시도해 주세요.',PF.length>0)}
};
var KF=[['bz','사업체명','text',''],['ceo','대표자','text',''],['ad','사업장 주소','text',''],['wk','근로자 이름','text',''],['wa','근로자 주소','text',''],['ty','계약 기간','sel',['기간의 정함이 없음','기간의 정함이 있음']],['sd','근로 시작일','date',''],['ed','근로 종료일 (기간이 있을 때)','date',''],['pl','근무 장소','text',''],['jb','업무 내용','text',''],['st','시업 시각','time','09:00'],['en','종업 시각','time','18:00'],['bk','휴게시간 (분)','number','60'],['dp','주 근무일수','number','5'],['dn','근무 요일','text','월~금'],['hl','주휴일','sel',['일요일','토요일','월요일','화요일','수요일','목요일','금요일']],['pt','임금 형태','sel',['시급','월급']],['am','임금 금액 (원)','number',String(statutoryWage)],['jh','주휴수당','sel',['별도 지급','임금에 포함']],['al','기타 수당','text','없음'],['bn','상여금','text','없음'],['pd','임금 지급일 (매월)','number','10'],['pm','지급 방법','sel',['근로자 명의 예금계좌 입금','현금 직접 지급']],['cd','계약서 작성일','date','']];
function kDate(s){if(!s)return'        년    월    일';var a=s.split('-');return a[0]+'년 '+(+a[1])+'월 '+(+a[2])+'일'}
function kMin(s){if(!/^([01]\d|2[0-3]):[0-5]\d$/.test(s||''))return NaN;var a=s.split(':');return +a[0]*60+ +a[1]}
function kCalc(v){
 var s=kMin(v.st),e=kMin(v.en),b=+v.bk,days=+v.dp,issues=[],w=[],missing=[];
 var interval=Number.isFinite(s)&&Number.isFinite(e)&&s!==e?(e+1440-s)%1440:NaN;
 if(!Number.isFinite(interval))issues.push('시업·종업 시각을 입력하세요. 두 시각이 같으면 이 양식에서 근로시간을 계산하지 않아요.');
 if(v.bk===''||!Number.isInteger(b)||b<0||b>=interval)issues.push('휴게시간은 0분 이상이고 전체 근무 시간보다 짧아야 해요.');
 if(!Number.isInteger(days)||days<1||days>7)issues.push('주 근무일수는 1~7일로 입력하세요.');
 if(v.ty==='기간의 정함이 있음'&&v.sd&&v.ed&&v.ed<v.sd)issues.push('종료일은 시작일보다 빠를 수 없어요.');
 var hoursOK=Number.isFinite(interval)&&Number.isInteger(b)&&b>=0&&b<interval&&Number.isInteger(days)&&days>=1&&days<=7&&v.bk!=='';
 var d=hoursOK?(interval-b)/60:null,wkh=d===null?null:d*days;
 [['bz','사업체명'],['wk','근로자 이름'],['pl','근무 장소'],['jb','업무 내용'],['sd','근로 시작일'],['dn','근무 요일']].forEach(function(x){if(!String(v[x[0]]||'').trim())missing.push(x[1])});
 if(v.ty==='기간의 정함이 있음'&&!v.ed)missing.push('근로 종료일');
 if(!Number.isSafeInteger(+v.am)||+v.am<=0)missing.push('0원보다 큰 임금');
 if(!Number.isInteger(+v.pd)||+v.pd<1||+v.pd>31)missing.push('1~31일 지급일');
 if(d!==null){
  if(wkh>40||d>8)w.push('일 8시간 또는 주 40시간을 넘는 근무조건은 이 기본 양식만으로 판단하지 말고 별도로 확인하세요.');
  if(d>=8&&b<60)w.push('근로시간 8시간 기준 휴게 60분을 확인하세요.');
  else if(d>=4&&b<30)w.push('근로시간 4시간 기준 휴게 30분을 확인하세요.');
 }
 if(v.pt==='시급'&&+v.am>0&&+v.am<statutoryWage)w.push('입력한 시급이 기준 최저시급보다 낮아요. 적용 시기와 임금 항목을 확인하세요.');
 if(missing.length)issues.push('저장 전 입력: '+missing.join(', '));
 return{d:d,wkh:wkh,w:issues.concat(w),block:issues.length>0,overnight:e<s};
}
function kBlocks(v){var B=function(s){return s&&String(s).trim()?s:'________'},c=kCalc(v),n=function(x){return(+x||0).toLocaleString('ko-KR')},o=[];
var per=v.ty==='기간의 정함이 있음'?kDate(v.sd)+'부터 '+kDate(v.ed)+'까지':kDate(v.sd)+'부터 (기간의 정함이 없음)';
var pay=v.pt==='시급'?'시급 '+n(v.am)+'원':'월급 '+n(v.am)+'원';
var jh=v.pt==='시급'?(v.jh==='별도 지급'?'주휴수당은 법령에 따라 주 소정근로시간이 15시간 이상이고 소정근로일을 개근한 경우 시급과 별도로 지급한다.':'주휴수당은 위 시급에 포함하여 지급한다.'):(v.jh==='별도 지급'?'월급에는 주휴수당이 포함되지 않으며, 주휴수당은 별도로 지급한다.':'월급에는 주휴수당이 포함된 것으로 한다.');
o.push({k:'t',s:'근 로 계 약 서'});o.push({k:'p',s:'참고용 초안 · 서명 전에 실제 근로조건과 적용 법령을 확인하세요.'});
o.push({k:'p',s:'사업주 '+B(v.bz)+'(이하 "사업주")와 근로자 '+B(v.wk)+'(이하 "근로자")는 아래와 같이 근로계약을 체결하고 이를 성실히 지킬 것을 약속한다.'});
o.push({k:'h',s:'1. 근로계약기간'});o.push({k:'p',s:per+'.'});
o.push({k:'h',s:'2. 근무 장소 및 업무 내용'});o.push({k:'p',s:'근무 장소: '+B(v.pl)});o.push({k:'p',s:'업무 내용: '+B(v.jb)});
o.push({k:'h',s:'3. 소정근로시간'});o.push({k:'p',s:'근로시간은 '+B(v.st)+'부터 '+(c.overnight?'다음 날 ':'')+B(v.en)+'까지로 하고, 이 중 휴게시간은 '+B(v.bk)+'분으로 한다. '+(c.d===null?'1일·주 소정근로시간은 입력 확인 후 표시한다.':'1일 소정근로시간은 '+c.d.toFixed(1)+'시간, 주 소정근로시간은 '+c.wkh.toFixed(1)+'시간이다.')});
o.push({k:'h',s:'4. 근무일 및 휴일'});o.push({k:'p',s:'근무일은 주 '+(+v.dp||0)+'일('+B(v.dn)+')로 하고, 주휴일은 매주 '+v.hl+'로 한다. 그 밖의 휴일은 근로기준법 등 관련 법령에서 정한 바에 따른다.'});
o.push({k:'h',s:'5. 임금'});o.push({k:'p',s:'임금은 '+pay+'으로 한다.'});o.push({k:'p',s:jh});o.push({k:'p',s:'기타 수당: '+B(v.al)+'. 상여금: '+B(v.bn)+'.'});o.push({k:'p',s:'임금은 매월 '+(+v.pd||0)+'일에 '+v.pm+' 방법으로 지급한다. 임금에서 공제하는 항목이 있으면 법령에 따르고 그 내역을 임금명세서에 적어 준다.'});
o.push({k:'h',s:'6. 연차유급휴가'});o.push({k:'p',s:'연차유급휴가는 근로기준법에서 정하는 바에 따라 부여한다.'});
o.push({k:'h',s:'7. 사회보험'});o.push({k:'p',s:'사회보험은 각 보험 관계 법령에 따라 가입 대상에 해당하는 경우 가입한다.'});
o.push({k:'h',s:'8. 계약서의 교부'});o.push({k:'p',s:'사업주는 이 근로계약을 체결하면서 근로자에게 계약서 사본을 교부한다.'});
o.push({k:'h',s:'9. 기타'});o.push({k:'p',s:'이 계약에서 정하지 않은 사항은 근로기준법 등 관련 법령에 따른다.'});
o.push({k:'p',s:kDate(v.cd)});o.push({k:'p',s:'(사업주) 사업체명: '+B(v.bz)+'    주소: '+B(v.ad)});o.push({k:'p',s:'대표자: '+B(v.ceo)+'    (서명 또는 인)'});o.push({k:'p',s:'(근로자) 성명: '+B(v.wk)+'    (서명 또는 인)'});o.push({k:'p',s:'주소: '+B(v.wa)});return o}
function kVals(){var v={};KF.forEach(function(f){var e=$('k_'+f[0]);v[f[0]]=e?(f[0]==='am'?e.value.replace(/,/g,''):e.value):''});return v}
function kPrev(){var v=kVals(),bl=kBlocks(v),bx=$('cprev');bx.innerHTML='';bl.forEach(function(b){var e=document.createElement(b.k==='t'?'h2':b.k==='h'?'h3':'p');if(b.k==='t')e.style.textAlign='center';e.textContent=b.s;bx.appendChild(e)});$('cwarn').innerHTML='';var check=kCalc(v);$('cpdf').disabled=check.block;$('ctxt').disabled=check.block;check.w.forEach(function(t){var d=document.createElement('div');d.textContent=t;$('cwarn').appendChild(d)})}
(function(){if(PG!=='contract')return;var bx=$('cform');bx.replaceChildren();var today=new Date(),td=today.getFullYear()+'-'+('0'+(today.getMonth()+1)).slice(-2)+'-'+('0'+today.getDate()).slice(-2);KF.forEach(function(f){var row=document.createElement('div');row.className='fr';var lb=document.createElement('label');lb.htmlFor='k_'+f[0];lb.textContent=f[1];var dv=document.createElement('div'),el;if(f[2]==='sel'){el=document.createElement('select');f[3].forEach(function(t){var op=document.createElement('option');op.value=t;op.textContent=t;el.appendChild(op)})}else{el=document.createElement('input');el.type=f[0]==='am'?'text':f[2];el.value=f[0]==='cd'?td:f[0]==='am'?wageText(f[3]):f[3];if(f[2]==='number')el.inputMode='numeric';if(f[0]==='am')el.setAttribute('data-comma','')}el.id='k_'+f[0];dv.appendChild(el);if(f[0]==='am'){dv.className='field v2-number-field';var unit=document.createElement('span');unit.className='u';unit.textContent='원';dv.appendChild(unit)}row.appendChild(lb);row.appendChild(dv);bx.appendChild(row)});bx.addEventListener('input',kPrev);kPrev()})();
function kPages(bl){var W=1240,H=1754,M=120,pg=[],c,g,y,FF='"Malgun Gothic","Apple SD Gothic Neo","Noto Sans KR",sans-serif';function np(){c=document.createElement('canvas');c.width=W;c.height=H;g=c.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,W,H);y=M;pg.push(c)}np();
bl.forEach(function(b){var fs=b.k==='t'?48:b.k==='h'?31:27,lh=fs*1.65,ind=b.k==='p'?20:0,mw=W-2*M-ind;function sf(){g.font=(b.k==='p'?'':'bold ')+fs+'px '+FF;g.textAlign=b.k==='t'?'center':'left';g.fillStyle='#111'}sf();var ln=[],cur='',i,ch;for(i=0;i<b.s.length;i++){ch=b.s[i];if(g.measureText(cur+ch).width>mw){ln.push(cur);cur=ch===' '?'':ch}else cur+=ch}ln.push(cur);
if(b.k==='h')y+=lh*.5;if(y+lh*ln.length>H-M){np();sf()}ln.forEach(function(l){if(y+lh>H-M){np();sf()}g.fillText(l,b.k==='t'?W/2:M+ind,y+fs);y+=lh});y+=lh*(b.k==='t'?.8:.25)});return pg}
$('cpdf').onclick=function(){var v=kVals();if(kCalc(v).block)return;var pg=kPages(kBlocks(v)).map(function(c){var u=atob(c.toDataURL('image/jpeg',.9).split(',')[1]),j=new Uint8Array(u.length),i;for(i=0;i<u.length;i++)j[i]=u.charCodeAt(i);return{j:j,w:c.width,h:c.height,pw:595,ph:842,iw:'595.00',ih:'842.00',x:'0.00',y:'0.00'}});dl(mkpdf2(pg),'contract-draft.pdf')};
$('ctxt').onclick=function(){var v=kVals();if(kCalc(v).block)return;var t=kBlocks(v).map(function(b){return b.k==='h'?'\n'+b.s:b.s}).join('\n');dl(new Blob([t],{type:'text/plain;charset=utf-8'}),'contract-draft.txt')};
$('ancb').onclick=function(){var a=$('anc'),off=a.classList.toggle('off');this.textContent=off?'▴':'▾';this.setAttribute('aria-expanded',off?'false':'true');this.setAttribute('aria-label',off?'하단 광고 펼치기':'하단 광고 접기')};
var FXL=false,FXVersion=0,FXOrigin=null;
function fxValues(r,a,b,s){
 if(!usableNumber(r,0.01,1e9)||!usableNumber(a,0,1e9)||!usableNumber(b,0,100)||!usableNumber(s,0,100))return null;
 var buy=r*(1+b/100),sell=r*(1-s/100);
 return {buy:buy,sell:sell,buyTotal:buy*a,sellTotal:sell*a,spread:a*(buy-sell)};
}
function fxCalc(){
 var input=function(k){var raw=$(k).value;return raw===''?NaN:+raw};
 var r=input('x_r'),a=input('x_a'),bx=$('xres'),v=fxValues(r,a,input('x_b'),input('x_s'));
 if(!v){bx.textContent=!Number.isFinite(r)||r<=0?'기준 환율을 입력하면 계산할 수 있어요.':'금액과 스프레드(0~100%)를 확인해 주세요.';return}
 var p=function(n){return n.toLocaleString('ko-KR',{minimumFractionDigits:2,maximumFractionDigits:2})};
 bx.innerHTML='<div class="big">살 때 '+p(v.buy)+'원 / 팔 때 '+p(v.sell)+'원</div><dl class="rows"><dt>기준 환율</dt><dd>'+p(r)+'원</dd><dt>달러 살 때</dt><dd>'+f(v.buyTotal)+'</dd><dt>달러 팔 때</dt><dd>'+f(v.sellTotal)+'</dd><dt>사고 바로 팔 때 차이</dt><dd>'+f(v.spread)+'</dd></dl>';
}
function ecbRate(data){
 if(!Array.isArray(data))return null;
 var row=data.find(function(x){return x&&x.base==='USD'&&x.quote==='KRW'&&/^\d{4}-\d{2}-\d{2}$/.test(x.date)&&usableNumber(x.rate,0.01,1e9)});
 return row?{rate:row.rate,date:row.date}:null;
}
async function fxLoad(){
 var st=$('xst'),btn=$('xld'),version=++FXVersion,c=new AbortController();
 btn.disabled=true;st.textContent='ECB 참고 환율을 불러오는 중…';
 var t=setTimeout(function(){c.abort()},8000);
 try{
  var res=await fetch('https://api.frankfurter.dev/v2/rates?base=USD&quotes=KRW&providers=ecb',{signal:c.signal});
  if(!res.ok)throw Error('unavailable');
  var row=ecbRate(await res.json());if(!row)throw Error('no dated rate');
  if(version!==FXVersion)return;
  $('x_r').value=row.rate.toFixed(2);FXOrigin=row;
  st.textContent='ECB 참고 환율 기준일 '+row.date+' · 은행의 현재 현찰 환율과 달라요.';
 }catch(e){
  if(version!==FXVersion)return;
  st.textContent=FXOrigin?'새 환율을 불러오지 못했어요. 이전에 받은 '+FXOrigin.date+' 기준값을 표시 중이에요.':$('x_r').value?'불러오지 못해 직접 입력한 값으로 계산 중이에요.':'환율을 불러오지 못했어요. 은행의 매매기준율을 직접 입력해 주세요.';
 }finally{clearTimeout(t);if(version===FXVersion){btn.disabled=false;fxCalc()}}
}
function fxInit(){fxCalc();if(!FXL){FXL=true;fxLoad()}}
$('x_r').addEventListener('input',function(){FXVersion++;FXOrigin=null;$('xld').disabled=false;$('xst').textContent=$('x_r').value?'직접 입력한 기준 환율로 계산 중이에요.':'은행의 매매기준율을 입력하거나 참고 환율을 불러오세요.';fxCalc()});
['x_a','x_b','x_s'].forEach(function(i){$(i).addEventListener('input',fxCalc)});$('xld').onclick=fxLoad;
initSiteNavigation();
var TOOL_ALIASES={
 wage:'월급|시급|급여명세서|월급 검산|월급 확인|시급 월급 환산|최저임금',holiday:'알바 주휴|주휴 수당|주휴',ordinary:'통상 시급|고정 상여금|통상 임금',
 ot:'잔업|초과 근무|연장 근로|휴일 근무|야간 수당',annual:'연차 개수|연차 일수|연차 며칠',leave:'연차 수당|연차 미사용|남은 연차 수당',
 avgw:'평균 임금|3개월 평균 임금',daily:'급여 일할|월급 일할|중간 입사 월급',idle:'회사 휴업|휴업 급여',mat:'출산 휴가|산전후 휴가|미숙아',parental:'육아휴직 급여|육아 휴직급여|육휴 급여|월별 육아휴직급여|육아휴직 상한액',
 dismiss:'해고 수당|해고 통보',late:'임금 체불|체불 이자',sev1:'퇴직금|퇴사 정산',dc:'퇴직 연금|DC 퇴직연금',sevtax:'퇴직금 세금|퇴직 세금',
 ui:'실업 급여|구직 급여',ins4:'보험료 공제|국민연금|건강보험|4대 보험',loan:'대출 이자|대출 상환|대출 월 납입|월 상환액|원리금균등',
 shopbudget:'구매 예산|배송비|쿠폰|결제 금액',cashgap:'첫 월급|이직 첫 월급|퇴사 생활비|현금 공백|카드값 잔액|생활비 부족일',cardinst:'카드 할부|할부 수수료|무이자 할부',
 rate:'예적금 이자|예금 이자|적금 이자|예금 금리|적금 금리',comp:'복리 이자|복리 수익',fx:'환율|달러 환율|달러 환전|달러 현찰|미국 달러|USD|엔화 환전|일본 엔화|100엔|엔화 환율|JPY',
 gold:'금 시세|금 한 돈|금 가격',army:'전역 날짜|전역일|군 복무|제대일|제대 날짜',
 pdfconv:'사진 PDF 변환|사진 PDF|사진 합치기|이미지 PDF|PDF 만들기',imgconv:'JPG PNG WEBP|사진 용량|사진 형식|사진 변환',
 scan:'서류 스캔|문서 스캔|사진 스캔',contract:'근로 계약서|표준 근로계약서|알바 계약서'
};
function toolTerms(str){return str.normalize('NFKC').toLowerCase().split(/[^\p{L}\p{N}]+/u).filter(Boolean)}
function compactTool(str){return toolTerms(str).join('').replace(/(?:계산기|계산)$/u,'')}
function searchTools(query,entries){
 var tokens=toolTerms(query).map(function(v){return v.replace(/(?:계산기|계산)$/u,'')}).filter(Boolean),full=tokens.join('');
 if(!full)return [];
 return entries.map(function(e,index){
  var names=[e.name,e.title||e.name].map(compactTool);
  var aliases=(TOOL_ALIASES[e.id]||'').split('|').map(compactTool).filter(Boolean), parts=names.concat(aliases);
  var score=0;
  if(names.includes(full))score=400;
  else if(aliases.includes(full))score=300;
  else if(names.some(function(v){return v.includes(full)}))score=200;
  else if(aliases.some(function(v){return v.includes(full)}))score=150;
  else if(tokens.length>1&&tokens.every(function(t){return parts.some(function(v){return v.includes(t)})}))score=100;
  return {entry:e,score:score,index:index};
 }).filter(function(m){return m.score>0}).sort(function(a,b){return b.score-a.score||a.index-b.index}).map(function(m){return m.entry});
}
function initToolSearch(){
 var input=document.getElementById('tool-search'),list=document.getElementById('tool-search-results'),status=document.getElementById('tool-search-status');
 if(!input||!list||!status)return;
 var catalog=document.getElementById('tool-catalog'),labels=new Map();
 if(catalog)catalog.querySelectorAll('a[href]').forEach(function(a){labels.set(a.getAttribute('href'),a.textContent.trim())});
 var candidates=L.filter(function(x){return !x.soon&&SLUG[x.id]}).map(function(x){return {id:x.id,name:x.name,title:labels.get(U(x.id))||x.name}});
 function filter(){
   var raw=input.value.trim();list.replaceChildren();
   if(!raw){status.textContent='';return}
   var matches=searchTools(raw,candidates);
   status.textContent=matches.length?matches.length+'개 도구를 찾았어요.':'일치하는 도구가 없어요. 짧은 검색어로 다시 찾거나 아래 전체 목록을 확인해 보세요.';
   matches.forEach(function(x){var li=document.createElement('li'),a=document.createElement('a');a.href=U(x.id)+(x.id==='fx'&&/(엔화|일본.?엔|100.?엔|jpy)/iu.test(raw.normalize('NFKC'))?'#yen':'');a.textContent=x.title;li.appendChild(a);list.appendChild(li)});
 }
 input.addEventListener('input',function(e){if(!e.isComposing)filter()});
 input.addEventListener('compositionend',filter);
 var form=input.closest('form');
 form.addEventListener('submit',function(e){e.preventDefault();filter();var first=list.querySelector('a');if(first)first.focus();else if(catalog&&input.value.trim())catalog.open=true});
 form.hidden=false;
}
initToolSearch();
function weeklyRestResult(v,h,d,full,employed,ordinaryDays){
 if(!(Number.isSafeInteger(v)&&v>0&&v<=1000000000000))return {error:'시급은 0원 초과, 1조 원 이하의 원 단위로 입력해 주세요.'};
 var err=basicWorkHoursIssue(h,d);if(err)return {error:err};
 var wk=h*d,jh=restHours(wk,ordinaryDays);
 if(wk<15)return {wk:wk,jh:0,pay:0,reason:'일정이 매주 같고 주 소정근로시간이 15시간 미만이면 주휴수당이 발생하지 않아요.'};
 if(!employed)return {wk:wk,jh:0,pay:0,reason:'이 계산에서는 해당 1주(7일) 동안 근로관계가 유지되지 않으면 주휴수당을 지급하지 않아요.'};
 if(!full)return {wk:wk,jh:0,pay:0,reason:'이번 주 소정근로일에 결근했다면 주휴수당이 발생하지 않아요. 실제 주급은 결근한 시간에 따라 달라져요.'};
 return {wk:wk,jh:jh,pay:v*jh,month:v*jh*365/7/12,weekly:v*(wk+jh)};
}
function calcH(){
 var h=$('hHpd'),d=$('hDpw'),v=$('hMain'),r=weeklyRestResult(gsbNumeric(v.value),+h.value,+d.value,$('hFull').checked,$('hEmployed')===NUL||$('hEmployed').checked,gsbNumeric($('hRestDays').value));
 var big=$('hBig'),rows=$('hRows'),w=$('hWarn');w.hidden=!(r.error||r.reason);w.textContent=r.error||r.reason||'';
 if(r.error){big.textContent='입력값을 확인해 주세요';rows.innerHTML='';return}
 big.textContent='이번 주 주휴수당 '+f(r.pay);
 var base='<dt>주 소정근로시간</dt><dd>'+r.wk.toFixed(1)+'시간</dd><dt>적용 주휴시간</dt><dd>'+r.jh.toFixed(1)+'시간</dd>';
 rows.innerHTML=base+(r.reason?'':'<dt>매주 같은 조건일 때 월평균 주휴수당</dt><dd>'+f(r.month)+'</dd><dt>주휴수당을 포함한 주급</dt><dd>'+f(r.weekly)+'</dd>');
}
['hMain','hHpd','hDpw','hFull','hEmployed','hRestDays'].forEach(function(i){$(i).addEventListener('input',calcH)});
(function(){var n=L.filter(function(x){return!x.soon}).length,e=document.getElementById("cnt");if(!e)return;e.textContent=n;if(navigator.webdriver||window.matchMedia("(prefers-reduced-motion:reduce)").matches)return;var t0=null;function st(t){if(!t0)t0=t;var r=Math.min(1,(t-t0)/900);e.textContent=Math.round(n*(1-Math.pow(1-r,3)));if(r<1)requestAnimationFrame(st)}requestAnimationFrame(st)})();
route();
})();

if(location.protocol==="file:"){document.addEventListener("click",function(e){var a=e.target.closest&&e.target.closest("a[href]");if(!a)return;var h=a.getAttribute("href");if(h&&!/^[a-z]+:|^#/i.test(h)){var url=new URL(a.href);if(url.pathname.endsWith('/')){e.preventDefault();url.pathname+='index.html';location.href=url.href}}})}
