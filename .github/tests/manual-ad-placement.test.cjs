const {test}=require('node:test');
const assert=require('node:assert/strict'),fs=require('node:fs');
const read=p=>fs.readFileSync(p,'utf8');
const publisher='ca-pub-8632409507063180';
const slotId='8338607598';
const excluded=new Set([
  '/about/','/privacy/','/terms/','/contact/','/updates/',
  '/scan-converter/','/image-converter/','/pdf-converter/','/labor-contract/'
]);
const adTerms=/pagead2\.googlesyndication\.com|adsbygoogle|data-ad-slot|manual-content-ad/;
const oneManualAd=/<div class="manual-content-ad" aria-label="광고"><ins class="adsbygoogle" style="display:block" data-ad-client="([^"]+)" data-ad-slot="([^"]+)" data-ad-format="auto" data-full-width-responsive="true"><\/ins><script>\(window\.adsbygoogle = window\.adsbygoogle \|\| \[\]\)\.push\(\{\}\);<\/script><\/div>/;

test('one responsive ad after the content and controls on every eligible page, none in protected or utility pages',()=>{
  const pages=[...read('sitemap.xml').matchAll(/<loc>([^<]+)<\/loc>/g)].map(m=>new URL(m[1]).pathname);
  assert.equal(new Set(pages).size,pages.length);
  assert.equal(pages.filter(p=>excluded.has(p)).length,excluded.size);
  let eligible=0;
  for(const page of pages){
    const html=read(page.slice(1)+'index.html');
    if(excluded.has(page)){assert.doesNotMatch(html,adTerms,page);continue;}
    eligible++;
    const loaders=html.match(/<script\b[^>]*pagead2\.googlesyndication\.com\/pagead\/js\/adsbygoogle\.js[^>]*>/g)??[];
    assert.equal(loaders.length,1,page+' loader count');
    assert.ok(loaders[0].includes('?client='+publisher+'"')&&loaders[0].includes('crossorigin="anonymous"'),page+' publisher/loader');
    assert.equal((html.match(/data-ad-slot=/g)??[]).length,1,page+' slot count');
    assert.equal((html.match(/class="manual-content-ad"/g)??[]).length,1,page+' placement count');
    assert.equal((html.match(/\.push\(\{\}\)/g)??[]).length,1,page+' initialization count');
    const ad=html.match(oneManualAd);
    assert.ok(ad,page+' responsive format and initialization');
    assert.equal(ad[1],publisher,page+' publisher');
    assert.equal(ad[2],slotId,page+' placement ID');
    assert.ok(ad.index>html.lastIndexOf('<h2')&&ad.index>html.indexOf('<main'),page+' below explanatory content');
    assert.match(html.slice(ad.index+ad[0].length),/^\s*<\/main>/,page+' last element in main');
    assert.doesNotMatch(html.slice(ad.index,html.indexOf('</main>')),/<(?:button|form|input|select|textarea|a)\b/,page+' no adjacent controls');
    const before=html.slice(0,ad.index);
    assert.ok(before.lastIndexOf('<form')<=before.lastIndexOf('</form>'),page+' outside the form');
    assert.ok(before.lastIndexOf('<details')<=before.lastIndexOf('</details>'),page+' outside expandable content');
    assert.match(html,/style\.css\?v=20261209-manual-ad/,page+' responsive stylesheet version');
  }
  assert.equal(eligible,28);
  for(const file of ['404.html','severance-pay-detail/index.html'])assert.doesNotMatch(read(file),adTerms,file);
  const css=read('style.css');
  assert.match(css,/\.manual-content-ad\{[^}]*width:100%;max-width:880px;[^}]*margin:64px auto;[^}]*padding:0 12px/);
  assert.match(css,/\.manual-content-ad:has\(\.adsbygoogle\[data-ad-status="unfilled"\]\)\{display:none\}/);
  assert.match(css,/@media print\{\.manual-content-ad\{display:none\}\}/);
  assert.match(read('ads.txt'),/^google\.com, pub-8632409507063180, DIRECT, f08c47fec0942fa0\s*$/);
});
