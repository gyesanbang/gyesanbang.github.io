(function () {
  "use strict";
  // Planning estimate using monthly periods. Actual issuers may prorate by days.
  function estimateCardInstallment(amount, months, annualRate) {
    if (!Number.isSafeInteger(amount) || amount < 1 || amount > 1000000000) throw new RangeError('결제 금액은 1원 이상 10억 원 이하의 정수로 입력해 주세요.');
    if (!Number.isInteger(months) || months < 2 || months > 36 || amount < months) throw new RangeError('할부 기간은 2~36개월이며, 결제 금액(원)보다 클 수 없어요.');
    if (!Number.isFinite(annualRate) || annualRate < 0 || annualRate > 100) throw new RangeError('연 수수료율은 0~100% 범위로 입력해 주세요.');
    const rows = [], base = Math.floor(amount / months), remainder = amount % months;
    let balance = amount, fees = 0;
    for (let period = 1; period <= months; period++) {
      const principal = base + (period <= remainder ? 1 : 0);
      const fee = Math.round(balance * annualRate / 1200);
      rows.push({period, principal, fee, payment: principal + fee});
      fees += fee;
      balance -= principal;
    }
    return {rows, fees, total: amount + fees, first: rows[0].payment, average: Math.round((amount + fees) / months)};
  }
  if (typeof module !== 'undefined' && module.exports) module.exports = {estimateCardInstallment};
  if (typeof document === 'undefined') return;
  const form = document.querySelector('#installment-form');
  if (!form) return;
  const out = document.querySelector('#installment-result'), error = document.querySelector('#installment-error');
  const won = new Intl.NumberFormat('ko-KR');
  const amount = form.elements.namedItem('amount'), months = form.elements.namedItem('months'), rate = form.elements.namedItem('rate');
  const mode = form.elements.namedItem('mode');
  const showMoney = n => won.format(n) + '원';
  function clear() {
    out.hidden = true;
    error.textContent = '';
  }
  function syncMode() {
    rate.disabled = mode.value === 'free';
    rate.required = !rate.disabled;
  }
  mode.addEventListener('change', syncMode);
  form.addEventListener('input', clear);
  form.addEventListener('reset', () => { clear(); queueMicrotask(syncMode); });
  form.addEventListener('submit', event => {
    event.preventDefault();
    clear();
    if (!form.reportValidity()) return;
    try {
      const r = estimateCardInstallment(amount.valueAsNumber, months.valueAsNumber, mode.value === 'free' ? 0 : rate.valueAsNumber);
      for (const key of ['first','average','fees','total']) out.querySelector('[data-result="' + key + '"]').textContent = showMoney(r[key]);
      const rows = r.rows.map(p => {
        const tr = document.createElement('tr');
        for (const [i,value] of [p.period + '회',showMoney(p.principal),showMoney(p.fee),showMoney(p.payment)].entries()) {
          const c = document.createElement(i ? 'td' : 'th');
          if (!i) c.scope = 'row';
          c.textContent = value;
          tr.append(c);
        }
        return tr;
      });
      out.querySelector('tbody').replaceChildren(...rows);
      out.hidden = false;
    } catch (e) { error.textContent = e.message; }
  });
  syncMode();
})();
