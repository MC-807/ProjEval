'use strict';
function download(name,blob){
 let a=document.createElement('a');a.download=name.replace(/[\\/:*?"<>|]/g,'_');a.href=URL.createObjectURL(blob instanceof Blob?blob:new Blob([blob],{type:'text/plain;charset=utf-8'}));a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)
}
const xml=s=>'<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'+s;
function col(i){return (i>=26?col(Math.floor(i/26)-1):'')+String.fromCharCode(65+i%26)}
async function excel(){
 const z=new JSZip(),ns='http://schemas.openxmlformats.org/',rel=ns+'officeDocument/2006/relationships',ss=ns+'spreadsheetml/2006/main',pkg=ns+'package/2006/',mime='application/vnd.openxmlformats-officedocument.spreadsheetml.';
 let sheetsOut=[['项目参数',[['字段','输入值','单位','字段代码'],...Object.keys(course).map(k=>[label[k],p[k],unit[k],k]),...studyRows(p)]],...tables(m),['单因素敏感性',sensitivity()],['可研报告',[['章节','研究内容'],...reportText()]],['需求与销量',forecastTable(p,m)],['建设进度',planTable(p)]];
 let workbook='',rels='',types='';
 sheetsOut.forEach(([name,rows],i)=>{
 let id=i+1,path='worksheets/sheet'+id+'.xml';
 workbook+=`<sheet name="${esc(name)}" sheetId="${id}" r:id="r${id}"/>`;
 rels+=`<Relationship Id="r${id}" Type="${rel}/worksheet" Target="${path}"/>`;
 types+=`<Override PartName="/xl/${path}" ContentType="${mime}worksheet+xml"/>`;
 let data=rows.map((row,j)=>'<row r="'+(j+1)+'">'+row.map((v,k)=>{
 let ref=col(k)+(j+1);if(v==null)return '';
 return typeof v==='number'?`<c r="${ref}"><v>${v}</v></c>`:`<c r="${ref}" t="inlineStr"><is><t>${esc(v)}</t></is></c>`
 }).join('')+'</row>').join('');
 z.file('xl/'+path,xml(`<worksheet xmlns="${ss}"><sheetViews><sheetView workbookViewId="0"><pane xSplit="1" ySplit="1" topLeftCell="B2" state="frozen"/></sheetView></sheetViews><cols><col min="1" max="1" width="30" customWidth="1"/><col min="2" max="2" width="${i===0||name==='说明'?65:20}" customWidth="1"/><col min="3" max="70" width="20" customWidth="1"/></cols><sheetData>${data}</sheetData></worksheet>`))
 });
 z.file('[Content_Types].xml',xml(`<Types xmlns="${pkg}content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="${mime}sheet.main+xml"/>${types}</Types>`));
 z.file('_rels/.rels',xml(`<Relationships xmlns="${pkg}relationships"><Relationship Id="r0" Type="${rel}/officeDocument" Target="xl/workbook.xml"/></Relationships>`));
 z.file('xl/workbook.xml',xml(`<workbook xmlns="${ss}" xmlns:r="${rel}"><sheets>${workbook}</sheets></workbook>`));
 z.file('xl/_rels/workbook.xml.rels',xml(`<Relationships xmlns="${pkg}relationships">${rels}</Relationships>`));
 return z.generateAsync({type:'blob',compression:'DEFLATE'})
}
async function word(){
 const d=docx,para=(s,size=22,bold=false)=>new d.Paragraph({spacing:{after:140,before:bold?200:0},children:[new d.TextRun({text:String(s),font:'Microsoft YaHei',size,bold,color:bold?'443897':'192240'})]});
 let blocks=[para(p.name,38,true),para('可行性研究报告　·　'+reportMode(p)+'　·　'+assessment(p,m,o).headline,24,true)];
 for(let [h,v] of reportText()){blocks.push(para(h,28,true));for(let line of v.split('\n'))blocks.push(para(line))}
 for(let [h,rows] of [['需求与销量',forecastTable(p,m)],['建设进度',planTable(p)],...tables(m),['单因素敏感性',sensitivity()]]){
 blocks.push(para(h,28,true));
 for(let j=1;j<rows[0].length;j+=5){
 let tr=rows.map((row,i)=>new d.TableRow({tableHeader:!i,children:[row[0],...row.slice(j,j+5)].map((s,k)=>new d.TableCell({children:[para(typeof s==='number'?fmt(s):s??'—',17,!i||!k)]}))}));
 blocks.push(new d.Table({width:{size:100,type:d.WidthType.PERCENTAGE},rows:tr}),para(''))
 }}
 blocks.push(para('参数附录 · 用于重新测算',28,true));
 for(let k of Object.keys(course))blocks.push(para(label[k]+(unit[k]?'（'+unit[k]+'）':'')+' ['+k+'] = '+String(p[k]).replace(/[\r\n]/g,' '),18));
 for(let [title,value,,id] of studyRows(p))blocks.push(para(title+' ['+id+'] = '+value.replace(/[\r\n]/g,' '),18));
 let file=new d.Document({creator:'ProjEval',title:p.name,sections:[{children:blocks}]});
 return d.Packer.toBlob(file)
}
async function exportFile(type){
 if(type==='xlsx')return download(p.name+'.xlsx',await excel());
 if(type==='word')return download(p.name+'.docx',await word());
 if(document.querySelector('script[src]'))throw Error('请从仓库根目录的独立版 index.html 导出。');
 let dom=document.documentElement.cloneNode(true);
 for(let id of ['side','page','top','modal','toast'])dom.querySelector('#'+id).replaceChildren();
 dom.querySelector('#modal').removeAttribute('open');
 dom.querySelector('#seedData').textContent='window.snapshot='+JSON.stringify({p,o,mode,confirmed,review}).replaceAll('<','\\u003c');
 download(p.name+'-交互报告.html','<!doctype html>\n'+dom.outerHTML)
}
function parsed(s){return new DOMParser().parseFromString(s,'application/xml')}
async function unzip(file){
 let z=await JSZip.loadAsync(await file.arrayBuffer());
 if(Object.values(z.files).reduce((a,b)=>a+(b._data?.uncompressedSize||0),0)>50000000)throw Error('文件解压后过大');
 return z
}
function cleanP(q){
 q=upgradeProject(q);
 let a={};for(let [k,v] of Object.entries(course)){
 let x=q[k]??v;if(typeof v==='number')x=Number(x);else x=String(x).slice(0,5000);
 if(lists[k]&&!lists[k].includes(x))throw Error('请检查 '+label[k]);a[k]=x
 }if(q.study)a.study=normalizeStudy(q.study);return a
}
async function workbook(file){
 let z=await unzip(file),xmlFile=async n=>parsed(await z.file('xl/'+n).async('string'));
 let strings=z.file('xl/sharedStrings.xml')?[...(await xmlFile('sharedStrings.xml')).getElementsByTagName('si')].map(el=>el.textContent):[];
 let names=[...(await xmlFile('workbook.xml')).getElementsByTagName('sheet')].map(x=>x.getAttribute('name'));
 async function sheet(id){
 let cells={};for(let c of (await xmlFile('worksheets/sheet'+id+'.xml')).getElementsByTagName('c')){
 let t=c.getAttribute('t'),v=c.getElementsByTagName('v')[0]?.textContent;
 cells[c.getAttribute('r')]=t==='s'?strings[v]:t==='inlineStr'?c.textContent:v??''
 }return cells}
 let a=await sheet(1);
 if(a.D1==='字段代码'){
 let q={study:{}};for(let i=2;i<230;i++){let k=a['D'+i];if(Object.hasOwn(course,k))q[k]=a['B'+i];if(k?.startsWith('study_'))q.study[k.slice(6)]=a['B'+i]}return prepare({...cleanP(q),constraints:{}})
 }
 if(names[0]==='基础数据'&&names[15]==='汇总表'){
 return reconcileClass(sheet,a,names)
 }
 return prepare(readText(Object.values(a).join(' '),p))
}
async function readFile(f){
 if(f.size>15000000)throw Error('仅支持 15 MB 以内的文件');
 let ext=f.name.split('.').pop().toLowerCase(),t='';
 if(ext==='xlsx')return workbook(f);
 if(ext==='json'){
 let data=JSON.parse(await f.text()),q=cleanP(data.p||data);
 if(!data.p&&!data.cap)throw Error('请选择ProjEval项目备份');
 if(data.vault&&Array.isArray(data.vault)){
 let entries=data.vault.slice(0,100).map(x=>({n:String(x.n),p:cleanP(x.p),date:String(x.date)})).filter(x=>!Object.keys(validate(x.p)).length);
 q.importVault=entries
 }
 if(data.o){let next={...defaults};for(let k in next){let v=data.o[k];if(typeof v===typeof next[k]&&(typeof v!=='number'||Number.isFinite(v)&&v>=0))next[k]=v}
 if(next.step>=2&&next.high<=300&&next.low>=1&&next.maxDebt<=100&&goals.includes(next.goal)&&lists.count.includes(next.count)&&seq(next.weights).length===4)q.constraints=next}
 return prepare(q)
 }
 if(ext==='docx'){
 let z=await unzip(f);t=[...parsed(await z.file('word/document.xml').async('string')).getElementsByTagName('w:p')].map(x=>x.textContent).join('\n');
 let appendix=t.split('参数附录 · 用于重新测算').at(-1);
 if(appendix!==t){
 let data=Object.fromEntries([...appendix.matchAll(/\[([a-zA-Z_]+)\] = (.*)$/gm)].map(m=>[m[1],m[2]]));
 data.study=Object.fromEntries(Object.entries(data).filter(([k])=>k.startsWith('study_')).map(([k,v])=>[k.slice(6),v]));
 if(Object.keys(course).every(k=>Object.hasOwn(data,k)))return prepare({...cleanP(data),constraints:{}});
 }
 }
 else if(ext==='pdf'){
 let pdf=await pdfjsLib.getDocument({data:new Uint8Array(await f.arrayBuffer()),isEvalSupported:false,useSystemFonts:true}).promise;
 for(let i=1;i<=Math.min(100,pdf.numPages);i++){let page=await pdf.getPage(i);t+=(await page.getTextContent()).items.map(x=>x.str+(x.hasEOL?'\n':'')).join('')+'\n'}await pdf.destroy();
 }else t=await f.text();
 if(t.trim().length<4)throw Error('没有提取到有效文字，扫描件请先识别文字');
 if(view===10){$('question').value=t.slice(0,18000);return}
 prepare(readText(t.slice(0,100000),p))
}
let endpoint='http://localhost:11434/v1/chat/completions',modelName='';
function assistantPage(){return title('智能助手','可选功能 · 使用兼容 Chat Completions 的本地或远程服务。')+panel('连接与资料',`<p>离线计算无需配置。下方信息仅在点击相应按钮后发送至指定服务。远程服务可能计费，浏览器访问需服务支持跨域。请使用自己的临时密钥。</p>
 <div class="fields"><label>服务端点<input id="endpoint" value="${esc(endpoint)}"></label><label>模型名称<input id="model" value="${esc(modelName)}" placeholder="服务中的模型 ID"></label><label>临时密钥<input autocomplete="off" type="password" id="token"></label></div>
 <textarea id="question" rows="6" placeholder="粘贴资料、输入问题，或导入有文本层的 PDF、Word、TXT"></textarea>
 <div class="choices">${btn('读取资料','import','Upload')+btn('提取参数','extract','ScanLine')+btn('咨询当前方案','ask','Sparkles')+btn('撰写补充分析','write','FileText','primary')}</div>
 <p>提取发送文本和字段说明；咨询和撰写另附项目参数及财务指标。回答不会自动更改财务公式。</p><label><input type="checkbox" id="allow"> 已核实服务地址，同意本次发送及可能产生的费用</label><div id="answer" class="article break"></div>`)}
async function ask(kind){
 if(!$('allow').checked)throw Error('请先确认数据发送范围');
 endpoint=$('endpoint').value.trim();modelName=$('model').value.trim();let u=new URL(endpoint);
 if((u.protocol!=='https:'&&!(u.protocol==='http:'&&['localhost','127.0.0.1'].includes(u.hostname)))||!modelName)throw Error('请使用 HTTPS 或本机服务并指定模型');
 let token=$('token').value,context=kind==='extract'?'把资料提取为单个 JSON 对象。只包含明确给出的值，金额万元，比例用百分数。字段为 '+JSON.stringify(label):'当前输入及结果 '+JSON.stringify({p,summary:tables(m)[0]})+(kind==='write'?' 分析市场、建设必要性、风险与优化建议。不编造来源或更改数值。':' 回答用户问题并区分已知事实和假设。');
 $('allow').checked=false;$('answer').textContent='正在请求模型…';
 try{let res=await fetch(endpoint,{method:'POST',redirect:'error',signal:AbortSignal.timeout(75000),headers:{'Content-Type':'application/json',...(token?{Authorization:'Bearer '+token}:{})},body:JSON.stringify({model:modelName,messages:[{role:'system',content:context},{role:'user',content:$('question').value||'请分析当前项目'}]})});
 if(!res.ok)throw Error('请求失败 '+res.status);
 let text=(await res.json()).choices[0].message.content;
 $('answer').innerHTML='<p>'+esc(text)+'</p>';
 if(kind==='extract'){let v=JSON.parse(text.slice(text.indexOf('{'),text.lastIndexOf('}')+1));changeSet=cleanP({...p,...v,source:'模型提取，未提供项沿用原参数，需复核'});$('answer').innerHTML+=btn('复核参数','aiApply')}
 if(kind==='write'){review=text;save();$('answer').innerHTML+='<p>已附到本次报告，参数改变后自动移除。</p>'}
 }catch(e){$('answer').textContent='未获得有效回答，请检查跨域设置、网络、密钥和模型名称。'+e.message}
}
