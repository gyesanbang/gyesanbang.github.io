const {test}=require('node:test'), assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const read=p=>fs.readFileSync(path.join(__dirname,'../..',p),'utf8');
const s=read('app.js'),slice=s.slice(s.indexOf('var TOOL_ALIASES='),s.indexOf('function initToolSearch()'));
const find=vm.runInNewContext(slice+';searchTools');
const fixture=[
 {id:'annual',name:'연차 발생일수 계산기'},{id:'leave',name:'연차미사용수당'},{id:'wage',name:'임금 계산기 (시급·월급)',title:'임금 계산·급여 검산'},
 {id:'loan',name:'대출 이자·상환 계산기'},{id:'rate',name:'금리 계산기(예·적금)',title:'예·적금 이자'},
 {id:'cardinst',name:'카드 할부 계산기'},{id:'fx',name:'현금시세 (달러)',title:'달러 현찰 환산 (참고)'},
 {id:'parental',name:'육아휴직급여 예상액 계산기'}, {id:'imgconv',name:'이미지 변환'},{id:'pdfconv',name:'PDF 변환',title:'사진 PDF 변환'}
];
test('default Korean phrases, punctuation and attached 계산기 resolve the intended tools first',()=>{
 for(const [q,id] of [['월급계산기','wage'],['연차수당','leave'],['사진PDF변환','pdfconv'],['환율','fx'],['달러-환율','fx'],['엔화 환율','fx'],['육아휴직급여 계산기','parental'],['카드 할부 계산기','cardinst'],['대출이자','loan'],['예적금 이자','rate'],['사진 ＰＤＦ','pdfconv'],['연차 개수','annual']]){
   assert.equal(find(q,fixture)[0]?.id,id,q);
 }
});
test('unsupported enquiries do not turn into irrelevant recommendations',()=>{
 for(const q of ['', '계산기','!!!','유로 환율','월세 세액공제'])assert.equal(find(q,fixture).length,0,q);
 assert.match(read('index.html'),/app\.js\?v=20261206-leave-yen/);
});
