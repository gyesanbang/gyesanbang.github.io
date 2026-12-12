const {test}=require('node:test'), assert=require('node:assert/strict'), fs=require('node:fs'), path=require('node:path');
const read=p=>fs.readFileSync(path.join(__dirname,'../..',p),'utf8');
const origin='https://gyesanbang.com';
test('all publicly listed tools offer feedback without carrying their input fields',()=>{
 const s=read('feedback.js');
 const names=JSON.parse(s.match(/const feedbackTools = (\{[\s\S]+?\});/)[1]);
 const slugs=[...read('sitemap.xml').matchAll(/<loc>https:\/\/gyesanbang\.com\/([^/]+)\/<\/loc>/g)].map(m=>m[1]).filter(x=>!['about','contact','privacy','terms','updates','money'].includes(x));
 assert.deepEqual(Object.keys(names).sort(),slugs.sort());
 for(const slug of slugs){
   const page=read(slug+'/index.html');
   const href=page.match(/<a class="tool-feedback-link" href="([^"]+)"/)?.[1];
   assert.ok(href,slug);
   assert.equal(new URL(href,origin+'/'+slug+'/').href,origin+'/contact/?tool='+slug+'#feedback');
   assert.ok((page.match(/<link[^>]+rel="canonical"[^>]*>/g)||[]).some(tag=>tag.includes(origin+"/"+slug+"/")),slug);
 }
 assert.match(read('index.html'),/href="contact\/#feedback">의견 보내기</);
});
test('feedback keeps the existing email fallback, canonical, and never uses a GET or POST form',()=>{
 const c=read('contact/index.html');
 const form=c.match(/<form id="feedback-form"[\s\S]*?<\/form>/)[0];
 assert.match(form,/method="dialog" hidden/);
 assert.doesNotMatch(form,/\b(?:name|action)=/);
 assert.match(c,/class="contact-address" href="mailto:/);
 assert.match(c,/href="https:\/\/gyesanbang\.com\/contact\/" rel="canonical"/);
 assert.doesNotMatch(c,/adsbygoogle|googlesyndication/);
 assert.doesNotMatch(read('feedback.js'),/fetch\(|XMLHttpRequest|sendBeacon|localStorage|sessionStorage/);
});
