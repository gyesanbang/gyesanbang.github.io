(function () {
  'use strict';

  var MAX_AMOUNT = 10000000000;
  // Calculate in integer minor units so a rounded floating-point quotient cannot
  // ever show a whole yen beyond the user's budget. Rate is KRW per 100 JPY.
  function calculateYen(direction, amount, rate) {
    if (direction !== 'buy' && direction !== 'sell') return null;
    if (!Number.isSafeInteger(amount) || amount < 1 || amount > MAX_AMOUNT) return null;
    if (!Number.isFinite(rate) || rate < 0.01 || rate > 100000 ||
        Math.abs(rate * 100 - Math.round(rate * 100)) > 1e-8) return null;
    var scaledRate = BigInt(Math.round(rate * 100));
    var given = BigInt(amount);
    return direction === 'buy'
      ? Number(given * 10000n / scaledRate)
      : Number((given * scaledRate + 5000n) / 10000n);
  }

  if (typeof module === 'object' && module.exports) {
    module.exports = { calculateYen: calculateYen };
    return;
  }

  function setup(doc, win) {
    var tabs = doc.querySelectorAll('[data-fx-currency]');
    var usdPanel = doc.getElementById('fx-usd-panel'), yenPanel = doc.getElementById('yen');
    var direction = doc.getElementById('yen-direction'), amount = doc.getElementById('yen-amount');
    var type = doc.getElementById('yen-quote'), rate = doc.getElementById('yen-rate');
    var rateLabel = doc.getElementById('yen-rate-label'), amountLabel = doc.getElementById('yen-amount-label');
    var result = doc.getElementById('yen-result'), quoteHint = doc.getElementById('yen-rate-hint');
    if (!usdPanel || !yenPanel || tabs.length !== 2) return;
    var directionAmounts = { buy: '', sell: '' };
    var selectedDirection = direction.value;
    var rateInputs = { buy: '', sell: '', base: '' };
    var selectedRateKey = 'buy';
    var whole = new Intl.NumberFormat('ko-KR');
    var quote = new Intl.NumberFormat('ko-KR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

    function showCurrency(currency, updateAddress) {
      var yen = currency === 'jpy';
      usdPanel.hidden = yen;
      yenPanel.hidden = !yen;
      tabs.forEach(function (button) {
        button.setAttribute('aria-pressed', String(button.dataset.fxCurrency === currency));
      });
      if (updateAddress && win.history && win.history.replaceState) {
        var url = new URL(win.location.href);
        if (yen) url.hash = 'yen';
        else if (url.hash === '#yen') url.hash = '';
        win.history.replaceState(null, '', url);
      }
    }

    function update() {
      var buying = direction.value === 'buy';
      var base = type.value === 'base';
      var rateKey = base ? 'base' : direction.value;
      if (selectedDirection !== direction.value) {
        directionAmounts[selectedDirection] = amount.value;
        amount.value = directionAmounts[direction.value];
        selectedDirection = direction.value;
      }
      if (selectedRateKey !== rateKey) {
        rateInputs[selectedRateKey] = rate.value;
        rate.value = rateInputs[rateKey];
        selectedRateKey = rateKey;
      }
      var quoteName = base ? '매매기준율' : buying ? '현찰 사실 때' : '현찰 파실 때';
      rateLabel.textContent = quoteName + ' (100엔당 원)';
      amountLabel.textContent = buying ? '바꿀 원화 (원)' : '바꿀 엔화 (엔)';
      amount.placeholder = buying ? '예: 100000' : '예: 10000';
      quoteHint.textContent = base
        ? '은행 고시표의 ‘매매기준율’을 입력하세요. 현찰 수수료는 포함하지 않아요.'
        : '은행에서 확인한 ‘' + quoteName + '’ 100엔당 원화 금액을 입력하세요. 우대가 반영된 값을 쓰면 우대를 다시 계산하지 않아요.';
      if (!rate.value || !amount.value) {
        result.textContent = '금액과 100엔당 환율을 입력하면 바로 계산해요.';
        return;
      }
      var converted = calculateYen(direction.value, amount.valueAsNumber, rate.valueAsNumber);
      if (converted === null) {
        result.textContent = '금액은 1~100억 사이의 정수, 환율은 0.01~100,000원(소수 둘째 자리까지)으로 입력해 주세요.';
        return;
      }
      var title = doc.createElement('div');
      title.className = 'big';
      title.textContent = (base ? '기준 환산액 ' : '예상 수령액 ') + whole.format(converted) + (buying ? '엔' : '원');
      var detail = doc.createElement('p');
      detail.className = 'note';
      detail.textContent = quoteName + ' · 100엔 = ' + quote.format(rate.valueAsNumber) + '원 · 직접 입력한 값' +
        (buying ? ' · 1엔 미만 버림' : ' · 원 단위 반올림') + (base ? ' · 환전 수수료 미반영' : ' · 별도 수수료·지폐 권종 미반영');
      result.replaceChildren(title, detail);
    }

    tabs.forEach(function (button) {
      button.addEventListener('click', function () { showCurrency(button.dataset.fxCurrency, true); });
    });
    win.addEventListener('hashchange', function () { showCurrency(win.location.hash === '#yen' ? 'jpy' : 'usd', false); });
    direction.addEventListener('change', update);
    type.addEventListener('change', update);
    rate.addEventListener('input', update);
    amount.addEventListener('input', update);
    showCurrency(win.location.hash === '#yen' ? 'jpy' : 'usd', false);
    update();
  }
  setup(document, window);
}());
