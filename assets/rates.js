/* 해마다 바뀌는 숫자는 이 파일에만 적어요. 계산기와 글 속 계산기가 모두 여기를 읽어요.
   새해가 되면 새 연도 칸을 추가하고, 지난 연도는 지우지 않아요(비교 글에서 써요). */
window.GSB_RATES = {
  2026: {
    minWage: 10320,
    pension: 0.0475,                       // 국민연금 직원 부담
    pensionMin: 410000, pensionMax: 6590000, // 2026년 7월 ~ 2027년 6월 기준소득월액
    health: 0.03595,                       // 건강보험 직원 부담
    healthMax: 4591740,                    // 월 보험료 직원 부담 상한
    care: 0.1314,                          // 장기요양(건강보험료 대비)
    employment: 0.009,                     // 고용보험 직원 부담
    jobless: { max: 68100, minRate: 0.8 }  // 구직급여 1일 상한, 하한은 최저임금의 80%
  },
  2027: {
    minWage: 10700,
    pension: 0.05,
    pensionMin: 410000, pensionMax: 6590000, // 2027년 7월에 바뀌므로 그때 확인
    health: 0.03595,
    healthMax: 4715790,                    // 2027년 보건복지부 고시 제2026-280호
    care: 0.139,
    employment: 0.01,
    jobless: { max: Math.floor(10700 * 8 * 1.374 * 0.6), minRate: 0.8 } // 70,568원 추정, 원 단위 공식 지급 처리 확인 필요
  }
};

// 추가 적용 기간 및 공식 기준. 2027년 하반기 국민연금 상하한은 미확인.
window.GSB_RATES[2025] = {minWage:10030, jobless:{max:66000,minRate:0.8}};
window.GSB_RATES[2026].pensionJanJun={min:400000,max:6370000};
window.GSB_RATES[2026].healthMin=10080;
window.GSB_RATES[2027].healthMin=10080;
window.GSB_RATES[2026].maternity={max:2200000,monthlyStandardHours:209};
window.GSB_RATES[2027].maternity={max:2250000,monthlyStandardHours:209};
window.GSB_RATES[2026].parental={floor:700000,caps:[2500000,2000000,1600000],percent:[100,100,80]};
// 한국은행 2026-11-26 공시 및 주택임대차보호법 제7조의2, 시행령 제9조. 2027-01-02 확인.
window.GSB_RATES[2027].rent={baseRate:3.25,addPercentagePoints:2,upperRate:10,verifiedAt:'2027-01-02'};
