const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const read = name => fs.readFileSync(path.join(__dirname, '../..', name), 'utf8');
const js = read('assets/legacy-calculators.js');
const result = vm.runInNewContext(js.slice(js.indexOf('function militaryServiceResult('),js.indexOf('function runGen('))+'\nmilitaryServiceResult');
const calc = (start, svc=18, now='2026-12-04T00:00:00Z') =>
  result({start:new Date(start+'T00:00:00'),svc},new Date(now));
test('military calendar handles shorter destination months and leap years', () => {
  assert.equal(calc('2025-08-31').big,'전역 예정일 2027. 2. 28.');
  assert.equal(calc('2026-08-31').big,'전역 예정일 2028. 2. 29.');
  assert.equal(calc('2026-08-29').big,'전역 예정일 2028. 2. 28.');
  assert.equal(calc('2025-03-10').big,'전역 예정일 2026. 9. 9.');
  assert.equal(calc('2025-06-30',20).big,'전역 예정일 2027. 2. 28.');
  assert.equal(calc('2025-05-31',121).big,'소집해제 예정일 2027. 2. 28.');
  assert.match(calc('').big,/입력/);
});
test('military progress uses the Korean calendar and stops at 100%', () => {
  assert.equal(calc('2026-12-04',18,'2026-12-03T14:59:59Z').rows[1][1],'0일');
  assert.equal(calc('2026-12-04',18,'2026-12-03T15:00:00Z').rows[1][1],'1일');
  const completed = calc('2025-03-10');
  assert.equal(completed.rows[0][1],completed.rows[1][1]);
  assert.equal(completed.rows[2][1],'0일');
  assert.equal(completed.rows[3][1],'100.0%');
});
test('merged pension calculator retains the calculation rule and legacy routes resolve safely; ads use the approved account', () => {
  const pension=read('severance-pay/index.html');
  assert.match(pension, /하루치 임금 30일분을 1년마다/);
  assert.match(pension, /id="retirement-pension-dc"/);
  assert.match(pension, /연간 임금총액의 1\/12/);
  assert.match(js, /계속근로기간 1년당 30일분 이상의 평균임금/);
  const {rules}=require('../../assets/merged-tools-v2.js');
  const dc=rules.dc({pay:36000000,yrs:5,r:0});
  assert.equal(dc.big,'예상 적립금 15,000,000원');
  assert.equal(dc.rows[0][1],'3,000,000원');
  for(const [route,target] of [['retirement-pension-dc','/severance-pay/#retirement-pension-dc'],['military-service','/calculators/']]){
    const page=read(route+'/index.html');
    assert.match(page,/content="noindex, follow"/);
    assert.ok(page.includes('content="0; url='+target+'"'));
    assert.ok(page.includes('href="'+target+'"'));
    assert.ok(!read('sitemap.xml').includes('https://gyesanbang.com/'+route+'/'));
    assert.doesNotMatch(page,/adsbygoogle\.js/);
  }
  assert.match(read('labor-contract/index.html'), /adsbygoogle\.js\?client=ca-pub-8632409507063180/);
  assert.match(read('index.html'), /adsbygoogle\.js/);
  assert.doesNotMatch(read('404.html'), /adsbygoogle\.js/);
  assert.match(read('ads.txt'), /^google\.com, pub-8632409507063180, DIRECT,/m);
});
