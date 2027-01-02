const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const read=p=>fs.readFileSync(path.join(__dirname,'../..',p),'utf8');
const origin='https://gyesanbang.com';
const categories=['pay','leave','loan','save'].map(x=>'/topics/'+x+'/');
const labels=['월급·세금','퇴직·실업','대출·주거','저축·투자','계산기'];
const navTargets=[...categories,'/calculators/'];
const calculatorRoutes=['net-salary','wage-calculator','weekly-holiday-pay','insurance','overtime-pay','annual-leave-days','freelancer-tax','labor-contract','severance-pay','severance-tax','unemployment-benefit','maternity-leave-pay','parental-leave-pay','dismissal-pay','loan-repayment','card-installment','rent-conversion','interest-rate','compound-interest'].map(s=>'/'+s+'/');

test('every indexable page has the same five working navigation targets and no legacy sidebar',()=>{
 const loc=[...read('sitemap.xml').matchAll(/<loc>([^<]+)<\/loc>/g)].map(x=>new URL(x[1]).pathname);
 const pages=new Set(loc);
 for(const u of loc){
  const s=read(u.slice(1)+'index.html');
  const nav=s.match(/<header class="site-head">[\s\S]*?<nav class="menu"[^>]*>(.*?)<\/nav>/s)?.[1];
  assert.ok(nav,u);
  const anchors=[...nav.matchAll(/<a\b[^>]*href="([^"]+)"([^>]*)>([^<]+)<\/a>/g)];
  assert.deepEqual(anchors.map(x=>x[3]),labels,u);
  assert.deepEqual(anchors.map(x=>x[1]),navTargets,u);
  assert.ok(navTargets.every(x=>pages.has(x)),u);
  assert.doesNotMatch(s,/<aside|class="adcol"|promo\.js/);
  assert.equal(anchors.filter(x=>x[2].includes('aria-current=')).length,(calculatorRoutes.includes(u)||navTargets.includes(u)||u.startsWith('/money/')&&u!=='/money/')?1:0,u);
  if(calculatorRoutes.includes(u))assert.match(anchors[4][2],/aria-current="true"/,u);
  if(navTargets.includes(u))assert.match(anchors[navTargets.indexOf(u)][2],/aria-current="page"/,u);
  const logo=s.match(/<a class="logo" href="([^"]+)"/);
  assert.equal(logo?.[1],'/',u);
 }
 const catalog=read('calculators/index.html').match(/<main[^>]*>([\s\S]*?)<\/main>/)[1];
 const listed=[...catalog.matchAll(/<a href="([^"]+)">\s*<b>/g)].map(x=>x[1]);
 assert.equal(listed.length,19);
 assert.equal(new Set(listed).size,19);
 assert.deepEqual([...listed].sort(),[...calculatorRoutes].sort());
 assert.ok(calculatorRoutes.every(x=>pages.has(x)));
 assert.match(read('index.html'),/href="\/calculators\/"[^>]*>전체 19개<\/a>/);
});

test('legacy calculation anchors open hidden details on page load and on hash changes',()=>{
 const common=read('assets/v2-common.js');
 const actions=[],listeners={};
 const details={tagName:'DETAILS',open:false,parentElement:null};
 const element={tagName:'DIV',parentElement:details,scrollIntoView(o){actions.push(o.block)}};
 const monthly={tagName:'SECTION',parentElement:null,scrollIntoView(o){actions.push(o.block)}};
 const context={window:{addEventListener(k,cb){listeners[k]=cb}},document:{
  readyState:'complete',querySelector(){return null},getElementById:id=>({test:element,monthly})[id]},
  location:{hash:'#test'},requestAnimationFrame:cb=>cb()};
 vm.runInNewContext(common,context);
 assert.equal(details.open,true);
 assert.deepEqual(actions,['start']);
 details.open=false;listeners.hashchange();assert.equal(details.open,true);
 context.location.hash='#monthly';listeners.hashchange();assert.deepEqual(actions,['start','start','start']);
 context.location.hash='#missing';listeners.hashchange();assert.equal(actions.length,3);
 context.location.hash='#%INVALID';assert.doesNotThrow(()=>listeners.hashchange());
});
