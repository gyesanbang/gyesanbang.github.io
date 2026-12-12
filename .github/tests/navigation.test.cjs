const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const read=p=>fs.readFileSync(path.join(__dirname,'../..',p),'utf8');
const app=read('app.js');
const getNav=()=>app.slice(app.indexOf('function initSiteNavigation(){'),app.indexOf("document.addEventListener('click'"));
const urlBase='https://gyesanbang.com/';
test('every sitemap-listed page has the same four working navigation targets and no legacy sidebar',()=>{
 const loc=[...read('sitemap.xml').matchAll(/<loc>([^<]+)<\/loc>/g)].map(x=>x[1]);
 const ids=new Map(loc.map(u=>[u,new Set([...read(new URL(u).pathname.slice(1)+'index.html').matchAll(/\bid="([^"]+)"/g)].map(x=>x[1]))]));
 for(const u of loc){
  const s=read(new URL(u).pathname.slice(1)+'index.html');
  const nav=s.match(/<nav[^>]*id="topnav"[^>]*>(.*?)<\/nav>/s)?.[1];
  assert.ok(nav,u);
  const anchors=[...nav.matchAll(/<a href="([^"]+)"[^>]*>([^<]+)<\/a>/g)];
  assert.deepEqual(anchors.map(x=>x[2]),['급여 검산','대출·할부','전체 도구','돈 브리핑'],u);
  assert.deepEqual(anchors.map(x=>new URL(x[1],u).toString()),['wage-calculator/#wage-start','loan-repayment/#loan-start','#tools','money/'].map(p=>new URL(p,urlBase).toString()));
  for(const [,h] of anchors){const target=new URL(h,u),id=target.hash.slice(1);target.hash='';assert.ok(ids.has(target.href),h);if(id)assert.ok(ids.get(target.href).has(id),h)}
  assert.doesNotMatch(s,/<aside|class="adcol"|promo\.js/);
  assert.match(s,/class="shell site-shell"/);
 }
 const catalog=read('index.html').match(/<details id="tool-catalog">([\s\S]*?)<\/details>/)[1];
 const listed=[...catalog.matchAll(/<a href="([^"]+)"/g)].map(x=>new URL(x[1],urlBase).href);
 assert.equal(listed.length,31);
 assert.equal(new Set(listed).size,31);
 assert.deepEqual([...listed].sort(),loc.filter(u=>!['','privacy/','terms/','about/','contact/','updates/'].includes(u.slice(urlBase.length))&&!u.startsWith(urlBase+'money/')).sort());
});
test('directory hash opens the catalogue even when reached from another page, and repeat clicks re-open it',()=>{
 const events={},attrs={},actions=[],loc={hash:'#tools'},heading={focus(){actions.push('focus')}};
 const cat={open:false},sec={querySelector:()=>heading,scrollIntoView(){actions.push('scroll')}};
 const el={setAttribute:(a,v)=>attrs[a]=v,removeAttribute:a=>delete attrs[a],addEventListener:(k,cb)=>events[k]=cb};
 const ctx={PG:'home',location:loc,window:{addEventListener:(k,cb)=>events[k]=cb},document:{
  getElementById:i=>i==='tools'?sec:cat,querySelector:()=>el,querySelectorAll:()=>[el]},requestAnimationFrame:cb=>cb()};
 vm.runInNewContext(getNav()+';initSiteNavigation()',ctx);
 assert.equal(cat.open,true);assert.equal(attrs['aria-current'],'location');
 cat.open=false;
 let prevented=false;events.click({button:0,preventDefault(){prevented=true}});
 assert.equal(cat.open,true);assert.equal(prevented,true);assert.deepEqual(actions,['scroll','focus']);
 cat.open=false;
 events.click({button:0,ctrlKey:true});assert.equal(cat.open,false);
 loc.hash='';events.hashchange();assert.equal(attrs['aria-current'],undefined);
});
