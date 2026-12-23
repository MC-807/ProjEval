const pw=require('playwright'),path=require('node:path'),fs=require('node:fs'),{pathToFileURL}=require('node:url'),assert=require('node:assert/strict');
(async()=>{
 const b=await pw.chromium.launch({executablePath:process.env.EDGE_PATH||'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',headless:true});
 try{
 const page=await b.newPage({viewport:{width:1440,height:960},offline:true});
 const errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 const click=a=>page.locator('[data-act="'+a+'"]:visible').first().click();
 const out=process.env.TEST_OUT||path.resolve('../tmp/projeval-check');
 fs.mkdirSync(out,{recursive:true});
 const snap=n=>page.screenshot({path:path.join(out,n+'.png')});
 page.setDefaultTimeout(5000);
 await page.goto(pathToFileURL(path.resolve('index.html')).href);
 const log=fs.readFileSync('CHANGELOG.md','utf8');
 const tags=[...log.matchAll(/^## (v[\d.]+)/gm)].map(x=>x[1]);
 assert.ok((await page.innerText('.updateBar')).includes(tags[0]));
 await click('updates');
 assert.equal(await page.locator('.updates details').count(),tags.length-1);
 await page.locator('.updates summary').first().click();
 assert.ok((await page.innerText('.updates')).includes(tags[1]));
 await click('close');
 await page.fill('#desc','保留该段草稿');
 await page.locator('.hero [data-act=go9]').click();
 await snap('guide');
 page.once('dialog',d=>d.dismiss());
 await click('example1');await page.waitForSelector('.steps');await click('go0');
 assert.equal(await page.inputValue('#desc'),'保留该段草稿');
 await page.fill('#desc','');
 for(const [i,expected] of [[0,45000],[1,132],[2,216]]){
  await page.locator('.hero [data-act=go9]').click();await click('example'+i);
  assert.ok(await page.inputValue('#desc'));await click('generate');await click('confirm');
  const value=await page.evaluate(i=>[p.qty,p.wages,m.rows.find(v=>v.i===p.build+1).rev][i],i);
  assert.ok(Math.abs(value-expected)<1e-6,JSON.stringify({i,value,expected}));
  await click('go0')
 }
 await page.setViewportSize({width:375,height:812});
 const fits=async()=>assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
 await fits();await snap('mobile-workbench');
 await click('updates');await fits();await click('close');
 await page.locator('.hero [data-act=go9]').click();await fits();await snap('mobile-guide');
 await click('updates');await page.keyboard.press('Escape');await click('example0');await fits();
 assert.deepEqual(errors,[]);
 console.log('通过：离线更新摘要、历史版本、使用指南、三项示例测算、草稿保护和手机布局。')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
