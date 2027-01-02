'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const dir = path.resolve(__dirname, '../../usd-cash-rate');
const { calculateYen } = require(path.join(dir, 'yen.js'));

test('JPY uses 100-unit quote for both directions and floors affordable yen', () => {
  assert.equal(calculateYen('buy', 85000, 850), 10000);
  assert.equal(calculateYen('buy', 100000, 850), 11764);
  assert.equal(calculateYen('sell', 10000, 815.23), 81523);
  assert.equal(calculateYen('sell', 1, 850), 9);
});

test('decimal quotes respect exact equality and do not manufacture a yen', () => {
  assert.equal(calculateYen('buy', 83250, 832.50), 10000);
  assert.equal(calculateYen('buy', 83249, 832.50), 9999);
  assert.equal(calculateYen('buy', 81260, 812.60), 10000);
  assert.equal(calculateYen('sell', 10000, 810.08), 81008);
});

test('invalid quote, amount, direction, and pasted non-numbers are rejected', () => {
  for (const rate of [0, -1, Infinity, NaN, 850.199, 100001, '850']) assert.equal(calculateYen('buy', 10000, rate), null);
  for (const amount of [0, -1, Infinity, NaN, 1.5, 10000000001, '10000']) assert.equal(calculateYen('sell', amount, 850), null);
  assert.equal(calculateYen('middle', 10000, 850), null);
});

test('retired exchange route is safe, unindexed, ad-free and redirects to the live calculator catalog', () => {
  const html = fs.readFileSync(path.join(dir, 'index.html'), 'utf8');
  assert.match(html, /content="0; url=\/calculators\/"/);
  assert.match(html, /rel="canonical" href="https:\/\/gyesanbang\.com\/calculators\/"/);
  assert.match(html, /href="\/calculators\/"/);
  assert.match(html, /name="robots" content="noindex, follow"/);
  assert.doesNotMatch(html, /<script\b|adsbygoogle|id="yen"/i);
  const read = p => fs.readFileSync(path.join(dir, '..', p), 'utf8');
  assert.doesNotMatch(read('calculators/index.html'), /href="\/usd-cash-rate\//);
  assert.doesNotMatch(read('sitemap.xml'), /https:\/\/gyesanbang\.com\/usd-cash-rate\//);
  assert.match(read('calculators/index.html'), /<h1>계산기 전체 19개<\/h1>/);
});

test('Retained legacy JPY controller handles both directions, separate quotes and deep links for rollback', () => {
  const vm = require('node:vm');
  function element(value = '') {
    return {
      value, dataset: {}, hidden: false, textContent: '', listeners: {}, attrs: {},
      get valueAsNumber() { return this.value === '' ? NaN : Number(this.value); },
      addEventListener(event, handle) { this.listeners[event] = handle; },
      setAttribute(key, value) { this.attrs[key] = value; },
      replaceChildren(...children) { this.children = children; },
      fire(event) { this.listeners[event](); }
    };
  }
  const ids = ['fx-usd-panel', 'yen', 'yen-direction', 'yen-amount', 'yen-quote', 'yen-rate',
    'yen-rate-label', 'yen-amount-label', 'yen-result', 'yen-rate-hint'];
  const controls = Object.fromEntries(ids.map(id => [id, element()]));
  const [usd, jpy] = [element(), element()];
  usd.dataset.fxCurrency = 'usd';
  jpy.dataset.fxCurrency = 'jpy';
  const win = element();
  win.location = new URL('https://gyesanbang.com/usd-cash-rate/#yen');
  win.history = { replaceState(_a, _b, url) { win.location = url; } };
  const doc = {
    getElementById: id => controls[id],
    querySelectorAll: () => [usd, jpy],
    createElement: () => element()
  };
  const direction = controls['yen-direction'], amount = controls['yen-amount'];
  const type = controls['yen-quote'], rate = controls['yen-rate'], result = controls['yen-result'];
  direction.value = 'buy';
  type.value = 'cash';
  vm.runInNewContext(fs.readFileSync(path.join(dir, 'yen.js'), 'utf8'), { document: doc, window: win, URL });
  assert.equal(controls['fx-usd-panel'].hidden, true);
  assert.equal(controls.yen.hidden, false);
  amount.value = '85000';
  rate.value = '850';
  rate.fire('input');
  assert.match(result.children[0].textContent, /10,000엔/);
  direction.value = 'sell';
  direction.fire('change');
  assert.equal(rate.value, '');
  assert.equal(amount.value, '');
  assert.match(controls['yen-rate-label'].textContent, /현찰 파실 때/);
  amount.value = '10000';
  rate.value = '815.23';
  rate.fire('input');
  assert.match(result.children[0].textContent, /81,523원/);
  type.value = 'base';
  type.fire('change');
  assert.equal(rate.value, '');
  rate.value = '835';
  rate.fire('input');
  assert.match(result.children[0].textContent, /기준 환산액 83,500원/);
  type.value = 'cash';
  type.fire('change');
  assert.equal(rate.value, '815.23');
  direction.value = 'buy';
  direction.fire('change');
  assert.equal(rate.value, '850');
  assert.equal(amount.value, '85000');
  usd.fire('click');
  assert.equal(win.location.hash, '');
  assert.equal(controls.yen.hidden, true);
  assert.equal(usd.attrs['aria-pressed'], 'true');
  jpy.fire('click');
  assert.equal(win.location.hash, '#yen');
  assert.equal(jpy.attrs['aria-pressed'], 'true');
});
