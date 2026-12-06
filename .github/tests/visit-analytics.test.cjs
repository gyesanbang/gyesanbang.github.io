const test=require('node:test'), assert=require('node:assert/strict');
const {readFileSync}=require('node:fs'), {runInNewContext}=require('node:vm');
const {eligible,mayCollect}=require('../../visit-analytics.js');
const source=readFileSync(require.resolve('../../visit-analytics.js'),'utf8');
const u='https://gyesanbang.com', token='fabfabfabfabfabfabfabfabfabfab12';
test('collects only canonical calculator pages with clean URL and referrer',()=>{
 for(const p of ['/','/usd-cash-rate/','/parental-leave-pay/']){
  assert.equal(eligible(u+p,u+p,'',u),true);
  assert.equal(eligible(u+p,u+p+'index.html','https://example.org/',u),true);
  for(const suffix of ['?value=88399#yen','#raw','?','#'])assert.equal(eligible(u+p,u+p+suffix,'',u),false);
  for(const ref of ['https://example.org/?secret=yes',u+'/foo/#secret','file:///abc','malformed'])
   assert.equal(eligible(u+p,u+p,ref,u),false);
 }
 for(const p of ['/privacy/','/terms/','/contact/','/about/','/admin/secret/'])
  assert.equal(eligible(u+p,u+p,'',u),false);
 assert.equal(eligible(u+'/',u+'/not-found/','',u),false);
 assert.equal(eligible(u+'/','https://preview.example.org/','',u),false);
});
test('requires verified-format token and honors stored and browser opt-outs',()=>{
 for(const t of ['', 'bad', '0'.repeat(32)])assert.equal(mayCollect(t,'',false,''),false);
 for(const choice of ['no','unexpected',null])assert.equal(mayCollect(token,choice,false,''),false);
 assert.equal(mayCollect(token,'',true,''),false);
 for(const dnt of ['1','yes'])assert.equal(mayCollect(token,'',false,dnt),false);
 for(const choice of ['', 'yes'])assert.equal(mayCollect(token,choice,false,''),true);
});
function simulate(opts={}){
 let choice=opts.choice||'', reloads=0, writes=0;
 const body=[], footer=[], head=[];
 const location={origin:opts.origin||u,href:opts.href||u+'/',reload(){reloads++;}};
 const document={referrer:opts.referrer||'',head:{appendChild:n=>head.push(n)},body:{appendChild:n=>body.push(n)},
  querySelector:s=>s==='footer .footer-links'?{appendChild:n=>footer.push(n)}:{href:opts.canonical||u+'/'},
  createElement:tag=>({tag,setAttribute(k,v){this[k]=v;}})};
 const localStorage={getItem(){if(opts.noStorage)throw Error('storage');return choice;},setItem(k,v){writes++;choice=v;}};
 const context={URL,location,document,navigator:{globalPrivacyControl:opts.gpc,doNotTrack:opts.dnt},window:{localStorage}};
 runInNewContext(source.replace(/var TOKEN='[a-f0-9]*';/i,"var TOKEN='"+(opts.noToken?"":token)+"';"),context);
 return {body,head,footer,writes:()=>writes,choice:()=>choice,reloads:()=>reloads};
}
test('unconfigured staging sends nothing and creates no popup or toggle',()=>{
 const s=simulate({noToken:true});assert.deepEqual([s.head.length,s.body.length,s.footer.length,s.writes()],[0,0,0,0]);
});
test('first visit loads only the Cloudflare module, without popup or local storage writes',()=>{
 const s=simulate();
 assert.deepEqual([s.head.length,s.body.length,s.footer.length,s.writes()],[1,0,1,0]);
 assert.equal(s.head[0].src,'https://static.cloudflareinsights.com/beacon.min.js');
 assert.equal(s.head[0].type,'module');assert.equal(s.head[0].referrerPolicy,'no-referrer');
 assert.deepEqual(JSON.parse(s.head[0]['data-cf-beacon']),{token,spa:false});
 assert.equal(s.footer[0].textContent,'방문 통계 끄기');
 s.footer[0].onclick();assert.equal(s.choice(),'no');assert.equal(s.reloads(),1);
});
test('past opt-out stays off, can re-enable explicitly with page eligible',()=>{
 const s=simulate({choice:'no'});
 assert.equal(s.head.length,0);assert.equal(s.body.length,0);
 assert.equal(s.footer[0].textContent,'방문 통계 켜기');
 s.footer[0].onclick();assert.equal(s.head.length,1);assert.equal(s.choice(),'yes');
});
test('GPC, DNT, blocked storage and legal pages do not load analytics',()=>{
 for(const opts of [{gpc:true},{dnt:'1'},{noStorage:true},{canonical:u+'/privacy/',href:u+'/privacy/'},{href:u+'/?x=private'}]){
  const s=simulate(opts);assert.equal(s.head.length,0);assert.equal(s.body.length,0);
 }
});
