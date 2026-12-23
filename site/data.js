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
function readText(text,base){
 text=text.replace(/(\d),(?=\d{3}(?:[.,\s万亿千元吨件]|$))/g,'$1').replace(/([一-龥])[,，](?=\d)/g,'$1:');
 let found={},ind=Object.keys(templates).find(x=>text.includes(x));
 for(let [re,n] of [[/咖啡|奶茶|餐厅|餐饮|饭店/,'餐饮门店'],[/工厂|生产线|制造|加工厂/,'工业制造'],[/软件|互联网|SaaS/i,'互联网软件'],[/光伏|风电/,'新能源'],[/零售|超市/,'商业零售'],[/房产|楼盘/,'房地产'],[/公路|桥梁/,'基础设施']])if(re.test(text))ind=n;
 let p=preset(ind||'通用项目');
 const num='[ \\t：:=为约人民币]*([0-9]+(?:\\.[0-9]+)?)[ \\t]*(亿|万|千|元|%)?';
 function grab(k,s,money=false,scale=1){let a=text.match(new RegExp('(?:'+s+')'+num));if(!a)return;let v=+a[1]*scale;if(money)v*=({'亿':10000,'万':1,'千':.1,'元':.0001})[a[2]]||1;else if(k==='qty')v*=({'万':1e4,'千':1e3,'亿':1e8})[a[2]]||1;if(Number.isFinite(v))found[k]=v}
 for(let k of Object.keys(course))if(typeof course[k]==='number')grab(k,label[k],unit[k]==='万元');
 grab('cap','预算|投资额|建设投资|总投资|投资(?!回收)',true);grab('qty','年产量?|年销量|年客流量');grab('price','售价|单价|客单价',true);grab('mat','单位材料成本|单位成本',true);grab('fixed','年租金|年固定成本',true);grab('wages','年人工|工资福利',true);grab('loan','贷款比例|借款比例|贷款占比');grab('rate','借款利率|贷款利率');grab('discount','折现率|基准收益率');grab('years','运营期|经营期');grab('build','建设期');grab('equity','自有资金|自筹',true);
 if(/建设投资(?:合计)?[ ：:=为约]*\d/.test(text))grab('cap','建设投资(?:合计)?',true);
 let lim=text.match(/([\d.]+)\s*年内(?:收回|回本)/);if(lim)found.limit=+lim[1];
 let customers=text.match(/(?:日均|每日|每天)(?:客流量?|销售|卖出)?[ ：约]*(\d+)(?:人|杯|单|笔)/),days=text.match(/(?:营业|经营)(\d+)天/);
 if(customers)found.qty=+customers[1]*(days?+days[1]:365);
 if(!found.fixed)grab('fixed','月租金?|每月租金',true,12);
 if(!found.wages)grab('wages','每月人工|月工资合计',true,12);
 if(found.cap&&found.cap<.01)delete found.cap;
 if(found.equity!=null&&found.cap)found.loan=Math.max(0,100-found.equity*100/found.cap);delete found.equity;
 if(found.build<=10)found.spend=Array(Math.max(1,Math.floor(found.build))).fill(100/Math.max(1,Math.floor(found.build))).join(',');
 if(found.years)found.term=Math.min(found.years,found.term||p.term);
 let name=text.match(/项目名称[：:\s]+([^\n，。]{2,35})/);found.name=name?name[1]:text.trim().split(/[\n，。]/)[0].slice(0,30)||p.name;
 let result={...p,...found,source:'本地提取 · '+Object.keys(found).map(k=>label[k]).join('、')+'。其余为'+p.industry+'模板假设，待核实'+(customers&&!days?'。按每年营业 365 天折算':'')};
 if(text.length<=1500){
  const s={};
  let site=text.match(/(?:选址|建设地点|项目地点|地点)[在为 ：:]*([^，,。；;\n]{2,35})/);
  if(site)result.location=site[1];
  let quantity=text.match(/(?:首年需求|首年订单|首年预计销量)[量为 ：:约]*(\d+(?:\.\d+)?)\s*(万|千)?/);
  let growth=text.match(/需求年增长[率为 ：:约]*(-?\d+(?:\.\d+)?)\s*%/);
  let headcount=text.match(/(?:定员|员工|聘用|招聘|雇用|团队)[共为 ：:约]*(\d+)\s*人/);
  let salary=text.match(/(?:人均年薪|人均年工资)[酬为 ：:约]*(\d+(?:\.\d+)?)\s*(万|元)/);
  if(quantity)s.demand=String(+quantity[1]*({万:10000,千:1000}[quantity[2]]||1));
  if(quantity&&growth&&Math.abs(+growth[1])<=100)s.trend=growth[1];
  if(headcount&&salary){
   s.staff=headcount[1];s.salary=String(+salary[1]/(salary[2]==='元'?10000:1));result.wages=s.staff*s.salary
  }
  if(/年租金|月租金|每月租金/.test(text)&&found.fixed!=null)s.rent=String(found.fixed);
  if(Object.keys(s).length){
   result.study=s;
   result.source+='。从描述提取'+[s.demand?'需求':'',s.staff?'用工':'',s.rent?'租金':''].filter(Boolean).join('、')+'，详见可研分析。'
  }
 }
 let req={},budget=text.match(/(?:总预算|预算|总投资)(?:上限|不超过|控制在|为|约|[ ：:])*([\d.]+)\s*(亿|万|千|元)?/);
 if(lim)req.maxPay=+lim[1];
 let loanLimit=text.match(/(?:贷款|借款|负债)(?:比例|占比|率)?(?:不超过|最高|上限)\s*([\d.]+)\s*%/);
 let yieldLimit=text.match(/(?:内部收益率|IRR)(?:至少|不低于|达到)\s*([\d.]+)\s*%/i);
 if(loanLimit){req.maxDebt=Math.min(100,+loanLimit[1]);result.loan=Math.min(result.loan,req.maxDebt)}
 if(yieldLimit)req.minIRR=+yieldLimit[1];
 if(budget){
 let limit=Number(budget[1])*({'亿':10000,'万':1,'千':.1,'元':.0001}[budget[2]]||1);
 if(limit>0&&limit<1e10){
 req.budget=limit;
 if(!/建设投资(?:合计)?[ ：:=为约]*\d/.test(text)&&!Object.keys(validate(result)).length){
 let lo=0,hi=limit;
 for(let i=0;i<48;i++){let cap=(lo+hi)/2;if(calc({...result,cap},true).total<=limit)lo=cap;else hi=cap}
 if(lo>.0001){result.cap=Math.floor(lo*1e6)/1e6;result.source+='。已从预算预留利息和流动资金'}
 else result.source+='。仅流动资金等需求已可能超出预算，请核实规模';
 }}
 }
 result.constraints=req;
 return result
}
