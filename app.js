(function(){
// Effective minimum wage (Korea). Official notice 2026-60.
var koreaDay=new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Seoul',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
var wageYear=koreaDay.slice(0,4), statutoryWages={"2026":10320,"2027":10700}, statutoryWage=statutoryWages[wageYear] || statutoryWages[Object.keys(statutoryWages).sort().filter(function(y){return y<=wageYear;}).pop()];
var wageText=function(n){return Number(n).toLocaleString('en-US');};

var NUL=document.createElement("canvas");NUL.appendChild(document.createTextNode(""));var $=function(i){return document.getElementById(i)||NUL};var PG=document.body.getAttribute("data-page")||"home",BASE=PG==="home"?"":"../",SLUG={"wage": "wage-calculator", "holiday": "weekly-holiday-pay", "ordinary": "ordinary-wage", "ot": "overtime-pay", "annual": "annual-leave-days", "avgw": "average-wage", "loan": "loan-repayment", "cardinst": "card-installment", "shopbudget": "shopping-budget", "leave": "annual-leave-pay", "idle": "business-suspension-pay", "mat": "maternity-leave-pay", "daily": "prorated-pay", "dismiss": "dismissal-pay", "late": "late-payment-interest", "sev1": "severance-pay", "dc": "retirement-pension-dc", "sevtax": "severance-tax", "ui": "unemployment-benefit", "ins4": "insurance", "comp": "compound-interest", "rate": "interest-rate", "fx": "usd-cash-rate", "gold": "gold-price", "army": "military-service", "scan": "scan-converter", "imgconv": "image-converter", "pdfconv": "pdf-converter", "contract": "labor-contract", "privacy": "privacy", "terms": "terms", "about": "about", "contact": "contact"},U=function(i){return i==="home"?(BASE||"./"):BASE+SLUG[i]+"/"};
var ids=["home","wage","holiday","gen","scan","imgconv","pdfconv","contract","fx","cardinst","shopbudget","privacy","terms","about","contact"],ttl={fx:"현금시세 (달러) · 계산방",contract:"근로계약서 자동작성 · 계산방",imgconv:"이미지 변환 · 계산방",pdfconv:"PDF 변환 · 계산방",scan:"스캔 변환 · 계산방",holiday:"주휴수당 계산기 · 계산방",home:"계산방 · 생활 계산기 모음",wage:"임금 계산기 (시급·월급) · 계산방",privacy:"개인정보처리방침 · 계산방",terms:"이용약관 · 계산방",about:"운영자 소개 · 계산방",contact:"문의하기 · 계산방"};
function route(){var h=PG,c=L.find(function(x){return x.id===h}),id=c&&!c.page?"gen":ids.indexOf(h)>0&&h!=="gen"?h:"home";if(id==="gen")renderGen(c);ids.forEach(function(i){$(i).hidden=i!==id});document.querySelectorAll("aside a,#topnav a").forEach(function(a){a.classList.toggle("on",a.dataset.id===h||a.dataset.c===String(c&&c.cat))});document.querySelector(".shell").classList.toggle("ads",id==="home"||id==="gen"||id==="wage"||id==="holiday"||id==="scan"||id==="imgconv"||id==="pdfconv"||id==="contract"||id==="fx");var sb=$("sb");sb.innerHTML=id==="gen"?(c.ex||""):(SB[id]||"");sb.hidden=!sb.innerHTML;var tb=document.querySelector('#'+id+' .tabs[data-t]');if(tb)tb.innerHTML=tabsHtml(id);document.querySelectorAll('a[href^="#"]').forEach(function(a){var k=a.getAttribute('href').slice(1);if(k==='')a.setAttribute('href',U('home'));else if(SLUG[k])a.setAttribute('href',U(k))});if(id==="wage"){$("main").value=statutoryWage;$("minw").value=statutoryWage;calc()}if(id==="holiday")calcH();if(id==="fx")fxInit()}

var mode=1,f=function(n){return Math.round(n).toLocaleString("ko-KR")+"원"};
function setMode(m){mode=m;$("m1").setAttribute("aria-pressed",m===1);$("m2").setAttribute("aria-pressed",m===2);
$("lblMain").firstChild.nodeValue=m===1?"시급 (원)":"월급 (원, 세전)";$("main").value=m===1?statutoryWage:statutoryWage*209;calc()}
function readOptionalWon(raw){
  if(raw.trim()==='')return null;
  var n=Number(raw);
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
 var msg=!Number.isFinite(base)?'1단계의 시급·월급과 근무시간을 먼저 확인해 주세요.':inputs.some(Number.isNaN)?'금액은 0원 이상, 1조 원 이하의 원 단위 정수로 입력해 주세요.':'';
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
function calc(){
var v=+$("main").value,h=+$("hpd").value,d=+$("dpw").value,mw=+$("minw").value;
var big=$("big"),rows=$("rows"),warn=$("warn");warn.hidden=true;
var example=wageExample(mode,v,h,d,$("jh").checked,statutoryWage),badge=document.getElementById('wage-basis');
if(badge)badge.textContent=example?'예시 결과 · 시급과 근무시간을 내 조건으로 바꿔 보세요.':'입력한 근무조건으로 계산한 결과';
if(!(v>0)||!(h>0)||!(d>0)){big.textContent="값을 입력해 주세요";rows.innerHTML="";updatePaycheck(null);return}
var wk=h*d,jh=($("jh").checked&&wk>=15)?Math.min(wk,40)/40*8:0;
if(h>24||d>7||!Number.isInteger(d)){big.textContent="근로시간과 근무일수를 확인해 주세요";rows.innerHTML="";updatePaycheck(null);return}
var standard=wk===40&&jh===8,mo=standard?209:(wk+jh)*365/7/12,hourly;
if(mode===1){hourly=v;big.textContent="월급 "+f(v*mo)}else{hourly=v/mo;big.textContent="시급 "+f(hourly)}
rows.innerHTML="<dt>주 소정근로시간</dt><dd>"+wk.toFixed(1)+"시간</dd><dt>주휴시간</dt><dd>"+jh.toFixed(1)+"시간</dd><dt>월 환산시간</dt><dd>"+(standard?"209시간 (공식 월 환산 기준)":mo.toFixed(1)+"시간 (월평균)")+"</dd><dt>주급"+(jh?"(주휴 포함)":"(주휴 미포함)")+"</dt><dd>"+f(hourly*(wk+jh))+"</dd><dt>연봉 환산(세전)</dt><dd>"+f(hourly*mo*12)+"</dd><dt>적용 시급</dt><dd>"+f(hourly)+"</dd>";
updatePaycheck(mode===1?v*mo:v,example);
if(mw>0&&hourly<mw){warn.hidden=false;warn.textContent="적용 시급이 기준 최저시급("+f(mw)+")보다 낮아요. 최저임금 위반일 수 있으니 확인해 보세요."}}
["main","hpd","dpw","minw","jh","pc-extra","pc-gross","pc-deductions","pc-deposit"].forEach(function(i){$(i).addEventListener("input",calc)});
$("m1").onclick=function(){setMode(1)};$("m2").onclick=function(){setMode(2)};
var CATS=['급여·노동','퇴직·실업','세금·보험','투자·금융','병역','문서 도구'],G;
function P(i,c,n){return{id:i,cat:c,name:n,page:1}}function S(c,n){return{cat:c,name:n,soon:1}}function D(i,c,n,fl,fn,nt,inf,ex,gd){return{id:i,cat:c,name:n,fields:fl,fn:fn,note:nt,info:inf,ex:ex,gd:gd}}
var KK='<svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true"><path fill="#191919" d="M12 3C6.5 3 2 6.6 2 11c0 2.8 1.8 5.3 4.6 6.7l-1 3.7c-.1.3.3.6.6.4l4.3-2.8c.5.1 1 .1 1.5.1 5.5 0 10-3.6 10-8S17.5 3 12 3z"/></svg>';
var SH='<div class="share"><button type="button" class="kk">'+KK+'카카오톡 공유</button><button type="button" class="cp">링크 복사</button></div>';
var SB={home:'<h3>'+wageYear+'년 기준 숫자</h3><p>최저시급 '+wageText(statutoryWage)+'원<br>일급 '+wageText(statutoryWage*8)+'원 (8시간)<br>월 환산 '+wageText(statutoryWage*209)+'원 (주 40시간, 209시간)</p><h3>4대보험 근로자 부담 요율</h3><p>국민연금 4.75%<br>건강보험 3.595%<br>고용보험 0.9%</p><h3>많이 찾는 계산기</h3><div class="qk"><a href="#wage">임금 계산</a><a href="#holiday">주휴수당</a><a href="#ordinary">통상임금</a><a href="#sev1">퇴직금</a><a href="#ui">실업급여</a><a href="#ins4">4대보험료</a><a href="#comp">복리 계산</a><a href="#fx">현금시세</a></div><p style="font-size:12px">요율과 기준액은 매년 바뀌어요. 공식 기관 안내와 함께 확인하세요.</p>',fx:'<h3>계산 방법</h3><p>살 때 환율 = 기준환율 × (1 + 살 때 스프레드)<br>팔 때 환율 = 기준환율 × (1 − 팔 때 스프레드)</p><h3>계산 예시</h3><p>기준환율 1,400원, 스프레드 1.75% → 살 때 1,424.5원, 팔 때 1,375.5원</p>',contract:'<h3>작성 순서</h3><p>사업장과 근로자 정보, 근로 조건, 임금을 입력하면 오른쪽 아래 미리보기가 바로 바뀌어요. 확인한 뒤 PDF나 텍스트로 저장해 양쪽이 서명하세요.</p><h3>꼭 확인하세요</h3><p>이 계약서는 참고용 양식이에요. 실제 사용 전에 내용을 꼼꼼히 읽고 필요하면 노무사 등 전문가의 검토를 받으세요.</p>',imgconv:'<h3>사용 방법</h3><p>이미지 선택, 형식 선택, 필요하면 가로 크기 줄이기, 저장 순서예요.</p>',pdfconv:'<h3>사용 방법</h3><p>이미지를 여러 장 고르고, 순서를 정한 뒤 PDF로 저장하세요. 선택한 순서대로 한 페이지씩 들어가요.</p>',scan:'<h3>사용 방법</h3><p>사진 선택, 변환 방식 선택, 이미지 또는 PDF로 저장하는 순서예요.</p>',wage:'<h3>계산 방법</h3><p>월 환산시간 = (주 소정근로시간 + 주휴시간) × 365 ÷ 7 ÷ 12</p><h3>계산 예시</h3><p>시급 '+wageText(statutoryWage)+'원, 주 40시간이면 '+wageText(statutoryWage)+' × 209시간 = '+wageText(statutoryWage*209)+'원</p>',holiday:'<h3>계산 방법</h3><p>주휴시간 = 주 소정근로시간 ÷ 40 × 8 (최대 8시간)<br>주휴수당 = 시급 × 주휴시간</p><h3>계산 예시</h3><p>시급 '+wageText(statutoryWage)+'원, 주 5일 8시간이면 '+wageText(statutoryWage)+' × 8 = '+wageText(statutoryWage*8)+'원</p>'};
function sev(v){
 var monthly=+v.pm===1,whole=function(n,min,max){return Number.isSafeInteger(n)&&n>=min&&n<=max};
 var money=function(n){return whole(n,0,1000000000000)};
 var d=monthly?v.d1+v.d2+v.d3:v.pd,p=monthly?v.a1+v.a2+v.a3:v.p3;
 if(!(monthly?[v.d1,v.d2,v.d3].every(function(x){return whole(x,1,31)})&&[v.a1,v.a2,v.a3].every(money):whole(v.pd,1,92)&&money(v.p3))||d>92||p<=0||!whole(v.svc,1,36500)||![v.bonus,v.leave,v.ord].every(money)){
   return{big:'임금과 기간을 확인해 주세요',rows:[],warn:'임금은 원 단위, 일수는 양의 정수로 입력해 주세요. 최근 3개월 총일수는 92일 이하여야 해요.'};
 }
 var avg=(p+v.bonus/4+v.leave/4)/d,applied=Math.max(avg,v.ord),estimate=applied*30*v.svc/365,notes=[];
 if(v.ord>avg)notes.push('입력한 1일 통상임금이 더 높아 그 금액을 적용했어요.');
 if(v.ord===0)notes.push('1일 통상임금을 입력하지 않아 평균임금으로 추산했어요.');
 if(v.svc<365)notes.push('재직일수가 365일 미만이에요. 계산액과 실제 지급 요건은 별개이므로 계속근로기간을 확인하세요.');
 return{big:'예상 퇴직금 '+f(estimate),rows:[['최근 3개월 임금 합계',f(p)],['최근 3개월 일수',d+'일'],['1일 평균임금',f(avg)],['적용 1일 임금',f(applied)],['재직일수',v.svc+'일']],warn:notes.join(' ')};
}
var bf=[['bonus','산정에 포함되는 연간 상여금',0,'원'],['leave','산정에 포함되는 연간 연차수당',0,'원'],['svc','재직일수',1095,'일'],['ord','1일 통상임금 (모르면 0)',0,'원']];
var L=[P('wage',0,'임금 계산기 (시급·월급)'),P('holiday',0,'주휴수당 계산기'),
D('ordinary',0,'통상임금',[['pay','월 통상임금 (기본급+고정수당)',2500000,'원'],['hrs','월 소정근로시간 (주휴 포함)',209,'시간']],function(v){var h=v.pay/v.hrs;return{big:'통상시급 '+f(h),rows:[['1일 통상임금(8시간)',f(h*8)],['연장·야간·휴일근로 시급(1.5배)',f(h*1.5)],['연장+야간이 겹칠 때(2배)',f(h*2)]]}},'정기적·일률적·고정적으로 지급되는 임금이 통상임금에 들어가요. 포함 여부는 판례와 계약 내용에 따라 달라질 수 있어요.',null,'<h3>계산 방법</h3><p>통상시급 = 월 통상임금 ÷ 월 소정근로시간(주 40시간이면 209)</p><h3>계산 예시</h3><p>월 2,500,000원 ÷ 209시간 = 약 11,962원<br>연장근로 시급(1.5배) = 약 17,943원</p>',[['통상임금이란','통상임금은 근로자에게 정기적이고 일률적으로 정해진 근로의 대가로 지급하기로 한 시간급·일급·주급·월급 금액이에요(근로기준법 시행령 제6조). 연장·야간·휴일근로수당, 해고예고수당, 연차휴가수당처럼 각종 수당을 계산하는 기준 단가라서, 이 금액이 틀리면 수당 전체가 틀어져요.'],['통상임금에 들어가는 돈, 빠지는 돈','매월 같은 금액으로 지급되는 기본급, 직책수당, 자격수당, 근속수당은 대표적인 통상임금 항목이에요. 반대로 지급 여부가 사람마다 달라지는 성과급, 실제 쓴 만큼 돌려받는 실비변상 성격의 돈, 경조비 같은 항목은 보통 제외돼요. 정기상여금은 2024년 말 대법원 전원합의체 판결 이후 재직 조건이 붙어 있어도 통상임금으로 볼 여지가 넓어졌으니, 다툼이 있다면 노무사나 노동청에 확인하세요.'],['월 소정근로시간 구하는 방법','통상시급은 월 통상임금을 월 소정근로시간으로 나눠 구해요. 월 소정근로시간은 (주 소정근로시간 + 주휴시간) × 365 ÷ 7 ÷ 12로 계산하고, 주 40시간 근무는 209시간이에요. 하루 7시간씩 주 5일(주 35시간)이면 주휴 7시간이 더해져 약 182.5시간이 됩니다.'],['이럴 때 주의하세요','포괄임금제로 연장·야간수당이 월급에 미리 포함된 계약이라면 월급 전체가 아니라 기본급과 고정수당만 통상임금이에요. 또 월급제 근로자의 시급을 구할 때 주휴를 뺀 174시간으로 나누는 실수가 흔한데, 이러면 시급이 실제보다 높게 나와요.']]),
D("ot",0,"연장·야간·휴일수당",[["w", "통상시급", statutoryWage, "원"], ["sz", "사업장 규모", [[1, "상시근로자 5인 이상"], [0, "5인 미만 (가산수당 없음)"]]], ["ot", "연장근로 시간", 10, "시간"], ["nt", "야간근로 시간 (오후 10시~오전 6시)", 0, "시간"], ["h8", "휴일근로 8시간 이내", 0, "시간"], ["h9", "휴일근로 8시간 초과", 0, "시간"]],function(v){var k=+v.sz,a=v.w*v.ot*(k?1.5:1),b=k?v.w*v.nt*0.5:0,c=v.w*(v.h8*(k?1.5:1)+v.h9*(k?2:1)),t=a+b+c;return{big:'수당 합계 '+f(t),rows:[['연장근로수당',f(a)],['야간근로 가산수당',f(b)],['휴일근로수당',f(c)],['적용 통상시급',f(v.w)]],warn:k?'':'5인 미만 사업장은 가산 없이 해당 시간의 통상임금만 계산했어요.'}},"연장근로는 통상임금의 50%를 더해 1.5배, 오후 10시~오전 6시 야간근로는 50%를 더 얹어요(근로기준법 제56조). 연장과 야간이 겹치면 가산분이 더해져 2배가 돼요.",null,"<h3>계산 방법</h3><p>연장근로수당 = 통상시급 × 연장시간 × 1.5<br>야간근로 가산수당 = 통상시급 × 야간시간 × 0.5<br>휴일근로수당 = 통상시급 × (8시간 이내 × 1.5 + 8시간 초과 × 2)</p><h3>계산 예시</h3><p>통상시급 "+wageText(statutoryWage)+"원, 연장 10시간 → "+wageText(statutoryWage)+" × 10 × 1.5 = "+wageText(statutoryWage*15)+"원</p>",[["연장·야간·휴일수당이란", "법정근로시간(1일 8시간, 1주 40시간)을 넘겨 일하는 연장근로, 오후 10시부터 오전 6시 사이의 야간근로, 휴일에 일하는 휴일근로에는 통상임금에 가산해서 수당을 줘요(근로기준법 제56조). 연장과 야간이 겹치는 시간은 각각의 가산이 더해져요."], ["계산기 사용 팁", "야간근로 칸에는 야간에 일한 시간만 적으세요. 그 시간이 연장근로이기도 하면 연장근로 칸에도 따로 적어야 가산이 겹쳐 계산돼요. 그리고 야간·휴일 시간에 대한 기본 임금은 이미 월급에 들어 있는지 계약서로 확인하세요."], ["5인 미만 사업장은?", "상시근로자 5인 미만 사업장에는 연장·야간·휴일근로의 가산수당 규정이 적용되지 않아요. 그래서 이 계산기에서 5인 미만을 고르면 가산 없이 시간 수만큼의 통상임금만 계산해요. 단, 이 경우에도 실제로 일한 시간의 임금은 줘야 해요."]]),
D("leave",0,"연차미사용수당",[["w", "통상시급", statutoryWage, "원"], ["hd", "1일 소정근로시간", 8, "시간"], ["dy", "미사용 연차 일수", 5, "일"]],function(v){var d=v.w*v.hd;return{big:'연차미사용수당 '+f(d*v.dy),rows:[['1일 통상임금',f(d)],['미사용 일수',v.dy+'일']]}},"사용하지 못한 연차휴가는 일수만큼 통상임금(또는 취업규칙에 정한 평균임금)으로 정산해요(근로기준법 제60조).",null,"<h3>계산 방법</h3><p>연차미사용수당 = 1일 통상임금 × 미사용 연차 일수</p><h3>계산 예시</h3><p>통상시급 "+wageText(statutoryWage)+"원, 8시간, 5일 → "+wageText(statutoryWage*8)+" × 5 = "+wageText(statutoryWage*40)+"원</p>",[["연차미사용수당이란", "근로자가 연차휴가를 쓰지 못한 채 휴가 사용 기간이 끝나거나 퇴사하면, 쓰지 못한 연차 일수만큼 돈으로 줘야 해요. 보통 통상임금으로 계산하고, 취업규칙에 정하면 평균임금으로 줄 수도 있어요."], ["받지 못하는 경우", "회사가 정해진 절차로 연차 사용을 권고했는데도 근로자가 쓰지 않았다면 수당 지급 의무가 없어질 수 있어요(근로기준법 제61조). 그리고 연차는 근속 1년 미만이거나 5인 미만 사업장이면 적용이 다를 수 있으니 계약서와 사업장 규모를 확인하세요."]]),
D("annual",0,"연차 발생일수 계산기",[["start", "입사일", "2024-03-04"], ["end", "연차를 확인할 날짜", "2026-12-31"], ["sz", "사업장 규모", [[1, "상시근로자 5인 이상"], [0, "5인 미만 (연차 규정 적용 제외)"]]]],function(v){var s=v.start,e=v.end;if(isNaN(s)||isNaN(e)||e<s)return{big:'입사일과 기준일을 확인해 주세요',rows:[]};
var ds=function(d){return d.getFullYear()+'.'+(d.getMonth()+1)+'.'+d.getDate()};
var m=(e.getFullYear()-s.getFullYear())*12+e.getMonth()-s.getMonth()-(e.getDate()<s.getDate()?1:0),y=Math.floor(m/12);
if(!+v.sz)return{big:'연차 규정 적용 제외',rows:[['사업장','상시근로자 5인 미만'],['근속기간',y+'년 '+(m%12)+'개월']],warn:'상시근로자 5인 미만 사업장에는 연차휴가 규정이 적용되지 않아요. 계약서나 취업규칙에 따로 정했다면 그 내용을 따라요.'};
var d=y<1?Math.min(11,m):Math.min(25,15+Math.floor((y-1)/2));
var nd=Math.min(25,15+Math.floor(y/2)),ann=new Date(s.getFullYear()+y+1,s.getMonth(),s.getDate());
return{big:(y<1?'현재까지 발생한 연차 ':'연차 ')+d+'일',rows:[['근속기간',y+'년 '+(m%12)+'개월'],['발생 연차',d+'일'],['다음 기념일('+(y+1)+'년차)',ds(ann)],['그날 발생하는 연차',nd+'일']],warn:y<1?'입사 1년 미만은 1개월 개근할 때마다 1일씩 생기고 최대 11일이에요.':'직전 1년 출근율이 80% 이상일 때 기준이에요.'}},"1년 이상 일하고 출근율이 80% 이상이면 15일, 3년 이상부터는 2년마다 1일이 더해져 최대 25일까지 늘어나요(근로기준법 제60조).",null,"<h3>계산 방법</h3><p>1년 미만: 1개월 개근마다 1일 (최대 11일)<br>1년 이상: 15일 + 3년 이상 근속 시 매 2년마다 1일 가산 (최대 25일)</p><h3>계산 예시</h3><p>입사 3년차 → 16일, 5년차 → 17일</p>",[["연차휴가가 생기는 기준", "입사 후 1년 동안은 한 달을 개근할 때마다 연차가 하루씩 생겨서 최대 11일까지 쌓여요. 1년이 지나 출근율이 80% 이상이면 15일이 생기고, 3년 이상 일했다면 근속 2년마다 하루씩 더해져 최대 25일이 돼요(근로기준법 제60조). 이 계산기는 입사일 기준으로 계산해요."], ["알아 둘 점", "상시근로자 5인 미만 사업장은 연차휴가 규정이 적용되지 않아요. 회사가 회계연도 기준으로 연차를 일괄 부여하는 경우에는 발생 시점과 개수가 이 계산기와 다를 수 있으니 취업규칙을 확인하세요. 쓰지 못한 연차는 연차미사용수당 계산기로 금액을 구할 수 있어요."]]),
D("idle",0,"휴업수당",[["avg", "1일 평균임금", 90000, "원"], ["ord", "1일 통상임금", statutoryWage*8, "원"], ["dy", "휴업 일수", 10, "일"]],function(v){var a=v.avg*0.7,d=Math.min(a,v.ord),t=d*v.dy;return{big:'휴업수당 '+f(t),rows:[['평균임금 70%',f(a)],['1일 통상임금',f(v.ord)],['1일 적용 금액',f(d)],['휴업 일수',v.dy+'일']],warn:a>v.ord?'평균임금의 70%가 통상임금보다 커서 통상임금을 적용했어요.':''}},"회사 귀책사유로 쉬게 됐다면 평균임금의 70% 이상을 줘야 해요. 그 금액이 통상임금을 넘으면 통상임금을 줄 수 있어요(근로기준법 제46조).",null,"<h3>계산 방법</h3><p>1일 휴업수당 = 평균임금 × 70% (통상임금보다 크면 통상임금)<br>휴업수당 = 1일 금액 × 휴업 일수</p><h3>계산 예시</h3><p>평균임금 90,000원, 통상임금 82,560원, 10일 → 63,000 × 10 = 630,000원</p>",[["휴업수당이란", "경영상 이유, 설비 고장, 원자재 부족처럼 회사 책임으로 근로자가 일하지 못하면 평균임금의 70% 이상을 휴업수당으로 줘야 해요(근로기준법 제46조). 근로자의 잘못이나 천재지변으로 쉰 경우는 대상이 다를 수 있어요."], ["통상임금과 비교하는 이유", "평균임금의 70%가 통상임금보다 크면 통상임금만 줘도 되도록 정해 둬서, 이 계산기는 두 금액 중 작은 값을 1일 금액으로 써요. 일부만 쉬고 임금을 일부 받았다면 차액 기준으로 정산하니 정확한 금액은 노동청에 확인하세요."]]),
D("mat",0,"출산전후휴가 급여",[["pay", "월 통상임금", 3000000, "원"], ["tw", "출산 유형", [[90, "단태아 (90일)"], [120, "다태아 (120일)"]]], ["co", "기업 구분", [[0, "우선지원대상기업"], [1, "대규모기업"]]], ["cap", "고용보험 월 상한액", 2200000, "원"], ["flo", "고용보험 월 하한액", 2156880, "원"]],function(v){var d=v.pay/30,u=Math.min(Math.max(d,v.flo/30),v.cap/30),o=+v.co?(v.tw==90?60:75):0,i=v.tw-o,ei=u*i,ow=d*o;return{big:'휴가 중 지급 합계 '+f(ei+ow),rows:[['고용보험 지급 일수',i+'일'],['고용보험 지급액(추정)',f(ei)],['사업주 지급 일수',o+'일'],['사업주 지급액(추정)',f(ow)]],warn:'참고용 추정이에요. 상한·하한액과 지급 구조는 바뀔 수 있으니 고용센터에서 확인하세요.'}},"출산전후휴가는 단태아 90일, 다태아 120일이에요. 기업 규모에 따라 사업주와 고용보험이 나눠 지급해요.",null,"<h3>계산 방법</h3><p>1일 금액 = 월 통상임금 ÷ 30<br>고용보험 지급 = 1일 금액(상·하한 적용) × 고용보험 지급 일수<br>사업주 지급 = 1일 금액 × 사업주 지급 일수</p>",[["출산전후휴가 급여란", "출산 전후로 쓰는 휴가 기간에 받는 임금이에요. 단태아는 90일, 다태아는 120일이고, 출산 후에 일정 기간 이상 써야 해요. 우선지원대상기업은 고용보험이 전 기간을, 대규모기업은 사업주가 앞의 60일(다태아 75일)을, 고용보험이 나머지를 맡는 구조가 일반적이에요."], ["상한·하한과 정확한 금액", "고용보험 지급 금액에는 월 상한과 하한이 있어요. 이 계산기는 상한 220만 원, 하한 약 215만 원을 기본값으로 두었고 칸에서 직접 고칠 수 있어요. 해마다 바뀌고 기업 규모 기준도 업종마다 달라서, 실제 신청 전에는 고용보험 공식 안내와 고용센터에서 꼭 확인하세요."]]),
D("avgw",0,"평균임금 계산기",[["pay", "퇴직 전 3개월 임금 총액", 9000000, "원"], ["bonus", "연간 상여금", 0, "원"], ["leave", "연차수당 (전년도 발생분)", 0, "원"], ["days", "3개월 총 일수 (달력 기준)", 92, "일"], ["ord", "1일 통상임금", statutoryWage*8, "원"]],function(v){if(!(v.days>0))return{big:'3개월 총 일수를 입력해 주세요',rows:[]};var b=v.bonus*3/12,l=v.leave*3/12,avg=(v.pay+b+l)/v.days,use=Math.max(avg,v.ord);return{big:'1일 평균임금 '+f(use),rows:[['3개월 임금 총액',f(v.pay)],['상여금 가산(연간 × 3/12)',f(b)],['연차수당 가산(× 3/12)',f(l)],['계산된 평균임금(1일)',f(avg)],['1일 통상임금',f(v.ord)]],warn:avg<v.ord?'평균임금이 통상임금보다 낮아서 통상임금을 평균임금으로 봤어요.':''}},"평균임금은 사유가 생긴 날 이전 3개월 동안 받은 임금 총액을 그 기간의 총일수로 나눈 금액이에요. 퇴직금, 휴업수당 등을 계산할 때 써요(근로기준법 제2조).",null,"<h3>계산 방법</h3><p>평균임금 = (3개월 임금총액 + 상여금 × 3/12 + 연차수당 × 3/12) ÷ 3개월 총일수<br>평균임금이 통상임금보다 낮으면 통상임금을 평균임금으로 봐요.</p><h3>계산 예시</h3><p>3개월 임금 9,000,000원, 총 92일 → 약 97,826원</p>",[["평균임금이란", "근로자의 평균임금은 평균임금을 계산해야 할 사유(퇴직, 휴업 등)가 생긴 날 이전 3개월 동안 지급된 임금의 총액을 그 기간의 총일수로 나눈 금액이에요(근로기준법 제2조). 퇴직금은 평균임금 30일분에 근속연수를 곱해 구해요."], ["포함되는 돈, 따로 계산하는 돈", "기본급, 정기 수당은 3개월 임금 총액에 들어가요. 연간 상여금과 전년도에 발생한 연차수당은 3개월분인 12분의 3만 더해요. 수습 기간, 휴직 등 계산에서 빼야 하는 기간이 있으면 노동청에 확인하세요. 평균임금이 통상임금보다 낮으면 통상임금을 쓰는 규정도 반영했어요."]]),
D('daily',0,'급여 일할 계산',[['sal','월급',2500000,'원'],['md','해당 월 일수',30,'일'],['wd','근무한 일수',15,'일']],function(v){var d=v.sal/v.md;return{big:'일할 급여 '+f(d*v.wd),rows:[['1일 급여',f(d)],['근무일수',v.wd+'일 / '+v.md+'일']]}},'회사 규정에 따라 달력일수 또는 소정근로일수 기준을 쓰므로 일수 칸을 맞춰 입력하세요.',null,'<h3>계산 방법</h3><p>일할 급여 = 월급 ÷ 월 일수 × 근무한 일수</p><h3>계산 예시</h3><p>월급 2,500,000원, 30일 중 15일 근무 → 2,500,000 ÷ 30 × 15 = 1,250,000원</p>',[['일할 계산이 필요한 경우','월 중간에 입사하거나 퇴사할 때, 무급휴직이나 결근으로 일부 날짜의 급여를 빼야 할 때 일할 계산을 해요. 월급을 기준 일수로 나눈 하루치 금액에 실제 근무한 날을 곱하는 방식이에요.'],['기준 일수 정하는 두 가지 방법','첫째는 그 달의 달력일수(28~31일)로 나누는 방식, 둘째는 월 소정근로일수로 나누는 방식이에요. 법에 하나로 정해진 방법은 없어서 근로계약서나 급여 규정에 따르고, 규정이 없다면 한 가지 방식을 일관되게 쓰는 게 분쟁을 줄여요. 주 5일제의 월 평균 소정근로일수는 약 21.7일이에요.'],['예시: 월 중간 입사','월급 250만 원인 사람이 30일인 달의 16일에 입사하면 달력일 기준 근무일은 15일이라서 2,500,000 ÷ 30 × 15 = 1,250,000원이에요. 소정근로일 기준으로 월 21일 중 11일을 근무했다면 2,500,000 ÷ 21 × 11 = 약 1,309,524원으로 달라져요.'],['결근 공제할 때 주의','결근한 주의 주휴수당도 함께 빠질 수 있고, 식대 같은 수당을 결근 일수만큼 줄일지는 급여 규정에 따라 달라요. 공제한 내용은 임금명세서에 근거를 적어 교부해야 해요(근로기준법 제48조).']]),
D('dismiss',0,'해고수당',[['ow','1일 통상임금',statutoryWage*8,'원'],['nd','해고를 미리 알린 일수',0,'일']],function(v){var d=Math.max(0,30-v.nd);return{big:'해고예고수당 '+f(v.ow*d),rows:[['지급 대상 일수',d+'일'],['1일 통상임금',f(v.ow)]]}},'30일 전에 예고하지 않은 해고는 30일분 이상의 통상임금을 지급해야 해요(근로기준법 제26조). 예외 사유가 있으니 확인하세요.',null,'<h3>계산 방법</h3><p>해고예고수당 = 1일 통상임금 × (30일 − 미리 알린 일수)</p><h3>계산 예시</h3><p>1일 통상임금 '+wageText(statutoryWage*8)+'원, 예고 없이 해고 → '+wageText(statutoryWage*8)+' × 30 = '+wageText(statutoryWage*240)+'원</p>',[['해고예고수당이란','근로자를 해고하려면 최소 30일 전에 알려야 하고, 예고하지 않았다면 30일분 이상의 통상임금을 예고수당으로 줘야 해요(근로기준법 제26조). 예고한 날이 30일에 모자라면 모자란 일수만큼만 계산하는데, 이 계산기의 해고를 미리 알린 일수 칸이 그 역할을 해요.'],['받을 수 없는 경우','근속 기간이 짧은 일부 근로자, 천재지변으로 사업을 계속할 수 없는 경우, 근로자가 고의로 큰 손해를 끼친 경우 등은 예외예요. 예외 대상은 근로기준법 제26조 단서와 시행규칙에 정해져 있으니 본인 상황을 노동청에 확인하세요. 5인 미만 사업장도 해고예고 규정은 적용돼요.'],['해고 자체가 정당한지도 확인하세요','5인 이상 사업장은 정당한 이유 없이 해고할 수 없고, 해고 사유와 시기를 서면으로 통지해야 해요(제23조, 제27조). 부당하다고 생각하면 해고일로부터 3개월 이내에 노동위원회에 부당해고 구제신청을 할 수 있어요.'],['예시','1일 통상임금이 '+wageText(statutoryWage*8)+'원인데 예고 없이 즉시 해고했다면 '+wageText(statutoryWage*8)+' × 30 = '+wageText(statutoryWage*240)+'원이에요. 20일 전에 알렸다면 10일분인 '+wageText(statutoryWage*80)+'원만 지급하면 돼요.']]),
D('late',0,'체불 지연이자',[['amt','체불 금액',3000000,'원'],['days','지연일수',60,'일'],['rate','연 이자율',20,'%']],function(v){var i=v.amt*v.rate/100*v.days/365;return{big:'지연이자 '+f(i),rows:[['체불 금액',f(v.amt)],['원금+이자',f(v.amt+i)]]}},'체불액과 지연일수를 넣어 이자를 계산해요. 재직·퇴직 여부에 따라 지연일수의 시작일이 달라져요.',null,'<h3>계산 방법</h3><p>지연이자 = 체불액 × 연 20% × 지연일수 ÷ 365</p><h3>계산 예시</h3><p>체불액 3,000,000원, 60일 지연 → 3,000,000 × 20% × 60 ÷ 365 = 약 98,630원</p>',[['체불 지연이자란','퇴직한 근로자의 임금과 퇴직금은 퇴직 후 14일 이내에 지급해야 해요. 이 기한을 넘기면 기한 다음 날부터 지급하는 날까지 연 20%의 지연이자가 붙어요(근로기준법 제37조, 시행령 제17조). 계산식은 체불액 × 20% × 지연일수 ÷ 365예요.'],['지연일수 세는 법','퇴직일로부터 14일이 지난 다음 날이 첫날이에요. 3월 1일에 퇴직했다면 3월 15일까지가 지급기한이고 3월 16일부터 이자가 붙어요. 당사자 사이에 합의로 기한을 연장했다면 그 기한이 기준이에요.'],['재직 중 체불은?','2025년 10월 23일 시행 이후 지연이자 지급사유가 생긴 재직 근로자의 정기 지급 임금에도 연 20%가 적용될 수 있어요. 적용 대상이면 정기 지급일 다음 날부터 계산해요. 시행 전 체불이나 예외 사유에 해당하는지는 고용노동부 1350에 확인하세요.'],['체불됐을 때 할 일','근로계약서, 급여명세서, 통장 입금 내역, 출퇴근 기록, 메신저 대화를 모아 관할 노동청에 진정을 낼 수 있어요. 임금채권은 3년이 지나면 시효로 소멸하니 서두르세요. 사업주가 도산한 경우에는 고용노동부의 대지급금 제도로 일부를 먼저 받을 수도 있어요. 문의는 고용노동부 1350이에요.']]),
D('sev1',1,'퇴직금 계산기',[['pm','임금 입력 방식',[[0,'3개월 합계 입력'],[1,'월별로 나눠 입력']]],['p3','최근 3개월 임금 총액',7500000,'원'],['pd','최근 3개월 총일수',92,'일'],['a1','3개월 전 임금',2500000,'원'],['a2','2개월 전 임금',2500000,'원'],['a3','직전 기간 임금',2500000,'원'],['d1','3개월 전 해당 기간 일수',31,'일'],['d2','2개월 전 해당 기간 일수',30,'일'],['d3','직전 기간 일수',31,'일']].concat(bf),sev,'퇴직금 = 1일 평균임금 × 30일 × 재직일수 ÷ 365. 통상임금이 평균임금보다 크면 통상임금을 기준으로 해요.',null,'<h3>계산 방법</h3><p>1일 평균임금 = (3개월 임금 + 상여·연차수당의 3/12) ÷ 3개월 총일수<br>퇴직금 = 평균임금 × 30 × 재직일수 ÷ 365</p><h3>계산 예시</h3><p>3개월 임금 7,500,000원, 92일 → 평균임금 약 81,522원<br>3년(1,095일) 근무 → 약 7,336,957원</p>',[['퇴직금 지급 대상','계속근로기간 1년 이상이고 4주 평균 주 15시간 이상 일한 근로자가 퇴직하면 사용자는 계속근로기간 1년당 30일분 이상의 평균임금을 퇴직금으로 줘야 해요(근로자퇴직급여 보장법 제4조). 정규직·계약직·아르바이트 구분 없이 같은 요건이 적용됩니다.'],['평균임금 계산 방법','평균임금은 퇴직일 이전 3개월 동안 지급받은 임금 총액을 그 기간의 총 일수로 나눈 금액이에요. 3개월분 상여금과 연차수당은 연간 금액의 3/12을 더해요. 평균임금이 통상임금보다 낮으면 통상임금을 평균임금으로 봅니다(근로기준법 제2조).'],['재직일수 세는 법','입사일부터 퇴직일까지 계속근로기간을 일수로 세요. 휴직 기간과 수습 기간도 원칙적으로 포함돼요. 중간에 퇴직금을 정산하지 않았다면 처음 입사일부터 이어서 계산합니다.'],['퇴직금 받는 시기와 못 받았을 때','퇴직금은 퇴직일로부터 14일 이내에 지급해야 해요(보장법 제9조). 늦어지면 연 20% 지연이자가 붙으니 체불 지연이자 계산기로 확인할 수 있어요. 받지 못했다면 노동청에 진정을 낼 수 있고, 퇴직금 청구권의 시효는 3년이에요.'],['퇴직연금 가입 회사라면','DB형이면 평균임금 기준으로 계산한 금액이, DC형이면 연 임금총액의 1/12이 매년 계좌에 쌓여요. 퇴직금 제도와 계산이 다르니 가입 유형은 회사에 확인하세요.']]),
D('dc',1,'퇴직연금(DC형)',[['pay','연간 임금총액',36000000,'원'],['yrs','근속연수',5,'년'],['r','연 운용수익률',3,'%']],function(v){var r=v.r/100,c=v.pay/12,fv=r?c*(Math.pow(1+r,v.yrs)-1)/r:c*v.yrs;return{big:'예상 적립금 '+f(fv),rows:[['연 부담금(연 임금총액의 1/12)',f(c)],['총 납입액',f(c*v.yrs)],['예상 운용수익',f(fv-c*v.yrs)]]}},'연 1회 연말 납입을 가정한 추정치예요. 실제 수익률은 운용 결과에 따라 달라집니다.',null,'<h3>계산 방법</h3><p>연 부담금 = 연 임금총액 ÷ 12<br>적립금 = 부담금 × ((1+수익률)^년수 − 1) ÷ 수익률</p><h3>계산 예시</h3><p>연 3,600만 원 → 부담금 연 300만 원<br>연 3%, 5년 → 약 15,927,000원</p>',[['DB형과 DC형의 차이','DB형(확정급여형)은 퇴직할 때 평균임금 × 근속연수로 받을 금액이 정해져 있고 운용 책임은 회사에 있어요. DC형(확정기여형)은 회사가 매년 연 임금총액의 1/12 이상을 내 계좌에 넣어 주고, 운용 결과에 따라 받는 금액이 달라지며 운용 책임은 근로자에게 있어요.'],['DC형 부담금 계산','연간 부담금은 가입자의 연간 임금총액의 12분의 1 이상이에요(근로자퇴직급여 보장법 제20조). 연봉이 3,600만 원이면 해마다 300만 원이 입금되고, 연봉이 오르면 부담금도 따라 올라요. 이 계산기는 연봉이 일정하다고 가정해요.'],['운용 수익률의 영향','같은 부담금이라도 연 수익률이 3%인 경우와 0%인 경우는 5년 뒤 적립금이 크게 달라요. 수익률 칸에 여러 값을 넣어 차이를 확인해 보세요. 원금 손실 가능성이 있는 상품에서는 수익률이 마이너스가 될 수도 있어요.'],['중도인출과 수령','퇴직연금은 주택 구입, 6개월 이상 요양 같은 법으로 정한 사유가 있을 때만 중도인출할 수 있어요. 퇴직 후 받을 때는 일시금보다 연금으로 받는 쪽이 세금 부담이 줄 수 있으니 퇴직소득세 계산기와 함께 비교해 보세요.']]),
D('sevtax',1,'퇴직소득세',[['inc','퇴직소득금액',50000000,'원'],['y','근속연수',10,'년']],function(v){var y=Math.max(1,Math.ceil(v.y)),cd=y<=5?1e6*y:y<=10?5e6+2e6*(y-5):y<=20?15e6+2.5e6*(y-10):4e7+3e6*(y-20),cv=Math.max(0,v.inc-cd)*12/y,ad=cv<=8e6?cv:cv<=7e7?8e6+(cv-8e6)*.6:cv<=1e8?45.2e6+(cv-7e7)*.55:cv<=3e8?61.7e6+(cv-1e8)*.45:151.7e6+(cv-3e8)*.35,tb=Math.max(0,cv-ad),T=[[14e6,.06,0],[5e7,.15,1.26e6],[8.8e7,.24,5.76e6],[1.5e8,.35,15.44e6],[3e8,.38,19.94e6],[5e8,.4,25.94e6],[1e9,.42,35.94e6],[1/0,.45,65.94e6]],t=T.find(function(x){return tb<=x[0]}),tx=Math.max(0,(tb*t[1]-t[2])*y/12);return{big:'퇴직소득세 '+f(tx),rows:[['근속연수공제',f(cd)],['환산급여',f(cv)],['과세표준',f(tb)],['지방소득세(10%)',f(tx*.1)],['세금 합계',f(tx*1.1)]]}},'근속연수공제와 환산급여공제를 적용한 간이 계산이에요. 2012년 이전 근속분 특례 등은 반영하지 않았어요.',null,'<h3>계산 방법</h3><p>환산급여 = (퇴직소득 − 근속연수공제) × 12 ÷ 근속연수<br>산출세액 = (과세표준 × 세율) × 근속연수 ÷ 12</p><h3>계산 예시</h3><p>퇴직소득 5,000만 원, 10년 근속 → 약 68만 원, 지방소득세 약 6.8만 원</p>',[['퇴직소득세 계산 순서','퇴직소득금액에서 근속연수공제를 빼고 12를 곱한 뒤 근속연수로 나눠 환산급여를 구해요. 여기서 환산급여공제를 빼면 과세표준이고, 기본세율(6~45%)을 적용한 뒤 다시 근속연수를 곱하고 12로 나누면 산출세액이에요. 지방소득세는 그 10%가 별도로 붙어요.'],['근속연수공제 표','근속연수 5년 이하는 연 100만 원, 5년 초과 10년 이하는 500만 원에 5년 초과분 연 200만 원, 10년 초과 20년 이하는 1,500만 원에 10년 초과분 연 250만 원, 20년 초과는 4,000만 원에 20년 초과분 연 300만 원을 공제해요. 근속연수는 1년 미만 끝수를 1년으로 올림해요.'],['퇴직소득세를 줄이려면','퇴직금을 연금계좌(IRP 등)로 받으면 원천징수를 미루고, 연금으로 나눠 받을 때 세금이 30~40% 줄어드는 제도가 있어요. 일시금과 연금 수령의 차이는 세무서나 금융기관 상담으로 확인해 보세요.'],['이 계산기가 반영하지 않는 것','2012년 이전에 입사해 근속한 기간에 대한 특례, 임원 퇴직소득 한도 등은 반영하지 않았어요. 실제 신고 세액과 차이가 날 수 있으니 중요한 금액이면 회사 급여 담당자나 세무사에게 확인하세요.']]),
D('ui',1,'실업급여',[['avg','1일 평균임금',100000,'원'],['age','연령',[[0,'50세 미만'],[1,'50세 이상·장애인']]],['ins','고용보험 가입기간',[[0,'1년 미만'],[1,'1년~3년 미만'],[2,'3년~5년 미만'],[3,'5년~10년 미만'],[4,'10년 이상']]],['cap','1일 상한액(매년 확인)',68100,'원'],['floor','1일 하한액(매년 확인)',66048,'원']],function(v){var A=[120,150,180,210,240],B=[120,180,210,240,270],dd=(v.age?B:A)[v.ins],day=Math.min(v.cap,Math.max(v.floor,v.avg*.6));return{big:'예상 구직급여 '+f(day*dd),rows:[['1일 구직급여',f(day)],['소정급여일수',dd+'일']]}},'1일 평균임금의 60%를 받되 상·하한액이 적용돼요. 상·하한액은 매년 바뀌니 고용보험 안내에서 확인한 값으로 수정하세요.',null,'<h3>계산 방법</h3><p>1일 구직급여 = 1일 평균임금 × 60% (상·하한액 적용)<br>총액 = 1일 구직급여 × 소정급여일수</p><h3>계산 예시</h3><p>평균임금 100,000원은 60%가 60,000원이지만 하한액 66,048원이 적용돼 66,048 × 120일 = 7,925,760원</p>',[['실업급여(구직급여)란','고용보험에 가입했던 근로자가 비자발적으로 이직해 재취업 활동을 하는 동안 생계를 위해 받는 급여예요. 1일 평균임금의 60%를 소정급여일수만큼 받되, 매일 받는 금액에는 상한액과 하한액이 있어요.'],['받을 수 있는 조건','이직일 이전 18개월 동안 고용보험 가입일(피보험단위기간)이 180일 이상이어야 해요. 정년 퇴직, 계약 만료, 권고사직, 회사 사정 같은 비자발적 이직이어야 하고, 근로 의사와 능력이 있는데 취업하지 못한 상태여야 해요. 자발적 퇴사도 임금체불이나 직장 내 괴롭힘처럼 정당한 사유가 인정되면 받을 수 있는 경우가 있어요.'],['소정급여일수','연령과 고용보험 가입기간으로 정해져요. 50세 미만은 가입 1년 미만 120일, 1~3년 150일, 3~5년 180일, 5~10년 210일, 10년 이상 240일이에요. 50세 이상이거나 장애인은 120일, 180일, 210일, 240일, 270일이에요. 이 계산기의 선택칸과 같은 기준입니다.'],['신청 절차','이직 후 고용센터에 구직 등록과 수급자격 신청을 하고, 수급자격이 인정되면 정해진 날마다 실업인정을 받으면 돼요. 이직일 다음 날부터 12개월 안에 모두 받아야 하니 퇴사 후 바로 신청하는 게 좋아요. 조기 재취업하면 일부 수당을 받을 수도 있어요.'],['상·하한액 확인','상한액과 하한액은 매년 바뀌어서 이 계산기에서는 직접 고칠 수 있게 했어요. 하한액은 최저임금의 80%에 1일 소정근로시간(8시간)을 곱해 산정해요. 정확한 금액은 고용보험 홈페이지(고용24)에서 확인하세요.']]),
D('ins4',2,'4대보험료',[['pay','월 보수(비과세 제외)',3000000,'원'],['np','국민연금 근로자 부담률',4.75,'%'],['hi','건강보험 근로자 부담률',3.595,'%'],['lt','장기요양 (건강보험료 대비)',13.14,'%'],['ei','고용보험 근로자 부담률',0.9,'%']],function(v){var bp=Math.floor(Math.min(6590000,Math.max(410000,v.pay))/1000)*1000,bh=Math.min(127725730,Math.max(280383,v.pay)),a=bp*v.np/100,h=bh*v.hi/100,l=h*v.lt/100,e=v.pay*v.ei/100,t=a+h+l+e;return{big:'월 공제 합계 '+f(t),rows:[['국민연금',f(a)],['건강보험',f(h)],['장기요양',f(l)],['고용보험',f(e)],['공제 후 금액(소득세 제외)',f(v.pay-t)]]}},'요율은 매년 바뀌어요. 기본값을 공단 안내와 대조해 수정하세요. 요율과 상·하한액은 매년 바뀌니 공단 안내와 대조해 수정하세요.',[['국민연금 (2026년 7월~2027년 6월)','보험료율 9.5%, 근로자와 사업주가 각 4.75%씩 부담해요. 기준소득월액은 상한 6,590,000원, 하한 410,000원이고 1,000원 미만은 버려요.'],['건강보험 (2026년)','보험료율 7.19%, 근로자와 사업주가 각 3.595%씩 부담해요. 보수월액은 상한 127,725,730원, 하한 280,383원이에요.'],['장기요양보험','건강보험료의 13.14% (보수월액 대비 0.9448%)이고 근로자와 사업주가 반씩 나눠요.'],['고용보험','근로자는 실업급여분 0.9%만 부담해요. 고용안정·직업능력개발 사업은 사업주가 부담합니다.']],'<h3>계산 방법</h3><p>국민연금 = 기준소득월액 × 4.75%<br>건강보험 = 보수월액 × 3.595%<br>장기요양 = 건강보험료 × 13.14%<br>고용보험 = 보수월액 × 0.9%</p><h3>계산 예시</h3><p>월 보수 300만 원 → 국민연금 142,500원, 건강보험 107,850원, 장기요양 약 14,172원, 고용보험 27,000원</p>',[['4대보험이란','국민연금, 건강보험(장기요양 포함), 고용보험, 산재보험을 묶어 부르는 말이에요. 이 가운데 산재보험은 사업주가 전액 부담하니 근로자 월급에서 공제되는 것은 앞의 세 가지예요.'],['월급에서 얼마나 빠지나','근로자 부담분은 보수에 요율을 곱해 계산해요. 국민연금과 건강보험은 사업주와 근로자가 절반씩 내고, 장기요양보험료는 건강보험료에 일정 비율을 곱해 역시 반씩 나눠요. 고용보험은 실업급여분 0.9%만 근로자가 내요.'],['보수에서 빼는 항목','4대보험료는 총급여가 아니라 비과세 소득을 뺀 금액을 기준으로 해요. 식대 월 20만 원까지는 비과세라서 보험료 기준에서 빠져요. 이 계산기의 월 보수 칸에는 비과세를 뺀 금액을 넣어 주세요.'],['상한액과 하한액','국민연금과 건강보험에는 기준소득월액·보수월액의 상한과 하한이 있어요. 보수가 상한을 넘으면 상한 금액으로, 하한에 못 미치면 하한 금액으로 계산해요. 국민연금은 1,000원 미만을 버려요. 이 계산기는 위 표의 상·하한을 반영했어요.'],['매년 바뀌는 요율 확인','건강보험은 매년 1월, 국민연금 상·하한은 매년 7월에 바뀌어요. 요율 칸에서 직접 고칠 수 있게 했으니, 국민연금공단·건강보험공단 안내와 비교해서 맞춰 주세요. 소득세와 지방소득세는 이 계산기에 포함되지 않아요.']]),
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
P('fx',3,'현금시세 (달러)'),
D('gold',3,'금 환산 계산기',[['usd','국제 금 시세 (달러/트로이온스)',4000,'달러'],['krw','원/달러 환율',1400,'원'],['b','살 때 가산율',10,'%'],['s','팔 때 차감율',5,'%'],['q','수량',1,'돈']],function(v){if(!(v.usd>0&&v.krw>0))return{big:'시세와 환율을 입력해 주세요',rows:[]};var g=v.usd/31.1035*v.krw,d=g*3.75,b=1+v.b/100,s=1-v.s/100,q=v.q>0?v.q:0;return{big:'1돈 살 때 '+f(d*b)+' / 팔 때 '+f(d*s),rows:[['국제 금 환산가 (1g)',f(g)],['국제 금 환산가 (1돈, 3.75g)',f(d)],['살 때 1g',f(g*b)],['팔 때 1g',f(g*s)],[q+'돈을 살 때 필요한 금액',f(d*b*q)],[q+'돈을 팔 때 받는 금액',f(d*s*q)]]}},'입력한 국제 금 시세와 환율로 원화 가격을 환산한 참고용 계산이에요. 시세 기본값은 예시이니 최신 값으로 바꿔 입력하세요.',null,'<h3>계산 방법</h3><p>1g 가격 = 달러 시세 ÷ 31.1035 × 환율<br>1돈 가격 = 1g 가격 × 3.75<br>살 때 = 환산가 × (1 + 가산율), 팔 때 = 환산가 × (1 − 차감율)</p><h3>계산 예시</h3><p>시세 4,000달러, 환율 1,400원 → 1g 약 180,044원, 1돈 약 675,165원</p>',[['국제 금 시세 단위','국제 금 가격은 보통 트로이온스(1트로이온스 = 약 31.1035g) 기준 달러로 표시돼요. 한국에서는 1돈(3.75g)이나 1g 단위로 거래해서, 달러 시세를 환율로 원화로 바꾼 뒤 무게 단위를 맞춰 계산해야 해요.'],['살 때와 팔 때 가격이 다른 이유','금을 살 때는 부가가치세와 제작·판매 수수료가 붙을 수 있고, 팔 때는 매입 수수료나 감가가 적용될 수 있어요. 어떤 형태(골드바, 장신구 등)로 어디에서 거래하는지에 따라 달라서, 이 계산기는 가산율과 차감율을 직접 넣게 했어요.'],['가산율과 차감율 기본값','기본값 10%와 5%는 설명용 예시예요. 실제 금액은 거래하는 은행이나 금은방, 거래소의 고시 가격과 수수료 안내를 꼭 확인해서 입력하세요.'],['이 계산기를 쓸 때 주의하세요','국제 가격을 환산한 값이라 국내에서 실제로 거래되는 시세와 차이가 날 수 있어요. 한국 금 시장의 가격에는 환율, 수급, 거래 방식에 따른 차이가 반영되기 때문이에요. 투자나 거래 결정의 근거가 아니라 대략적인 가격을 가늠하는 참고용으로만 쓰세요.']]),
D('army',4,'전역일 계산기',[['start','입대일','2025-03-10'],['svc','복무기간',[[18,'육군·해병대 18개월'],[20,'해군 20개월'],[21,'공군·사회복무 21개월']]]],function(v){if(isNaN(v.start))return{big:'입대일을 입력해 주세요',rows:[]};var m=v.svc,e=new Date(v.start);e.setMonth(e.getMonth()+m);e.setDate(e.getDate()-1);var T=new Date();T.setHours(0,0,0,0);var tot=Math.round((e-v.start)/864e5)+1,p=Math.round((T-v.start)/864e5)+1;return{big:'전역일 '+e.toLocaleDateString('ko-KR'),rows:[['복무일수',tot+'일'],['경과일수',Math.max(0,p)+'일'],['남은 일수',Math.max(0,tot-p)+'일'],['진행률',Math.min(100,Math.max(0,p/tot*100)).toFixed(1)+'%']]}},'기본 복무기간 기준이며 복무 단축·가산 등은 반영하지 않았어요.',null,'<h3>계산 방법</h3><p>전역일 = 입대일 + 복무개월수 − 1일<br>진행률 = 경과일수 ÷ 총 복무일수 × 100</p><h3>계산 예시</h3><p>2025-03-10 입대, 18개월 → 전역 예정일 2026-09-09</p>',[['전역일 계산법','입대일에 복무개월수를 더한 날의 전날이 전역 예정일이에요. 입대일을 1일째로 세기 때문이에요. 복무 중 진급과 휴가 사용에 따라 실제 전역일은 이 계산과 다를 수 있어요.'],['복무기간','복무기간은 군별로 달라요. 이 계산기는 육군·해병대 18개월, 해군 20개월, 공군·사회복무 21개월을 기본으로 했어요. 제도는 바뀔 수 있으니 병무청에서 본인에게 적용되는 기간을 꼭 확인하세요.'],['진행률과 남은 일수','입대일부터 오늘까지 경과일수를 세어 진행률을 계산해요. 입대일이 오늘보다 미래면 경과일수는 0일로 표시돼요. 휴가나 특별 사유로 복무일수가 바뀌는 것은 반영하지 않아요.'],['정확한 전역일 확인','공식 전역 예정일은 본인이 소속된 부대와 병무청 안내를 기준으로 해요. 이 계산기의 결과는 대략적인 일정을 가늠하는 참고용이에요.']]),
P('scan',5,'스캔 변환'),P('imgconv',5,'이미지 변환'),P('pdfconv',5,'PDF 변환'),P('contract',5,'근로계약서 자동작성')];
var REL={ordinary:['wage','ot','leave'],ot:['ordinary','wage','holiday'],leave:['annual','ordinary','avgw'],annual:['leave','avgw','sev1'],idle:['avgw','ordinary','dismiss'],mat:['ordinary','avgw','ui'],avgw:['sev1','idle','ui'],daily:['wage','ordinary','holiday'],dismiss:['avgw','ui','sev1'],late:['wage','avgw','sev1'],sev1:['avgw','sevtax','dc'],dc:['sev1','sevtax','comp'],sevtax:['sev1','dc'],ui:['avgw','sev1','dismiss'],ins4:['wage','sev1','ui'],comp:['rate','loan','dc'],rate:['comp','loan','gold'],loan:['rate','comp','ins4'],gold:['fx','rate','comp']};
function relHtml(i){var a=REL[i];if(!a)return'';var l=a.map(function(k){return L.find(function(x){return x.id===k})}).filter(Boolean);if(!l.length)return'';return'<h2>함께 쓰는 계산기</h2><div class="tabs">'+l.map(function(t){return'<a href="#'+t.id+'">'+t.name+'</a>'}).join('')+'</div>'}
function tabsHtml(i){var t=L.find(function(x){return x.id===i});if(!t)return'';return L.filter(function(x){return x.cat===t.cat&&!x.soon}).map(function(x){return'<a href="#'+x.id+'"'+(x===t?' class="on"':'')+'>'+x.name+'</a>'}).join('')}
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
function renderGen(c){G=c;var gen=$("gen");
 if(c.id==='loan'&&gen.hasAttribute('data-loan-static')){bindLoanForm(c,gen);return}
 var editorial=gen.querySelector("[data-calculator-editorial]");var cf=L.find(function(x){return x.cat===c.cat&&!x.soon}),h='<p class="crumb"><a href="'+U('home')+'">홈</a> &gt; <a href="'+U(cf.id)+'">'+CATS[c.cat]+'</a> &gt; '+c.name+'</p><h1>'+c.name+'</h1><div class="tabs">'+L.filter(function(x){return x.cat===c.cat&&!x.soon}).map(function(t){return'<a href="'+U(t.id)+'"'+(t===c?' class="on"':'')+'>'+t.name+'</a>'}).join('')+'</div><div class="form"'+(c.id==='sev1'?' id="monthly"':'')+'>';c.fields.forEach(function(x){var d=x[2],i;i=Array.isArray(d)?'<select id="f_'+x[0]+'">'+d.map(function(o){return'<option value="'+o[0]+'">'+o[1]+'</option>'}).join('')+'</select>':'<input id="f_'+x[0]+'" type="'+(typeof d==='string'?'date':'number')+'" value="'+d+'" step="any" inputmode="decimal">';h+='<div class="fr"><label for="f_'+x[0]+'">'+x[1]+'</label><div>'+i+(x[3]?'<span class="u">'+x[3]+'</span>':'')+'</div></div>'});h+='</div><div class="btns"><button type="button" id="go">계산하기</button><button type="button" class="gray" id="rs">초기화</button></div><div class="result" id="gres" aria-live="polite"></div>'+SH+'<p class="note">'+(c.note||'')+'</p>'+(c.gd?c.gd.map(function(g){return'<h2>'+g[0]+'</h2><p>'+g[1]+'</p>'}).join(''):'')+(c.info?'<h2>계산 기준</h2><div class="scroll"><table><tr><th>구분</th><th>설명</th></tr>'+c.info.map(function(r){return'<tr><td>'+r[0]+'</td><td>'+r[1]+'</td></tr>'}).join('')+'</table></div>':'')+relHtml(c.id);gen.innerHTML=h;if(editorial)gen.appendChild(editorial);$('go').onclick=runGen;$('rs').onclick=function(){var budget=document.getElementById('loan-month-budget');if(budget)budget.value='';var term=document.getElementById('loan-term-extra');if(term)term.value='12';renderGen(c)};$('gen').oninput=runGen;if(c.id==='sev1'&&location.hash==='#monthly')$('f_pm').value='1';runGen()}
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
function loanTermView(v,cases,budget){
 var out=$('loan-term-result'),choice=$('loan-term-extra');if(!out||!choice)return;
 out.replaceChildren();
 function line(t){var p=document.createElement('p');p.textContent=t;out.appendChild(p)}
 if(!cases){line('위 대출 조건을 확인하면 기간을 비교할 수 있어요.');return}
 var more=+choice.value,c=loanTermComparison(v,cases,more,budget);
 if(!c){var left=600-cases[0].n;line(left>0?'현재 조건에서는 최대 '+left+'개월까지 더 비교할 수 있어요. 더 짧은 기간을 골라 주세요.':'계산기에서 지원하는 최대 기간(50년)이에요.');return}
 line(c.from.name+' · '+c.from.n+'개월 → '+c.to.n+'개월');
 var rows=document.createElement('dl');rows.className='rows';
 function row(k,s){var d=document.createElement('dt'),a=document.createElement('dd');d.textContent=k;a.textContent=s;rows.appendChild(d);rows.appendChild(a)}
 function compare(k,b,a){row(k,f(b)+' → '+f(a));row(k+' 변화',moneyChange(b,a))}
 compare(c.kind===0?'월 상환액':c.kind===1?'첫 달 상환액':'만기 전 월 이자',c.monthlyBefore,c.monthlyAfter);
 if(c.kind===2)row('만기 상환액',f(c.from.last)+' → '+f(c.to.last));
 compare('총 이자',c.from.interest,c.to.interest);
 if(c.overBefore!==null)row('월 예산을 넘는 달',c.overBefore+'개월 → '+c.overAfter+'개월');
 out.appendChild(rows);
}
function loanCaseRows(c,kind,budget){
 var info=Number.isFinite(budget)?loanBudgetInfo(c,kind,budget):null;
 return {values:[['첫 달',f(c.first)],['마지막 달',f(c.last)],['총 이자',f(c.interest)],['예산 초과',!info?'미입력':!info.count?'없음':info.count+'개월']],
  detail:info&&info.count?'첫 '+info.first+'회차 · 최대 '+f(info.max)+' 초과':''};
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
 if(status)status.textContent=!cases?'위 대출 조건을 확인하면 상환 방식을 비교할 수 있어요.':(isLoanExample(v)?'예시 조건 · ':'')+(active?'월 '+f(budget)+'을 초과하는 달을 표시해요.':Number.isNaN(budget)?'월 상환 예산은 0원 이상, 1조 원 이하의 원 단위 정수로 입력해 주세요.':'월 상환 예산을 넣으면 예산을 넘는 달을 확인할 수 있어요.');
 loanTermView(v,cases,budget);
 if(!cases)return;
 cases.forEach(function(c,k){
  var data=loanCaseRows(c,k,budget),row=textEl('tr',null),th=textEl('th',c.name);th.scope='row';row.appendChild(th);
  data.values.forEach(function(pair,i){var cell=textEl('td',pair[1]);if(i===3&&data.detail)cell.appendChild(textEl('small',data.detail,'loan-budget-detail'));row.appendChild(cell)});
  body.appendChild(row);
  if(cards){
   var card=textEl('div',null,'loan-case'),dl=textEl('dl',null,'rows');
   card.append(textEl('h3',c.name),dl);
   data.values.forEach(function(pair,i){var dd=textEl('dd',pair[1]);if(i===3&&data.detail)dd.appendChild(textEl('small',data.detail,'loan-budget-detail'));dl.append(textEl('dt',pair[0]),dd)});
   cards.appendChild(card);
  }
 });
}
function runGen(){
 if(G.id==='sev1'){
  var monthly=$('f_pm').value==='1';
  ['p3','pd','a1','a2','a3','d1','d2','d3'].forEach(function(id){var group=$('f_'+id).closest('.fr');if(group)group.hidden=monthly?['p3','pd'].includes(id):!['p3','pd'].includes(id)});
 }
 var v={};G.fields.forEach(function(x){var e=$('f_'+x[0]);v[x[0]]=typeof x[2]==='string'?new Date(e.value+'T00:00:00'):(G.id==='loan'||G.id==='sev1'&&['bonus','leave','ord'].indexOf(x[0])<0)&&e.value===''?NaN:+e.value});var r=G.fn(v);if(G.id==='loan')loanCompare(r.cases,v);$('gres').innerHTML=(G.id==='loan'&&r.cases?'<div class="result-badge">'+(isLoanExample(v)?'예시 결과 · 위 대출 조건을 내 조건으로 바꿔 보세요.':'입력한 대출 조건으로 계산한 결과')+'</div>':'')+'<div class="big">'+r.big+'</div><dl class="rows">'+r.rows.map(function(a){return'<dt>'+a[0]+'</dt><dd>'+a[1]+'</dd>'}).join('')+'</dl>'+(r.warn?'<div class="warn">'+r.warn+'</div>':'')}
function build(){
 var side='',nav='';
 CATS.forEach(function(c,i){
   var items=L.filter(function(x){return x.cat===i}),first=items.find(function(x){return!x.soon});
   side+='<h4>'+c+'</h4>';
   items.forEach(function(x){side+=x.soon?'<span class="s">'+x.name+' (준비 중)</span>':'<a data-id="'+x.id+'" href="'+U(x.id)+'">'+x.name+'</a>'});
   if(first)nav+='<a data-c="'+i+'" href="'+U(first.id)+'">'+c+'</a>';
 });
 $('side').innerHTML=side;
 if(PG!=='home'&&!$('topnav').hasAttribute('data-task-nav'))$('topnav').innerHTML=nav;
}
document.addEventListener('click',function(e){var b=e.target.closest('.kk,.cp');if(!b)return;var u=location.href;if(b.classList.contains('kk')&&navigator.share&&/^https?:$/.test(location.protocol)){navigator.share({title:document.title,url:u}).catch(function(){});return}var ok=function(){b.textContent='링크를 복사했어요'},no=function(){b.textContent='주소창의 링크를 복사해 주세요'};try{navigator.clipboard.writeText(u).then(ok,no)}catch(x){no()}});
var SI=null,SC=$('sc'),SG=SC.getContext('2d',{willReadFrequently:true});
function dl(b,n){var fb=function(){var a=document.createElement('a');a.href=URL.createObjectURL(b);a.download=n;document.body.appendChild(a);a.click();a.remove()};
try{if(window.claude&&claude.use){claude.use('downloads').then(function(d){if(d){d.save({filename:n,data:b}).catch(function(){})}else fb()},fb);return}}catch(e){}fb()}
function mkpdf(j,w,h){var en=new TextEncoder(),P=[],o=0,X=[],pw=595,ph=Math.round(595*h/w),i;function ad(x){var b=typeof x==='string'?en.encode(x):x;P.push(b);o+=b.length}function ob(n,s){X[n]=o;ad(n+' 0 obj\n'+s+'\nendobj\n')}
ad('%PDF-1.4\n');ob(1,'<</Type/Catalog/Pages 2 0 R>>');ob(2,'<</Type/Pages/Kids[3 0 R]/Count 1>>');ob(3,'<</Type/Page/Parent 2 0 R/MediaBox[0 0 '+pw+' '+ph+']/Resources<</XObject<</I 4 0 R>>>>/Contents 5 0 R>>');
X[4]=o;ad('4 0 obj\n<</Type/XObject/Subtype/Image/Width '+w+'/Height '+h+'/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/DCTDecode/Length '+j.length+'>>\nstream\n');ad(j);ad('\nendstream\nendobj\n');
var c='q '+pw+' 0 0 '+ph+' 0 0 cm /I Do Q';ob(5,'<</Length '+c.length+'>>\nstream\n'+c+'\nendstream');var x=o,t='xref\n0 6\n0000000000 65535 f \n';for(i=1;i<=5;i++)t+=('0000000000'+X[i]).slice(-10)+' 00000 n \n';ad(t+'trailer\n<</Size 6/Root 1 0 R>>\nstartxref\n'+x+'\n%%EOF');return new Blob(P,{type:'application/pdf'})}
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
function scan(){var m=+$('sm').value,t=(32-$('st').value)/100,sc=Math.min(1,2000/Math.max(SI.width,SI.height)),w=Math.round(SI.width*sc),h=Math.round(SI.height*sc);SC.width=w;SC.height=h;SG.drawImage(SI,0,0,w,h);var im=SG.getImageData(0,0,w,h),d=im.data,n=w*h,g=new Uint8Array(n),H=new Uint32Array(256),i,v,c=0,lo=0,hi=255;
for(i=0;i<n;i++){v=(d[i*4]*77+d[i*4+1]*150+d[i*4+2]*29)>>8;g[i]=v;H[v]++}
for(;lo<255&&(c+=H[lo])<n*.01;lo++);c=0;for(;hi>0&&(c+=H[hi])<n*.01;hi--);if(hi<=lo+10){lo=0;hi=255}
var k=255/(hi-lo),q=function(x){x=(x-lo)*k;return x<0?0:x>255?255:x};
if(m===2){for(i=0;i<n;i++){d[i*4]=q(d[i*4]);d[i*4+1]=q(d[i*4+1]);d[i*4+2]=q(d[i*4+2])}}
else if(m===1){for(i=0;i<n;i++){v=q(g[i]);d[i*4]=d[i*4+1]=d[i*4+2]=v}}
else{var W=w+1,I=new Float64Array(W*(h+1)),x,y,s2,r=Math.max(8,Math.round(Math.min(w,h)/30));for(y=0;y<h;y++){s2=0;for(x=0;x<w;x++){s2+=g[y*w+x];I[(y+1)*W+x+1]=I[y*W+x+1]+s2}}
for(y=0;y<h;y++){var y0=Math.max(0,y-r),y1=Math.min(h,y+r+1);for(x=0;x<w;x++){var x0=Math.max(0,x-r),x1=Math.min(w,x+r+1),a=(I[y1*W+x1]-I[y0*W+x1]-I[y1*W+x0]+I[y0*W+x0])/((x1-x0)*(y1-y0));v=g[y*w+x]<a*(1-t)?0:255;i=(y*w+x)*4;d[i]=d[i+1]=d[i+2]=v}}}
SG.putImageData(im,0,0);SC.hidden=false}
$('sdi').onclick=function(){if(!SI)return;var generation=scanGeneration;SC.toBlob(function(b){if(b&&SI&&generation===scanGeneration)dl(b,'scan.png')})};
$('sdp').onclick=function(){if(!SI)return;var u=atob(SC.toDataURL('image/jpeg',.9).split(',')[1]),a=new Uint8Array(u.length),i;for(i=0;i<u.length;i++)a[i]=u.charCodeAt(i);dl(mkpdf(a,SC.width,SC.height),'scan.pdf')};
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
function icR(){var fm=$('ifm').value,q=$('ifq').value/100,mw=+$('ifw').value,box=$('ilist'),tk=++imageRender;box.replaceChildren();
IC.forEach(function(o){var w=o.im.width,h=o.im.height,row=document.createElement('div');row.style.cssText='display:flex;gap:12px;align-items:center;justify-content:space-between;border:1px solid var(--line);background:var(--surface);padding:10px 14px;margin-bottom:6px';var nm=document.createElement('span');nm.style.cssText='overflow:hidden;text-overflow:ellipsis;white-space:nowrap;min-width:0';nm.textContent=o.name+' 변환 중...';row.appendChild(nm);box.appendChild(row);
if(mw>0&&w>mw){h=Math.round(h*mw/w);w=mw}var c=document.createElement('canvas');c.width=w;c.height=h;var g=c.getContext('2d');if(fm!=='image/png'){g.fillStyle='#fff';g.fillRect(0,0,w,h)}g.drawImage(o.im,0,0,w,h);
c.toBlob(function(b){if(tk!==imageRender)return;if(!b){row.textContent=o.name+' 변환에 실패했어요. 다른 형식이나 작은 크기로 다시 시도해 주세요.';return;}var ex=b.type==='image/png'?'png':b.type==='image/webp'?'webp':'jpg',out=o.name.replace(/\.[^.]+$/,'')+'.'+ex;nm.textContent=out+' ('+w+'×'+h+', '+kb(b.size)+')';var bt=document.createElement('button');bt.type='button';bt.textContent='저장';bt.style.cssText='padding:8px 18px;border:0;border-radius:4px;background:var(--bar);color:#fff;font:inherit;font-weight:700;cursor:pointer';bt.onclick=function(){if(tk===imageRender)dl(b,out)};row.appendChild(bt)},fm,q)})}
var PF=[],pfGeneration=0;
function pfStatus(message,canSave){$('pf-status').textContent=message;$('pgo').disabled=!canSave}
$('pf').onchange=function(){
  var generation=++pfGeneration,files=Array.from(this.files);
  // The list, not the file input, now owns this selection. Allow selecting the same files again.
  this.value='';
  PF=[];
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
[['위로',-1],['아래로',1],['삭제',0]].forEach(function(a){var b=document.createElement('button');b.type='button';b.textContent=a[0];b.style.cssText='padding:6px 10px;border:1px solid var(--line);border-radius:4px;background:var(--soft);color:var(--ink);font:inherit;font-size:13px;cursor:pointer';b.onclick=function(){if(a[1]===0)PF.splice(i,1);else{var j=i+a[1];if(j<0||j>=PF.length)return;var t=PF[i];PF[i]=PF[j];PF[j]=t}pfR()};row.appendChild(b)});box.appendChild(row)})}
function mkpdf2(pg){var en=new TextEncoder(),P=[],o=0,X=[],n=pg.length,i,k;function ad(x){var b=typeof x==='string'?en.encode(x):x;P.push(b);o+=b.length}function ob(id,s){X[id]=o;ad(id+' 0 obj\n'+s+'\nendobj\n')}
ad('%PDF-1.4\n');ob(1,'<</Type/Catalog/Pages 2 0 R>>');var kids=[];for(k=0;k<n;k++)kids.push((3+3*k)+' 0 R');ob(2,'<</Type/Pages/Kids['+kids.join(' ')+']/Count '+n+'>>');
for(k=0;k<n;k++){var p=pg[k],pid=3+3*k,iid=4+3*k,cid=5+3*k;ob(pid,'<</Type/Page/Parent 2 0 R/MediaBox[0 0 '+p.pw+' '+p.ph+']/Resources<</XObject<</I '+iid+' 0 R>>>>/Contents '+cid+' 0 R>>');
X[iid]=o;ad(iid+' 0 obj\n<</Type/XObject/Subtype/Image/Width '+p.w+'/Height '+p.h+'/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/DCTDecode/Length '+p.j.length+'>>\nstream\n');ad(p.j);ad('\nendstream\nendobj\n');
var c='q '+p.iw+' 0 0 '+p.ih+' '+p.x+' '+p.y+' cm /I Do Q';ob(cid,'<</Length '+c.length+'>>\nstream\n'+c+'\nendstream')}
var N=3+3*n,x=o,t='xref\n0 '+N+'\n0000000000 65535 f \n';for(i=1;i<N;i++)t+=('0000000000'+X[i]).slice(-10)+' 00000 n \n';ad(t+'trailer\n<</Size '+N+'/Root 1 0 R>>\nstartxref\n'+x+'\n%%EOF');return new Blob(P,{type:'application/pdf'})}
$('pgo').onclick=function(){if(!PF.length||this.disabled)return;var a4=$('pfs').value==='a4',pg=PF.map(function(o){var s=Math.min(1,2400/Math.max(o.im.width,o.im.height)),w=Math.round(o.im.width*s),h=Math.round(o.im.height*s),c=document.createElement('canvas');c.width=w;c.height=h;var g=c.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,w,h);g.drawImage(o.im,0,0,w,h);var u=atob(c.toDataURL('image/jpeg',.88).split(',')[1]),j=new Uint8Array(u.length),i;for(i=0;i<u.length;i++)j[i]=u.charCodeAt(i);
var pw=595,ph=a4?842:Math.round(595*h/w),k=Math.min(pw/w,ph/h),iw=w*k,ih=h*k;return{j:j,w:w,h:h,pw:pw,ph:ph,iw:iw.toFixed(2),ih:ih.toFixed(2),x:((pw-iw)/2).toFixed(2),y:((ph-ih)/2).toFixed(2)}});dl(mkpdf2(pg),'images.pdf')};
var KF=[['bz','사업체명','text',''],['ceo','대표자','text',''],['ad','사업장 주소','text',''],['wk','근로자 이름','text',''],['wa','근로자 주소','text',''],['ty','계약 기간','sel',['기간의 정함이 없음','기간의 정함이 있음']],['sd','근로 시작일','date',''],['ed','근로 종료일 (기간이 있을 때)','date',''],['pl','근무 장소','text',''],['jb','업무 내용','text',''],['st','시업 시각','time','09:00'],['en','종업 시각','time','18:00'],['bk','휴게시간 (분)','number','60'],['dp','주 근무일수','number','5'],['dn','근무 요일','text','월~금'],['hl','주휴일','sel',['일요일','토요일','월요일','화요일','수요일','목요일','금요일']],['pt','임금 형태','sel',['시급','월급']],['am','임금 금액 (원)','number',String(statutoryWage)],['jh','주휴수당','sel',['별도 지급','임금에 포함']],['al','기타 수당','text','없음'],['bn','상여금','text','없음'],['pd','임금 지급일 (매월)','number','10'],['pm','지급 방법','sel',['근로자 명의 예금계좌 입금','현금 직접 지급']],['ins','사회보험','sel',['가입 대상에 해당하면 법령에 따라 가입','가입하지 않음']],['cd','계약서 작성일','date','']];
function kDate(s){if(!s)return'        년    월    일';var a=s.split('-');return a[0]+'년 '+(+a[1])+'월 '+(+a[2])+'일'}
function kMin(s){var a=(s||'').split(':');return a.length<2?NaN:(+a[0])*60+(+a[1])}
function kCalc(v){var s=kMin(v.st),e=kMin(v.en),sp=e-s;if(sp<=0)sp+=1440;var wk=sp-(+v.bk||0),d=wk/60,w=[];if(isNaN(sp)){return{d:0,wkh:0,w:['시업·종업 시각을 입력해 주세요.']}}
var wkh=d*(+v.dp||0);if(wkh>40)w.push('주 소정근로시간이 '+wkh.toFixed(1)+'시간이에요. 소정근로시간은 주 40시간을 넘길 수 없으니 확인하세요.');if(d>8)w.push('1일 소정근로시간이 '+d.toFixed(1)+'시간이에요. 하루 8시간을 넘기지 않는지 확인하세요.');
if(wk>=480&&(+v.bk||0)<60)w.push('근로시간이 8시간 이상이면 휴게시간은 1시간 이상이어야 해요.');else if(wk>=240&&(+v.bk||0)<30)w.push('근로시간이 4시간 이상이면 휴게시간은 30분 이상이어야 해요.');
if(v.pt==='시급'&&+v.am>0&&+v.am<statutoryWage)w.push('시급이 기준 최저시급 '+wageText(statutoryWage)+'원보다 낮아요. 최저임금 위반일 수 있어요.');
if(v.ty==='기간의 정함이 있음'&&(!v.sd||!v.ed))w.push('기간이 있는 계약은 시작일과 종료일을 모두 입력하세요.');return{d:d,wkh:wkh,w:w}}
function kBlocks(v){var B=function(s){return s&&String(s).trim()?s:'________'},c=kCalc(v),n=function(x){return(+x||0).toLocaleString('ko-KR')},o=[];
var per=v.ty==='기간의 정함이 있음'?kDate(v.sd)+'부터 '+kDate(v.ed)+'까지':kDate(v.sd)+'부터 (기간의 정함이 없음)';
var pay=v.pt==='시급'?'시급 '+n(v.am)+'원':'월급 '+n(v.am)+'원';
var jh=v.pt==='시급'?(v.jh==='별도 지급'?'주휴수당은 법령에 따라 주 소정근로시간이 15시간 이상이고 소정근로일을 개근한 경우 시급과 별도로 지급한다.':'주휴수당은 위 시급에 포함하여 지급한다.'):(v.jh==='별도 지급'?'월급에는 주휴수당이 포함되지 않으며, 주휴수당은 별도로 지급한다.':'월급에는 주휴수당이 포함된 것으로 한다.');
o.push({k:'t',s:'근 로 계 약 서'});
o.push({k:'p',s:'사업주 '+B(v.bz)+'(이하 "사업주")와 근로자 '+B(v.wk)+'(이하 "근로자")는 아래와 같이 근로계약을 체결하고 이를 성실히 지킬 것을 약속한다.'});
o.push({k:'h',s:'1. 근로계약기간'});o.push({k:'p',s:per+'.'});
o.push({k:'h',s:'2. 근무 장소 및 업무 내용'});o.push({k:'p',s:'근무 장소: '+B(v.pl)});o.push({k:'p',s:'업무 내용: '+B(v.jb)});
o.push({k:'h',s:'3. 소정근로시간'});o.push({k:'p',s:'근로시간은 '+B(v.st)+'부터 '+B(v.en)+'까지로 하고, 이 중 휴게시간은 '+(+v.bk||0)+'분으로 한다. 1일 소정근로시간은 '+c.d.toFixed(1)+'시간, 주 소정근로시간은 '+c.wkh.toFixed(1)+'시간이다.'});
o.push({k:'h',s:'4. 근무일 및 휴일'});o.push({k:'p',s:'근무일은 주 '+(+v.dp||0)+'일('+B(v.dn)+')로 하고, 주휴일은 매주 '+v.hl+'로 한다. 그 밖의 휴일은 근로기준법 등 관련 법령에서 정한 바에 따른다.'});
o.push({k:'h',s:'5. 임금'});o.push({k:'p',s:'임금은 '+pay+'으로 한다.'});o.push({k:'p',s:jh});o.push({k:'p',s:'기타 수당: '+B(v.al)+'. 상여금: '+B(v.bn)+'.'});o.push({k:'p',s:'임금은 매월 '+(+v.pd||0)+'일에 '+v.pm+' 방법으로 지급한다. 임금에서 공제하는 항목이 있으면 법령에 따르고 그 내역을 임금명세서에 적어 준다.'});
o.push({k:'h',s:'6. 연차유급휴가'});o.push({k:'p',s:'연차유급휴가는 근로기준법에서 정하는 바에 따라 부여한다.'});
o.push({k:'h',s:'7. 사회보험'});o.push({k:'p',s:v.ins==='가입하지 않음'?'사회보험(고용보험, 산재보험, 국민연금, 건강보험)에는 가입하지 않기로 한다.':'고용보험, 산재보험, 국민연금, 건강보험은 '+v.ins+'한다.'});
o.push({k:'h',s:'8. 계약서의 교부'});o.push({k:'p',s:'사업주는 이 근로계약을 체결하면서 근로자에게 계약서 사본을 교부한다.'});
o.push({k:'h',s:'9. 기타'});o.push({k:'p',s:'이 계약에서 정하지 않은 사항은 근로기준법 등 관련 법령에 따른다.'});
o.push({k:'p',s:kDate(v.cd)});o.push({k:'p',s:'(사업주) 사업체명: '+B(v.bz)+'    주소: '+B(v.ad)});o.push({k:'p',s:'대표자: '+B(v.ceo)+'    (서명 또는 인)'});o.push({k:'p',s:'(근로자) 성명: '+B(v.wk)+'    (서명 또는 인)'});o.push({k:'p',s:'주소: '+B(v.wa)});return o}
function kVals(){var v={};KF.forEach(function(f){var e=$('k_'+f[0]);v[f[0]]=e?e.value:''});return v}
function kPrev(){var v=kVals(),bl=kBlocks(v),bx=$('cprev');bx.innerHTML='';bl.forEach(function(b){var e=document.createElement(b.k==='t'?'h2':b.k==='h'?'h3':'p');if(b.k==='t')e.style.textAlign='center';e.textContent=b.s;bx.appendChild(e)});$('cwarn').innerHTML='';kCalc(v).w.forEach(function(t){var d=document.createElement('div');d.textContent=t;$('cwarn').appendChild(d)})}
(function(){var bx=$('cform'),today=new Date(),td=today.getFullYear()+'-'+('0'+(today.getMonth()+1)).slice(-2)+'-'+('0'+today.getDate()).slice(-2);KF.forEach(function(f){var row=document.createElement('div');row.className='fr';var lb=document.createElement('label');lb.htmlFor='k_'+f[0];lb.textContent=f[1];var dv=document.createElement('div'),el;if(f[2]==='sel'){el=document.createElement('select');f[3].forEach(function(t){var op=document.createElement('option');op.value=t;op.textContent=t;el.appendChild(op)})}else{el=document.createElement('input');el.type=f[2];el.value=f[0]==='cd'?td:f[3];if(f[2]==='number')el.inputMode='numeric'}el.id='k_'+f[0];dv.appendChild(el);row.appendChild(lb);row.appendChild(dv);bx.appendChild(row)});bx.addEventListener('input',kPrev);kPrev()})();
function kPages(bl){var W=1240,H=1754,M=120,pg=[],c,g,y,FF='"Malgun Gothic","Apple SD Gothic Neo","Noto Sans KR",sans-serif';function np(){c=document.createElement('canvas');c.width=W;c.height=H;g=c.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,W,H);y=M;pg.push(c)}np();
bl.forEach(function(b){var fs=b.k==='t'?48:b.k==='h'?31:27,lh=fs*1.65,ind=b.k==='p'?20:0,mw=W-2*M-ind;function sf(){g.font=(b.k==='p'?'':'bold ')+fs+'px '+FF;g.textAlign=b.k==='t'?'center':'left';g.fillStyle='#111'}sf();var ln=[],cur='',i,ch;for(i=0;i<b.s.length;i++){ch=b.s[i];if(g.measureText(cur+ch).width>mw){ln.push(cur);cur=ch===' '?'':ch}else cur+=ch}ln.push(cur);
if(b.k==='h')y+=lh*.5;if(y+lh*ln.length>H-M){np();sf()}ln.forEach(function(l){if(y+lh>H-M){np();sf()}g.fillText(l,b.k==='t'?W/2:M+ind,y+fs);y+=lh});y+=lh*(b.k==='t'?.8:.25)});return pg}
$('cpdf').onclick=function(){var pg=kPages(kBlocks(kVals())).map(function(c){var u=atob(c.toDataURL('image/jpeg',.9).split(',')[1]),j=new Uint8Array(u.length),i;for(i=0;i<u.length;i++)j[i]=u.charCodeAt(i);return{j:j,w:c.width,h:c.height,pw:595,ph:842,iw:'595.00',ih:'842.00',x:'0.00',y:'0.00'}});dl(mkpdf2(pg),'contract.pdf')};
$('ctxt').onclick=function(){var t=kBlocks(kVals()).map(function(b){return b.k==='h'?'\n'+b.s:b.s}).join('\n');dl(new Blob([t],{type:'text/plain'}),'contract.txt')};
$('ancb').onclick=function(){var a=$('anc'),off=a.classList.toggle('off');this.textContent=off?'▴':'▾';this.setAttribute('aria-expanded',off?'false':'true');this.setAttribute('aria-label',off?'하단 광고 펼치기':'하단 광고 접기')};
var FXL=false;
function fxCalc(){var r=+$('x_r').value,a=+$('x_a').value,sb=+$('x_b').value/100,ss=+$('x_s').value/100,bx=$('xres'),p=function(n){return n.toLocaleString('ko-KR',{minimumFractionDigits:2,maximumFractionDigits:2})},w=function(n){return Math.round(n).toLocaleString('ko-KR')+'원'};
if(!(r>0)){bx.textContent='기준 환율을 입력해 주세요.';return}var buy=r*(1+sb),sell=r*(1-ss);
bx.innerHTML='<div class="big">살 때 '+p(buy)+'원 / 팔 때 '+p(sell)+'원</div><dl class="rows"><dt>기준 환율</dt><dd>'+p(r)+'원</dd><dt>살 때 환율 (1달러)</dt><dd>'+p(buy)+'원</dd><dt>팔 때 환율 (1달러)</dt><dd>'+p(sell)+'원</dd><dt>'+(a>0?a.toLocaleString('ko-KR'):0)+'달러를 살 때 필요한 원화</dt><dd>'+(a>0?w(a*buy):'-')+'</dd><dt>'+(a>0?a.toLocaleString('ko-KR'):0)+'달러를 팔 때 받는 원화</dt><dd>'+(a>0?w(a*sell):'-')+'</dd><dt>사고 바로 팔 때 차이(비용)</dt><dd>'+(a>0?w(a*(buy-sell)):'-')+'</dd></dl>'}
function fxLoad(){var st=$('xst'),ok=false;st.textContent='환율을 불러오는 중...';
function get(u){var c=new AbortController(),t=setTimeout(function(){c.abort()},8000);return fetch(u,{signal:c.signal}).then(function(r){clearTimeout(t);if(!r.ok)throw 0;return r.json()})}
function pick(j){var x=null,d='';if(Array.isArray(j)){j.forEach(function(i){if(i&&i.quote==='KRW'&&+i.rate>0){x=+i.rate;d=i.date||''}})}else if(j&&j.rates&&+j.rates.KRW>0){x=+j.rates.KRW;d=j.date||''}else if(j&&j.quote==='KRW'&&+j.rate>0){x=+j.rate;d=j.date||''}return x?{r:x,d:d}:null}
get('https://api.frankfurter.dev/v2/rates?base=USD&quotes=KRW').then(pick).then(function(o){if(o)return o;throw 0}).catch(function(){return get('https://api.frankfurter.dev/v1/latest?base=USD&symbols=KRW').then(pick)}).then(function(o){if(!o)throw 0;$('x_r').value=o.r.toFixed(2);FXL=true;st.textContent='기준 환율을 불러왔어요 (유럽중앙은행 참고 환율'+(o.d?', '+o.d:'')+'). 은행 고시 환율과 다를 수 있어요.';fxCalc()}).catch(function(){st.textContent='환율을 불러오지 못했어요. 기준 환율을 직접 입력해 주세요.';fxCalc()})}
function fxInit(){fxCalc();if(!FXL){FXL=true;fxLoad()}}
['x_r','x_a','x_b','x_s'].forEach(function(i){$(i).addEventListener('input',fxCalc)});$('xld').onclick=fxLoad;
build();
function initToolSearch(){
 var input=document.getElementById('tool-search'),list=document.getElementById('tool-search-results'),status=document.getElementById('tool-search-status');
 if(!input||!list||!status)return;
 var aliases={wage:'월급 시급 최저임금 급여명세서',holiday:'알바 주휴',loan:'대출 이자 상환 월납입',shopbudget:'예산 배송비 쿠폰 결제',cardinst:'카드 할부 무이자',pdfconv:'사진 합치기 pdf 증빙 서류',imgconv:'jpg png webp 용량 사진',scan:'서류 스캔 문서 사진',sev1:'퇴직금 퇴사 정산',sev2:'퇴직금 상세 퇴사 정산',ui:'실업급여 구직급여'};
 function norm(t){return t.toLowerCase().replace(/[\s·()·-]+/g,'')}
 var candidates=L.filter(function(x){return !x.soon&&SLUG[x.id]});
 function filter(){
   var raw=input.value.trim().toLowerCase(),terms=raw.split(/\s+/).map(norm).filter(Boolean);list.replaceChildren();
   if(!terms.length){status.textContent='';return}
   var matches=candidates.filter(function(x){var hay=norm(x.name+' '+(aliases[x.id]||''));return terms.every(function(t){return hay.includes(t)})});
   status.textContent=matches.length?matches.length+'개 도구를 찾았어요.':'일치하는 도구가 없어요. 월급, 주휴, PDF처럼 짧은 말로 다시 찾아보세요.';
   matches.forEach(function(x){var li=document.createElement('li'),a=document.createElement('a');a.href=U(x.id);a.textContent=x.name;li.appendChild(a);list.appendChild(li)});
 }
 input.addEventListener('input',filter);
 input.closest('form').addEventListener('submit',function(e){e.preventDefault();filter();var first=list.querySelector('a');if(first)first.focus()});
}
initToolSearch();
function calcH(){var v=+$("hMain").value,h=+$("hHpd").value,d=+$("hDpw").value,big=$("hBig"),rows=$("hRows"),w=$("hWarn");w.hidden=true;
if(!(v>0)||!(h>0)||!(d>0)){big.textContent="값을 입력해 주세요";rows.innerHTML="";return}
var wk=h*d,jh=Math.min(wk,40)/40*8,pay=v*jh,base="<dt>주 소정근로시간</dt><dd>"+wk.toFixed(1)+"시간</dd>";
if(wk<15){big.textContent="주휴수당 0원";w.hidden=false;w.textContent="주 소정근로시간이 15시간 미만이면 주휴수당이 발생하지 않아요.";rows.innerHTML=base;return}
if(!$("hFull").checked){big.textContent="이번 주 주휴수당 0원";w.hidden=false;w.textContent="정해진 근무일을 모두 채우지 않으면 그 주의 주휴수당은 발생하지 않아요. 개근하면 "+f(pay)+"을 받을 수 있어요."}else{big.textContent="주휴수당 "+f(pay)+" (주당)"}
rows.innerHTML=base+"<dt>주휴시간</dt><dd>"+jh.toFixed(1)+"시간</dd><dt>주당 주휴수당 (개근 시)</dt><dd>"+f(pay)+"</dd><dt>월 환산 주휴수당</dt><dd>"+f(pay*365/7/12)+"</dd><dt>주휴수당 포함 주급</dt><dd>"+f(v*(wk+jh))+"</dd>"}
["hMain","hHpd","hDpw","hFull"].forEach(function(i){$(i).addEventListener("input",calcH)});
(function(){var n=L.filter(function(x){return!x.soon}).length,e=document.getElementById("cnt");if(!e)return;e.textContent=n;if(navigator.webdriver||window.matchMedia("(prefers-reduced-motion:reduce)").matches)return;var t0=null;function st(t){if(!t0)t0=t;var r=Math.min(1,(t-t0)/900);e.textContent=Math.round(n*(1-Math.pow(1-r,3)));if(r<1)requestAnimationFrame(st)}requestAnimationFrame(st)})();
route();
})();

if(location.protocol==="file:"){document.addEventListener("click",function(e){var a=e.target.closest&&e.target.closest("a[href]");if(!a)return;var h=a.getAttribute("href");if(h&&!/^[a-z]+:|^#/i.test(h)&&/\/$/.test(h)){e.preventDefault();location.href=a.href+"index.html"}})}
