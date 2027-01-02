const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const read=p=>fs.readFileSync(path.join(__dirname,'../..',p),'utf8');
const app=read('assets/legacy-calculators.js');
const part=(a,b)=>app.slice(app.indexOf(a),app.indexOf(b,app.indexOf(a)));
test('the entire shared browser script parses',()=>new vm.Script(app));
test('regular hours outside the advertised calculator scope never become an ordinary wage estimate',()=>{
 const hours=vm.runInNewContext(part('function basicWorkHoursIssue(', 'function calc(){')+';basicWorkHoursIssue');
 assert.equal(hours(8,5),'');assert.equal(hours(4,5),'');assert.equal(hours(5,7),'');
 for(const [h,d] of [[10,4],[8,6],[8,0],[8,4.5],[0,5]])assert.ok(hours(h,d),[h,d]);
});
test('switching between hourly and monthly retains separately edited amounts and same-tab clicks do not reset',()=>{
 const fields={main:{value:'12500'},lblMain:{firstChild:{}},m1:{setAttribute(){}},m2:{setAttribute(){}}};
 const ctx=vm.createContext({$:x=>fields[x],mode:1,statutoryWage:10700,wageText:n=>Number(n).toLocaleString('en-US'),calc(){}});
 const switchMode=vm.runInContext(part('var wageModeAmounts=', 'function readOptionalWon(')+';setMode',ctx);
 switchMode(1);assert.equal(fields.main.value,'12500');switchMode(2);assert.equal(fields.main.value,'2,236,300');
 fields.main.value='3000000';switchMode(1);assert.equal(fields.main.value,'12500');
 switchMode(2);assert.equal(fields.main.value,'3000000');
});
test('weekly rest uses contracted conditions, does not show a normal weekly wage when attendance or employment is missing',()=>{
 const rest=vm.runInNewContext(part('function basicWorkHoursIssue(', 'function calc(){')+part('function weeklyRestResult(', 'function calcH(){')+';weeklyRestResult');
 assert.equal(rest(10320,8,5,true,true).pay,82560);
 assert.equal(rest(10320,4,5,true,true).pay,41280);
 assert.equal(rest(10320,5,3,true,true).pay,30960);
 assert.equal(rest(10320,4,3,true,true).pay,0);
 assert.equal(rest(12000,6,5,true,true,5).pay,72000);
 assert.equal(rest(12000,6,5,true,true,6).pay,60000);
 for(const [attendance,employed] of [[false,true],[true,false],[false,false]]){
   const r=rest(10320,8,5,attendance,employed);assert.equal(r.pay,0);assert.equal(r.weekly,undefined);assert.equal(r.month,undefined);
 }
 assert.ok(rest(10320,9,5,true,true).error);
 const page=read('weekly-holiday-pay/index.html');
 assert.match(page,/id="hEmployed"/);assert.doesNotMatch(page,/계속 근무 예정/);
});
test('share and search metadata only describes live features, not removed tools or policy pages as apps',()=>{
 const home=read('index.html'),description=home.match(/<meta content="([^"]+)" name="description"\s*\/?>/)[1];
 assert.doesNotMatch(home,/만 나이까지/);
 assert.equal(home.match(/<meta content="([^"]+)" property="og:description"\s*\/?>/)[1],description);
 assert.equal(JSON.parse(home.match(/<script type="application\/ld\+json">(.*?)<\/script>/)[1]).description,description);
 for(const p of ['about','privacy','terms','contact']){
  const ld=JSON.parse(read(p+'/index.html').match(/<script type="application\/ld\+json">(.*?)<\/script>/)[1]);
  assert.deepEqual(ld['@graph'].map(x=>x['@type']),['BreadcrumbList']);
 }
});
