const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const origin='https://gyesanbang.com';
const read=(url)=>fs.readFileSync(new URL(url,origin).pathname.slice(1)+'index.html','utf8');
const hub='/money/';
const originalPosts=['2027-01/','pay-stub/','first-payday/','installment-cost/'].map(p=>hub+p);
const newPosts=['salary-4000-2027/','bonus-tax/','quit-december-january/','severance-one-year/','deposit-rent/','loan-repayment-methods/','savings-interest-half/','isa-tax/'].map(p=>hub+p);
const baselinePosts=[...originalPosts,...newPosts];
const section=p=>p.match(/<main[^>]*>([\s\S]*?)<\/main>/)?.[1];
const meta=(s,k,v)=>[...s.matchAll(/<meta\b[^>]*>/g)].find(m=>m[0].includes(k+'="'+v+'"'))?.[0].match(/content="([^"]+)"/)?.[1];
const structured=html=>[...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].flatMap(m=>{const d=JSON.parse(m[1]);return d['@graph']??[d]});

test('12 editorial pages are complete indexable HTML, use original article images and have synchronized publication and sitemap dates',()=>{
 const home=read('/'),listing=read(hub),map=fs.readFileSync('sitemap.xml','utf8');
 const posts=[...map.matchAll(/<loc>([^<]+)<\/loc>/g)].map(m=>new URL(m[1]).pathname).filter(p=>p.startsWith(hub)&&p!==hub);
 assert.ok(baselinePosts.every(p=>posts.includes(p)),'original 12 articles retained');
 assert.ok(home.includes('href="/money/"'),'all articles exposed from home without JS');
 assert.equal((section(listing).match(/<article class="card">/g)||[]).length,posts.length);
 const mapDates=new Map([...map.matchAll(/<url>\s*<loc>([^<]+)<\/loc>\s*<lastmod>([^<]+)<\/lastmod>\s*<\/url>/g)].map(m=>[m[1],m[2]]));
 const catCounts={pay:5,leave:2,loan:3,save:2};
 const inCategories=[];
 for(const [k,n] of Object.entries(catCounts)){
  const cat=read('/topics/'+k+'/');
  const html=section(cat);
  const cardUrls=[...html.matchAll(/<article class="card">\s*<a href="([^"]+)"/g)].map(m=>m[1]);
  assert.ok(cardUrls.length>=n,k);
  assert.ok(cardUrls.every(p=>posts.includes(p)),k);
  inCategories.push(...cardUrls);
  assert.deepEqual(structured(cat).map(x=>x['@type']).sort(),['BreadcrumbList','CollectionPage']);
 }
 assert.deepEqual([...inCategories].sort(),[...posts].sort(),'each article assigned exactly one category');
 for(const url of [hub,...posts]){
  const html=read(url),body=section(html);
  assert.ok(body,url);
  assert.match(html,new RegExp('<link\\b(?=[^>]*rel="canonical")(?=[^>]*href="'+origin+url+'")[^>]*>'),url);
  assert.ok(meta(html,'name','description'),url);
  assert.equal((html.match(/<h1\b/g)||[]).length,1,url);
  assert.doesNotMatch(html,/noindex|<meta\b[^>]*http-equiv="refresh"/,url);
  assert.ok(mapDates.has(origin+url),url);
  if(url!==hub){
   assert.ok(listing.includes('href="'+url+'"'),url);
   assert.match(body,/<div class="answer">[\s\S]*?<section class="src">/,url);
   if(baselinePosts.includes(url))assert.ok(body.includes('<table')||body.includes('data-calc="savings"'),url+' comparison');
   const art=structured(html).find(x=>x['@type']==='Article');
   assert.ok(art?.headline&&art?.datePublished&&art?.dateModified,url);
   assert.equal(art.mainEntityOfPage,origin+url,url);
   assert.equal(art.dateModified,mapDates.get(origin+url),url);
   assert.equal(art.datePublished,meta(html,'property','article:published_time'),url);
   assert.equal(art.dateModified,meta(html,'property','article:modified_time'),url);
   if(originalPosts.includes(url)){
    assert.equal(art.datePublished,'2026-12-12',url+' old publication preserved');
    assert.ok(body.includes('datetime="'+art.datePublished+'"')&&body.includes('datetime="'+art.dateModified+'"'),url);
   }else{
    assert.ok(art.datePublished<=art.dateModified,url+' publication before or at modification');
    assert.ok(body.includes(art.datePublished.replaceAll('-','.')+' 발행'),url);
    if(newPosts.includes(url)){
     assert.equal(art.datePublished,'2027-01-02',url+' release publication preserved');
     assert.match(body,/<section class="calc-in" data-calc=/,url);
    }
   }
   assert.equal(art.image,meta(html,'property','og:image'),url);
   const png=fs.readFileSync(new URL(art.image).pathname.slice(1));
   assert.equal(png.readUInt32BE(16),1200,url);assert.equal(png.readUInt32BE(20),630,url);
   assert.match(body,/<section class="more">[\s\S]*?href="\/money\//,url+' related content');
   assert.doesNotMatch(body,/<iframe\b/,url);
  }
  for(const a of body.matchAll(/<a\b[^>]*href="([^"]+)"/g)){
   const dest=new URL(a[1],origin+url);
   if(dest.origin!==origin)continue;
   const target=read(dest.href);assert.ok(target,dest.href);
   assert.doesNotMatch(target,/<meta\b[^>]*http-equiv="refresh"/,dest.href+' links directly to live destination');
   if(dest.hash)assert.ok(target.includes('id="'+dest.hash.slice(1)+'"'),dest.href);
  }
 }
 assert.match(read('/about/'),/id="editorial-basis"/);
});

test('original editorial examples use declared inputs and link calculators or inline cash calendar',()=>{
 const p=read(originalPosts[0]),slip=read(originalPosts[1]),gap=read(originalPosts[2]),inst=read(originalPosts[3]);
 const fmt=n=>new Intl.NumberFormat('ko-KR').format(n)+'원';
 for(const amount of [3e6,4e6,5e6]) for(const result of [amount*.0475,amount*.05,amount*.0025]) assert.ok(p.includes(fmt(Math.round(result))));
 assert.ok(p.includes(fmt(10700*209)));assert.ok(p.includes(fmt((10700-10320)*209)));
 for(const url of ['nps.or.kr','www.minimumwage.go.kr','www.mohw.go.kr','mohw.go.kr','href="/insurance/"'])assert.ok(p.includes(url),url);
 assert.ok(slip.includes(fmt(3200000-400000)));assert.ok(slip.includes(fmt(3120000-320000)));
 assert.ok(slip.includes('href="/wage-calculator/#wage-start"'));
 const low=250000-450000-320000-150000;
 assert.ok(gap.includes(fmt(-low)));assert.ok(gap.includes(fmt(low+2100000)));assert.match(gap,/<section id="first-payday-calculator" class="calc-in cash-inline">/);
 assert.match(gap,/id="cash-form" method="dialog"/);
 for(const n of [6,12]){
  const total=1.2e6/n*(n*(n+1)/2)*.01;assert.ok(inst.includes(fmt(total)));
  assert.ok(inst.includes(fmt(1200000+total)));
 }
 assert.ok(inst.includes('href="/card-installment/"'));
});
