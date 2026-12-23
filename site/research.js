'use strict';
function demoProject(){
 return {...preset('工业制造'),name:'精密部件扩产项目',location:'示例园区 A 区',unit:'件',price:.088,machine:420,eLife:8,life:12,wages:132,fixed:32,source:'虚拟案例 · 所有数值用于试算，未引用实际订单或报价',
 study:{format:'专业版',target:'比较既有厂房扩产与租用新场地的成本，核对产能爬坡期间的资金需求。',demand:'7200',trend:'6',market:'以三家下游客户的意向采购量估算首年需求，尚未取得保底订单。',site:'现址沿用园区仓库，备选场地租金较低但运距更长。',alt:'园区 B 区',rent:'21',haul:'7',other:'4',altRent:'16',altHaul:'10',tech:'拟采用两台并行加工设备，重点复核换线损耗及质检节拍。',staff:'12',salary:'11',people:'拟设生产、技术与质检、项目管理三类岗位，按工序负荷安排轮班。',utilities:'暂按现有园区供电、供水条件估算，增容费用待核。',eco:'切削液回收和设备噪声治理需纳入设备报价。',safety:'试运行前检查机床防护、疏散通道及员工操作培训记录。',mitigation:'签约前先复核最低订单量，再按设备交付节点分批付款。'}}
}
function alignStudy(q){
 const s={...q.study};
 if(s.staff&&Math.abs(s.staff*s.salary-q.wages)>.0001){delete s.staff;delete s.salary;s.peopleState='待核实'}
 if(s.rent&&Math.abs(+s.rent+(+s.haul||0)+(+s.other||0)-q.fixed)>.0001){
  for(const k of ['rent','haul','other','altRent','altHaul'])delete s[k];s.siteState='待核实'
 }
 return s
}
// 研究资料归属单个项目。金额为万元，数值留空表示未提供。
const domains=[
 ['market','市场与竞争','意向订单、客户访谈、竞品价格与调查日期','用订单或客流记录核实首年需求，区分行业规模与本项目可获得的销量。'],
 ['policy','建设必要性与政策','建设理由、行业准入条件、适用地域与文件日期','核对项目所在地和经营范围，说明采用的政策版本及适用条件。'],
 ['site','选址与要素保障','场地可用性、备选地点、交通与水电容量','取得场地报价和供应条件，比较租金、物流与接入成本。'],
 ['tech','技术、设备与供应','方案比选、设备能力、供应商、采购及交货条件','以设备报价、产能和交付周期验证规模，核实原材料与能源来源。'],
 ['people','组织与运营','人员分工、排班、关键岗位和运营计划','按岗位核实用工人数、综合薪酬与投产前培训计划。'],
 ['environment','环境、安全与消防','能耗、排放、消防、劳动安全和应急措施','辨识环境与安全风险并列明防控措施、费用及责任人。'],
 ['impact','经济与社会影响','对客户、就业、社区与公共资源的影响','说明受益与受损群体，补充外部成本和效益的估值依据。']
];
const guideBySector={
 工业制造:'核对意向订单、良品率和瓶颈工序的有效工时，避免按设备铭牌能力直接推算订单。',
 餐饮门店:'按工作日与周末分别统计到店量、下单率和营业天数，校验高峰出餐能力。',
 商业零售:'以进店人数、成交率、客单价和库存周转核对销售额。',
 互联网软件:'核对新增用户、付费转化、续费和流失，避免将累计注册量计为当期付费用户。',
 新能源:'以装机量、有效利用小时、损耗及消纳条件核对上网电量。',
 房地产:'核对可售面积、实际去化率和回款时点，不能把预售额直接当作现金流入。',
 基础设施:'区分通行需求与可计费流量，结合分时段数据校验处理能力。',
 通用项目:'用独立样本或交易凭证验证需求，核对单位、价格与预测期间。'
};
const grades=['待核实','有依据','存在障碍','不适用'];
const studyNumeric={
 demand:['首年可获得需求',0,1e10],trend:['需求年增长率（%）',-100,100],
 staff:['定员（人）',0,1e7],salary:['人均年薪酬（万元）',0,1e6],
 rent:['本址年租金（万元）',0,1e9],haul:['年运输费（万元）',0,1e9],other:['其他固定支出（万元）',0,1e9],
 altRent:['备选年租金（万元）',0,1e9],altHaul:['备选年运输费（万元）',0,1e9],
 benefit:['年外部效益（万元）',0,1e9],external:['年外部成本（万元）',0,1e9],socialRate:['社会折现率（%）',0,100]
};
const studyNames={format:'报告结构',target:'建设目标',alt:'备选地点',mitigation:'风险应对安排',utilities:'原料与公用工程',safety:'安全卫生与消防措施',eco:'环境治理方案',...Object.fromEntries(Object.entries(studyNumeric).map(([k,a])=>[k,a[0]]))};
for(const [k,n] of domains){
 studyNames[k]=n;studyNames[k+'Ref']=n+'依据';studyNames[k+'State']=n+'状态'
}
function normalizeStudy(x={}){
 let s={};
 for(let key of Object.keys(studyNames)){
  let v=String(x?.[key]??'').trim().slice(0,1500);
  if(!v)continue;
  if(key.endsWith('State')&&!grades.includes(v))continue;
  if(key==='format'&&!['专业版','工程版'].includes(v))continue;
  if(studyNumeric[key]){
   let [,lo,hi]=studyNumeric[key];
   if(!Number.isFinite(+v)||+v<lo||+v>hi||key==='staff'&&!Number.isInteger(+v))throw Error(studyNames[key]+'超出有效范围');
   v=String(+v)
  }
  s[key]=v
 }
 return s
}
function reportMode(q){return q.study?.format||'专业版'}
function engineeringReport(q){return reportMode(q)==='工程版'}
function studyRows(q){let s=normalizeStudy(q.study);return Object.entries({...s,format:reportMode(q)}).map(([k,v])=>[studyNames[k],v,'','study_'+k])}
function evidence(q){
 const s=q.study||{};
 return domains.filter(([k])=>k!=='impact'||!engineeringReport(q)).map(([k,n,,hint])=>{
  let state=s[k+'State']||grades[0],ref=s[k+'Ref']||'',body=s[k]||'';
  if(state==='有依据'&&(!ref||!body)||state==='不适用'&&!body)state=grades[0];
  return {key:k,n,state,ref,body,hint}
 })
}
function assessment(q,x,limits={}){
 let ev=evidence(q),gaps=ev.filter(e=>e.state===grades[0]),issues=ev.filter(e=>e.state===grades[2]).map(e=>e.n);
 let finance=checks(q,x).filter(c=>c.pass===false).map(c=>c.title);
 if(limits.budget&&x.total>limits.budget+1e-5)finance.push('总投资预算');
 if(limits.maxDebt!=null&&q.loan>limits.maxDebt)finance.push('建设借款上限');
 if(limits.maxPay&&(x.pay==null||x.pay>limits.maxPay))finance.push('目标回收期限');
 if(limits.minIRR&&(x.irr==null||x.irr<limits.minIRR))finance.push('目标收益率');
 if(limits.minDS&&x.minDS!=null&&x.minDS<limits.minDS)finance.push('目标偿债备付率');
 let auditErrors=audit(q,x).filter(([,v])=>!Number.isFinite(v)||v>=.005).map(([k])=>k);
 issues.push(...auditErrors);
 const s=q.study||{};
 if(s.demand&&q.annual)issues.push('收入覆盖值与需求预测需单独对账');
 if(s.staff&&s.salary&&Math.abs(s.staff*s.salary-q.wages)>.0001)issues.push('定员与工资总额不一致');
 if(s.rent&&Math.abs((+s.rent+(+s.haul||0)+(+s.other||0))-q.fixed)>.0001)issues.push('场址费用与固定支出不一致');
 if(q.flow&&(s.rent||s.staff))issues.push('年度经营成本覆盖了场址或人员测算');
 let headline=issues.length?'先解决关键障碍':finance.length?'调整后再评估':gaps.length?'补充依据后再判断':'可进入下一轮论证';
 let summary=[issues.length?'需解决的事项包括'+issues.join('、')+'。':'',finance.length?'未通过的财务条件为'+finance.join('、')+'。':'当前财务测算满足适用基准和已设约束。',gaps.length?'尚待核实'+gaps.length+' 项资料。'+gaps[0].hint:'各项依据按填报记录汇总，外部资料仍需独立复核。'].join('');
 return {ev,gaps,issues,finance,headline,summary}
}
function projected(q,x){
 return x.rows.filter(r=>r.i>q.build).map((r,t)=>{
  let available=q.qty*r.load/100*(1-q.degrade/100)**t;
  return [r.i,available,demandCeiling(q,t)??null,r.units,r.rev]
 })
}
function timeline(q){
 if(!q.build)return [];
 let n=q.build*12;
 return [['调研与设计',0,.18],['场地与基础工程',.15,.55],['采购与安装',.36,.82],['招聘与培训',.68,.91],['试运行与验收',.84,1]].map(([stage,a,b])=>[stage,Math.floor(n*a)+1,Math.ceil(n*b)])
}
function planTable(q){
 return [['示意阶段','开始月','结束月'],...timeline(q).map(([t,a,b])=>[t,String(a),String(b)])]
}
function forecastTable(q,x){
 return [['时点','可供量','需求上限','测算销量','收入（万元）'],...projected(q,x).map(([y,...v])=>['第'+y+'年',...v])]
}
function gantt(q){
 let n=q.build*12;
 if(!n)return '<p>第 0 年一次投入，未设置独立建设期。</p>';
 return `<div class="gantt"><div><span>建设月</span><div class="spread"><small>第 1 月</small><small>第 ${n} 月</small></div></div>${timeline(q).map(([name,a,b])=>`<div><span>${name}</span><div class="track"><div style="margin-left:${100*(a-1)/n}%;width:${100*(b-a+1)/n}%">${a}–${b}</div></div></div>`).join('')}</div><small>按建设期比例排布的示意进度，采购与施工允许并行。金额按年度投入占比分摊。</small>`
}
function compareSite(q){
 let s=q.study||{};
 if(!s.rent||!s.altRent)return null;
 let base=+s.rent+(+s.haul||0),alt=+s.altRent+Number(s.altHaul??s.haul??0);
 let annual=alt-base,delta=q.flow?null:calc({...q,fixed:q.fixed+annual},true).npv-calc(q,true).npv;
 return {base,alt,annual,delta}
}
function impactText(q){
 let s=q.study||{};
 if(!s.benefit||!s.external||!s.socialRate)return '外部成本、外部效益与社会折现率需同时提供，当前未计算外部影响现值。';
 let annual=s.benefit-s.external,rate=+s.socialRate/100;
 let present=Array.from({length:q.years},(_,t)=>annual/(1+rate)**(q.build+t+1));
 return '假设各运营年外部效益 '+fmt(+s.benefit)+' 万元、外部成本 '+fmt(+s.external)+' 万元，以 '+s.socialRate+'% 折现至第 0 年，外部净效益现值为 '+fmt(sum(present))+' 万元。该值仅计填报的外部影响，单独列示，不并入项目净现值。'
}
function studyChapters(q,x,finance,limits){
 const s=q.study||{},r=assessment(q,x,limits),cur=x.rows.find(v=>v.i===q.build+1),last=x.rows.at(-1),alt=compareSite(q);
 const evidenceFor=k=>{
 let e=r.ev.find(item=>item.key===k);
 if(!e)return '';
 return '【'+e.state+'】'+(e.body||e.hint)+(e.ref?'\n填报依据：'+e.ref:'')
 };
 let pieces=finance.map(pair=>pair[1]),info=pieces[0];
 const goal=(s.target||'按当前投资规模，评估'+q.industry+'项目的需求、资金保障和收益条件。')+'\n'+evidenceFor('policy');
 let demand=(s.demand?'首年可获得需求 '+fmt(+s.demand)+' '+q.unit+'，年变化 '+(s.trend||0)+'%。销量取可供量和需求上限的较小值。':'暂按计划负荷下的供给量全部售出，缺少独立需求上限。')+
 '首个运营年预计销售 '+fmt(cur.units)+' '+q.unit+'，收入 '+fmt(cur.rev)+' 万元。末年预计销售 '+fmt(last.units)+' '+q.unit+'，收入 '+fmt(last.rev)+' 万元。'+(q.annual?'年度收入按单列覆盖值计。':'')+'\n'+guideBySector[q.industry]+'\n'+evidenceFor('market');
 const supply=s.utilities||'尚需确认原料供货、能源容量、运输保障和备用渠道。';
 let site=(q.location||'项目地点待选')+'。'+(s.rent?'年租金及运输费合计 '+fmt(+s.rent+(+s.haul||0))+' 万元。':'')+(alt?'备选地点'+(s.alt||' B')+'的年租金与运输费为 '+fmt(alt.alt)+' 万元，相对本址每年变化 '+fmt(alt.annual)+' 万元。'+(alt.delta!=null?'其他条件不变时，项目净现值变化 '+fmt(alt.delta)+' 万元。':'年度成本已覆盖，未推算差额。'):'')+'\n'+evidenceFor('site');
 const tech='建设投资内设备及安装 '+fmt(q.machine)+' 万元，设备按'+q.method+'计提折旧，折旧期 '+q.eLife+' 年，残值率 '+q.res+'%。\n'+evidenceFor('tech');
 const staff=(s.staff?'定员 '+s.staff+' 人，人均年薪酬 '+s.salary+' 万元。':'')+'基准年工资福利 '+fmt(q.wages)+' 万元。'+(q.mode==='历史口径'?'历史口径按生产负荷调整工资。':'')+'\n'+evidenceFor('people');
 const schedule=q.build?'建设期 '+q.build+' 年，各年投资占比依次为 '+q.spend+'%。以下为示意进度。\n'+timeline(q).map(([t,a,b])=>t+'安排在第 '+a+' 至 '+b+' 月').join('，')+'。':'按第 0 年直接投入，运营期从第 1 年开始。';
 const env=(s.eco||'尚未列明排放控制、能源消耗和环境治理预算。')+'\n'+evidenceFor('environment'),safety=s.safety||'需依据现场条件核实危险源、消防通道及职业健康措施。';
 const funding='期末累计投入资本金 '+fmt(x.capital)+' 万元，建设借款本金 '+fmt(q.cap*q.loan/100)+' 万元，贷款利率 '+q.rate+'%，运营期内按'+q.repay+'偿还。流动资金借款占比 '+q.wcLoan+'%。';
 const riskText=pieces[4]+'\n'+(s.mitigation||'建议在签约前复核销量与价格下行情景，优先检查偿债高峰年的资金余量。');
 const conclusion=r.headline+'。'+r.summary+'\n'+pieces[5]+'\n'+pieces[6];
 const chapters=engineeringReport(q)?[
 ['1　项目兴建理由与目标',info+'\n'+goal],['2　市场预测',demand],['3　资源条件评价',supply],['4　建设规模与产品方案',pieces[1]],['5　厂址选择',site],
 ['6　技术、设备与工程方案',tech],['7　原材料与燃料供应','首个运营年材料费 '+fmt(cur.raw)+' 万元，动力费 '+fmt(cur.fuel)+' 万元。'+supply],
 ['8　总图运输与公用辅助工程','预计最高年供货量 '+fmt(Math.max(...projected(q,x).map(a=>a[3])))+' '+q.unit+'。'+(s.haul?'基准年运输费 '+fmt(+s.haul)+' 万元。':'运输费需与场地报价分项核实。')+'根据峰值需求复核场地动线及水电负荷。'],
 ['9　环境影响评价',env],['10　劳动安全卫生与消防',safety],['11　组织机构与人力资源配置',staff],['12　项目实施进度',schedule],
 ['13　投资估算',pieces[2]],['14　融资方案',funding],['15　财务评价',pieces[3]],['18　风险分析',riskText],['19　研究结论与建议',conclusion]
 ]:[
 ['一、概述',info],['二、建设背景、需求与产出',goal+'\n'+demand+'\n'+pieces[1]],['三、选址与要素保障',site+'\n'+supply],
 ['四、项目建设方案',tech+'\n'+schedule],['五、项目运营方案',staff+'\n'+safety],['六、投融资与财务方案',pieces[2]+'\n'+funding+'\n'+pieces[3]],
 ['七、项目影响效果分析',env+'\n'+evidenceFor('impact')+'\n'+impactText(q)+(s.staff?'拟配置 '+s.staff+' 个岗位，净新增岗位数须另行核实。':'')],
 ['八、风险管控方案',riskText],['九、研究结论及建议',conclusion],['十、附表、附图和附件','详见财务评价汇总、逐年附表、需求测算及建设进度。项目依据按章节列示，原始凭证需另行附送。']
 ];
 return [...chapters,...finance.slice(7)]
}


// 录入与预览。变动以当前项目为起点，应用一次后不会重复计入投资或成本。
const studyControls={
 machine:'设备及安装（万元）',eLife:'设备折旧期（年）',build:'建设期（年）',location:'项目地点'
};
function readStudyForm(){
 let data={},direct={};
 document.querySelectorAll('#feas [data-study]').forEach(el=>{
  let k=el.dataset.study,v=el.value.trim();
  if(Object.hasOwn(studyControls,k)){
   if(k!=='location'&&!v)throw Error('请填写'+studyControls[k]);
   direct[k]=k==='location'?v:Number(v)
  }else if(v)data[k]=v
 });
 const s=normalizeStudy(data);
 if(Boolean(s.staff)!==Boolean(s.salary))throw Error('人数和人均年薪酬需要一起填写。');
 if(!s.rent&&(s.haul||s.other||s.altRent||s.altHaul))throw Error('请填写本址租金，自有场地可填 0。');
 if(s.altHaul&&!s.altRent)throw Error('请填写备选地点租金。');
 if(s.trend&&!s.demand)throw Error('请先填写首年需求。');
 const q={...p,...direct,study:s,cap:p.cap+(direct.machine-p.machine)};
 if(q.build!==p.build&&Number.isInteger(q.build)&&q.build>=0&&q.build<=10){
 let n=Math.max(1,q.build);q.spend=Array(n).fill(100/n).join(',')
 }
 if(s.staff)q.wages=s.staff*s.salary;
 if(s.rent)q.fixed=+s.rent+(+s.haul||0)+(+s.other||0);
 let errors=Object.entries(validate(q));if(errors.length)throw Error(errors.map(([k,t])=>label[k]+' · '+t).join('，'));
 return q
}
function studyForm(s,k,t=studyNames[k]){
 let num=studyNumeric[k],direct=Object.hasOwn(studyControls,k),v=direct?p[k]:s[k]??'';
 let field=k==='format'||k.endsWith('State')?`<select data-study="${k}">${opts(k==='format'?['专业版','工程版']:grades,v)}</select>`:
 num||direct&&k!=='location'?`<input data-study="${k}" type="number" step="any" placeholder="未填写" value="${esc(v)}">`:
 `<input data-study="${k}" maxlength="1500" value="${esc(v)}" placeholder="${k.endsWith('Ref')?'来源、日期或链接':'未填写'}">`;
 return `<label>${esc(t)}${field}</label>`
}
function studyPanel(q,x){
 let j=assessment(q,x,o),a=compareSite(q);
 return `<h2>${j.headline}</h2><p>${esc(j.summary)}</p>`+
 [['总投资',x.total,m.total],['建设期利息',x.ci,m.ci],['年工资福利',q.wages,p.wages],['税后净现值',x.npv,m.npv]].map(([name,value,base])=>`<div class="check"><span>${name}</span><strong>${fmt(value)} <small style="display:inline">${value>base?'+':''}${fmt(value-base)}</small></strong></div>`).join('')+
 '<small>单位为万元，浅色数值为相对当前方案的变化。</small>'+
 (a?`<div class="band">备选地点每年成本变化 ${fmt(a.annual)} 万元。${a.delta==null?'经营成本已覆盖。':'净现值变化 '+fmt(a.delta)+' 万元。'}</div>`:'')+
 `<h3>投产后销量</h3>${table([['时点','可供量','销量'],...projected(q,x).slice(0,4).map(a=>['第'+a[0]+'年',a[1],a[3]])])}<p>${q.years>4?'显示前四年。':''}${q.annual?'收入由年度覆盖值决定。':''}</p><h3>实施进度</h3>${gantt(q)}`
}
let studyDirty=false;
function studyPreview(){
 try{let q=readStudyForm();$('preview').innerHTML=studyPanel(q,calc(q));$('studyError').textContent=''}
 catch(e){$('studyError').textContent=e.message;$('preview').innerHTML='<p class="bad">'+esc(e.message)+'</p>'}
}
function studyView(){
 studyDirty=false;
 let s={...p.study,format:reportMode(p)},field=(k,t)=>studyForm(s,k,t||studyControls[k]||studyNames[k]);
 const fields=(...keys)=>'<div class="fields">'+keys.map(k=>field(k)).join('')+'</div>';
 let bodies=[
 field('target')+`<div class="fields">${field('demand','首年需求（'+p.unit+'）')}${field('trend')}</div><p>${esc(guideBySector[p.industry])} 留空沿用计划销量，填入需求上限后按可供量与需求的较小值计算。</p>`,
 '<p>记录项目适用的规划、地域和有效期。存在准入障碍时，评估结论会明确提示。</p>',
 field('location')+fields('rent','haul','other')+'<p>填写本址租金后，三项之和替换年度固定支出。自有场地租金填 0。清空拆分项后保留已应用的固定支出。</p>'+field('alt')+fields('altRent','altHaul')+'<p>备选运输费留空时沿用本址运费。仅估算场址差额，其他条件保持不变。</p>',
 fields('machine','eLife','build')+field('utilities')+'<p>设备差额同步计入建设投资。修改建设期会将年度投资占比重置为均分，可在项目参数中细调。</p>',
 fields('staff','salary')+'<p>人数乘以人均年薪酬替代工资福利总额。两项留空保留现有总额。</p>',
 fields('eco','safety')+field('mitigation'),
 fields('benefit','external','socialRate')+'<p>只在专业版列示，单独计算外部净效益现值，不能替代完整经济费用效益分析。</p>'
 ];
 return title('可行性研究','填入已有资料即可预览变化，空缺项将随报告列出。',btn('查看当前报告','go2','FileText'))+
 `<div id="feas" class="two"><div><section class="panel studyFormat">${field('format')}<p>专业版整合为 10 章，工程版按 17 个专题展开。两种结构共享输入与现金流。</p></section>${domains.map(([k,n,placeholder],i)=>`<details ${i===0?'open':''}><summary>${n}</summary><div class="studyBody">${bodies[i]}<label>分析记录<textarea data-study="${k}" maxlength="1500" placeholder="${esc(placeholder)}" rows="3">${esc(s[k])}</textarea></label><div class="fields">${field(k+'State','核验情况')}${field(k+'Ref','资料依据')}</div></div></details>`).join('')}</div>
 <div><div class="panel" id="preview">${studyPanel(p,m)}</div></div></div><div class="panel sticky spread"><span id="studyError" role="status">编辑后点击应用，确认数据将用于报告。</span><div class="row">${btn('还原编辑','resetStudy','Undo2')+btn('应用并生成报告','applyStudy','Check','primary')}</div></div>`
}
function researchActions(a){
 if(a==='resetStudy'){render(11);return true}
 if(a==='applyStudy'){
  const q=readStudyForm();studyDirty=mode==='专业模式';
  if(mode==='专业模式')prepare(q);else apply(q,2);return true
 }
 if(a==='formatPro'||a==='formatEng'){
  stash();p={...p,study:{...p.study,format:a==='formatPro'?'专业版':'工程版'}};opt=null;save();render(2);return true
 }
 return false
}
function studySummary(q,x){
 let result=assessment(q,x,o),pro=!engineeringReport(q);
 return `<section class="panel synthesis"><div class="spread"><div><small>${reportMode(q)} · ${pro?'10 章':'17 项'}　/　综合判断</small><h2>${result.headline}</h2></div><div class="choices noPrint">${btn('专业版','formatPro','','small '+(pro?'active':''))}${btn('工程版','formatEng','','small '+(!pro?'active':''))}</div></div><p>${esc(result.summary)}</p><div class="row">${result.ev.map(e=>badge(e.state==='有依据'?true:e.state==='存在障碍'?false:null,e.n+' · '+e.state)).join('')}</div><div class="spread"><small>核验状态来自项目填报，有依据的条目须同时提供记录和来源。</small>${btn('完善研究资料','go11','Pencil','text noPrint')}</div></section>`
}
function studyArticle(){
 const rows=reportText();
 return '<div class="article">'+rows.map(([h,b],i)=>{
 const chartTime=engineeringReport(p)?i===11:i===3,market=i===1;
 return `<section class="chapter"><h3>${esc(h)}</h3><p>${esc(b)}</p>${market?table(forecastTable(p,m)):''}${chartTime?gantt(p):''}</section>`
 }).join('')+'</div>'
}
document.addEventListener('input',e=>{
 if(view===11&&e.target.hasAttribute('data-study')){studyDirty=true;studyPreview()}
});
