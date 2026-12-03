const { test } = require('node:test');
const assert = require('node:assert/strict');
const { estimateCardInstallment:f } = require('../../card-installment/calculator.js');
test('600,000원 / 6개월 무이자', () => {
 const x=f(600000,6,0);
 assert.equal(x.total,600000); assert.equal(x.fees,0);assert.equal(x.first,100000);
 assert.deepEqual(x.rows.map(row=>row.payment),Array(6).fill(100000));
});
test('600,000원 / 6개월 / 연 12% 잔액 방식', () => {
 const x=f(600000,6,12);
 assert.equal(x.first,106000);assert.equal(x.average,103500);assert.equal(x.fees,21000);assert.equal(x.total,621000);
 assert.deepEqual(x.rows.map(row=>row.payment),[106000,105000,104000,103000,102000,101000]);
});
test('원 단위 잔액과 입력 오류', () => {
 const x=f(100001,3,0);assert.deepEqual(x.rows.map(row=>row.principal),[33334,33334,33333]);
 for(const v of [[1,2,0],[999,1,10],[1000,50,10],[10000,2,NaN],[10000,2,-3],[0,12,0],[10000.5,4,0]])assert.throws(()=>f(...v),RangeError);
});

test('longer card installments compare monthly payments and total fees without changing rate',()=>{
 const {compareInstallmentTerm}=require('../../card-installment/calculator.js');
 const paid=compareInstallmentTerm(1200000,6,12,6);
 assert.equal(paid.from.fees,42000); assert.equal(paid.to.fees,78000);
 assert.equal(paid.from.first,212000); assert.equal(paid.to.first,112000);
 const free=compareInstallmentTerm(1200000,6,0,6);
 assert.equal(free.to.average,100000); assert.equal(free.to.fees,0);
 assert.equal(compareInstallmentTerm(1200000,35,12,3),null);
});
