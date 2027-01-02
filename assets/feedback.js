const feedbackTools = {
  "net-salary": "연봉 실수령액",
  "wage-calculator": "임금·급여 계산기",
  "weekly-holiday-pay": "주휴수당",
  "insurance": "4대보험",
  "overtime-pay": "초과근무·통상임금",
  "annual-leave-days": "연차 일수·미사용수당",
  "freelancer-tax": "프리랜서 3.3%",
  "labor-contract": "근로계약서",
  "severance-pay": "퇴직금",
  "severance-tax": "퇴직소득세",
  "unemployment-benefit": "실업급여",
  "maternity-leave-pay": "출산휴가",
  "parental-leave-pay": "육아휴직",
  "dismissal-pay": "회사에서 못 받은 돈 계산기",
  "loan-repayment": "대출 이자",
  "card-installment": "카드 할부",
  "rent-conversion": "전월세 전환",
  "interest-rate": "예·적금",
  "compound-interest": "복리"
};

(() => {
  const form = document.getElementById('feedback-form');
  if (!form) return;
  const kind = document.getElementById('feedback-kind');
  const tool = document.getElementById('feedback-tool');
  const details = document.getElementById('feedback-details');
  const status = document.getElementById('feedback-status');
  const fallback = document.getElementById('feedback-copy-fallback');
  const copyText = document.getElementById('feedback-copy-text');
  const mail = document.querySelector('.contact-address').href.split('?')[0];
  for (const [slug, label] of Object.entries(feedbackTools)) tool.add(new Option(label, slug));
  const requested = new URLSearchParams(window.location.search).get('tool');
  if (Object.hasOwn(feedbackTools, requested)) tool.value = requested;

  function message() {
    details.setCustomValidity(details.value.trim() ? '' : '의견을 적어 주세요.');
    if (!form.reportValidity()) return null;
    const subject = '계산방 의견: ' + kind.value;
    const label = Object.hasOwn(feedbackTools, tool.value) ? feedbackTools[tool.value] : '전체 사이트 또는 미선택';
    const body = ['유형: ' + kind.value, '관련 도구: ' + label, '', details.value.trim()].join('\r\n');
    return {subject, body};
  }
  details.addEventListener('input', () => {
    details.setCustomValidity('');
    status.textContent = '';
    fallback.hidden = true;
    copyText.value = '';
  });
  for (const select of [kind, tool]) select.addEventListener('change', () => {
    status.textContent = '';
    fallback.hidden = true;
    copyText.value = '';
  });
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const draft = message();
    if (!draft) return;
    status.textContent = '메일 앱에서 보내기를 눌러 주세요. 앱이 열리지 않으면 내용을 복사할 수 있어요.';
    window.location.href = mail + '?subject=' + encodeURIComponent(draft.subject) + '&body=' + encodeURIComponent(draft.body);
  });
  document.getElementById('feedback-copy').addEventListener('click', async () => {
    const draft = message();
    if (!draft) return;
    const text = '제목: ' + draft.subject + '\r\n\r\n' + draft.body;
    try {
      await navigator.clipboard.writeText(text);
      fallback.hidden = true;
      copyText.value = '';
      status.textContent = '복사했어요. 사용하는 메일 앱에 붙여넣어 주세요.';
    } catch {
      copyText.value = text;
      fallback.hidden = false;
      status.textContent = '자동 복사가 안 돼 직접 복사할 수 있게 내용을 표시했어요.';
      copyText.focus();
      copyText.select();
    }
  });
  form.hidden = false;
})();
