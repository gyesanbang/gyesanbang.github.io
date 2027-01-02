'use strict';
const assert=require('node:assert/strict');
const {test}=require('node:test');
const fs=require('node:fs');
const {calculateCashCalendar:calc,dateStamp,guideExample}=require('../../assets/cash-inline-v2.js');
const start='2026-12-01',end='2026-12-24';
const base={opening:'700,000',start,end,salary:'2,000,000',order:'out-first',events:[
 {day:'2026-12-05',kind:'out',amount:'450000',label:'카드값'},
 {day:'2026-12-10',kind:'out',amount:'600000',label:'월세'},
 {day:'2026-12-17',kind:'maybe',amount:'500000',label:'이전 회사 정산 예정'}
]};
test('late salary can leave a positive closing amount while a bill fails weeks earlier',()=>{
 const r=calc(base);
 assert.equal(r.days,24);
 assert.equal(r.confirmed.firstShort,'2026-12-10');
 assert.equal(r.confirmed.floor,-350000);
 assert.equal(r.confirmed.needed,350000);
 assert.equal(r.confirmed.endBalance,1650000);
 assert.equal(r.withExpected.endBalance,2150000);
 assert.equal(r.withExpected.firstShort,r.confirmed.firstShort);
 assert.equal(r.withExpected.needed,r.confirmed.needed);
});
test('inflow ordering matters even if the day closes positive',()=>{
 const x={opening:200000,start,end,salary:800000,events:[{day:end,kind:'out',amount:500000}]};
 assert.equal(calc({...x,order:'out-first'}).confirmed.needed,300000);
 assert.equal(calc({...x,order:'in-first'}).confirmed.needed,0);
 assert.equal(calc({...x,order:'out-first'}).confirmed.endBalance,500000);
});
test('first short, deepest shortage, and avoided shortage are distinct',()=>{
 const actual=calc({...base,salary:0,opening:100,events:[
  {day:start,kind:'out',amount:200},
  {day:'2026-12-09',kind:'out',amount:300},
  {day:start,kind:'maybe',amount:600},
 ],order:'in-first'});
 assert.equal(actual.confirmed.firstShort,start);
 assert.equal(actual.confirmed.floorDay,'2026-12-09');
 assert.equal(actual.confirmed.needed,400);
 assert.equal(actual.withExpected.firstShort,'');
});
test('handles leap day, empty schedule, invalid date ranges and non-integer amounts',()=>{
 assert.equal(calc({start:'2028-02-29',end:'2028-02-29',opening:0,salary:0,order:'out-first',events:[]}).confirmed.needed,0);
 assert.ok(Number.isNaN(dateStamp('2026-02-29')));
 assert.throws(()=>calc({...base,end:'2028-03-01'}),/1년/);
 assert.throws(()=>calc({...base,opening:'50,00'}),/정수/);
 assert.throws(()=>calc({...base,events:[{day:'2026-11-30',kind:'out',amount:8}]}),/사이/);
 assert.throws(()=>calc({...base,events:[{day:start,kind:'unexpected',amount:8}]}),/종류/);
});
test('inline calculator is canonical, self-contained and calculation has no storage/network; old route redirects',()=>{
 const html=fs.readFileSync('money/first-payday/index.html','utf8');
 const js=fs.readFileSync('assets/cash-inline-v2.js','utf8');
 const legacy=fs.readFileSync('first-paycheck-calendar/index.html','utf8');
 assert.match(html,/rel="canonical" href="https:\/\/gyesanbang\.com\/money\/first-payday\//);
 assert.match(html,/<form id="cash-form" method="dialog"/);
 assert.equal((html.match(/<h1\b/g)||[]).length,1);
 assert.doesNotMatch(html,/noindex|\baction=/);
 assert.match(html,/id="first-payday-calculator"/);
 assert.match(html,/src="\/assets\/cash-inline-v2\.js"/);
 assert.doesNotMatch(js,/\b(?:fetch|localStorage|sessionStorage|XMLHttpRequest|sendBeacon)\b/);
 assert.match(legacy,/content="noindex, follow"/);
 assert.match(legacy,/content="0; url=\/money\/first-payday\/#first-payday-calculator"/);
 const sitemap=fs.readFileSync('sitemap.xml','utf8');
 assert.match(sitemap,/money\/first-payday\//);
 assert.doesNotMatch(sitemap,/first-paycheck-calendar/);
});

test('the guide loads only a named example with a first short date and the quoted shortage',()=>{
 assert.equal(guideExample('personal-opening-900000'),null);
 const g=guideExample('jan-2027'),r=calc(g);
 assert.equal(r.confirmed.firstShort,'2027-01-05');
 assert.equal(r.confirmed.floorDay,'2027-01-20');
 assert.equal(r.confirmed.needed,670000);
 assert.equal(r.confirmed.endBalance,1430000);
 assert.equal(guideExample('jan-2027').events.length,3);
 const page=fs.readFileSync('money/first-payday/index.html','utf8');
 assert.match(page,/id="cash-example"/);
 assert.match(page,/추가로 필요한 시작 잔액 670,000원/);
 assert.match(fs.readFileSync('assets/cash-inline-v2.js','utf8'),/loadGuideExample\(guideExample\('jan-2027'\)\)/);
});
