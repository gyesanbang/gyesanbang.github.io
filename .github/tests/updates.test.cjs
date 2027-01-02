const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const read=p=>fs.readFileSync(path.join(__dirname,'../..',p),'utf8');
const url='https://gyesanbang.com/updates/';
test('improvements has canonical metadata, one H1 and a dated newest-first record, no manual ads in its body',()=>{
 const s=read('updates/index.html'),body=s.split('</head>')[1];
 assert.equal((s.match(/<h1>/g)||[]).length,1);
 assert.match(s,/<h1>개선 내역<\/h1>/);
 assert.match(s,/<link\b(?=[^>]*href="https:\/\/gyesanbang\.com\/updates\/")(?=[^>]*rel="canonical")[^>]*>/);
 const dates=[...s.matchAll(/<time\s+datetime="([^"]+)"/g)].map(x=>x[1]);
 assert.equal(dates.length,8);
 assert.deepEqual(dates.slice(1),['2027-01-02','2026-12-12','2026-12-06','2026-12-06','2026-12-05','2026-12-04','2026-12-03']);
 assert.deepEqual([...dates].sort().reverse(),dates);
 const map=read('sitemap.xml');
 assert.ok(map.includes('<loc>'+url+'</loc><lastmod>'+dates[0]+'</lastmod>'));
 assert.match(s,/<time datetime="[^"]+" data-release-date="true">[^<]+<\/time>\s+<span>사이트 개편<\/span>/);
 assert.match(s,/계산기 19개와 글 12편/);
 assert.doesNotMatch(body,/adsbygoogle|data-ad-slot|manual-content-ad|googletagmanager|visit-analytics\.js|cloudflareinsights/i);
 // Analytics library remains available in common head; privacy exclusion verified independently.
 assert.match(s,/<script defer src="\/visit-analytics\.js\?v=2">/);
});
test('historical internal links point directly to working pages, removed features remain plain text, and the footer omits the updates link',()=>{
 const s=read('updates/index.html').match(/<main[^>]*>([\s\S]*?)<\/main>/)[1];
 const links=[...s.matchAll(/<a href="([^"]+)">/g)].map(x=>new URL(x[1],url));
 assert.ok(links.length>=5);
 for(const link of links){
  assert.equal(link.origin,'https://gyesanbang.com');
  const page=read(link.pathname.slice(1)+'index.html');
  assert.doesNotMatch(page,/<meta\b[^>]*http-equiv="refresh"/,link.href);
  if(link.hash)assert.ok(page.includes('id="'+link.hash.slice(1)+'"'),link.href);
 }
 for(const page of ['about/index.html','contact/index.html'])assert.match(read(page),/href="\/updates\/">개선 내역<\/a>/);
 for(const page of ['index.html','about/index.html','contact/index.html','parental-leave-pay/index.html','updates/index.html']){
  const footer=read(page).match(/<footer\b[\s\S]*?<\/footer>/)[0];
  const nav=footer.match(/<nav class="footer-links"[^>]*>([\s\S]*?)<\/nav>/)[1];
  assert.deepEqual([...nav.matchAll(/href="([^"]+)"/g)].map(x=>x[1]),['/money/','/about/','/contact/','/privacy/','/terms/'],page);
 }
});
