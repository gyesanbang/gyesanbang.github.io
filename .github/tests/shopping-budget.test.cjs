'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { calculatePurchaseBudget: calculate } = require('../../shopping-budget/calculator.js');

test('subtracts coupon and adds shipping and installation separately', () => {
  assert.deepEqual(calculate({ budget: '500,000', price: '460,000', shipping: 3000, coupon: 20000, extras: 10000 }), {
    budget: 500000, price: 460000, shipping: 3000, coupon: 20000, extras: 10000,
    discountedPrice: 440000, addedCosts: 13000, total: 453000, difference: 47000
  });
});

test('handles blank optional costs, exactly on budget, over budget, and full price coupon', () => {
  assert.equal(calculate({ budget: 10, price: 20, coupon: '', extras: '' }).difference, -10);
  assert.equal(calculate({ budget: 10, price: 10 }).difference, 0);
  assert.equal(calculate({ budget: 10, price: 10, coupon: 10, shipping: 2 }).total, 2);
});

test('rejects invalid values and identifies the field', () => {
  const invalid = [
    ['budget', ''], ['budget', '0'], ['price', -1], ['price', '1e5'], ['shipping', '1.1'],
    ['extras', '1,00'], ['coupon', 21], ['price', '9007199254740997']
  ];
  for (const [field, value] of invalid)
    assert.throws(() => calculate({ budget: 10, price: 20, [field]: value }), { name: 'RangeError', field });
});
