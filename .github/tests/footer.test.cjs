const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const read=p=>fs.readFileSync(path.join(__dirname,'../..',p),'utf8');
const origin='https://gyesanbang.com/';
const urls=()=>[...read('sitemap.xml').matchAll(/<loc>([^<]+)<\/loc>/g)].map(m=>m[1]);
const file=u=>read(new URL(u).pathname.slice(1)+'index.html');
test('same five footer links on every canonical page, with valid destinations and consistent collaboration contact',()=>{
 const targets=['money/','about/','contact/','privacy/','terms/'].map(p=>new URL(p,origin).href);
 for(const u of urls()){
  const footer=file(u).match(/<footer\b[\s\S]*?<\/footer>/)?.[0];
  assert.ok(footer,u);
  const nav=footer.match(/<nav class="footer-links" aria-label="사이트 안내">([\s\S]*?)<\/nav>/)?.[1];
  assert.ok(nav,u);
  const links=[...nav.matchAll(/<a href="([^"]+)"([^>]*)>([^<]+)<\/a>/g)];
  assert.deepEqual(links.map(a=>new URL(a[1],u).href),targets,u);
  assert.deepEqual(links.map(a=>a[3]),['전체 글','운영자 소개','문의하기','개인정보처리방침','이용약관'],u);
  for(const dest of targets) assert.match(file(dest),/<h1\b/);
  assert.match(footer,/협업·제휴 문의/,u);
  const mail=footer.match(/<a href="mailto:([^"]+)">([^<]+)<\/a>/);
  assert.ok(mail,u);assert.equal(mail[1],mail[2],u);
  assert.ok(footer.includes('data-copy="'+mail[1]+'"'),u);
  assert.doesNotMatch(footer,/10,320원/);
 }
});
test('footer information does not depend on calculator JavaScript and the directory remains available without it',()=>{
 for(const p of ['about','privacy','terms','contact','updates']){
  const s=read(p+'/index.html');
  assert.match(s,/<h1\b[^>]*>[^<]+<\/h1>[\s\S]*?<h2\b/,p);
  assert.doesNotMatch(s,/src="(?:\.\.\/app\.js|\/assets\/(?:legacy-calculators|merged-tools-v2)\.js)/);
 }
 const c=read('contact/index.html');assert.match(c,/mailto:[^"]+\?subject=/);
 assert.doesNotMatch(c,/2~3일/);
 assert.match(read('about/index.html'),/href="\/updates\/">개선 내역/);
 assert.match(read('index.html'),/href="\/calculators\/">전체 19개/);
 const directory=read('calculators/index.html');
 const count=[...directory.matchAll(/<div class="tool-grid">([\s\S]*?)<\/div>/g)].flatMap(x=>[...x[1].matchAll(/<a href="[^"]+"/g)]).length;
 assert.equal(count,19);
});
test('footer uses the new shared accessible palette, focus and touch controls on every sitemap page',()=>{
 const css=read('assets/gsb.css'),common=read('assets/v2-common.css');
 assert.match(css,/--ink:\s*#0a0a0a/);
 assert.match(css,/body\s*\{[^}]*background:\s*#fff/);
 assert.match(css,/\.site-foot nav a\s*\{[^}]*color:\s*var\(--ink\)/);
 assert.match(css,/:focus-visible\s*\{[^}]*outline:\s*3px solid var\(--red\)/);
 assert.match(css,/\.site-foot nav\s*\{[^}]*flex-wrap:\s*wrap/);
 assert.match(common,/\.site-foot \.foot-contact button\{min-height:44px\}/);
 assert.match(common,/\.site-foot \.foot-contact a\{[^}]*overflow-wrap:anywhere/);
 for(const u of urls()){
  const s=file(u);
  for(const href of ['/assets/gsb.css','/assets/v2-common.css']){
   const stylesheet=[...s.matchAll(/<link\b[^>]+>/gi)].map(m=>m[0]).find(tag=>/\brel="stylesheet"/i.test(tag)&&(tag.includes('href="'+href+'"')||tag.includes('href="'+href+'?v=20270102e1"')));
   assert.ok(stylesheet,u+' '+href);
   assert.ok(read(href.slice(1)).length>0);
  }
  assert.doesNotMatch(s,/<p class="crumb">[^\n]*&gt;\s*&gt;/);
 }
});
