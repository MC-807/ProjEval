const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const src=['engine','decision','data'].map(f=>fs.readFileSync(path.join(__dirname,'../site/'+f+'.js'),'utf8')).join('\n');
const {calc,course,simple,preset,validate,stats,templates,optimize,simulate,defaults,reverse,readText,checks,audit}=vm.runInNewContext(src+'\n;({calc,course,simple,preset,validate,stats,templates,optimize,simulate,defaults,reverse,readText,checks,audit})');
const near=(a,b,d=1e-6)=>assert.ok(Math.abs(a-b)<d,a+' vs '+b);
for(const [price,npv] of [[60,267.95],[50,-49.04]])near(calc({...simple,price}).npv,npv,.005);
const m=calc(course);
for(const [k,b] of Object.entries({npv:4449.484639258445,irr:23.9043353682,pay:4.5726664646862,dyn:5.143106434741094,total:8152.951397555556,ci:183.244,peak:1961.707397556,capital:4193.3122192667,roe:75.53501080004,roi:53.26677190018,profit:10328.42725658}))near(m[k],b);
near(m.before.npv,6645.508728043669);near(m.ebefore.npv,8045.44960365);near(m.equity.npv,5849.425514868);near(m.atFull.bep,17.9807916988);
[-3004,-3004,-1189.374064,2072.091467,2839.072253,3992.219705,9198.964465].forEach((v,i)=>near(m.c[i],v));
for(let ind of Object.keys(templates))for(let repay of ['等额本金','等额本息','到期还本','自定义']){
 let p={...preset(ind),repay};p.plan=Array(p.term).fill(100/p.term).join(',');
 assert.equal(Object.keys(validate(p)).length,0);let a=calc(p);assert.ok(Number.isFinite(a.npv));for(let [k,v] of audit(p,a))near(v,0);
 near(a.npv,calc({...p,loan:0}).npv);
}
assert.equal(stats([-100,230,-132],.1).irr,null);
assert.equal(stats([-50,10,0],0).pay,null);
assert.equal(calc({...simple,discount:0}).npv,600);
assert.ok(validate({...simple,price:NaN}).price);
assert.equal(optimize(course,{...defaults,budget:1}).options.length,0);
for(let x of optimize(course,defaults).options)assert.equal(x.q.price,course.price);
near(calc({...course,price:reverse(course,'price','npv',0)}).npv,0);
assert.equal(simulate(simple,defaults).loss,simulate(simple,defaults).loss);
let p=readText('南京咖啡店，预算 50 万元，贷款比例 30%，5 年内回本',course);
near(calc(p).total,50,.0001);assert.equal(p.constraints.budget,50);assert.equal(p.constraints.maxPay,5);assert.ok(optimize(p,{...defaults,...p.constraints}).options.every(z=>z.m.total<=50.0001));assert.equal(p.loan,30);assert.equal(p.limit,5);assert.equal(p.industry,'餐饮门店');
assert.equal(checks({...course,limit:3},m)[2].pass,false);
assert.equal(readText('总投资 8,152.95 万元，其中建设投资 6,008.00 万元',course).cap,6008);assert.equal(readText('咖啡店，每天150杯，客单价30元，月租金1万元',course).fixed,12);console.log('通过：四年期简例与完整工作簿、8 类模板 × 4 种还本、内部平衡、约束、反求、模拟及中文描述。');
