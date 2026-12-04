(function () {
  'use strict';

  const maxWon = 1000000000000;
  const fields = [
    ['budget', '구매 예산', true],
    ['price', '상품 가격', true],
    ['shipping', '배송비', false],
    ['coupon', '쿠폰·즉시 할인', false],
    ['extras', '추가 비용', false]
  ];

  function amount(value, key, title, required) {
    const text = String(value ?? '').trim();
    if (!text && !required) return 0;
    if (!/^\d+$|^\d{1,3}(,\d{3})+$/.test(text))
      throw Object.assign(new RangeError(title + '을(를) 원 단위 숫자로 입력해 주세요.'), { field: key });
    const won = Number(text.replace(/,/g, ''));
    if (!Number.isSafeInteger(won) || won > maxWon)
      throw Object.assign(new RangeError(title + '은(는) 1조 원 이하로 입력해 주세요.'), { field: key });
    return won;
  }

  function calculatePurchaseBudget(values) {
    const { budget, price, shipping, coupon, extras } = Object.fromEntries(
      fields.map(([key, title, required]) => [key, amount(values[key], key, title, required)])
    );
    if (budget === 0) throw Object.assign(new RangeError('구매 예산은 1원 이상 입력해 주세요.'), { field: 'budget' });
    if (coupon > price) throw Object.assign(new RangeError('상품에만 적용하는 할인은 상품 가격보다 클 수 없어요.'), { field: 'coupon' });
    const discountedPrice = price - coupon;
    const addedCosts = shipping + extras;
    const total = discountedPrice + addedCosts;
    return { budget, price, shipping, coupon, extras, discountedPrice, addedCosts, total, difference: budget - total };
  }

  if (typeof module !== 'undefined' && module.exports) module.exports = { calculatePurchaseBudget };
  if (typeof document === 'undefined') return;
  const form = document.getElementById('gb-budget-form');
  if (!form) return;
  const error = document.getElementById('gb-budget-error');
  const summary = document.getElementById('gb-budget-summary');
  const detail = document.getElementById('gb-budget-detail');
  const region = document.getElementById('gb-budget-result');
  const headline = document.getElementById('gb-budget-total');
  const inputs = Object.fromEntries(fields.map(([key]) => [key, form.elements.namedItem(key)]));
  const won = new Intl.NumberFormat('ko-KR');
  const format = value => won.format(value) + '원';
  function clear() {
    error.textContent = '';
    summary.textContent = '';
    headline.textContent = '';
    detail.hidden = true;
    region.hidden = true;
    for (const field of Object.values(inputs)) field.removeAttribute('aria-invalid');
  }
  function show() {
    clear();
    let result;
    try {
      result = calculatePurchaseBudget(Object.fromEntries(
        Object.entries(inputs).map(([key, field]) => [key, field.value])
      ));
    } catch (e) {
      error.textContent = e.message;
      const field = inputs[e.field];
      if (field) {
        field.setAttribute('aria-invalid', 'true');
        field.focus();
      }
      return;
    }
    const entries = [
      ['할인 적용 상품가', result.discountedPrice],
      ['배송비', result.shipping],
      ['추가 비용', result.extras],
      ['총 결제 예상액', result.total],
      ['구매 예산', result.budget]
    ];
    const terms = detail.querySelector('.rows');
    terms.replaceChildren(...entries.flatMap(([label, value]) => {
      const dt = document.createElement('dt');
      const dd = document.createElement('dd');
      dt.textContent = label;
      dd.textContent = format(value);
      return [dt, dd];
    }));
    headline.textContent = '총 결제 예상액 ' + format(result.total);
    const diff = result.difference;
    summary.textContent = diff === 0 ? '예산을 딱 맞췄어요' :
      diff > 0 ? '예산 ' + format(diff) + ' 남아요' : '예산 ' + format(-diff) + ' 초과예요';
    detail.hidden = false;
    region.hidden = false;
  }
  form.addEventListener('submit', e => { e.preventDefault(); show(); });
  form.addEventListener('reset', clear);
  form.addEventListener('input', () => {
    if (summary.textContent || error.textContent) clear();
  });
  form.querySelector('button[type="submit"]').disabled = false;
})();
