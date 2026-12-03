const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const read = name => fs.readFileSync(path.join(__dirname, '../..', name), 'utf8');
const js = read('app.js');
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
test('DB minimum appears before and after rendering; contract has no ad loader', () => {
  assert.match(read('retirement-pension-dc/index.html'), /계속근로기간 1년당 30일분 이상의 평균임금/);
  assert.match(js, /계속근로기간 1년당 30일분 이상의 평균임금/);
  assert.match(read('military-service/index.html'), /2025-08-31 입영, 18개월 → 전역 예정일 2027-02-28/);
  assert.doesNotMatch(read('labor-contract/index.html'), /adsbygoogle\.js/);
  assert.match(read('index.html'), /adsbygoogle\.js/);
  assert.match(read('ads.txt'), /^google\.com, pub-\d+, DIRECT,/m);
});
