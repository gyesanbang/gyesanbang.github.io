const test = require('node:test');
const assert = require('node:assert/strict');
const {calculateParentalLeave: calc} = require('../../parental-leave-pay/calculator.js');
test('verified 2026 cap bands and six-/twelve-month examples', () => {
  assert.equal(calc({wage: '3,000,000', used: 0, months: 6}).total, 13500000);
  const {rows,total} = calc({wage: 3000000, used: 0, months: 12});
  assert.equal(total, 23100000);
  assert.deepEqual(rows.map(r => r.amount), [2500000,2500000,2500000,2000000,2000000,2000000,1600000,1600000,1600000,1600000,1600000,1600000]);
});
test('split leave uses cumulative usage; no new cap band at restart', () => {
  const {rows,total} = calc({wage: 3000000, used: '3', months: '4'});
  assert.deepEqual(rows.map(r => r.month), [4,5,6,7]);
  assert.equal(total, 7600000);
});
test('80% and the same 70만원 floor across all bands', () => {
  assert.equal(calc({wage: 1500001, used: 6, months: 1}).total, 1200000);
  assert.equal(calc({wage: 500000, used: 0, months: 12}).total, 8400000);
});
test('rejects missing, malformed and beyond-scope amounts or duration', () => {
  for (const wage of ['', null, 0, '1,3', '1e6', '백만원', '<img>', '3.2', 1e10]) assert.throws(() => calc({wage, used: 0, months: 1}));
  for (const [used,months] of [[-1,1],[0,0],[0,1.5],[12,1],[7,6],[0,13]]) assert.throws(() => calc({wage: 1000000,used,months}));
});
test('form protects out-of-scope entry, renders cumulative rows, and clears stale results on edit', () => {
  const vm = require('node:vm'), fs = require('node:fs'), path = require('node:path');
  const node = () => ({children: [], hidden: false, events: {}, addEventListener(type, fn){this.events[type] = fn;}, focus(){this.focused = true;}, append(...items){this.children.push(...items);}, replaceChildren(){this.children = [];}});
  const id = {};
  for(const key of ['form','result','total','rows','error','scope','wage','used','months','calc']) id['parental-'+key] = node();
  id['parental-calc'].disabled = true;
  id['parental-result'].hidden = true;
  id['parental-wage'].value = '3,000,000';
  id['parental-used'].value = '3';
  id['parental-months'].value = '4';
  const document = {getElementById: key=>id[key], createDocumentFragment: node, createElement: node};
  vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../../parental-leave-pay/calculator.js'),'utf8'),{document});
  assert.equal(id['parental-calc'].disabled,false);
  let prevented = false;
  const submit=()=>id['parental-form'].events.submit({preventDefault(){prevented = true;}});
  submit();
  assert.equal(prevented,true);
  assert.equal(id['parental-result'].hidden,true);
  assert.match(id['parental-error'].textContent,/조건/);
  id['parental-scope'].checked = true;
  submit();
  assert.equal(id['parental-result'].hidden,false);
  assert.match(id['parental-total'].textContent,/7,600,000원/);
  const rows=id['parental-rows'].children[0].children;
  assert.equal(rows[0].children[0].textContent,'4개월째');
  assert.equal(rows[3].children[1].textContent,'80% · 상한 적용');
  id['parental-form'].events.input();
  assert.equal(id['parental-result'].hidden,true);
  assert.equal(id['parental-rows'].children.length,0);
});
