'use strict';
const $=id=>document.getElementById(id),esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmt=(x,n=2)=>Number.isFinite(x)?(Math.abs(x)<1e-8?0:x).toLocaleString('zh-CN',{minimumFractionDigits:n,maximumFractionDigits:n}):'—';
const icon=(n,s=17)=>`<svg width="${s}" height="${s}" viewBox="0 0 24 24" stroke="currentColor" fill="none" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">${(icons[n]||[]).map(([tag,a])=>'<'+tag+' '+Object.entries(a).map(([k,v])=>k+'="'+v+'"').join(' ')+'/>').join('')}</svg>`;
const btn=(t,a,i='',c='')=>`<button type="button" class="${c}" data-act="${a}">${i?icon(i):''}${esc(t)}</button>`;
const opts=(ls,v)=>ls.map(x=>`<option ${x==v?'selected':''}>${esc(x)}</option>`).join('');
const badge=(v,t)=>`<span class="${v==null?'tag':v?'ok':'warn'}">${esc(t??(v==null?'不适用':v?'达标':'未达标'))}</span>`;
function table(rows){return '<div class="scroll"><table>'+rows.map((row,i)=>'<tr>'+row.map(v=>{let tag=i?'td':'th';return '<'+tag+'>'+esc(typeof v==='number'?fmt(v):v??'—')+'</'+tag+'>'}).join('')+'</tr>').join('')+'</table></div>'}
const panel=(t,h,action='')=>`<section class="panel"><div class="spread"><h2>${esc(t)}</h2>${action}</div>${h}</section>`;
const title=(t,s='',a='')=>`<div class="spread head"><div><h1>${esc(t)}</h1>${s?'<p>'+esc(s)+'</p>':''}</div><div class="row">${a}</div></div>`;
const pages=[['工作台','House'],['项目参数','Settings2'],['评估报告','FileText'],['财务附表','FileSpreadsheet'],['风险分析','ChartSpline'],['方案寻优','Target'],['方案对比','Scale'],['项目档案','FolderOpen'],['测算复核','ClipboardCheck'],['使用指南','BookOpen'],['智能助手','Sparkles'],['可研分析','Layers']];
let p=demoProject(),o={...defaults},vault=[],mode='标准模式',view=0,m,previous=null,timer,opt,risk,slide=0,tab=0,desc='',editor=null,review='',confirmed=false,tempP,origins={},busy=false;
const archive=!!window.snapshot,key='hengce:2026:v1'+(archive?':snapshot':'');
function upgradeProject(old){
 let q={...old};
 if(q.mode==='\u8bfe\u7a0b\u6559\u5b66')q.mode='历史口径';
 for(let k of ['name','source'])q[k]=String(q[k]||'').replace(/\u8bfe\u5802/g,'示例').replace(/\u5b66\u751f\u7248\u624b\u518c 5A/g,'四年期算例');
 return q
}
function load(){
 try{let s=window.snapshot||JSON.parse(localStorage.getItem(key));if(s&&s.p&&!Object.keys(validate(s.p)).length){p=upgradeProject(s.p);o={...o,...s.o};vault=(s.vault||[]).map(x=>({...x,p:upgradeProject(x.p)}));mode=s.mode||mode;confirmed=!!s.confirmed;review=s.review||'';origins=s.origins||{};if(archive)view=2}
 document.documentElement.classList.toggle('dark',localStorage.getItem('hc-dark')==='true')}catch{}
}
function save(){if(archive)return;try{localStorage.setItem(key,JSON.stringify({p,o,vault,mode,confirmed,origins,review}))}catch{tell('本机存储空间不足，请下载备份')}}
function tell(t){let el=$('toast');el.textContent=t;el.className='show';clearTimeout(timer);timer=setTimeout(()=>el.className='',3500)}
function modal(t,h){$('modal').innerHTML=`<div class="spread"><h2>${esc(t)}</h2>${btn('','close','X','icon')}</div>${h}`;if(!$('modal').open)$('modal').showModal()}
function frame(){
 $('side').innerHTML=`<div class="brand"><svg viewBox="0 0 42 42" width="38" height="38"><rect width="42" height="42" rx="12" fill="#5944d1"/><path fill="#fff" d="M9 23l6-5v14H9zm9-5 6-5v19h-6zm9-6 6-5v25h-6z"/><path fill="#68e4c9" d="m8 12 7-5v7l-7 5z"/></svg><div>ProjEval<small>项目可行性研究</small></div>${btn('','menu','X','mobile icon')}</div>${btn('新建项目','new','Plus','new')}${[0,1,11,2,3,4,5,6,7,8,9,10].map(n=>{const [t,i]=pages[n];return (n===0?'<p>项目评估</p>':n===4?'<p>分析与决策</p>':n===7?'<p>工具与资料</p>':'')+btn(t,'go'+n,i,n===view?'on':'')}).join('')}<div class="grow"></div><div class="status">${icon('CircleCheck',15)}　${archive?'离线报告 · 临时修改':esc(releases[0].version)+' · 本地自动保存'}</div>`;
 $('top').innerHTML=`<div class="row">${btn('','menu','Menu','mobile icon')}<strong>${pages[view][0]}</strong><span class="crumb">　/　${esc(p.name.slice(0,26))}</span></div><div class="tools">${btn('反馈','feedback','MessageSquare','text desktop')}${btn('','dark',document.documentElement.classList.contains('dark')?'Sun':'Moon','icon')}${btn('保存方案','save','Save','small')}${btn('导出报告','export','Download','primary')}</div>`;
}
function chart(a,b=[],labels=[],kind='bar'){
 const w=630,h=259,l=72,r=12,top=15,base=222,vals=a.concat(b),lo=Math.min(0,...vals),hi=Math.max(1,...vals),dx=(w-l-r)/a.length,
 x=i=>l+dx*(i+.5),y=v=>base-(v-lo)/(hi-lo)*(base-top),d='M'+b.map((v,i)=>x(i)+','+y(v)).join(' L');
 return `<svg class="chart" viewBox="0 0 ${w} ${h}" role="img" aria-label="${kind==='hist'?'模拟分布':'数值对比图'}">${[0,1,2,3,4].map(k=>{let v=lo+(hi-lo)*k/4;return `<path stroke="var(--line)" stroke-dasharray="4 4" d="M${l} ${y(v)}H618"/><text x="61" y="${y(v)+5}" text-anchor="end">${fmt(v,Math.abs(hi-lo)<5?1:0)}</text>`}).join('')}<path stroke="var(--sub)" opacity=".45" d="M${l} ${y(0)}H618"/>${a.map((v,i)=>`<rect x="${x(i)-dx*.26}" y="${Math.min(y(v),y(0))}" width="${dx*.52}" height="${Math.abs(y(v)-y(0))}" rx="${Math.min(dx*.08,4)}" fill="${v<0?'#e39562':'var(--chart)'}" opacity=".9"><title>${esc(labels[i]??i)} · ${fmt(v)}</title></rect>${i%Math.ceil(a.length/8)===0?`<text x="${x(i)}" y="246" text-anchor="middle">${esc(labels[i]??('第'+i+'年'))}</text>`:''}`).join('')}${b.length?`<path d="${d}" stroke="#20ae98" stroke-width="3" fill="none"/>`+b.map((v,i)=>`<circle cx="${x(i)}" cy="${y(v)}" r="4.5" fill="var(--paper)" stroke="#20ae98" stroke-width="3"><title>${fmt(v)}</title></circle>`).join(''):''}</svg>`
}
function cashChart(){
 return `<div class="legend"><i class="dot"></i>税后净现金流　<i class="dot alt"></i>累计现金流　　单位：万元</div>`+chart(m.c,m.series.map(x=>x.cum))
}
function kpis(){
 return '<div class="panel kpi">'+checks(p,m).slice(0,4).map((x,i)=>`<button data-act="why${i}"><small>${['净现值 NPV','内部收益率 IRR','静态回收期','动态回收期'][i]} ${icon('CircleHelp',14)}</small><strong>${x.v==null?(i===1?'待核查':'未回收'):fmt(x.v)+(x.u==='%'?'%':'')}${x.u==='%'||x.v==null?'':' <span>'+x.u+'</span>'}</strong><span class="${x.pass?'good':'bad'}">${icon(x.pass?'CircleCheck':'TriangleAlert',13)} ${x.pass?'达标':'未达标'}　${x.down?'≤':'≥'} ${x.b} ${x.u}</span></button>`).join('')+'</div>'
}
function status(){
 let failed=assessment(p,m,o).finance.map(title=>({title}));
 return (confirmed?'':'初步测算 · ')+(failed.length?failed.map(x=>x.title).join('、')+'未达标':'适用财务指标均达标')
}
function home(){
 let wave=Array.from({length:24},(_,i)=>`<path d="M0 ${135+5*i}C250 ${120+i*4} 270 ${-96+7*i} 500 ${60+3*i}S780 ${118-9*i} 900 4"/>`).join('');
 return updateBanner()+`<section class="hero"><svg class="wave" viewBox="0 0 900 250" preserveAspectRatio="none" fill="none" stroke="#c8d1ff" stroke-width="1">${wave}</svg><div class="spread"><h1>新建项目评估</h1><div class="row">${btn('使用说明与示例','go9','BookOpen','text')}${btn('载入案例','new','Library','text')}</div></div><p>输入需求或同时导入多份资料，自动核对参数、比较方案并生成可研报告。</p><div class="prompt"><textarea id="desc" aria-label="项目描述" placeholder="例如，咖啡店预算30万，月租8000元，每天卖150杯，全年营业300天，单价18元，三年内回本">${esc(desc)}</textarea>${btn('导入资料','import','Upload','small')}<select id="mode" aria-label="生成模式">${opts(['极速模式','标准模式','专业模式'],mode)}</select>${btn('一键生成方案','generate','Sparkles','primary')}</div><div class="intakeHelp">支持 Word、Excel、PDF 和文本混合导入，资料在本机处理。${btn('试用咖啡店示例','coffee','','text')}</div></section>
 <div class="spread head"><div class="row"><h2>${esc(p.name)}</h2><span class="tag">${esc(p.mode)}</span></div><div class="row">${btn('编辑参数','go1','Settings2','text')}${btn('可研分析','go11','Layers','text')}${btn('查看报告','go2','ArrowRight','small')}</div></div>${kpis()}<div class="two">${panel('项目现金流',cashChart(),btn('逐年明细','tab11','ArrowUpRight','text'))}${panel('项目概览',[['总投资',fmt(m.total)+' 万元'],['资本金',fmt(m.capital)+' 万元'],['建设期 / 运营期',p.build+' 年 / '+p.years+' 年'],['折现率',p.discount+'%'],['最低偿债备付率',m.minDS==null?'不适用':fmt(m.minDS)+' 倍']].map(([t,v])=>`<div class="check"><small>${t}</small><strong>${v}</strong></div>`).join('')+`<div class="band">${esc(assessment(p,m,o).headline)} · ${status()}</div>`,btn('寻优','go5','Target','text'))}</div>${panel('快速试算',slider(),btn('对比方案','go6','Scale','text'))}`
}
function slider(){return `<p>调整单价查看净现值变化，原方案保持不变。年度收入覆盖值同步按比例试算。</p><div class="row"><input type="range" id="trial" min="-40" max="40" value="0" aria-label="售价变化"><strong id="trialVal">0%　净现值 ${fmt(m.npv)} 万元</strong>${btn('应用变化','applyTrial','','small')}</div>`}
function fields(g,obj,errors={}){
 let name=Object.keys(groups)[g];
 return `<p>${notes[g]}</p><div class="fields">`+groups[name].map(k=>{
 let hint=label[k],v=obj[k],type=typeof (k in course?course:defaults)[k]==='number'?'number':'text';
 if(k==='qty')hint=({'餐饮门店':'年客流（单）','互联网软件':'年付费用户数','新能源':'年发电量（万千瓦时）','房地产':'年可售面积（平方米）','基础设施':'年通行量（万车次）','商业零售':'年成交笔数'})[obj.industry]||hint;
 return `<label class="${errors[k]?'invalid':''}">${hint}${unit[k]?'（'+unit[k]+'）':''}${lists[k]?`<select data-key="${k}">${opts(lists[k],v)}</select>`:`<input data-key="${k}" value="${esc(v)}" type="${type}" step="any">`}${esc(errors[k]||'')}</label>`
 }).join('')+'</div>'
}
function collect(obj){
 let q={...obj};document.querySelectorAll('main [data-key]').forEach(el=>{let k=el.dataset.key;q[k]=typeof obj[k]==='number'?(el.value===''?NaN:Number(el.value)):el.value.trim()});return q
}
function edit(errors={}){
 let q=editor||p;
 return title('项目参数','金额统一为万元。修改后点击下方按钮重新计算。',btn('从文件导入','import','Upload'))+
 Object.keys(groups).slice(0,6).map((g,i)=>`<details ${i<2||groups[g].some(k=>errors[k])?'open':''}><summary>${g}</summary>${fields(i,q,errors)}</details>`).join('')+`<div class="panel sticky spread"><small>${Object.keys(errors).length?'请修正红色标注的参数':'有效修改将保留上一个版本，方便撤销。'}</small><div class="row">${btn('放弃修改','discard')+btn('保存并生成方案','apply','Sparkles','primary')}</div></div>`
}
function sheetView(){
 const t=tables(m);
 return title('财务附表','金额单位为万元，收益率及负荷以百分数列示。',btn('导出全部附表','xlsx','Download'))+
 '<div class="choices">'+t.map(([n],i)=>btn(n,'tab'+i,'','small '+(tab===i?'active':''))).join('')+'</div>'+
 panel(t[tab][0],table(t[tab][1])+`<p>${esc(p.source)}。横线表示该年度无对应项目、无解或未回收。</p>`)+panel('自动核验',audit(p,m).map(([k,x])=>`<div class="check">${k}${badge(x<.005,x<.005?'通过':'差额 '+fmt(x))}</div>`).join('')+`<p>核验范围为模型内部等式，不替代对原始资料的独立复算。</p>`,btn('导入 Excel 对账','import','ClipboardCheck','text'))
}
function why(i){
 let x=checks(p,m)[i],lines=m.series.map(r=>['第'+r.i+'年',r.post,r.pv,r.cum,r.dcum]);
 let z=i===3?'dcum':'cum',v=m.series.findIndex((r,k)=>k&&r[z]>=0&&m.series[k-1][z]<0);
 let f=['NPV = Σ CFₜ ÷ (1 + i)ᵗ。按 '+p.discount+'% 折现后，将各年度现值相加。','IRR 使净现值为零。'+(m.irr!=null?'代回公式后，净现值为 '+fmt(pv(m.c,m.irr/100),6)+' 万元。':m.why),'累计净现金流首次转正，按当年均匀回收插值。','累计折现净现金流首次转正，按当年均匀回收插值。'][i];
 if(i>=2&&v>0)f+=' '+(v-1)+' + '+fmt(-m.series[v-1][z])+' ÷ '+fmt(m.series[v][i===2?'post':'pv'])+' = '+fmt(x.v)+' 年。';
 modal(x.title+'　'+fmt(x.v)+' '+x.u,`<p>${f}</p><div class="band">标准为 ${x.down?'≤':'≥'} ${x.b} ${x.u}　${x.pass?'达标':'未达标'}。数据来自项目投资现金流表。</div>`+table([['时点','税后流量','折现流量','累计','累计现值'],...lines])+btn('打开附表','tab11','FileSpreadsheet'))
}
function sensitivity(){
 let keys=['price','qty','mat','cap'],levels=[-.2,-.1,0,.1,.2];
 return [['变动因素','−20%','−10%','基准','+10%','+20%'],...keys.map((k,i)=>[['售价','销量','成本组合','建设投资'][i],...levels.map(v=>{let q=change(p,k,v);return validate(q).cap?'超出边界':calc(q,true).npv})])]
}
function riskView(){
 let s=sensitivity(),body='';
 if(risk){
 let {values:v,pct,loss,short,hit,pays,pay}=risk,lo=v[0],step=(v.at(-1)-lo)/12||1,hist=Array(12).fill(0);
 for(let z of v)hist[Math.min(11,Math.floor((z-lo)/step))]++;
 body=panel('模拟净现值分布',`<p>横轴为净现值区间下界（万元），纵轴为模拟次数。</p>`+chart(hist,[],hist.map((_,i)=>fmt(lo+i*step,0)),'hist')+table([['模拟结果','5% 分位','中位数','95% 分位'],['净现值（万元）',...pct],['已回收样本的回收期（年）',...pay]])+`<div class="band">净现值为负 ${fmt(loss)}%　资金缺口 ${fmt(short)}%　按最低收益率折现后净现值非负 ${fmt(hit)}%　未回收 ${v.length-pays.length} 次</div>`)
 }
 return title('风险分析','在同一组假设下比较收益波动与资金压力。')+panel('单因素敏感性 · 税后净现值（万元）',table(s)+slider())+
 panel('双因素压力测试',table([['售价 ＼ 销量',...[-20,-10,0,10,20].map(v=>v+'%')],...[-20,-10,0,10,20].map(v=>[v+'%',...[-20,-10,0,10,20].map(a=>calc(change(change(p,'price',v/100),'qty',a/100),true).npv)])])+'<p>售价与销量独立变动，其他参数保持不变。经营成本覆盖序列随销量同比变化。</p>')+
 panel('蒙特卡洛模拟',fields(7,o)+btn('运行模拟','simulate','Shuffle','primary'))+body
}


function plot(){
 let a=opt.options,f=opt.frontier,x0=Math.min(...a.map(x=>x.risk)),x1=Math.max(...a.map(x=>x.risk)),y0=Math.min(...a.map(x=>x.m.npv)),y1=Math.max(...a.map(x=>x.m.npv));
 let x=v=>65+520*(v.risk-x0)/(x1-x0||1),y=v=>198-170*(v.m.npv-y0)/(y1-y0||1);
 return `<svg class="chart" viewBox="0 0 630 245"><path d="M60 10V205H610" fill="none" stroke="var(--line)"/><text x="0" y="28">${fmt(y1,0)}</text><text x="0" y="199">${fmt(y0,0)}</text><text x="60" y="230">${fmt(x0,0)}</text><text x="560" y="230">${fmt(x1,0)}</text><text x="238" y="230">压力损失（万元）</text>${a.map(z=>`<circle cx="${x(z)}" cy="${y(z)}" r="4" fill="var(--chart)" opacity=".48"><title>投资 ${fmt(z.q.cap)}，净现值 ${fmt(z.m.npv)}，压力损失 ${fmt(z.risk)}</title></circle>`).join('')}<polyline points="${f.map(z=>x(z)+','+y(z)).join(' ')}" fill="none" stroke="#159f8a" stroke-width="2"/>${f.map(z=>`<circle cx="${x(z)}" cy="${y(z)}" r="5" fill="#159f8a"/>`).join('')}</svg>`
}
function recommendations(){
 if(!opt)return '';
 let {tried,options,picks,problems}=opt;
 return panel('备选方案',`<p>${o.budget?'预算上限 '+fmt(o.budget)+' 万元。':''}${o.maxPay?'静态回收不超过 '+o.maxPay+' 年。':''}搜索 ${tried} 种组合，${options.length} 种满足约束。${Object.entries(problems).map(([n,v])=>n+'排除 '+v+' 种').join('，')}。同一方案可能违反多项约束。</p>`+(picks.length?compareRows([{n:'原方案',p,m},...picks.map(({name,item})=>({n:name,p:item.q,m:item.m}))])+`<div class="choices noPrint">${picks.map(({name},i)=>btn('采用'+name,'take'+i,'Check',i?'':'primary')).join('')}</div><p>仅在设定网格中排序。综合均衡按净现值、单位投资净现值、回收速度、抗压能力分别赋权 35%、20%、15%、30%，其余候选依次按不同偏好去重。通过约束不代表达到全部评价基准。</p>`:'<div class="band">没有满足约束的方案。请检查资金缺口或调整上限后重试。</div>'),btn('修改约束','go5','Settings2','text noPrint'))
}
function optView(){
 return title('方案寻优','锁定不允许调整的变量，在可行范围内比较方案。')+panel('目标与约束',fields(6,o)+`<div class="row">${['cap','qty','loan','price','mat'].map(k=>`<label><input type="checkbox" value="${k}" name="lock" ${o.locks.split(',').includes(k)?'checked':''}> 锁定${label[k]}</label>`).join('')}</div><p>投资按比例联动产能、工资、设备与预备费。锁定销量时同时固定投资规模。建设借款比例按 10 个百分点取样，并保留原值。</p>`+btn('重新寻优','opt','Target','primary'))+
 recommendations()+(opt?.options.length?panel('帕累托前沿 · 净现值与压力损失',plot()+`<p>纵轴为税后净现值，绿点为非支配方案。压力损失为售价与销量同时下跌 ${o.priceRisk}% 和 ${o.qtyRisk}% 后，负净现值与最大现金缺口的绝对值之和，再加总投资 × 建设借款比例 × 8% 的融资惩罚。该指标用于情景排序。</p>`):'')+
 panel('反向求解',`<div class="row">调整<select id="variable">${opts(['含税单价','设计销量','建设投资','单位材料成本'],'')}</select>使<select id="target">${opts(['净现值（万元）','静态回收期（年）','内部收益率（%）'],'')}</select>达到<input id="aim" type="number" value="0" style="width:100px">${btn('求解','solve','Calculator')}</div><div id="solution"></div><p>单独改变一个变量，按当前值的 0 至 8 倍附近搜索。结果需复核实际市场可行性。</p>`)
}
function compareRows(a){
 let specs=[['建设投资',x=>x.p.cap],['总投资',x=>x.m.total],['借款占比 %',x=>x.p.loan],['单价（元）',x=>x.p.price*10000],['设计销量',x=>x.p.qty],['年工资',x=>x.p.wages],['单位材料（元）',x=>x.p.mat*10000],['净现值',x=>x.m.npv,1],['IRR %',x=>x.m.irr,1],['静态回收期',x=>x.m.pay,-1],['动态回收期',x=>x.m.dyn,-1],['最低偿债备付率',x=>x.m.minDS,1]];
 let ok=a.every(x=>x.p.mode===p.mode&&x.p.discount===p.discount&&x.p.years+x.p.build===p.years+p.build);
 return (ok?'':'<p class="bad">评价口径、期限或折现率不同，暂不标记优劣。</p>')+table([['指标',...a.map(x=>x.n)],...specs.map(([t,fn,d])=>{let vs=a.map(fn),best=Math.max(...vs.filter(x=>x!=null).map(x=>x*d));return [t,...vs.map(v=>(ok&&d&&v!=null&&v*d===best&&vs.some(x=>x!=null&&Math.abs(x-v)>1e-6)?'★ ':'')+fmt(v))]})])
}
function library(compare){
 let a=vault.filter(x=>x.include!==false);
 return title(compare?'方案对比':'项目档案',compare?'星号标出同口径下较优的指标。勾选档案以加入比较。':'方案保存在本机浏览器。跨设备使用请下载备份。',btn('保存当前方案','save','Save','primary')+btn('导入','import','Upload')+btn('下载备份','backup','Download'))+
 (compare?panel('并排核对',a.length?compareRows([{n:'当前',m,p},...a.map(x=>({n:x.n,m:calc(x.p),p:x.p}))]):'<p>请保存不同方案，或从自动寻优结果中选择。</p>',btn('自动寻优','go5','Target','text')):'')+
 panel('我的方案',vault.map((x,i)=>`<div class="check"><label class="break"><input type="checkbox" data-compare="${i}" ${x.include!==false?'checked':''}> ${esc(x.n)}<small>${esc(x.p.mode)} · ${esc(x.date)}</small></label><div class="row">${btn('载入','restore'+i,'','small')+btn('','del'+i,'Trash2','icon')}</div></div>`).join('')||'<p>还没有保存的方案。当前草稿会单独暂存。</p>',btn('撤销上次操作','undo','Undo2','text'))
}
function financialText(){
 const f=m.atFull,failed=assessment(p,m,o).finance,goal=p.annual?null:reverse(p,'price','npv',0);
 let result=[
 ['项目概况',p.name+'，'+p.industry+'。'+(p.location?'地点为'+p.location+'。':'')+'采用'+p.mode+'口径，建设 '+p.build+' 年，运营 '+p.years+' 年。'+p.note],
 ['建设背景与市场假设','按年设计销量 '+fmt(p.qty)+' '+p.unit+'、含税单价 '+fmt(p.price,5)+' 万元测算。运营负荷为 '+p.load+'%，后续沿用末值。'+(p.annual?'收入使用逐年覆盖值。':'')+'市场需求与建设必要性须结合订单、客流或行业资料核实。'],
 ['建设规模与资金筹措','建设投资 '+fmt(p.cap)+' 万元，建设期利息 '+fmt(m.ci)+' 万元，峰值流动资金 '+fmt(m.peak)+' 万元，总投资 '+fmt(m.total)+' 万元。建设借款占比 '+p.loan+'%，采用'+p.repay+'。'],
 ['盈利能力与偿债能力','项目税后净现值 '+fmt(m.npv)+' 万元，内部收益率 '+(m.irr==null?m.why:fmt(m.irr)+'%')+'，净年值 '+fmt(m.nav)+' 万元。最高负荷首年的总投资收益率 '+fmt(m.roi)+'%，资本金净利润率 '+fmt(m.roe)+'%。最低利息备付率 '+fmt(m.minIC)+'，最低偿债备付率 '+fmt(m.minDS)+'。'],
 ['风险与盈亏平衡','最高负荷首年的盈亏平衡负荷为 '+(f.bep==null?'无法按当前数据分解':fmt(f.bep)+'%')+'。'+(goal!=null?'保持其他输入不变，净现值为零时，含税单价约为 '+fmt(goal,6)+' 万元。':'')+(risk?'在 '+o.count+' 次模拟中，负净现值占 '+fmt(risk.loss)+'%，出现资金缺口占 '+fmt(risk.short)+'%。价格、销量、成本及投资使用独立对称三角分布，波动上限分别为 '+[o.priceRisk,o.qtyRisk,o.costRisk,o.capRisk].join('%、')+'%，随机种子 '+o.seed+'。':'')],
 ['方案比选',opt?.picks.length?opt.picks.map(({name,item:x})=>name+'方案的建设投资为 '+fmt(x.q.cap)+' 万元，借款占比 '+x.q.loan+'%，净现值 '+fmt(x.m.npv)+' 万元。').join('\n'):'当前约束下尚无可推荐的备选方案。'],
 ['综合评价与建议',(failed.length?'优先复核未达标项，逐一测试缩减投资、调整售价或延长还款期的可行性。':'进一步核实销售假设，并检查压力情景中的资金需求。')+(m.minCash<-.01?'累计最大资金缺口 '+fmt(-m.minCash)+' 万元。':'')],
 ['资料来源与边界',p.source+'。'+(p.mode==='历史口径'?'按历史表的实际所得税计算项目现金流，末期流贷依原表未扣还本。':'项目税后现金流采用不计融资利息的调整所得税。流资贷款在期末偿清。')+'采用'+p.timing+'，经营现金流年末归集。横线表示未回收、无可用解或不适用。']
 ];
 if(review)result.push(['补充分析（模型生成，待复核）',review]);return result
}
function reportText(){return studyChapters(p,m,financialText(),o)}
function printTables(){return tables(m).slice(1).map(([n,t])=>{let out='';for(let i=1;i<t[0].length;i+=6)out+='<div class="sheet"><h3>'+n+'</h3>'+table(t.map(a=>[a[0],...a.slice(i,i+6)]))+'</div>';return out}).join('')}
function report(){
 let rows=[['指标','实测','基准','结论'],...checks(p,m).map(x=>[x.title,x.v==null?(x.down?'未回收':'—'):fmt(x.v)+x.u,(x.down?'≤ ':'≥ ')+x.b+x.u,x.pass==null?'不适用':x.pass?'达标':'未达标'])];
 return title(p.name+' · 可行性研究报告',p.mode+'　/　'+mode,btn('修改参数','go1','Pencil','noPrint')+btn('导出','export','Download','primary noPrint'))+
 studySummary(p,m)+briefPanel()+'<div class="noPrint">'+kpis()+'</div>'+panel('评价依据',table(rows)+table(tables(m)[0][1]))+
 panel('项目现金流',cashChart())+recommendations()+panel(reportMode(p)+' · 可行性研究初稿',studyArticle(),btn('编辑资料','go11','Pencil','text noPrint'))+panel('敏感性分析',table(sensitivity())+`<div class="noPrint">${slider()}</div>`)+`<div class="reportOnly">${printTables()}</div>`
}
function quiz(){
 const scenarios=[['基准',p],['售价下降 10%',change(p,'price',-.1)],['成本上升 10%',change(p,'mat',.1)]];
 return title('测算复核','核对现金流、资金平衡和压力情景。',btn('切换案例','new','Library'))+
 panel('现金流复算',table([['情景','直接折现（万元）','递推折现（万元）','绝对差额'],...scenarios.map(([n,q])=>{const r=calc(q),v=pv(r.c,q.discount/100);return [n,r.npv,v,fmt(Math.abs(v-r.npv),6)]})])+'<p>两种算法共用逐年现金流。差额接近零说明计算一致，仍需从项目资料确认输入。</p>')+
 panel('内部核验',audit(p,m).map(([k,x])=>'<div class="check">'+k+badge(x<.005,x<.005?'通过':'差额 '+fmt(x))+'</div>').join(''),btn('查看附表','go3','ArrowRight','text'))+
 panel('复核依据','<p>'+esc(p.source)+'</p><p>投资时点为'+esc(p.timing)+'，项目折现率 '+p.discount+'%，资本金折现率 '+p.eDiscount+'%。</p>',btn('导入工作簿','import','Upload','text'))
}
function guide(){
 return title('使用指南','从项目描述开始，到交付报告。',btn('更新记录','updates','ClipboardCheck','small'))+quickGuide()+panel('详细说明',`<div class="article"><h3>编制可研报告</h3><p>在“可研分析”里填写可获得需求、选址、设备和团队配置。专业版按企业投资项目结构分为 10 章，工程版展开为 17 个专题。核验状态是填报记录，系统未自动查证资料。调整后点击“应用并生成报告”。</p><h3>从已有资料开始</h3><p>在工作台直接点击一键生成，会评估当前参数。输入新描述时，写明行业、建设投资、单价、销量和时间。识别出行业将采用相应示例，否则采用通用模板。写明总预算时，系统自动为利息和流动资金预留额度。明确填写的建设投资保留原值。回本期限、借款比例上限、最低内部收益率可自动带入寻优。</p><h3>选择生成方式</h3><p>极速模式沿用未填写的假设；标准模式集中复核核心参数；专业模式需要先确认参数与来源。带有假设的结果仅供试算。切换项目可从档案撤销上一次载入。</p><h3>核对计算</h3><p>点击净现值或回收期查看代入明细。四年期简例的单价从 60 改为 50 后，净现值应从 267.95 变为 −49.04 万元。完整示例采用本地历史工作簿，静态与动态回收期基准为 5 年与 5.7 年。不同项目应按各自的评价基准复核。</p><h3>比较与交付</h3><p>报告首页可查看决策摘要、经营门槛与取值来源。“下载交付包”生成含 Word、Excel、交互网页和方案对比摘要的 ZIP。保存基准方案，在方案寻优中设置约束，采用新方案后打开方案对比。Excel 为可编辑的数值快照。交互报告可离线再算，JSON 备份包含档案。PDF 请在打印窗口选择另存为 PDF。</p><h3>文件与隐私</h3><p>支持本站 Excel 参数页、历史工作簿、JSON 备份，以及含文本的 Word、PDF、TXT、CSV。工作台可同时选择 10 份普通资料，与已填描述一起识别。每份最多 15 MB，合计 30 MB，文本总长 30 万字，PDF 最多 100 页。完整报告、本站备份及历史工作簿单独导入。扫描件需先转文字。冲突项须先选定。日销量按营业天数折算为年设计销量，首年销售仍受负荷与需求限制。数据在当前浏览器保存，清除缓存前请备份。智能助手需自行提供服务，仅点击发送才联网。</p></div>`,btn('体验历史案例','course','Calculator','text'))+panel('资料与许可','<p>结构参考 <a href="https://www.ndrc.gov.cn/xxgk/zcfb/ghxwj/202304/P020230407401908613786.pdf" target="_blank" rel="noopener">企业投资项目可行性研究报告编写参考大纲</a> 及 <a href="https://bclee012.github.io/project-financial-analysis/usage-guide.html" target="_blank" rel="noopener">公开财务评估工具说明</a>。图标 Lucide，文件处理 PDF.js、JSZip、docx。许可证见发布目录 vendor。</p>')
}


function render(n=view,scroll=true){
 view=n;$('modal').close();$('side').classList.remove('open');m=calc(p);frame();
 if([2,5].includes(n))opt??=optimize(p,o);
 if([2,4].includes(n))risk??=simulate(p,o);
 $('page').innerHTML=[home,()=>edit(),report,sheetView,riskView,optView,()=>library(true),()=>library(false),quiz,guide,assistantPage,studyView][n]();
 if(scroll)window.scrollTo(0,0);
}
function stash(){previous={p,o,vault:structuredClone(vault),origins,review,confirmed}}
function apply(q,n=0,ok=false){
 let errs=validate(q);if(Object.keys(errs).length){editor=q;render(1);$('page').innerHTML=edit(errs);document.querySelector('.invalid')?.scrollIntoView({block:'center'});return}
 stash();if(q.importVault){vault=[...q.importVault,...vault].filter((x,i,a)=>a.findIndex(y=>x.n===y.n&&x.date===y.date)===i);q={...q};delete q.importVault}if(q.constraints){o={...defaults,...q.constraints};q={...q};delete q.constraints}else if((n===0||n===1)&&q!==p)o={...defaults};p=q;opt=risk=editor=null;confirmed=ok;review='';desc='';save();render(n);
}
function prepare(q){
 if(Object.keys(validate(q)).length){apply(q);return}
 tempP=q;
 if(mode==='极速模式'&&q.trace?.count!==0&&!Object.values(q.trace?.fields||{}).some(x=>x.kind==='单位待核')&&!q.source.startsWith('模型提取')){apply(q,2);return}
 modal('核对后生成方案',reviewTable(q)+`<p>${q.constraints?.budget?'总预算 '+fmt(q.constraints.budget)+' 万元，计入利息和流资后预计总投资 '+fmt(calc(q,true).total)+' 万元。':''}请核实估算值和单位后再用于决策。</p>${mode==='专业模式'?'<label><input type="checkbox" id="verified"> 我已复核全部输入、价格依据和融资假设</label>':''}<div class="choices">${btn('检查全部参数','reviewParams','Settings2')+btn('确认并生成方案','confirm','Sparkles','primary')}</div>`)
}
function settings(g){
 let a=collect(o),w=seq(a.weights);
 if(groups[Object.keys(groups)[g]].some(k=>typeof defaults[k]==='number'&&(!Number.isFinite(a[k])||a[k]<0))||a.low<1||a.high<a.low||a.high>300||a.step<2||a.maxDebt>100||w.length!==4||w.some(x=>!Number.isFinite(x)||x<0)||!sum(w)||[a.priceRisk,a.qtyRisk,a.capRisk,a.costRisk,a.move,a.cut].some(x=>x>=100))throw Error('检查上下界、权重和波动率。投资范围 1–300%，步长至少 2，波动小于 100%。');
 if(g===6)a.locks=[...document.querySelectorAll('[name=lock]:checked')].map(x=>x.value).join(',');
 o=a;risk=opt=null;save()
}
function exportDialog(){modal('导出与备份','<p>交付包包含 Word、Excel、离线交互报告和决策摘要。分享前请检查项目名称、资料文件名、参数依据及备注。</p><div class="choices">'+btn('下载交付包 ZIP','bundle','Download','primary')+btn('Excel 工作簿','xlsx','FileSpreadsheet')+btn('Word 报告','word','FileText')+btn('打印 / PDF','print','Printer')+btn('交互式 HTML','html','ChartSpline')+btn('项目与档案备份','backup','Save')+'</div>')}
function newDialog(){modal('新建项目或载入案例',`<p>内置案例</p><div class="choices">${btn('精密部件扩产','demo','Factory','primary')+btn('历史投资案例','course','Calculator')+btn('四年期简例','simple','Calculator')}</div><p>选择行业模板。数值为演示假设，载入后可立即修改。</p><div class="choices">${Object.keys(templates).map((n,i)=>btn(n,'tpl'+i)).join('')}</div>${btn('导入已有资料','import','Upload')}`)}
let solution,changeSet=null;
async function action(a){
 if(view===11&&studyDirty&&!['resetStudy','applyStudy','menu','dark','close'].includes(a)){
  if(['save','export','go2'].includes(a)){tell('请先点击“应用并生成报告”，以使用最新资料。');return}
  if(!window.confirm('可研资料尚未应用，确定放弃这些修改吗？'))return;
  studyDirty=false
 }
 if(researchActions(a))return;
 if(a==='demo')return apply(demoProject());
 let i=Number(a.match(/\d+$/)?.[0]);
 if(a.startsWith('go'))return render(i);
 if(a.startsWith('example'))return useExample(i);
 if(a.startsWith('why'))return why(i);
 if(a.startsWith('tpl'))return apply(preset(Object.keys(templates)[i]),1);
 if(a.startsWith('tab')){tab=i;return render(3,false)}
 if(a.startsWith('take'))return apply(opt.picks[i].item.q,2);
 if(a.startsWith('restore'))return apply({...vault[i].p,constraints:vault[i].o||{}});
 if(a.startsWith('del')){stash();vault.splice(i,1);save();return render(view,false)}
 switch(a){
 case 'menu':$('side').classList.toggle('open');break;
 case 'dark':document.documentElement.classList.toggle('dark');localStorage.setItem('hc-dark',document.documentElement.classList.contains('dark'));frame();break;
 case 'feedback':modal('记录使用反馈','<p>反馈将下载到本机，可由你自行分享给项目维护者。</p><textarea id="feedback" rows="5" placeholder="操作步骤、遇到的问题、期望结果"></textarea>'+btn('下载反馈','feedbackFile','Download'));break;
 case 'feedbackFile':download('ProjEval反馈.txt','ProjEval '+releases[0].version+'\n'+$('feedback').value);$('modal').close();break;
 case 'new':newDialog();break;
 case 'close':$('modal').close();break;
 case 'course':apply({...course,study:{format:'工程版'}});break;
 case 'simple':apply({...simple});break;
 case 'coffee':useExample(0);break;
 case 'updates':showUpdates();break;
 case 'resolve':resolveValues();break;
 case 'generate':mode=$('mode').value;desc=$('desc').value;if(desc.trim())startReview([{name:'项目描述',text:desc}]);else prepare(p);break;
 case 'reviewParams':editor=tempP;render(1);break;
 case 'confirm':if($('verified')&&!$('verified').checked){$('verified').focus();return}apply(tempP,2,!!$('verified'));break;
 case 'discard':editor=null;render(0);break;
 case 'apply':{let q=collect(editor||p);if(mode==='专业模式')editor=q;if(q.study)q.study=alignStudy(q);if(q.mode==='专业评估'&&q.source===course.source)q.source='由示例数据调整，待核实';if(mode==='专业模式')prepare(q);else apply(q,2);break}
 case 'applyTrial':apply(change(p,'price',+$('trial').value/100),view);break;
 case 'simulate':settings(7);render(4,false);$('page').lastElementChild.scrollIntoView({block:'center'});break;
 case 'opt':settings(6);render(5,false);$('page').children[2].scrollIntoView({block:'start'});break;
 case 'solve':{let k=['price','qty','cap','mat'][$('variable').selectedIndex],t=['npv','pay','irr'][$('target').selectedIndex],v=reverse(p,k,t,+$('aim').value);
 if(v==null||!$('aim').value||Object.keys(validate({...p,[k]:v})).length){$('solution').innerHTML='<p>目标缺失或当前范围无可验证解。请核查后重试。</p>';break}
 solution={...p,[k]:v};$('solution').innerHTML=`<div class="band">${label[k]} 约为 ${fmt(v,6)} ${unit[k]}　${o.locks.split(',').includes(k)?'此项已锁定。可先在上方解锁并重新寻优。':btn('应用解','useSolution','','small')}</div>`;break}
 case 'useSolution':apply(solution,2);break;
 case 'save':modal('保存当前方案',`<input id="version" value="${esc(p.name+' · '+(vault.length+1))}" maxlength="80">${btn('保存到档案','keep','Save','primary')}`);break;
 case 'keep':{let n=$('version').value.trim();if(!n)return;stash();vault.unshift({n,p,o,date:new Date().toLocaleDateString(),include:true});save();$('modal').close();if(view===6||view===7)render(view);tell('方案已保存');break}
 case 'undo':if(previous){let x=previous;stash();({p,o,vault,review,confirmed}=x);opt=risk=editor=null;save();render(0)}else tell('当前没有可撤销的操作');break;
 case 'export':exportDialog();break;
 case 'print':render(2);window.print();break;
 case 'backup':download(p.name+'.json',JSON.stringify({p,o,vault,mode,review},null,2));$('modal').close();break;
 case 'bundle':case 'xlsx':case 'word':case 'html':$('modal').close();opt??=optimize(p,o);risk??=simulate(p,o);await exportFile(a);break;
 case 'import':$('modal').close();$('upload').click();break;
 case 'importCourse':prepare(changeSet);break;
 case 'ask':case 'extract':case 'write':await ask(a);break;
 case 'aiApply':prepare(changeSet);break;
 }
}
document.addEventListener('click',async e=>{
 let el=e.target.closest('[data-act]');if(!el||busy)return;
 busy=true;try{await action(el.dataset.act)}catch(err){console.error(err);if($('modal').open)$('modal').close();tell(err.message)}finally{busy=false}
});
document.addEventListener('input',e=>{
 let t=e.target;if(t.id==='desc')desc=t.value;
 if(t.id==='trial'){let changePct=+t.value;let z=calc(change(p,'price',changePct/100),true);$('trialVal').textContent=changePct+'%　净现值 '+fmt(z.npv)+' 万元　变化 '+fmt(z.npv-m.npv)+' 万元'}
 if(t.dataset.key&&view===1)editor=collect(editor||p);
});
document.addEventListener('change',e=>{
 let t=e.target;
 if(t.id==='mode'){mode=t.value;save()}
 if(t.dataset.compare!=null){vault[t.dataset.compare].include=t.checked;save();render(view,false)}
 if(t.dataset.key==='years'&&editor&&editor.term>editor.years&&editor.years>=1){editor.term=editor.years;document.querySelector('[data-key=term]').value=editor.term} if(t.dataset.key==='build'&&view===1&&editor.build<=10&&Number.isInteger(editor.build)&&editor.build>=0){let n=Math.max(1,editor.build);editor.spend=Array(n).fill(100/n).join(',');document.querySelector('[data-key=spend]').value=editor.spend}
});
$('upload').onchange=async e=>{let files=[...e.target.files];e.target.value='';if(busy||!files.length)return;busy=true;try{await importFiles(files)}catch(err){tell('未能导入。'+err.message)}finally{busy=false}};
load();render();
