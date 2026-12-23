'use strict';
const groups={
 项目概况:'name项目名称 location建设地点 mode评价口径 industry行业 unit产量单位 build建设期/年 years运营期/年 spend建设投资占比/% load各年负荷/% timing投入时点 note依据与补充说明',
 营收与成本:'qty年设计销量 price含税单价/万元 mat单位材料成本/万元 fuel单位动力成本/万元 wages年工资福利/万元 fixed年租金等固定支出/万元 repairs修理费率/% misc其他费率/% growth售价年增长/% infl成本年增长/% degrade产能年衰减/% annual各年含税收入覆盖值/万元 flow各年经营成本覆盖值/万元',
 建设与折旧:'cap建设投资合计/万元 machine其中设备及安装/万元 prep其中预备费/万元 land其中土地/万元 open其中开办费/万元 patent其中无形资产/万元 method折旧方法 life建筑折旧期/年 eLife设备折旧期/年 landLife土地摊销期/年 amort开办与无形摊销期/年 res固定资产残值率/% sale期末账面值回收比例/%',
 融资安排:'loan建设借款比例/% rate贷款利率/% term还款期/年 draw建设期新增借款计息 repay还款方式 plan自定义还本占比/% wcLoan流资借款比例/% wRate流资利率/% days周转天数/天 base年计息天数/天',
 税费与分配:'vat销项税率/% credit材料动力进项率/% extra附加税率/% tax所得税率/% taxes各年所得税率覆盖值/% loss亏损结转期/年 reserve盈余公积提取/% welfare公益金提取/%',
 评价与联动:'discount项目折现率/% eDiscount资本金折现率/% hurdle最低收益率/% limit静态回收基准/年 dlimit动态回收基准/年 cover最低偿债备付率/倍 elastic售价需求弹性绝对值 scaleCost投资变化对应产能变化率/% scaleStaff投资变化对应工资变化率/%',
 优化目标:'goal目标偏好 budget总投资上限/万元 maxDebt建设借款上限/% maxPay最长静态回收期/年 minIRR最低项目收益率/% minDS偿债备付下限/倍 low投资下界/% high投资上界/% step投资步长/百分点 move售价可调幅度/% cut材料降本上限/% weights自定义权重',
 模拟设置:'priceRisk价格波动/% qtyRisk销量波动/% costRisk成本波动/% capRisk投资波动/% count模拟次数 seed随机种子'};
const lists={mode:['历史口径','专业评估','自定义'],industry:Object.keys(templates),method:['直线法','年数总和法'],repay:['等额本金','等额本息','到期还本','自定义'],timing:['年初投入','年末投入'],draw:['半年','全年'],goal:goals,count:[500,1000,5000,10000]};
const label={source:'资料来源'},unit={};
for(let g in groups)groups[g]=groups[g].split(' ').map(t=>{let [,k,name,u]=t.match(/^([a-zA-Z]+)([^/]+)(?:\/(.+))?$/);label[k]=name;unit[k]=u||'';return k});
const notes=[
'投资占比按建设年排列，合计 100%。负荷从投产年起填写，缺少的年份沿用末项。序列用逗号分隔。切换行业标签不会覆盖参数，载入新模板请在工作台选择。',
'单价与单位成本均以万元计。填写年度覆盖值将替代对应计算，总额逐年填写。历史口径下工资随负荷变化，其他模式工资按年计。其他费按材料、动力及工资之和计提。',
'未单列的投资计入建筑，预备费并入建筑折旧。土地按年摊销，设备可单独设置折旧年限。',
'周转天数依次为应收、材料、动力、在产品、产成品、现金、应付。自定义还本比例合计 100%，每年一项。建设期利息资本化。',
'税费为场景假设。历史口径按销项率计算历史差额税，专业及自定义按销项减材料动力进项，负差额按零处理。年度税率可留空。',
'弹性为 0.8 时，提价 5% 会将需求下调 4%。后两项定义投资增减时产能、工资的相对变幅。均为可修改假设。',
'上限金额、回收期和最低指标填 0 表示不限制。权重按净现值、单位投资净现值、回收速度、抗压能力排列。投资范围相对当前建设投资。',
'每个变量按独立对称三角分布抽样，范围为基准值上下浮动的百分比。相同随机种子可以复算。'];
const sheets=[
 ['建设投资','cost建设投资 interest资本化利息 build在建工程'],
 ['流动资金','ar应收账款 stock存货 cash周转现金 ap应付账款 wc流动资金 change本年增加 draw流资借款净增加 wi流资利息'],
 ['借款还本付息','borrow长期借款 interest资本化利息 principal归还本金 interestDebt长期利息 debt期末长期借款 wloan流资借款余额 settle收回时归还流贷 ic利息备付率 ds偿债备付率'],
 ['投资计划与筹资','cost建设投资 interest建设期利息 change流动资金增加 own资本金投入 borrow长期借款 draw流资净借入 capital累计资本金'],
 ['固定资产折旧','db建筑折旧 de设备折旧 dl土地摊销 d合计 fixedBook资产账面净额 rv回收账面余值'],
 ['无形资产摊销','am开办与无形资产摊销'],
 ['总成本费用','raw原材料 fuel燃料动力 wage工资福利 repair修理费 other其他费用 op经营成本 d折旧 am摊销 fee利息 costAll总成本费用 bep盈亏平衡负荷%'],
 ['营业收入与税费','load生产负荷% units销量 price单价 rev含税收入 vat增值税 surtax附加税 levy合计'],
 ['利润与分配','rev含税收入 levy税金及附加 costAll总成本 ebit息税前利润 earn利润总额 income所得税 net净利润 reserve盈余公积 welfare公益金 kept未分配利润'],
 ['财务计划现金流','sources资金来源 uses资金运用 free净盈余 surplus累计盈余 recover回收流资 rv回收资产'],
 ['项目投资现金流','pre税前净流量 post税后净流量 cum累计净流量 pv折现净流量 dcum累计现值',true],
 ['资本金现金流','epre税前净流量 eq税后净流量',true],
 ['资产负债','assets资产合计 ap应付账款 debt长期贷款 capital累计资本金 cumReserve累计公积 cumWelfare累计公益金 retained累计未分配利润 liab负债和权益合计 gap配平差额 gearing负债率%'],
 ['项目税后口径调整','adjTax调整所得税 income实际所得税 urv项目回收余值 rv资本金回收余值']
];
function tables(m){
 let result=sheets.map(([name,fields,cf])=>{
 const rows=cf?m.series:m.rows;
 return [name,[['项目（万元）',...rows.map(x=>'第'+x.i+'年')],...fields.split(' ').map(f=>{let [,k,title]=f.match(/^([a-zA-Z]+)(.*)$/);return [title,...rows.map(r=>r[k]??null)]})]]
 });
 result.unshift(['评价汇总',[['评价口径','净现值（万元）','内部收益率 %','静态回收期','动态回收期','净年值'],...[['项目税后',m],['项目税前',m.before],['资本金税后',m.equity],['资本金税前',m.ebefore]].map(([n,x])=>[n,x.npv,x.irr,x.pay,x.dyn,x.nav])]]);
 return result
}
function checks(p,m){
 return [['税后净现值',m.npv,0,'万元'],['内部收益率',m.irr,p.hurdle,'%'],['静态回收期',m.pay,p.limit,'年',true],['动态回收期',m.dyn,p.dlimit,'年',true],['最低偿债备付率',m.minDS,p.cover,'倍'],['最低累计盈余',m.minCash,0,'万元']].map(([title,v,b,u,down])=>({title,v,b,u,down,pass:v==null?(title.includes('偿债')?null:false):down?v<=b:v>=b-1e-7}))
}
function audit(p,m){
 const gap=f=>Math.max(...m.rows.map(r=>Math.abs(f(r))));
 return [['资产与负债权益配平',gap(r=>r.gap)],['筹资与投资相符',gap(r=>(r.cost||0)+(r.change||0)-r.own-(r.borrow||0)-(r.draw||0))],['累计现金流折现复核',Math.abs(pv(m.c,p.discount/100)-m.npv)],['税前与税后现金流差额',gap(r=>m.series[r.i].pre-m.series[r.i].post-(r.adjTax||0))],['还本计划结清',Math.abs(m.rows.at(-1).debt)],['资金来源与运用',gap(r=>r.sources-r.uses-(r.free||0))]]
}
// 每个候选先统一单位，再去重。资料正文仅在本次导入期间使用。
const inputNames={daily:'日均销量',openDays:'年营业天数',staff:'定员',salary:'人均年薪（万元）',demand:'首年需求',trend:'需求年增长率',equity:'自有资金（万元）'};
const coreKeys=['cap','price','qty','fixed','wages','mat','loan','rate','years','build','discount','load'];
const aliases={
 daily:'(?:日均|每日|每天|一天|日销)(?:预计|平均)?(?:客流量?|销量|销售|卖出?|售出|接待|可售|能卖)?',
 openDays:'(?:全年|每年|一年|年)?(?:营业|经营|开店)(?:天数)?',
 qty:'年产量?|年销量|年销售量|年客流量|年订单量',price:'售价|单价|客单价|每杯售价|每杯价格',
 fixed:'年租金?|年固定成本|每年租金?|月租金?|每月租金?|每月房租|房租每月|月房租|房租每个月',
 wages:'年人工(?:成本)?|工资福利|每月人工(?:成本)?|月工资合计|月人工(?:成本)?',mat:'单位材料成本|单位成本|每杯成本',
 cap:'投资额|建设投资|投资(?!回收)',budget:'总预算|预算|总投资',
 maxDebt:'(?:贷款|借款|负债)(?:比例|占比|率)?(?:不超过|最高|上限)',minIRR:'(?:内部收益率|IRR)(?:至少|不低于|达到)',
 loan:'贷款比例|借款比例|贷款占比',rate:'借款利率|贷款利率',discount:'折现率|基准收益率',
 years:'经营期',equity:'自有资金|自筹资金|自筹',staff:'定员|员工|聘用|招聘|雇用|团队',
 salary:'人均年薪酬?|人均年工资',demand:'首年需求|首年订单量?|首年预计销量',trend:'需求年增长率?'
};
function readText(text){return extractProject([{name:'项目描述',text}]).project}
function extractProject(parts,choices={}){
 const money={亿:10000,万:1,千:.1,元:.0001},amount={亿:1e8,万:1e4,千:1e3};
 const candidates={},conflicts={},fields={},chosen={},warnings=[];
 const rules={...aliases};
 for(const k of Object.keys(course))if(typeof course[k]==='number')rules[k]=[label[k],rules[k]].filter(Boolean).join('|');
 const regexes=Object.entries(rules).map(([k,r])=>[k,new RegExp('(?:'+r+')(?:上限|不超过|控制在)?[ \\t：:=为约人民币￥]*(\\d+(?:\\.\\d+)?)[ \\t]*(亿|万|千|元|%)?','gi')]);
 let text='',industry='',count=0;
 function add(k,v,source,kind='用户提供',u=''){
  if(!Number.isFinite(v))throw Error('数值无效，请检查 '+source);
  v=+v.toPrecision(13);
  let list=candidates[k]??=[];
  const same=list.find(x=>x.v===v&&(!u||!x.u||x.u===u));
  if(same){if(!same.source.includes(source)&&same.source.length<220)same.source+='、'+source;return}
  if(list.length>=30)throw Error((label[k]||inputNames[k])+' 候选过多，请精简资料');
  list.push({v,source,kind,u})
 }
 for(const part of parts){
  const t=part.text.normalize('NFKC')
   .replace(/\((亿元|万元|元|%|天|年|件|杯|单|人)(?:\/[^)]{1,6})?\)[ \t,:]*(\d+(?:\.\d+)?)(?![\d.])/g,' $2$1')
   .replace(/(\d),[ \t]*(万元|元|天|件|杯|单|人|%)(?=\s|,|$)/g,'$1$2')
   .replace(/(\d),(?=\d{3}(?:[.,\s万亿千元吨件]|$))/g,'$1').replace(/([一-龥]),(?=\d)/g,'$1:').replace(/[一二三四五六七八九十](?=年内?(?:收回|回本))/g,(n,i,s)=>i&&/[一二三四五六七八九十]/.test(s[i-1])?n:String('〇一二三四五六七八九十'.indexOf(n)));
  text+=t+'\n';
  const source=part.name.slice(0,170);
  let before=count;
  for(const [k,re] of regexes)for(const hit of t.matchAll(re)){
   const suffix=t.slice(hit.index+hit[0].length).trimStart();
   if(k==='daily'&&!/^(人|杯|单|笔|件|份|台|辆)/.test(suffix))continue;
   if(k==='openDays'&&!/^天/.test(suffix)&&!hit[0].includes('天数'))continue;
   if(k==='qty'&&t[hit.index-1]==='首')continue;
   if(k==='loan'&&/建设借款上限/.test(hit[0]))continue;
   if(k==='years'&&/^天/.test(suffix))continue;
   if(k==='cap'&&t[hit.index-1]==='总')continue;
   if(k==='loan'&&/上限|不超过/.test(hit[0]))continue;
   const monthly=['fixed','wages'].includes(k)&&hit[0].includes('月');
   const currency=unit[k]==='万元'||['salary','equity'].includes(k);
   const missing=currency&&!hit[2];
   let v=+hit[1];
   if(currency)v*=money[hit[2]]||1;
   if(['daily','qty','demand'].includes(k))v*=amount[hit[2]]||1;
   let u=['daily','qty'].includes(k)?suffix.match(/^(人|杯|单|笔|件|份|台|辆)/)?.[0]:'';
   add(k,monthly?v*12:v,source+' · '+hit[0].trim()+(u||'')+(missing?'（未写单位，暂按万元）':'')+(monthly?' × 12 个月':''),missing?'单位待核':monthly?'自动计算':'用户提供',u);
   count++
  }
  for(const h of t.matchAll(/(\d+(?:\.\d+)?)\s*年内?(?:收回|回本)/g)){add('maxPay',+h[1],source+' · '+h[0]);count++}
  if(before===count&&part.name!=='项目描述'&&part.text.trim()&&warnings.length<5)warnings.push(source)
 }
 function pick(k){
  const list=candidates[k];if(!list)return;
  const i=choices[k];
  if(list.length>1&&!list[i])conflicts[k]=list;
  const x=list[i]||list[0];
  chosen[k]=x.v;fields[k]={...x,source:x.source+(list.length>1&&list[i]?'（已选定）':'')}
 }
 for(const k of Object.keys(candidates))if(!['qty','wages'].includes(k))pick(k);
 const f=chosen;
 if(!conflicts.openDays&&f.openDays!=null&&(!Number.isInteger(f.openDays)||f.openDays<1||f.openDays>366))throw Error('年营业天数需为 1 至 366 的整数');
 if(f.daily!=null&&!conflicts.openDays&&!conflicts.daily){
  const days=f.openDays??365;
  if(!fields.openDays)fields.openDays={v:365,kind:'模板估算',source:'未提供营业天数，暂按全年营业'};
  add('qty',f.daily*days,fields.daily.source+' × '+days+' 天（'+(fields.openDays.source)+'）','自动计算',fields.daily.u)
 }
 if(f.staff!=null&&f.salary!=null&&!conflicts.staff&&!conflicts.salary)add('wages',f.staff*f.salary,fields.staff.source+' × '+fields.salary.source,'自动计算');
 pick('qty');pick('wages');
 industry=Object.keys(templates).find(x=>text.includes(x));
 for(const [re,n] of [[/咖啡|奶茶|餐厅|餐饮|饭店/,'餐饮门店'],[/工厂|生产线|制造|加工厂/,'工业制造'],[/软件|互联网|SaaS/i,'互联网软件'],[/光伏|风电/,'新能源'],[/零售|超市/,'商业零售'],[/房产|楼盘/,'房地产'],[/公路|桥梁/,'基础设施']])if(re.test(text)){industry=n;break}
 const result=preset(industry||'通用项目'),req={},s={};
 for(const [k,v] of Object.entries(f)){
  if(Object.hasOwn(course,k))result[k]=v;
  if(['budget','maxDebt','minIRR','maxPay','minDS'].includes(k))req[k]=v
 }
 if(fields.qty?.u)result.unit=fields.qty.u;
 if(f.demand!=null){s.demand=String(f.demand);if(f.trend!=null&&f.trend<=100)s.trend=String(f.trend)}
 if(f.staff!=null&&f.salary!=null&&Math.abs(f.staff*f.salary-f.wages)<1e-7){s.staff=String(f.staff);s.salary=String(f.salary)}
 if(f.fixed!=null&&/租/.test(fields.fixed.source))s.rent=String(f.fixed);
 if(Object.keys(s).length)result.study=s;
 if(f.maxPay!=null)result.limit=f.maxPay;

 if(f.maxDebt!=null){req.maxDebt=Math.min(100,f.maxDebt);if(f.loan==null)result.loan=Math.min(result.loan,req.maxDebt)}
 if(f.equity!=null&&(f.cap||f.budget)&&f.loan==null){
  result.loan=Math.max(0,100-f.equity*100/(f.cap||f.budget));
  fields.loan={kind:'自动计算',v:result.loan,source:'按自有资金与'+(f.cap?'建设投资':'预算')+'折算'}
 }
 if(f.build<=10&&Number.isInteger(f.build))result.spend=Array(Math.max(1,f.build)).fill(100/Math.max(1,f.build)).join(',');
 if(f.years)result.term=Math.min(f.years,result.term||f.years);
 result.name=text.match(/项目名称[：:\s]+([^\n,，。]{2,35})/)?.[1]||text.trim().split(/[\n,，。]/)[0].slice(0,30)||result.name;
 let loc=text.match(/(?:选址|建设地点|项目地点|地点)[在为 ：:]*([^,，。；;\n]{2,35})/);
 if(loc)result.location=loc[1];
 result.source='本地提取 · '+count+' 处数字匹配。缺失参数按'+result.industry+'模板估算，待核实';
 if(f.daily!=null&&!f.openDays)result.source+='。未填营业天数，按 365 天折算';
 if(warnings.length)result.source+='。未识别到参数的资料片段包括 '+warnings.join('、');
 if(req.budget>0&&req.budget<1e10&&f.cap==null&&!Object.keys(validate(result)).length){
  let lo=0,hi=req.budget;
  for(let i=0;i<48;i++){let cap=(lo+hi)/2;if(calc({...result,cap},true).total<=req.budget)lo=cap;else hi=cap}
  if(lo>.0001){
   result.cap=Math.floor(lo*1e6)/1e6;
   fields.cap={v:result.cap,kind:'自动计算',source:fields.budget.source+'，扣除建设期利息与流动资金'};
   result.source+='。已从预算预留利息和流动资金'
  }else result.source+='。仅流动资金等需求已可能超出预算，请核实规模'
 }
 for(const k of coreKeys)if(!fields[k])fields[k]={kind:'模板估算',v:result[k],source:result.industry+'模板，待核实'};
 result.trace={fields,count,days:f.openDays??(f.daily!=null?365:null)};
 result.constraints=req;
 return {project:result,conflicts}
}
