const {test}=require('node:test');
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const read=p=>fs.readFileSync(p,'utf8');
const publisher='ca-pub-8632409507063180';
const adTerms=/pagead2\.googlesyndication\.com|adsbygoogle|data-ad-(?:slot|client|format)|manual-content-ad/i;
const loaderPattern=/<script\b[^>]*\bsrc="https:\/\/pagead2\.googlesyndication\.com\/pagead\/js\/adsbygoogle\.js\?client=([^"]+)"[^>]*><\/script>/g;
const sitemapPages=()=>[...read('sitemap.xml').matchAll(/<loc>([^<]+)<\/loc>/g)].map(m=>new URL(m[1]).pathname);
const htmlFile=route=>route.slice(1)+'index.html';

test('approved redesign retains exactly one verified AdSense loader in every canonical head and no manual body ad placements',()=>{
  const pages=sitemapPages();
  assert.equal(new Set(pages).size,pages.length);
  assert.ok(pages.length>=43);
  for(const page of pages){
    const html=read(htmlFile(page));
    const head=html.match(/<head\b[^>]*>([\s\S]*?)<\/head>/)?.[1];
    const body=html.match(/<body\b[^>]*>([\s\S]*?)<\/body>/)?.[1];
    assert.ok(head&&body,page);
    const loaders=[...head.matchAll(loaderPattern)];
    assert.equal(loaders.length,1,page+' one loader in head');
    assert.equal(loaders[0][1],publisher,page+' correct publisher');
    assert.ok(/\basync(?:\s|=)/.test(loaders[0][0]),page+' async');
    assert.match(loaders[0][0],/crossorigin="anonymous"/,page);
    assert.doesNotMatch(head.replace(loaders[0][0],''),adTerms,page+' no extra ad configuration');
    assert.doesNotMatch(body,adTerms,page+' no manual slots or advert scripts in the body');
    // Naver site ownership is verified at the root. Existing standalone calculators
    // did not contain this optional duplicate tag. Any present copy must be correct.
    if(!['/parental-leave-pay/','/card-installment/'].includes(page)||head.includes('naver-site-verification')){
      assert.match(head,/<meta\b(?=[^>]*\bname="naver-site-verification")(?=[^>]*\bcontent="699ae0505685a6e1a80ab68978deb61d7084eded")[^>]*>/,page);
    }
  }
});
test('error and legacy redirect documents have no AdSense code and ads.txt keeps only the authorized publisher',()=>{
  const canonical=new Set(sitemapPages().map(htmlFile));
  // Root-level documents outside the sitemap are intentional migration redirects.
  for(const ent of fs.readdirSync('.',{withFileTypes:true})){
    if(!ent.isDirectory()||ent.name.startsWith('.'))continue;
    const p=path.join(ent.name,'index.html');
    if(!fs.existsSync(p)||canonical.has(p))continue;
    const html=read(p);
    assert.match(html,/<meta\b[^>]*http-equiv="refresh"/,p);
    assert.doesNotMatch(html,adTerms,p);
  }
  assert.doesNotMatch(read('404.html'),adTerms);
  assert.match(read('ads.txt'),/^google\.com, pub-8632409507063180, DIRECT, f08c47fec0942fa0\s*$/);
});
