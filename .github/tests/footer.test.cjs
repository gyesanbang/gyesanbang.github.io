const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const read=p=>fs.readFileSync(path.join(__dirname,'../..',p),'utf8');
const origin='https://gyesanbang.com/';
test('same six footer links on every canonical page, with valid destinations and current page',()=>{
 const urls=[...read('sitemap.xml').matchAll(/<loc>([^<]+)<\/loc>/g)].map(m=>m[1]);
 const target=['about/','updates/','privacy/','terms/','contact/','#tools'].map(p=>new URL(p,origin).href);
 for(const u of urls){
  const s=read(new URL(u).pathname.slice(1)+'index.html');
  const n=s.match(/<footer[^>]*>[\s\S]*?<nav class="footer-links" aria-label="사이트 하단">([\s\S]*?)<\/nav>/)?.[1];
  assert.ok(n,u);
  const links=[...n.matchAll(/<a href="([^"]+)"([^>]*)>([^<]+)<\/a>/g)];
  assert.deepEqual(links.map(a=>new URL(a[1],u).href),target,u);
  assert.deepEqual(links.map(a=>a[3]),['운영자 소개','개선 내역','개인정보처리방침','이용약관','문의하기','전체 도구'],u);
  assert.deepEqual(links.filter(a=>a[2].includes('aria-current')).map(a=>new URL(a[1],u).href),target.slice(0,5).includes(u)?[u]:[],u);
  assert.doesNotMatch(s.match(/<footer[\s\S]*?<\/footer>/)[0],/10,320원/);
 }
});
test('footer information does not depend on calculator JavaScript and the directory remains available without it',()=>{
 for(const p of ['about','privacy','terms','contact','updates']){
  const s=read(p+'/index.html');
  assert.match(s,/<h1>[^<]+<\/h1>[\s\S]*?<h2>/,p);
  assert.doesNotMatch(s,/src="\.\.\/app\.js/);
 }
 const c=read('contact/index.html');assert.match(c,/mailto:[^"]+\?subject=/);
 assert.doesNotMatch(c,/2~3일/);
 const h=read('index.html');
 assert.match(h,/<form hidden id="tool-search-form"/);
 assert.match(h,/<details id="tool-catalog"/);
 assert.match(read('app.js'),/form\.hidden=false/);
});
test('footer anchors use theme-aware high contrast, including hover and dark mode baseline',()=>{
 const css=read('style.css');
 assert.match(css,/\.footer-links a,\.footer-links a:hover\{[^}]*min-height:44px;[^}]*color:var\(--ink\)/);
 assert.match(css,/#about \.lead\{color:var\(--ink\)\}/);
 assert.match(css,/\.btns \.gray\{background:var\(--soft\);color:var\(--ink\)/);
 for(const m of read('sitemap.xml').matchAll(/<loc>([^<]+)<\/loc>/g)){
  const s=read(new URL(m[1]).pathname.slice(1)+'index.html');
  const stylesheet=[...s.matchAll(/<link\b[^>]+>/gi)].map(m=>m[0]).find(tag=>/\brel="stylesheet"/i.test(tag)&&/\bhref="(?:\.\.\/)?style\.css\?/i.test(tag));
  const styleVersion=/\bhref="(?:\.\.\/)?style\.css\?v=(\d{8}-[a-z\d-]+)"/i.exec(stylesheet??'')?.[1];
  assert.ok(styleVersion,m[1]);
  assert.ok(styleVersion>='20261205',m[1]);
  assert.doesNotMatch(s,/<p class="crumb">[^\n]*&gt;\s*&gt;/);
 }
});
