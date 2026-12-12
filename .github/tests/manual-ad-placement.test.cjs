const {test}=require('node:test');
const assert=require('node:assert/strict'),fs=require('node:fs');
const read=p=>fs.readFileSync(p,'utf8');
const publisher='ca-pub-8632409507063180',slotId='8338607598';
const eligiblePages=new Set([
  '/wage-calculator/','/weekly-holiday-pay/','/average-wage/','/loan-repayment/',
  '/severance-pay/','/first-paycheck-calendar/','/card-installment/','/insurance/','/usd-cash-rate/',
  '/money/2027-01/','/money/pay-stub/','/money/first-payday/','/money/installment-cost/'
]);
const adTerms=/pagead2\.googlesyndication\.com|adsbygoogle|data-ad-slot|manual-content-ad/;
const adPattern=/<div class="manual-content-ad" aria-label="광고" data-placement="([^"]+)">\s*<ins class="adsbygoogle" style="display:block" data-ad-client="([^"]+)" data-ad-slot="([^"]+)" data-ad-format="horizontal" data-full-width-responsive="false"><\/ins><script>\(window\.adsbygoogle = window\.adsbygoogle \|\| \[\]\)\.push\(\{\}\);<\/script><\/div>/g;

test('eligible content pages have exactly two separated responsive placements, never in the directory or other tools',()=>{
  const pages=[...read('sitemap.xml').matchAll(/<loc>([^<]+)<\/loc>/g)].map(m=>new URL(m[1]).pathname);
  assert.equal(new Set(pages).size,pages.length);
  assert.equal(pages.filter(p=>eligiblePages.has(p)).length,eligiblePages.size);
  for(const page of pages){
    const html=read(page.slice(1)+'index.html');
    const loader=html.match(/<script\b[^>]*pagead2\.googlesyndication\.com\/pagead\/js\/adsbygoogle\.js[^>]*><\/script>/g)??[];
    if(page==='/'){
      assert.equal(loader.length,1);
      assert.ok(loader[0].includes('?client='+publisher+'"'));
      assert.doesNotMatch(html.replace(loader[0],''),adTerms,page);
      continue;
    }
    if(!eligiblePages.has(page)){assert.doesNotMatch(html,adTerms,page);continue;}
    assert.equal(loader.length,1,page+' one loader');
    assert.ok(loader[0].includes('?client='+publisher+'"')&&loader[0].includes('crossorigin="anonymous"'),page);
    const found=[...html.matchAll(adPattern)];
    assert.equal(found.length,2,page+' placements');
    assert.equal((html.match(/data-ad-slot=/g)??[]).length,2,page+' slot count');
    assert.deepEqual(found.map(a=>a[1]),['in-content','after-content'],page);
    for(const x of found){
      assert.equal(x[2],publisher,page);assert.equal(x[3],slotId,page);
      assert.ok(x.index>html.indexOf('<main')&&x.index<html.indexOf('</main>'),page);
      const before=html.slice(0,x.index);
      for(const tag of ['form','details','template']){
        assert.ok(before.lastIndexOf('<'+tag)<=before.lastIndexOf('</'+tag+'>'),page+' outside '+tag);
      }
      if(page.startsWith('/money/')&&x[1]==='in-content')assert.ok(x.index>html.indexOf('<div class="mb-prose">'),page);
      else if(x[1]==='in-content')assert.ok(x.index>html.indexOf('<section class="panel ad-reading"'),page);
    }
    const middle=html.slice(found[0].index+found[0][0].length,found[1].index);
    assert.match(middle,/<h2\b[\s\S]*?<p\b/,page+' substantive content separates ads');
    assert.match(html.slice(found[1].index+found[1][0].length),/^\s*<\/main>/,page+' footer slot follows content');
    assert.match(html,/style\.css\?v=20261212-editorial-ads/,page);
  }
  for(const file of ['404.html','severance-pay-detail/index.html'])assert.doesNotMatch(read(file),adTerms,file);
  const css=read('style.css');
  assert.match(css,/\.manual-content-ad\{[^}]*width:100%;max-width:880px;[^}]*margin:0 auto;[^}]*padding:0 12px/);
  assert.match(css,/\.manual-content-ad:has\(\.adsbygoogle\[data-ad-status="filled"\]\)\{margin:64px auto\}/);
  assert.match(css,/\.manual-content-ad:has\(\.adsbygoogle\[data-ad-status="unfilled"\]\)\{display:none\}/);
  assert.match(css,/@media print\{\.manual-content-ad\{display:none\}\}/);
  assert.match(read('ads.txt'),/^google\.com, pub-8632409507063180, DIRECT, f08c47fec0942fa0\s*$/);
});
