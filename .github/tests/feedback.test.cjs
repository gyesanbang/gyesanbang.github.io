const {test}=require('node:test'), assert=require('node:assert/strict'), fs=require('node:fs'), path=require('node:path');
const read=p=>fs.readFileSync(path.join(__dirname,'../..',p),'utf8');
const origin='https://gyesanbang.com';
test('every calculator in the public directory is selectable in feedback and links to the contact route without carrying inputs',()=>{
 const s=read('assets/feedback.js');
 const names=JSON.parse(s.match(/const feedbackTools = (\{[\s\S]+?\});/)[1]);
 const directory=read('calculators/index.html');
 const gridLinks=[...directory.matchAll(/<div class="tool-grid">([\s\S]*?)<\/div>/g)].flatMap(m=>[...m[1].matchAll(/href="\/([^/]+)\/"/g)].map(a=>a[1]));
 const slugs=[...read('sitemap.xml').matchAll(/<loc>https:\/\/gyesanbang\.com\/([^/]+)\/<\/loc>/g)].map(m=>m[1]).filter(x=>!['about','contact','privacy','terms','updates','money','calculators'].includes(x));
 assert.deepEqual([...gridLinks].sort(),slugs.sort());
 assert.deepEqual(Object.keys(names).sort(),slugs.sort());
 for(const slug of slugs){
   const page=read(slug+'/index.html');
   const footer=page.match(/<footer\b[\s\S]*?<\/footer>/)?.[0];
   assert.ok(footer,slug);
   assert.match(footer,/<a href="\/contact\/">문의하기<\/a>/,slug);
   assert.ok((page.match(/<link[^>]+rel="canonical"[^>]*>/g)||[]).some(tag=>tag.includes(origin+"/"+slug+"/")),slug);
 }
 assert.match(read('index.html'),/<a href="\/contact\/">문의하기<\/a>/);
 assert.match(read('contact/index.html'),/id="feedback-tool"/);
 assert.match(s,/Object\.hasOwn\(feedbackTools, requested\)/);
 assert.doesNotMatch(s,/document\.referrer|window\.opener/);
});
test('feedback keeps the existing email fallback, canonical, and never uses a GET or POST form',()=>{
 const c=read('contact/index.html');
 const form=c.match(/<form id="feedback-form"[\s\S]*?<\/form>/)[0];
 assert.match(form,/method="dialog" hidden/);
 assert.doesNotMatch(form,/\b(?:name|action)=/);
 assert.match(c,/class="contact-address" href="mailto:/);
 assert.match(c,/href="https:\/\/gyesanbang\.com\/contact\/" rel="canonical"/);
 // The common loader is allowed by the new design; the feedback UI itself
 // must remain free of ad placements and must never automatically transmit input.
 assert.doesNotMatch(form,/adsbygoogle|googlesyndication|data-ad-slot/);
 assert.doesNotMatch(c,/<ins\b[^>]*(?:adsbygoogle|data-ad-slot)/);
 for(const loader of c.matchAll(/src="([^"]*adsbygoogle\.js[^"]*)"/g)){
   assert.equal(loader[1],'https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-8632409507063180');
 }
 assert.match(read('assets/feedback.js'),/event\.preventDefault\(\)/);
 assert.match(read('assets/feedback.js'),/encodeURIComponent\(draft\.body\)/);
 assert.doesNotMatch(read('assets/feedback.js'),/fetch\(|XMLHttpRequest|sendBeacon|localStorage|sessionStorage/);
});
