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
  function compareInstallmentTerm(amount, months, annualRate, extra) {
    if (!Number.isInteger(extra) || extra < 1 || months + extra > Math.min(36, amount)) return null;
    return {from: estimateCardInstallment(amount, months, annualRate),
      to: estimateCardInstallment(amount, months + extra, annualRate)};
  }
  if (typeof module !== 'undefined' && module.exports) module.exports = {estimateCardInstallment, compareInstallmentTerm};
  if (typeof document === 'undefined') return;
  const form = document.querySelector('#installment-form');
  if (!form) return;
  const out = document.querySelector('#installment-result'), error = document.querySelector('#installment-error');
  const won = new Intl.NumberFormat('ko-KR');
  const amount = form.elements.namedItem('amount'), months = form.elements.namedItem('months'), rate = form.elements.namedItem('rate');
  const mode = form.elements.namedItem('mode');
  const showMoney = n => won.format(n) + '원';
  const extension = document.querySelector('#installment-extra'), termResult = document.querySelector('#installment-term-result');
  function showTermComparison() {
    if (!extension || !termResult) return;
    const n = months.valueAsNumber, add = +extension.value;
    const comparison = compareInstallmentTerm(Number(amount.value.replaceAll(',','')), n, mode.value === 'free' ? 0 : rate.valueAsNumber, add);
    termResult.replaceChildren();
    const heading = document.createElement('p');
    termResult.append(heading);
    if (!comparison) {
      const maxExtra = Math.min(36, Number(amount.value.replaceAll(',',''))) - n;
      heading.textContent = maxExtra > 0 ? '최대 ' + maxExtra + '개월까지 더 비교할 수 있어요. 더 짧은 기간을 골라 주세요.' : '현재 조건에서는 더 긴 기간을 비교할 수 없어요.';
      return;
    }
    heading.textContent = n + '개월 → ' + (n + add) + '개월';
    const rows = document.createElement('dl');
    rows.className = 'rows';
    const {from, to} = comparison;
    function row(label, value) {
      const dt = document.createElement('dt'), dd = document.createElement('dd');
      dt.textContent = label; dd.textContent = value; rows.append(dt, dd);
    }
    for (const [name, key] of [['첫 달 납부액','first'],['평균 월 납부액','average'],['총 수수료','fees']]) {
      const delta = to[key] - from[key];
      row(name, showMoney(from[key]) + ' → ' + showMoney(to[key]));
      row(name + ' 변화', delta ? showMoney(Math.abs(delta)) + (delta > 0 ? ' 증가' : ' 감소') : '변화 없음');
    }
    termResult.append(rows);
  }
  if (extension) extension.addEventListener('change', () => { if (!out.hidden) showTermComparison(); });
  function clear() {
    out.hidden = true;
    error.textContent = '';
  }
  function syncMode() {
    rate.disabled = mode.value === 'free';
    rate.required = !rate.disabled;
  }
  mode.addEventListener('change', syncMode);
  form.addEventListener('input', () => {syncMode();calculate()});
  form.addEventListener('reset', () => { clear(); if (extension) extension.value = '3'; setTimeout(()=>{syncMode();calculate()},0); });
  function calculate(){
    clear();
    if (!form.checkValidity()){error.textContent='결제 금액·개월 수·수수료율을 확인해 주세요.';return;}
    try {
      const r = estimateCardInstallment(Number(amount.value.replaceAll(',','')), months.valueAsNumber, mode.value === 'free' ? 0 : rate.valueAsNumber);
      for (const key of ['first','average','fees','total']) out.querySelector('[data-result="' + key + '"]').textContent = showMoney(r[key]);
      document.getElementById('installment-receipt-context').textContent = months.valueAsNumber + '개월 · ' + (mode.value === 'free' ? '무이자' : '연 수수료율 ' + rate.valueAsNumber + '%');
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
      showTermComparison();
      out.hidden = false;
    } catch (e) { error.textContent = e.message; }
  }
  form.addEventListener('submit',event=>{event.preventDefault();calculate()});
  syncMode();calculate();
})();
