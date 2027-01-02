/* Extra page bindings; core freelancer and rent calculations stay in supplied gsb.js. */
(function(){
 const G=window.GSB; if(!G)return;
 const won=(n)=>G.won(n)+'원';
 function netSalary(annual,nonTax=200000,family=1,children=0,rate=100){
    const gross=Math.floor(annual/12),taxable=gross-nonTax;
    const tax=window.GSB_TAX_TABLE.lookup(taxable,family,children,rate);
    const ins=G.calc.insurance(taxable,2027),r=window.GSB_RATES[2027];
    if(taxable>0&&ins.health<r.healthMin){ins.total-=ins.health+ins.care;ins.health=r.healthMin;ins.care=Math.floor(ins.health*r.care/10)*10;ins.total+=ins.health+ins.care}
    const deductions=ins.total+tax.total;
    return {gross,net:gross-deductions,deductions,tax,ins};
 }
 window.GSB_NET_SALARY=netSalary;
 
 for(const box of document.querySelectorAll('[data-new-calc]')){
  const kind=box.dataset.newCalc;
  const val=name=>box.querySelector('[name="'+name+'"]')?.value;
  const num=name=>Number(String(val(name)??'').replaceAll(',',''));
  const show=(key,value)=>box.querySelectorAll('[data-key="'+key+'"]').forEach(el=>el.textContent=value);
  const error=message=>{show('total','입력을 확인해 주세요');show('note',message);box.querySelectorAll('dd').forEach(e=>e.textContent='—')};
  function calc(){
    if(kind==='freelancer-tax'){
      const incomeKind=val('income-kind')||'general', general=incomeKind==='general';
      show('tax-label',general?'소득세 2%':'소득세 3%');show('local-label',general?'지방소득세 0.2%':'지방소득세 0.3%');
      const n=num('amount');
      if(!Number.isSafeInteger(n)||n<0||!val('amount'))return error('세전 보수를 원 단위로 넣어 주세요.');
      const a=G.calc.freelancer(n,incomeKind);show('total',won(a.net));show('tax',won(a.tax));show('local',won(a.local));show('note','인적용역 사업소득 '+(general?'2.2%':'3.3%')+'를 가정한 원천징수 결과예요.');
    }else if(kind==='rent-conversion'){
      const p=num('deposit'),r=num('rate');
      if(!Number.isSafeInteger(p)||p<0||!val('deposit')||!Number.isFinite(r)||r<0||r>100||!val('rate'))return error('보증금 차액과 0~100% 전환율을 넣어 주세요.');
      const n=G.calc.rentChange(p,r),lim=window.GSB_RATES[2027].rent;
      const cap=Math.min(lim.upperRate,lim.baseRate+lim.addPercentagePoints);
      show('total',won(n));show('deposit',won(p));show('rate',r+'%');show('annual',won(n*12));
      show('note',r>cap?'입력한 전환율이 기존 주택 보증금→월세 전환 법정 상한 '+cap+'%를 넘어요. 계약 유형과 적용시 기준을 확인해 주세요.':'기존 주택 보증금→월세 전환 법정 상한은 2027년 1월 2일 기준 '+cap+'%예요. 적용 범위를 확인해 주세요.');
    }else if(kind==='net-salary'){
      const annual=num('annual'),nonTax=num('non-tax'),family=num('family'),children=num('children'),rate=num('withhold');
      if(!Number.isSafeInteger(annual)||annual<1||annual>1e12||!Number.isInteger(nonTax)||nonTax<0||nonTax>Math.floor(annual/12)||!Number.isInteger(family)||family<1||!Number.isInteger(children)||children<0||children>=family)return error('연봉과 월 비과세 금액, 공제대상 가족 수를 확인해 주세요.');
      if(!window.GSB_TAX_TABLE)return error('공식 근로소득 간이세액표를 불러오지 못했어요. 확인되지 않은 세액은 추산하지 않아요.');
      const gross=Math.floor(annual/12),taxable=gross-nonTax;
      try{
        const {net,tax,ins}=netSalary(annual,nonTax,family,children,rate);
        show('total',won(net));show('gross',won(gross));show('pension',won(ins.pension));show('health',won(ins.health));show('care',won(ins.care));show('employment',won(ins.employment));show('national',won(tax.national));show('local',won(tax.local));show('yearly',won(net*12));
        show('note','2027년 1~6월 직장가입자, 월 급여 동일 지급 및 입력한 비과세 금액 전부 보험료 제외를 가정해요. 실제 공제액과 다를 수 있어요.');
      }catch(e){error(e.message||'공식 간이세액표 범위와 가족 조건을 확인해 주세요.')}
    }
  }
  box.addEventListener('input',calc);box.addEventListener('change',calc);calc();
 }
})();
