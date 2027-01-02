/* 글 속 계산기: 연금저축·IRP 세액공제. rates.js, gsb.js 다음에 불러와요.
   2026년에 넣은 돈(2027년 초 연말정산) 기준. 본인 공제와 보험료 공제만 넣은 간이 계산 */
(function () {
  'use strict';
  if (!window.GSB) return;
  const { won, num, calc } = window.GSB;

  function pensionCredit(gross, saving, irp) {
    const base = Math.min(Math.min(saving, 6e6) + irp, 9e6);   // 연금저축 600만 원, 합쳐서 900만 원까지
    const rate = gross <= 55e6 ? 0.165 : 0.132;                // 지방소득세 포함
    const ins = calc.insurance(gross / 12, 2026);
    const tax = calc.yearTax(gross, ins.pension * 12, (ins.total - ins.pension) * 12).total;
    const credit = base * rate;
    return { base, rate, tax, credit, saved: Math.min(credit, tax), lost: Math.max(0, credit - tax), need: Math.min(base, tax / rate) };
  }
  window.GSB.calc.pensionCredit = pensionCredit;

  document.querySelectorAll('[data-calc="pension-credit"]').forEach((box) => {
    const f = {};
    box.querySelectorAll('input[name]').forEach((el) => { f[el.name] = el; });
    const run = () => {
      const r = pensionCredit(num(f.gross) * 1e4, num(f.saving) * 1e4, num(f.irp) * 1e4);
      const v = {
        saved: won(r.saved), tax: won(r.tax), credit: won(r.credit), base: won(r.base / 1e4), rate: (r.rate * 100).toFixed(1),
        note: r.base === 0 ? '넣은 돈을 적어 주세요.' : r.lost > 0 ? '낼 세금보다 공제가 커서 ' + won(r.lost) + '원은 쓰지 못해요.' : '공제받을 수 있는 금액을 모두 쓸 수 있어요.'
      };
      for (const k in v) box.querySelectorAll('[data-out="' + k + '"]').forEach((el) => { el.textContent = v[k]; });
    };
    box.addEventListener('input', run);
    run();
  });
})();
