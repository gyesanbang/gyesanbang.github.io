/* 계산방 공통 스크립트. rates.js 다음에 불러와요.
   1) GSB.calc : 화면과 상관없는 계산식  2) 아래쪽 : 페이지에 해당 계산기가 있을 때만 연결 */
(function () {
  'use strict';
  const R = window.GSB_RATES;
  const DAY = 86400000;
  const won = (n) => Math.round(n).toLocaleString('ko-KR');
  const cut10 = (n) => Math.floor(n / 10 + 1e-6) * 10; // 10원 미만 버림
  const num = (el) => Number(String(el.value).replace(/\D/g, '')) || 0;

  /* ---------- 계산식 ---------- */
  function utc(v) {
    const a = String(v).split('-').map(Number);
    return a.length === 3 && a[0] > 1900 ? Date.UTC(a[0], a[1] - 1, a[2]) : NaN;
  }
  function monthsBefore(ms, n) { // 말일이 없는 달은 그달 마지막 날로 맞춤
    const d = new Date(ms), y = d.getUTCFullYear(), m = d.getUTCMonth() - n;
    const last = new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
    return Date.UTC(y, m, Math.min(d.getUTCDate(), last));
  }

  // 퇴직금: 평균임금과 통상임금(주 40시간, 월 209시간) 중 큰 쪽
  function severance({ start, lastDay, pay, fixed, bonus }) {
    const from = utc(start), out = utc(lastDay) + DAY; // 퇴직일 = 마지막 근무일 다음 날
    const days = Math.round((out - from) / DAY);
    if (!(days > 0)) return { error: 'date' };
    if (monthsBefore(out, 12) < from) return { error: 'short', days };
    if (!(pay > 0)) return { error: 'pay', days };
    const days3 = Math.round((out - monthsBefore(out, 3)) / DAY);
    const average = (pay * 3 + bonus * 3 / 12) / days3;
    const ordinary = Math.min(fixed, pay) / 209 * 8;
    return { days, days3, average, ordinary, total: Math.max(average, ordinary) * 30 * days / 365 };
  }

  // 4대보험 직원 부담(월). monthly = 비과세를 뺀 월 보수
  function insurance(monthly, year) {
    const r = R[year];
    if (!(monthly > 0)) return { pension: 0, health: 0, care: 0, employment: 0, total: 0 };
    const base = Math.min(Math.max(Math.floor(monthly / 1000) * 1000, r.pensionMin), r.pensionMax);
    const pension = cut10(base * r.pension);
    const health = cut10(Math.min(monthly * r.health, r.healthMax));
    const care = cut10(health * r.care);
    const employment = cut10(monthly * r.employment);
    return { pension, health, care, employment, total: pension + health + care + employment };
  }

  // 2027년 지급 일반 인적용역: 2%, 예외 또는 이전 지급: 3%; 지방소득세는 소득세의 10%
  function freelancer(amount, kind = 'general') {
    const rate = kind === 'general' ? 0.02 : 0.03;
    const tax = cut10(amount * rate), local = cut10(tax * 0.1);
    return { tax, local, net: amount - tax - local };
  }

  // 전월세 전환: 보증금 차액과 연 전환율(%)로 월세 차이 계산
  const rentChange = (depositDiff, yearRate) => depositDiff * yearRate / 100 / 12;

  // 대출: 월 원리금균등과 원금균등의 첫 달, 마지막 달, 총이자
  function loan(amount, yearRate, years) {
    const r = yearRate / 100 / 12, n = years * 12;
    if (!(amount > 0 && n > 0)) return null;
    const pay = r ? amount * r / (1 - Math.pow(1 + r, -n)) : amount / n;
    const part = amount / n;
    return {
      annuity: { first: pay, last: pay, interest: pay * n - amount },
      principal: { first: part + amount * r, last: part * (1 + r), interest: amount * r * (n + 1) / 2 }
    };
  }

  // 같은 돈을 예금으로 한 번에, 적금으로 나눠 넣었을 때 단리 이자(세전)
  function savings(monthly, yearRate, months) {
    const total = monthly * months, r = yearRate / 100 / 12;
    return { total, deposit: total * r * months, installment: monthly * r * months * (months + 1) / 2 };
  }

  // ISA: 일반 계좌 15.4%와 비과세 한도 초과분 9.9% 비교
  function isa(profit, free) {
    const normal = profit * 0.154, tax = Math.max(0, profit - free) * 0.099;
    return { normal, tax, saved: normal - tax };
  }

  // 근로소득 연간 세금(소득세+지방소득세). 본인 공제와 보험료 공제만 반영한 간이 계산
  function yearTax(salary, pension, otherInsurance) {
    const g = salary;
    let d = g <= 5e6 ? g * 0.7 : g <= 15e6 ? 3.5e6 + (g - 5e6) * 0.4 : g <= 45e6 ? 7.5e6 + (g - 15e6) * 0.15 : g <= 1e8 ? 12e6 + (g - 45e6) * 0.05 : 14.75e6 + (g - 1e8) * 0.02;
    d = Math.min(d, 20e6);
    const base = Math.max(0, g - d - 1.5e6 - pension - otherInsurance);
    const steps = [[14e6, 0.06, 0], [50e6, 0.15, 1.26e6], [88e6, 0.24, 5.76e6], [150e6, 0.35, 15.44e6], [300e6, 0.38, 19.94e6], [500e6, 0.4, 25.94e6], [1e9, 0.42, 35.94e6], [Infinity, 0.45, 65.94e6]];
    const st = steps.find((x) => base <= x[0]);
    const tax = base * st[1] - st[2];
    const credit = tax <= 1.3e6 ? tax * 0.55 : 715000 + (tax - 1.3e6) * 0.3;
    const cap = g <= 33e6 ? 740000 : g <= 70e6 ? Math.max(660000, 740000 - (g - 33e6) * 0.008) : g <= 120e6 ? Math.max(500000, 660000 - (g - 70e6) * 0.5) : Math.max(200000, 500000 - (g - 120e6) * 0.5);
    return { total: Math.max(0, tax - Math.min(credit, cap)) * 1.1, rate: st[1] };
  }

  // 성과급에서 결국 나가는 돈. 국민연금은 성과급에서 바로 떼지 않는다고 봄
  function bonusTax(salary, bonus, year) {
    const r = R[year], m = salary / 12;
    const base = insurance(m, year);
    const pension = base.pension * 12, other = (base.total - base.pension) * 12;
    const health = bonus * r.health, care = health * r.care, employment = bonus * r.employment;
    const ins = health + care + employment;
    const a = yearTax(salary, pension, other), b = yearTax(salary + bonus, pension, other + ins);
    const tax = b.total - a.total;
    return { tax, insurance: ins, net: bonus - tax - ins, rate: b.rate };
  }

  // 구직급여 1일액. 하루 8시간 일한 사람 기준
  function jobless(pay, year) {
    const r = R[year], min = r.minWage * 8 * r.jobless.minRate;
    const daily = Math.max(pay * 3 / 92, pay / 209 * 8) * 0.6;
    return Math.max(min, Math.min(daily, r.jobless.max));
  }

  // 퇴직금과 연차 15일이 생기는 마지막 근무일
  function oneYear(start) {
    const a = utc(start);
    if (isNaN(a)) return null;
    const d = new Date(a), next = Date.UTC(d.getUTCFullYear() + 1, d.getUTCMonth(), d.getUTCDate());
    return { severance: next - DAY, leave: next };
  }

  window.GSB = { won, num, calc: { severance, insurance, freelancer, rentChange, loan, savings, isa, yearTax, bonusTax, jobless, oneYear } };

  /* ---------- 화면 연결 ---------- */
  // data-comma가 있는 칸은 입력하는 동안 쉼표를 붙임(커서 위치 유지)
  document.addEventListener('input', (e) => {
    const el = e.target;
    if (!el.matches || !el.matches('input[data-comma]')) return;
    const right = el.value.slice(el.selectionStart).replace(/\D/g, '').length;
    const digits = el.value.replace(/\D/g, '').slice(0, 11);
    el.value = digits ? won(Number(digits)) : '';
    let pos = el.value.length, seen = 0;
    while (pos > 0 && seen < right) { pos--; if (/\d/.test(el.value[pos])) seen++; }
    el.setSelectionRange(pos, pos);
  }, true);

  // 메일 주소 복사
  document.querySelectorAll('[data-copy]').forEach((b) => b.addEventListener('click', async () => {
    const old = b.textContent;
    try { await navigator.clipboard.writeText(b.dataset.copy); b.textContent = '복사했어요'; } catch (e) { b.textContent = '직접 복사해 주세요'; }
    setTimeout(() => { b.textContent = old; }, 2000);
  }));

  const put = (root, values) => {
    for (const k in values) root.querySelectorAll('[data-out="' + k + '"]').forEach((el) => { el.textContent = values[k]; });
  };

  // 퇴직금 계산기 페이지
  const sev = document.querySelector('[data-calc="severance"]');
  if (sev) {
    const f = (n) => sev.querySelector('[name="' + n + '"]');
    const run = () => {
      const r = severance({ start: f('start').value, lastDay: f('lastDay').value, pay: num(f('pay')), fixed: num(f('fixed')), bonus: num(f('bonus')) });
      sev.querySelector('dl').hidden = !!r.error;
      if (r.error) {
        const msg = {
          date: ['날짜를 확인해 주세요', '마지막 근무일은 입사일보다 뒤여야 해요.'],
          short: ['0원', '일한 기간이 1년이 안 돼서 법정 퇴직금이 생기지 않아요.'],
          pay: ['0원', '월급을 넣어 주세요.']
        }[r.error];
        put(sev, { total: msg[0], note: msg[1] });
        return;
      }
      put(sev, {
        total: won(r.total) + '원', days: won(r.days) + '일', average: won(r.average) + '원', ordinary: won(r.ordinary) + '원',
        note: r.ordinary > r.average ? '통상임금이 평균임금보다 커서 통상임금으로 계산했어요.' : '평균임금이 통상임금보다 커서 평균임금으로 계산했어요.'
      });
    };
    sev.addEventListener('input', run);
    run();
  }

  // 글 속 계산기: 연봉별 보험료 증가액
  document.querySelectorAll('[data-calc="insurance-diff"]').forEach((box) => {
    const input = box.querySelector('input');
    const a = Number(box.dataset.from), b = Number(box.dataset.to);
    const run = () => {
      const man = num(input), m = man * 10000 / 12 - 200000; // 식대 비과세 20만 원
      const x = insurance(m, a), y = insurance(m, b), d = y.total - x.total;
      put(box, { diff: won(d), pension: won(y.pension - x.pension), employment: won(y.employment - x.employment), care: won(y.care - x.care), year: won(d * 12) });
      box.querySelectorAll('.chips button').forEach((c) => c.setAttribute('aria-pressed', String(Number(c.value) === man)));
    };
    input.addEventListener('input', run);
    box.querySelectorAll('.chips button').forEach((c) => c.addEventListener('click', () => { input.value = won(Number(c.value)); run(); }));
    run();
  });

  // 나머지 글 속 계산기: 이름별 계산만 적고, 연결은 한 번에 함
  const rate = (el) => Math.min(30, Math.max(0, parseFloat(el.value) || 0));
  const day = (ms) => { const d = new Date(ms); return d.getUTCFullYear() + '년 ' + (d.getUTCMonth() + 1) + '월 ' + d.getUTCDate() + '일'; };
  const inline = {
    'bonus-tax': (f) => {
      const r = bonusTax(num(f.salary) * 10000, num(f.bonus) * 10000, 2027);
      return { net: won(r.net), tax: won(r.tax), insurance: won(r.insurance), rate: Math.round(r.rate * 100) };
    },
    'quit-year': (f) => {
      const n = Number(f.days.value), a = Math.round(jobless(num(f.pay) * 10000, 2026)), b = Math.round(jobless(num(f.pay) * 10000, 2027));
      return { old: won(a), now: won(b), oldTotal: won(a * n), nowTotal: won(b * n), diff: won((b - a) * n) };
    },
    'one-year': (f) => {
      const r = oneYear(f.start.value), m = num(f.pay) * 10000, d = m / 209 * 8;
      return { severanceDay: r ? day(r.severance) : '날짜 확인', leaveDay: r ? day(r.leave) : '날짜 확인', severance: won(d * 30), leave: won(d * 15) };
    },
    rent: (f) => {
      const d = num(f.deposit) * 10000;
      return { rent: won(rentChange(d, rate(f.rate))), year: won(rentChange(d, rate(f.rate)) * 12), cost: won(rentChange(d, rate(f.cost))), gap: won(Math.abs(rentChange(d, rate(f.rate)) - rentChange(d, rate(f.cost)))), side: rate(f.rate) >= rate(f.cost) ? '보증금을 올리는 쪽' : '월세를 내는 쪽' };
    },
    loan: (f) => {
      const r = loan(num(f.amount) * 10000, rate(f.rate), Math.min(50, Math.max(1, num(f.years))));
      if (!r) return { gap: '0', aFirst: '0', aInterest: '0', pFirst: '0', pLast: '0', pInterest: '0' };
      return { gap: won(r.annuity.interest - r.principal.interest), aFirst: won(r.annuity.first), aInterest: won(r.annuity.interest), pFirst: won(r.principal.first), pLast: won(r.principal.last), pInterest: won(r.principal.interest) };
    },
    savings: (f) => {
      const r = savings(num(f.monthly) * 10000, rate(f.rate), Math.min(60, Math.max(1, num(f.months))));
      return { total: won(r.total), installment: won(r.installment), installmentNet: won(r.installment * 0.846), deposit: won(r.deposit), depositNet: won(r.deposit * 0.846) };
    },
    isa: (f) => {
      const r = isa(num(f.profit) * 10000, Number(f.type.value));
      return { saved: won(r.saved), normal: won(r.normal), tax: won(r.tax) };
    }
  };
  document.querySelectorAll('[data-calc]').forEach((box) => {
    const fn = inline[box.dataset.calc];
    if (!fn) return;
    const f = {};
    box.querySelectorAll('input[name], select[name]').forEach((el) => { f[el.name] = el; });
    const run = () => put(box, fn(f));
    box.addEventListener('input', run);
    box.addEventListener('change', run);
    run();
  });
})();
