const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const origin='https://gyesanbang.com';
const read=(url)=>fs.readFileSync(new URL(url,origin).pathname.slice(1)+'index.html','utf8');
const hub='/money/';
const posts=['2027-01/','pay-stub/','first-payday/','installment-cost/'].map(p=>hub+p);
const section=p=>p.match(/<main[^>]*>([\s\S]*?)<\/main>/)?.[1];

test('editorial pages are complete indexable HTML and connected to the public home without JavaScript',()=>{
 const home=read('/'),listing=read(hub),map=fs.readFileSync('sitemap.xml','utf8');
 for(const url of [hub,...posts]){
  const html=read(url),body=section(html);
  assert.ok(html.includes('rel="canonical" href="'+origin+url+'"'),url);
  assert.match(html,/<meta name="description" content="[^"]+">/,url);
  assert.equal((html.match(/<h1\b/g)||[]).length,1,url);
  assert.doesNotMatch(html,/noindex|<meta\b[^>]*http-equiv="refresh"/,url);
  assert.ok(map.includes('<loc>'+origin+url+'</loc>'),url);
  assert.match(home,new RegExp('href="(?:/)?'+url.slice(1)+'"'),url);
  if(url!==hub){
   assert.ok(listing.includes('href="'+url+'"'),url);
   assert.match(body,/<article[\s\S]*<div class="mb-prose">[\s\S]*<table>[\s\S]*<\/article>/,url);
   assert.match(body,/href="\/about\/#editorial-basis"/,url);
   assert.match(body,/datetime="2026-12-12"/,url);
   assert.match(html,/"@type":"Article"/,url);
  }
  for(const a of body.matchAll(/<a\b[^>]*href="([^"]+)"/g)){
   const dest=new URL(a[1],origin+url);
   if(dest.origin!==origin)continue;
   const html=read(dest.href);assert.ok(html,dest.href);
   if(dest.hash)assert.ok(html.includes('id="'+dest.hash.slice(1)+'"'),dest.href);
  }
 }
 assert.match(read('/about/'),/id="editorial-basis"/);
});

test('editorial examples use declared inputs, show the actual comparison and link the applicable calculator',()=>{
 const p=read(posts[0]),slip=read(posts[1]),gap=read(posts[2]),inst=read(posts[3]);
 const fmt=n=>new Intl.NumberFormat('ko-KR').format(n)+'원';
 for(const amount of [3e6,4e6,5e6]) for(const result of [amount*.0475,amount*.05,amount*.0025]) assert.ok(p.includes(fmt(Math.round(result))));
 assert.ok(p.includes(fmt(10700*209)));assert.ok(p.includes(fmt((10700-10320)*209)));
 for(const url of ['nps.or.kr','www.minimumwage.go.kr','www.mohw.go.kr','mohw.go.kr','href="/insurance/"'])assert.ok(p.includes(url),url);
 assert.ok(slip.includes(fmt(3200000-400000)));assert.ok(slip.includes(fmt(3120000-320000)));
 assert.ok(slip.includes('href="/wage-calculator/#wage-start"'));
 const low=250000-450000-320000-150000;
 assert.ok(gap.includes(fmt(-low)));assert.ok(gap.includes(fmt(low+2100000)));assert.ok(gap.includes('href="/first-paycheck-calendar/"'));
 for(const n of [6,12]){
  const total=1.2e6/n*(n*(n+1)/2)*.01;assert.ok(inst.includes(fmt(total)));
  assert.ok(inst.includes(fmt(1200000+total)));
 }
 assert.ok(inst.includes('href="/card-installment/"'));
});
