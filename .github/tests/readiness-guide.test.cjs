const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const read=p=>fs.readFileSync(path.join(__dirname,'../..',p),'utf8');
const s=read('assets/legacy-calculators.js');
const merged=read('assets/merged-tools-v2.js');
const ruleSource=merged.slice(merged.indexOf("function ordinaryRule("),merged.indexOf('function valuesValid('));
const rule=vm.runInNewContext(ruleSource+';rules',{f:n=>Math.round(n).toLocaleString('ko-KR')+'원',usableNumber:(n,a,b)=>Number.isFinite(n)&&n>=a&&n<=b,badRule:t=>({big:t,rows:[]})});
function checkRedirect(old,target){
 const html=read(old+'/index.html');
 assert.ok(html.includes('content="0; url='+target+'"'));
 assert.ok(html.includes('href="'+target+'"'));
 assert.match(html,/content="noindex, follow"/);
 assert.doesNotMatch(html,/adsbygoogle|<script\b/i);
 const [route,anchor]=target.split('#');
 if(anchor)assert.ok(read(route.slice(1)+'index.html').includes('id="'+anchor+'"'));
}
const f=n=>Math.round(n).toLocaleString('en-US')+'원';
function modal(start,end){
 const a=s.indexOf(start),b=s.indexOf(end,a);assert.ok(a>=0&&b>a);return s.slice(a,b);
}
function getFn(id){
 const line=s.split('\n').find(l=>l.startsWith("D('"+id+"'")||l.startsWith('D("'+id+'"'));assert.ok(line);
 return vm.runInNewContext(line.replace(/,$/,''),{D:(a,b,c,d,e)=>e,statutoryWage:10320,f});
}
test('average wage example keeps separately prorated bonus out of the three-month base',()=>{
 const r=rule.average({days:92,pay:9000000,bonus:1200000,leave:0,ord:82560});
 assert.match(r.big,/101,087원/);
 assert.equal(r.rows.find(x=>x[0].includes('상여금'))[1],'300,000원');
 checkRedirect('average-wage','/severance-pay/#average-wage');
 const h=read('severance-pay/index.html');
 assert.match(h,/명세서 합계에 포함된 상여금·연차수당을 별도 칸에 다시 넣지 마세요/);
 assert.match(h,/data-merged-rule="average"/);
 assert.match(h,/src="\/assets\/merged-tools-v2\.js"/);
});
test('retirement tax results reconcile the progressive deduction and published example',()=>{
 const r=getFn('sevtax')({inc:100000000,y:10});
 assert.equal(r.big,'퇴직소득세 3,875,000원');
 const rows=Object.fromEntries(r.rows);
 assert.equal(rows['환산급여공제'],'62,600,000원');
 assert.equal(rows['과세표준'],'39,400,000원');
 assert.equal(rows['누진공제'],'1,260,000원');
 assert.equal(rows['환산산출세액'],'4,650,000원');
 assert.equal(rows['세금 합계'],'4,262,500원');
});
test('both hypothetical proration examples agree with the calculator math',()=>{
 const fn=rule.prorated;
 assert.match(fn({sal:2500000,md:30,wd:15}).big,/1,250,000원/);
 assert.match(fn({sal:2500000,md:22,wd:10}).big,/1,136,364원/);
 assert.match(fn({sal:2500000,md:22,wd:23}).big,/확인해 주세요/);
 checkRedirect('prorated-pay','/wage-calculator/#prorated-pay');
 const h=read('wage-calculator/index.html');
 assert.match(h,/data-merged-rule="prorated"/);
 assert.match(h,/기지급액·세금·수당은 따로 계산해야 해요/);
 assert.match(h,/일할 급여 1,250,000원/);
 assert.match(h,/src="\/assets\/merged-tools-v2\.js"/);
});
test('retired gold calculator remains safely labelled in legacy code and redirects without advertising',()=>{
 const fn=vm.runInNewContext(modal('function goldBasisNote(', 'function runGen(){')+';goldBasisNote');
 for(const [v,b] of [[{usd:4000,krw:1400,b:10,s:5},/기본 예시값/],[{usd:4200,krw:1400,b:11,s:6},/기본 예시값/],[{usd:4200,krw:1380,b:11,s:6},/입력한 값/]]){
  assert.match(fn(v),b);
  assert.match(fn(v),/실시간 시세가 아니에요/);
 }
 checkRedirect('gold-price','/calculators/');
 assert.doesNotMatch(read('calculators/index.html'),/href="\/gold-price\/"/);
 assert.doesNotMatch(read('sitemap.xml'),/https:\/\/gyesanbang\.com\/gold-price\//);
});
test('instructional examples remain and informational pages do not contain explicit ad slots',()=>{
 assert.match(read('severance-tax/index.html'),/data-input-guide[\s\S]*data-calculator-editorial/);
 for(const [k,id] of [['severance-pay','average-wage'],['wage-calculator','prorated-pay']]){
  const h=read(k+'/index.html');
  assert.match(h,new RegExp('<details id="'+id+'"[\\s\\S]*?merged-guide[\\s\\S]*?class="calc"'));
  assert.match(h,/계산 방법/);
 }
 const publisher=read('ads.txt').match(/^google\.com,\s*(pub-\d+),\s*DIRECT/m);
 assert.ok(publisher);
 // The new site includes the publisher bootstrap. This assertion covers explicit
 // ad placements; AdSense account-level automatic ads are configured externally.
 for(const k of ['privacy','terms','contact']){
  const page=read(k+'/index.html');
  assert.doesNotMatch(page,/<ins\b[^>]*adsbygoogle|data-ad-slot|adsbygoogle\s*\.\s*push|googletagmanager/i);
  const loader=page.match(/pagead2\.googlesyndication\.com\/pagead\/js\/adsbygoogle\.js\?client=ca-(pub-\d+)/);
  if(loader)assert.equal(loader[1],publisher[1]);
 }
 assert.doesNotMatch(read('404.html'),/adsbygoogle|googletagmanager/i);
 assert.ok(read('index.html').includes('adsbygoogle.js?client=ca-'+publisher[1]));
});
