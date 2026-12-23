const pw=require('playwright'),path=require('node:path'),fs=require('node:fs'),{pathToFileURL}=require('node:url'),assert=require('node:assert/strict');
(async()=>{
const b=await pw.chromium.launch({executablePath:process.env.EDGE_PATH||'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',headless:true});
try{
let pg=await b.newPage({viewport:{width:1440,height:960}}),errors=[];
pg.on('pageerror',e=>{errors.push(e.message);console.log('ERROR',e.message.slice(0,220))});
pg.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(0,250))});
pg.setDefaultTimeout(5000);
const open=async f=>pg.goto(pathToFileURL(path.resolve(f)).href),out=process.env.TEST_OUT||path.resolve('../tmp/projeval-check');
fs.mkdirSync(out,{recursive:true});
await open('index.html');
const click=async a=>pg.locator('[data-act="'+a+'"]:visible').first().click();
const snap=async f=>pg.screenshot({path:path.join(out,f+'.png')});
await snap('home');console.log((await pg.locator('body').innerText()).slice(0,110));
await click('generate');await click('confirm');await snap('report');
for(let i=0;i<12;i++){await click('go'+i);console.log(i,(await pg.locator('main').innerText()).slice(0,22));if(i===4)await snap('risk')}
await click('go11');await snap('study');await click('go0');await click('why0');await click('close');
await click('save');await click('keep');
await click('go5');await click('opt');await click('go3');await click('tab11');
for(let a of ['xlsx','word','html','backup']){
await click('export');let [d]=await Promise.all([pg.waitForEvent('download'),pg.locator('dialog [data-act="'+a+'"]').click()]),f=path.join(out,'check'+path.extname(d.suggestedFilename()));await d.saveAs(f);console.log(a,fs.statSync(f).size)
}
await open(path.join(out,'check.html'));assert.match(await pg.locator('main').innerText(),/可行性研究报告/);
await open('index.html');await click('go0');await pg.fill('#desc','南京开咖啡店，预算50万元，贷款比例30%，5年内回本');await click('generate');await click('confirm');
console.log(await pg.evaluate(()=>[p.cap,p.industry,p.loan,m.npv]));
await click('go0');await pg.setViewportSize({width:390,height:844});await snap('mobile');
for(let i=0;i<12;i++){await pg.evaluate(n=>render(n),i);let sw=await pg.evaluate(()=>document.documentElement.scrollWidth);assert.ok(sw<392,'overflow '+i+' '+sw)}
await pg.setViewportSize({width:1440,height:960});await pg.evaluate(()=>render(0));
for(let f of [path.join(out,'check.xlsx'),path.join(out,'check.docx'),path.join(out,'check.json'),...[process.env.TEST_XLSX,process.env.TEST_PDF].filter(Boolean)]){
 await pg.setInputFiles('#upload',f);await pg.waitForSelector('dialog[open],#toast.show',{timeout:8000});console.log(path.extname(f),await pg.evaluate(()=>document.querySelector('dialog[open]')?.innerText.slice(0,65)||document.querySelector('#toast').innerText));if(f.endsWith('check.docx')||f.endsWith('check.xlsx'))assert.ok(await pg.evaluate(()=>Object.keys(course).every(k=>demoProject()[k]===tempP[k])&&tempP.study.demand==="7200"&&tempP.study.market===demoProject().study.market));if(f===process.env.TEST_XLSX)assert.match(await pg.locator('dialog').innerText(),/277 项相符，0 项差异/);await pg.evaluate(()=>{$('modal').close();$('toast').className=''})
}
await pg.evaluate(()=>apply(demoProject(),2));
assert.equal(await pg.locator('.chapter').count(),11);
await click('formatEng');assert.equal(await pg.locator('.chapter').count(),18);
assert.match(await pg.locator('.article').innerText(),/19　研究结论/);
await click('formatPro');await click('go11');
const put=async(k,v)=>pg.locator('[data-study="'+k+'"]').fill(String(v));
await put('demand',3600);await put('trend',0);
await pg.locator('#feas details summary').nth(1).click();
await pg.locator('[data-study="policyState"]').selectOption('存在障碍');
await put('policy','场地用途待变更');
await pg.locator('#feas details summary').nth(2).click();await put('rent',36);
await pg.locator('#feas details summary').nth(3).click();await put('machine',500);await put('build',2);
await pg.locator('#feas details summary').nth(4).click();await put('staff',15);await put('salary',10);
assert.match(await pg.locator('#preview').innerText(),/先解决关键障碍/);
await click('applyStudy');
assert.deepEqual(await pg.evaluate(()=>[p.cap,p.wages,p.fixed,p.build,m.rows.find(x=>x.i===3).units,Number(m.rows.find(x=>x.i===3).rev.toFixed(8))]),[1080,150,47,2,3600,316.8]);
assert.match(await pg.locator('main').innerText(),/场地用途待变更/);
await click('go11');await click('applyStudy');assert.equal(await pg.evaluate(()=>p.cap),1080);
await pg.reload();assert.equal(await pg.evaluate(()=>p.study.staff),'15');
await pg.evaluate(()=>apply(demoProject(),2));await pg.pdf({path:path.join(out,'print.pdf'),format:'A4',printBackground:true});
await pg.evaluate(()=>render(11));await pg.setViewportSize({width:390,height:844});await snap('research-mobile');
assert.deepEqual(errors,[])
}finally{await b.close()}
})().catch(e=>{console.error(e.message.slice(0,500));process.exitCode=1})
