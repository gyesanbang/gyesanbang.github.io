const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const read=p=>fs.readFileSync(path.join(__dirname,'../..',p),'utf8');
const url='https://gyesanbang.com/updates/';
test('improvements has canonical metadata, a single H1 and a newest-first record without ads or tracking',()=>{
 const s=read('updates/index.html');
 assert.equal((s.match(/<h1>/g)||[]).length,1);
 assert.match(s,/<h1>개선 내역<\/h1>/);
 assert.match(s,/<link href="https:\/\/gyesanbang\.com\/updates\/" rel="canonical">/);
 const dates=[...s.matchAll(/<time datetime="([^"]+)">/g)].map(x=>x[1]);
 assert.deepEqual(dates,['2026-12-12','2026-12-06','2026-12-06','2026-12-05','2026-12-04','2026-12-03']);
 assert.doesNotMatch(s,/adsbygoogle|googletagmanager|visit-analytics\.js|cloudflareinsights/i);
 assert.match(read('sitemap.xml'),new RegExp(url.replaceAll('.','\\.')));
});
test('all record and CTA links, including anchor targets, exist on the site',()=>{
 const s=read('updates/index.html').match(/<main[^>]*>([\s\S]*?)<\/main>/)[1];
 const links=[...s.matchAll(/<a href="([^"]+)">/g)].map(x=>new URL(x[1],url));
 assert.ok(links.length>5);
 for(const link of links){
  assert.equal(link.origin,'https://gyesanbang.com');
  const page=read(link.pathname.slice(1)+'index.html');
  if(link.hash)assert.ok(page.includes('id="'+link.hash.slice(1)+'"'),link.href);
 }
 for(const page of ['index.html','about/index.html','contact/index.html','parental-leave-pay/index.html'])assert.match(read(page),/href="(?:\.\.\/)?updates\/">개선 내역<\/a>/);
});
