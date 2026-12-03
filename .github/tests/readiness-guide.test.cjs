const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const read=p=>fs.readFileSync(path.join(__dirname,'../..',p),'utf8');
const s=read('app.js');
const f=n=>Math.round(n).toLocaleString('en-US')+'원';
function modal(start,end){
 const a=s.indexOf(start),b=s.indexOf(end,a);assert.ok(a>=0&&b>a);return s.slice(a,b);
}
function getFn(id){
 const line=s.split('\n').find(l=>l.startsWith("D('"+id+"'")||l.startsWith('D("'+id+'"'));assert.ok(line);
 return vm.runInNewContext(line.replace(/,$/,''),{D:(a,b,c,d,e)=>e,statutoryWage:10320,f});
}
test('average wage example keeps separately prorated bonus out of the three-month base',()=>{
 const r=getFn('avgw')({days:92,pay:9000000,bonus:1200000,leave:0,ord:82560});
 assert.match(r.big,/101,087원/);
 assert.equal(r.rows.find(x=>x[0].includes('상여금'))[1],'300,000원');
 assert.match(read('average-wage/index.html'),/같은 돈은 한 번만 입력/);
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
 const ctx={f,usableNumber:(n,a,b)=>Number.isFinite(n)&&n>=a&&n<=b,badRule:t=>({big:t,rows:[]})};
 const code=s.match(/function proratedRule\(v\)\{[\s\S]*?\n\}/)?.[0];assert.ok(code);
 const fn=vm.runInNewContext(code+';proratedRule',ctx);
 assert.match(fn({sal:2500000,md:30,wd:15}).big,/1,250,000원/);
 assert.match(fn({sal:2500000,md:22,wd:10}).big,/1,136,364원/);
 assert.match(read('prorated-pay/index.html'),/세전 일할 급여/);
});
test('gold labels the default estimate and manually entered estimates as non-live',()=>{
 const fn=vm.runInNewContext(modal('function goldBasisNote(', 'function runGen(){')+';goldBasisNote');
 for(const [v,b] of [[{usd:4000,krw:1400,b:10,s:5},/기본 예시값/],[{usd:4200,krw:1400,b:11,s:6},/기본 예시값/],[{usd:4200,krw:1380,b:11,s:6},/입력한 값/]]){
  assert.match(fn(v),b);
  assert.match(fn(v),/실시간 시세가 아니에요/);
 }
 assert.match(read('gold-price/index.html'),/class="result-badge">기본 예시값이 포함/);
});
test('instructional examples and non-ad information pages are in the delivered HTML',()=>{
 for(const k of ['average-wage','severance-tax','prorated-pay'])assert.match(read(k+'/index.html'),/data-input-guide[\s\S]*data-calculator-editorial/);
 for(const k of ['privacy','terms','contact'])assert.doesNotMatch(read(k+'/index.html'),/adsbygoogle\.js|googletagmanager/);
 assert.match(read('index.html'),/adsbygoogle\.js/);assert.match(read('ads.txt'),/^google\.com,\s*pub-\d+,\s*DIRECT/m);
});
