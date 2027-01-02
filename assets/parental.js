(function () {
  'use strict';
  // 시행령 제95조 (제37052호, 2027-01-01 시행): 2026과 일반급여 요율·상하한 동일 확인.
  // rates.js에 2027 데이터가 추가되면 새 값을 우선하고, 확인한 2026과 동일한 기준 사용.
  const config=window.GSB_RATES[2027].parental || window.GSB_RATES[2026].parental;const floor=config.floor;
  const won = new Intl.NumberFormat('ko-KR');
  function integer(raw) {
    if (typeof raw !== 'number' && typeof raw !== 'string') return NaN;
    const s = String(raw).trim();
    if (!/^(?:\d+|\d{1,3}(?:,\d{3})+)$/.test(s)) return NaN;
    const n = Number(s.replaceAll(',', ''));
    return Number.isSafeInteger(n) ? n : NaN;
  }
  function calculateParentalLeave({wage, used, months} = {}) {
    const salary = integer(wage), prior = integer(used), requested = integer(months);
    if (!(salary >= 1 && salary <= 1000000000)) throw Error('월 통상임금은 1원 이상, 10억 원 이하의 정수로 입력해 주세요.');
    if (!(prior >= 0 && prior < 12 && requested >= 1 && requested <= 12)) throw Error('이미 사용한 달은 0~11개월, 이번 휴직은 1~12개월로 입력해 주세요.');
    if (prior + requested > 12) throw Error('이미 사용한 달과 이번 달의 합계가 12개월을 넘어요. 휴직 연장은 고용24에서 별도로 확인해 주세요.');
    const rows = Array.from({length: requested}, (_, index) => {
      const month = prior + index + 1;
      const cap = config.caps[month<=3?0:month<=6?1:2];
      const percentage=config.percent[month<=3?0:month<=6?1:2];
      const beforeBounds = Math.floor(salary * percentage / 100);
      const amount = Math.min(cap, Math.max(floor, beforeBounds));
      return {month, percentage, cap, amount, limit: beforeBounds > cap ? '상한 적용' : beforeBounds < floor ? '하한 적용' : '통상임금 비율 적용'};
    });
    return {rows, total: rows.reduce((sum, row) => sum + row.amount, 0)};
  }
  if (typeof module !== 'undefined' && module.exports) module.exports = {calculateParentalLeave};
  if (typeof document === 'undefined') return;
  const el = id => document.getElementById(id);
  const form = el('parental-form');
  if (!form) return;
  const result = el('parental-result'), heading = el('parental-total'), body = el('parental-rows'), message = el('parental-error');
  const clear = () => {
    result.hidden = true;
    body.replaceChildren();
    heading.textContent = '';
    message.textContent = '';
    message.hidden = true;
  };
  function calculate(){
    clear();
    try {
      if (!el('parental-scope').checked) throw Error('먼저 이 계산기가 다루는 조건에 해당하는지 확인해 주세요.');
      const {rows, total} = calculateParentalLeave({wage: el('parental-wage').value, used: el('parental-used').value, months: el('parental-months').value});
      const fragment = document.createDocumentFragment();
      for (const {month, percentage, amount, limit} of rows) {
        const row = document.createElement('tr');
        const label = document.createElement('th');
        label.scope = 'row';
        label.textContent = month + '개월째';
        row.append(label);
        for (const v of [percentage + '% · ' + limit, won.format(amount) + '원']) {
          const cell = document.createElement('td');
          cell.textContent = v;
          row.append(cell);
        }
        fragment.append(row);
      }
      body.append(fragment);
      heading.textContent = '예상 합계 ' + won.format(total) + '원';
      result.hidden = false;

    } catch (error) {
      message.textContent = error.message;
      message.hidden = false;

    }
  }
  form.addEventListener('submit',event=>{event.preventDefault();calculate()});
  form.addEventListener('input', calculate);
  form.addEventListener('reset',()=>setTimeout(calculate,0));
  calculate();
})();
