const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const file=p=>fs.readFileSync(p,'utf8');
const app=file('assets/legacy-calculators.js'),part=(a,b)=>app.slice(app.indexOf(a),app.indexOf(b));
const origin='https://gyesanbang.com';
const redirects={
 '/prorated-pay/':'/wage-calculator/#prorated-pay',
 '/ordinary-wage/':'/overtime-pay/#ordinary-wage',
 '/annual-leave-pay/':'/annual-leave-days/#annual-leave-pay',
 '/average-wage/':'/severance-pay/#average-wage',
 '/retirement-pension-dc/':'/severance-pay/#retirement-pension-dc',
 '/business-suspension-pay/':'/dismissal-pay/#business-suspension-pay',
 '/late-payment-interest/':'/dismissal-pay/#late-payment-interest',
 '/first-paycheck-calendar/':'/money/first-payday/#first-payday-calculator',
 '/shopping-budget/':'/calculators/','/gold-price/':'/calculators/','/usd-cash-rate/':'/calculators/',
 '/scan-converter/':'/calculators/','/image-converter/':'/calculators/','/pdf-converter/':'/calculators/',
 '/military-service/':'/calculators/','/severance-pay-detail/':'/severance-pay/#monthly'
};
const urlHtml=u=>file(new URL(u,origin).pathname.slice(1)+'index.html');
const xml=()=>file('sitemap.xml');

test('calculator inputs can never be sent by native form submission, including before JS is ready',()=>{
 const forms=[
  ['card-installment','assets/installment.js','installment-form'],
  ['parental-leave-pay','assets/parental.js','parental-form'],
  ['money/first-payday','assets/cash-inline-v2.js','cash-form'],
  ['contact','assets/feedback.js','feedback-form']
 ];
 for(const [route,script,id] of forms){
  const html=file(route+'/index.html'),js=file(script);
  assert.match(html,new RegExp('<form\\b(?=[^>]*id="'+id+'")(?=[^>]*method="dialog")[^>]*>'));
  assert.doesNotMatch(html.match(new RegExp('<form[^>]*id="'+id+'"[^>]*>'))[0],/\baction=/);
  assert.match(js,/form\.addEventListener\('submit'\s*,\s*(?:\(?\w+\)?\s*=>\s*\{|\([^)]*\)\s*=>\s*\{|function\s*\([^)]*\)\s*\{)\s*\w+\.preventDefault\(\)/,route);
  const formHtml=html.match(new RegExp('<form[^>]*id="'+id+'"[^>]*>[\\s\\S]*?<\\/form>'))[0];
  if(id==='installment-form'||id==='cash-form')assert.match(formHtml,/<button\b[^>]*type="submit"[^>]*\bdisabled\b/);
  if(id==='parental-form')assert.doesNotMatch(formHtml,/<button\b[^>]*type="submit"/);
  if(id==='feedback-form')assert.match(formHtml,/<form\b[^>]*\bhidden\b/);
 }
 assert.doesNotMatch(file('index.html'),/<form\b/);
});
test('weekly rest uses the comparable employee schedule, not the users schedule',()=>{
 const get=vm.runInNewContext(part('function basicWorkHoursIssue(', 'function calc(){')+part('function weeklyRestResult(', 'function calcH(){')+';weeklyRestResult');
 assert.equal(get(10320,5,6,true,true,5).pay,61920);
 assert.equal(get(10320,5,6,true,true,6).pay,51600);
 assert.equal(get(10700,5,6,true,true,5).pay,64200);
 assert.equal(get(10700,5,6,true,true,6).pay,53500);
 for(const route of ['wage-calculator','weekly-holiday-pay'])assert.match(file(route+'/index.html'),/같은 업무의 통상근로자 주 근무일수/);
});
test('benefits keep annual statutory limits and the unemployment base visible and correct',()=>{
 const unemployment=file('unemployment-benefit/index.html');
 assert.match(unemployment,/통상임금이 높으면 통상임금이 기준/);
 assert.match(unemployment,/for="f_avg">1일 기초임금일액/);
 const ctx={window:{},f:x=>String(Math.round(x)),usableNumber:(x,min,max)=>Number.isFinite(x)&&x>=min&&x<=max};
 vm.runInNewContext(file('assets/rates.js'),ctx);
 const estimate=vm.runInNewContext(part('function uiLimits(', 'function overtimeRule(')+';jobBenefitRule',ctx);
 const daily=(avg,uy,uh)=>estimate({avg,age:0,ins:0,uy,uh}).rows.find(([label])=>label==='1일 구직급여')[1];
 assert.equal(daily(120000,2026,8),'68100');
 assert.equal(daily(120000,2027,8),'70568');
 assert.equal(daily(20000,2027,8),'68480');
 assert.equal(daily(20000,2027,4),'34240');
 assert.equal(ctx.window.GSB_RATES[2027].minWage*ctx.window.GSB_RATES[2027].maternity.monthlyStandardHours,2236300);
 assert.equal(ctx.window.GSB_RATES[2027].maternity.max,2250000);
 assert.match(file('maternity-leave-pay/index.html'),/2027년 상한 225만 원/);
 assert.match(file('maternity-leave-pay/index.html'),/2,236,300원/);
});
test('legacy file tools have no advertising or telemetry, and verified canonical pages retain head-only loader',()=>{
 for(const route of ['/scan-converter/','/image-converter/','/pdf-converter/','/shopping-budget/','/usd-cash-rate/','/gold-price/']){
  const s=urlHtml(route);
  assert.doesNotMatch(s,/pagead2\.googlesyndication\.com|adsbygoogle|visit-analytics\.js/);
  assert.match(s,/noindex, follow/);
 }
 for(const route of ['/','/about/','/privacy/','/contact/','/terms/','/labor-contract/']){
  const s=urlHtml(route),head=s.match(/<head\b[^>]*>([\s\S]*?)<\/head>/)[1],body=s.split('</head>')[1];
  assert.match(head,/pagead2\.googlesyndication\.com\/pagead\/js\/adsbygoogle\.js\?client=ca-pub-8632409507063180/);
  assert.doesNotMatch(body,/pagead2\.googlesyndication\.com|adsbygoogle|data-ad-slot|manual-content-ad/);
 }
 assert.match(file('privacy/index.html'),/웹 비콘, IP 주소나 기타 식별자/);
});
test('canonical sitemap keeps the 43 approved indexable URLs and excludes each intentional legacy redirect',()=>{
 const entries=[...xml().matchAll(/<url>\s*<loc>([^<]+)<\/loc>\s*<lastmod>([^<]+)<\/lastmod>\s*<\/url>/g)];
 const urls=entries.map(m=>m[1]),dates=entries.map(m=>m[2]);
 assert.ok(urls.length>=43);
 assert.equal(new Set(urls).size,urls.length);
 assert.ok(urls.filter(u=>new URL(u).pathname.startsWith('/money/')).length>=13);
 for(let i=0;i<urls.length;i++){
  const u=urls[i],lastmod=dates[i];
  assert.match(lastmod,/^\d{4}-\d{2}-\d{2}$/);assert.equal(new Date(lastmod).toISOString().slice(0,10),lastmod);
  const parsed=new URL(u);assert.equal(parsed.origin,origin);assert.equal(parsed.search,'');assert.equal(parsed.hash,'');
  const s=urlHtml(u);assert.match(s,new RegExp('<link\\b(?=[^>]*rel="canonical")(?=[^>]*href="'+u+'")[^>]*>'));
  assert.doesNotMatch(s,/noindex|http-equiv="refresh"/);
  const ad=/<meta\b(?=[^>]*property="article:modified_time")[^>]*content="([^"]+)"/.exec(s);
  if(ad)assert.equal(ad[1],lastmod,u+' actual article change');
 }
 for(const [from,to] of Object.entries(redirects)){
  assert.ok(!urls.includes(origin+from),from+' excluded');
  const s=urlHtml(from),dest=new URL(to,origin);
  assert.match(s,/name="robots" content="noindex, follow"/,from);
  assert.ok(s.includes('content="0; url='+to+'"'),from);
  assert.ok(s.includes('href="'+origin+dest.pathname+'"'),from+' canonical destination');
  assert.ok(s.includes('href="'+to+'"'),from+' fallback link');
  assert.ok(urls.includes(origin+dest.pathname),from);
  if(dest.hash)assert.ok(urlHtml(dest.href).includes('id="'+dest.hash.slice(1)+'"'),to);
 }
 for(const p of ['/money/','/money/2027-01/','/money/pay-stub/','/money/first-payday/','/money/installment-cost/','/parental-leave-pay/'])assert.ok(urls.includes(origin+p),p);
 assert.match(file('robots.txt').replace(/^#DaumWebMasterTool:[^\r\n]+$/gm,''),/^User-agent: \*\s+Allow: \/\s+Sitemap: https:\/\/gyesanbang\.com\/sitemap\.xml\s*$/);
 assert.match(file('404.html'),/name="robots" content="noindex, follow"/);
});
