'use strict';
function traceRows(q,limits=q.constraints||{}){
 const fields=q.trace?.fields||{};
 const rows=[['关键参数','本次取值','来源类型','取值依据']];
 for(const k of new Set([...coreKeys,...Object.keys(fields)])){
  const f=fields[k],value=Object.hasOwn(course,k)?q[k]:limits[k]??q.study?.[k]??f?.v;
  if(value==null)continue;
  const changed=f&&String(value)!==String(f.v);
  const how=changed?'已调整':f?.kind||'项目参数';
  const basis=changed?'原值 '+f.v+'，当前按修改后的方案计算':f?.source||q.source;
  const display=k==='qty'?q.unit:k==='daily'?q.unit+'/日':k==='openDays'?'天':unit[k]||'';
  const perUnit=['price','mat','fuel'].includes(k);
  const shown=perUnit?String(+(value*10000).toPrecision(10))+' 元/'+q.unit:String(value)+(display?' '+display:'');
  rows.push([label[k]||inputNames[k]||k,shown,how,basis])
 }
 return rows
}
function comparePlans(q,x,results){
 const rows=[['方案','总投资（万元）','净现值（万元）','静态回收期（年）','借款占比（%）','年设计销量','含税单价（万元）','单位材料成本（万元）','压力净现值（万元）']];
 for(const {name,item} of [{name:'原方案',item:{q,m:x}},...results.picks]){
  const {m,q,stress}=item;
  rows.push([name,m.total,m.npv,m.pay??'未回收',q.loan,q.qty,q.price,q.mat,stress??'—'])
 }
 return rows
}
// 单独调整一个变量，用同一引擎复算。只针对指定目标，不暗示其他约束也满足。
function improvement(q,x,o){
 const out=[];
 if(o.budget&&x.total>o.budget+.00001)out.push('总投资需至少减少 '+fmt(x.total-o.budget)+' 万元才能满足预算。');
 if(q.loan>o.maxDebt)out.push('建设借款占比需下降 '+fmt(q.loan-o.maxDebt)+' 个百分点。');
 const pay=o.maxPay||q.limit;
 const target=pay&&(x.pay==null||x.pay>pay)?'pay':x.npv<0?'npv':o.minIRR&&(x.irr==null||x.irr<o.minIRR)?'irr':null;
 if(target&&!q.annual&&!q.flow){
  const goal=target==='pay'?pay:target==='irr'?o.minIRR:0;
  const title=target==='pay'?goal+' 年回本':target==='irr'?'内部收益率达 '+goal+'%':'净现值不低于零';
  const passes=m=>m[target]!=null&&(target==='pay'?m.pay<=goal:m[target]>=goal);
  const lines=[];
  for(const key of ['qty','mat']){
   if(!q[key])continue;
   let l=0,h=key==='qty'?7:1;
   const trial=t=>({...q,[key]:q[key]*(1+(key==='qty'?t:-t))});
   if(!passes(calc(trial(h))))continue;
   for(let i=0;i<35;i++){
    const t=(l+h)/2;
    if(passes(calc(trial(t))))h=t;else l=t
   }
   const t=Math.ceil(h*10000)/10000,alt=trial(t);
   if(Object.keys(validate(alt)).length||!passes(calc(alt)))continue;
   lines.push((key==='qty'?'提高年设计销量 '+fmt(t*100)+'% 至约 '+fmt(alt.qty)+' '+q.unit:'降低单位材料成本 '+fmt(t*100)+'% 至约 '+fmt(alt.mat*10000)+' 元'))
  }
  out.push(lines.length?'若单独追求 '+title+'，试算可选路径为'+lines.join('，或')+'。需另核预算、需求及其他约束。':'在销量最高增至 8 倍或材料成本最低降至零的单项试算中，未找到满足'+title+'的路径。')
 }
 return out.join('')||'先核实订单与成本报价，再根据压力情景预留周转资金。'
}
function briefing(q,x,o,result){
 const a=assessment(q,x,o),f=x.atFull,days=q.trace?.days;
 let threshold='年度覆盖值或单位贡献不足，暂不能可靠拆分盈亏平衡销量。';
 if(f.bep!=null&&f.bep>=0&&Number.isFinite(f.bep)&&f.units>0&&f.rev-f.levy>0){
  const qty=q.qty*f.bep/100;
  threshold='按最高负荷首年成本计算，盈亏平衡销量约 '+fmt(qty)+' '+q.unit+'/年'+(days?'，按 '+days+' 天折合每天至少 '+Math.ceil(qty/days)+' '+q.unit:'')+'。'+(qty>f.units?'预计销量尚未达到该水平。':'')
 }
 const first=result.picks[0];
 let choice='搜索的 '+result.tried+' 种组合中没有满足约束的方案。'+Object.entries(result.problems).map(([k,v])=>k+'排除 '+v+' 种').join('，')+'。';
 if(first){
  const y=first.item,delta=y.m.npv-x.npv;
  const pending=assessment(y.q,y.m,o);
  choice='按“'+o.goal+'”排序，优先复核'+first.name+'。总投资 '+fmt(y.m.total)+' 万元，净现值比原方案'+(delta>=0?'高 ':'低 ')+fmt(Math.abs(delta))+' 万元，压力情景净现值 '+fmt(y.stress)+' 万元。'+(pending.finance.length?'仍未通过 '+pending.finance.join('、')+'。':'')+(pending.issues.length?'须先解决已列障碍。':'')+'仅比较所设网格，未自动替换原方案。'
 }
 const shocks=[['售价下降','price',-.1],['销量下降','qty',-.1],['成本组合上升','mat',.1],['建设投资上升','cap',.1]]
  .map(([name,k,d])=>[name,change(q,k,d)]).filter(([,v])=>!Object.keys(validate(v)).length)
  .map(([name,v])=>[name,calc(v,true).npv]).sort((a,b)=>a[1]-b[1]);
 const worst=shocks[0];
 const exposure=worst&&worst[1]<x.npv?'在四项单因素压力测试中，'+worst[0]+' 10% 对净现值影响最大，净现值将减少 '+fmt(x.npv-worst[1])+' 万元，降至 '+fmt(worst[1])+' 万元。':'请在风险分析中核对各项变化对项目的影响。';
 const gaps=traceRows(q,o).slice(1).filter(r=>r[2]==='模板估算').map(r=>r[0]);
 return [
  ['决策摘要',a.headline+'。'+a.summary],
  ['资金与回收','预计总投资 '+fmt(x.total)+' 万元，其中资本金 '+fmt(x.capital)+' 万元。'+(x.pay==null?'计算期内未静态回收。':'静态回收期 '+fmt(x.pay)+' 年。')+(x.minCash<-.01?'最大累计资金缺口 '+fmt(-x.minCash)+' 万元。':'')],
  ['经营门槛',threshold],
  ['主要风险',exposure],
  ['方案比较',choice],
  ['下一步',improvement(q,x,o)+(gaps.length?' 优先核实模板估算的'+gaps.slice(0,4).join('、')+'。':'')]
 ]
}
function briefPanel(){
 const rows=briefing(p,m,o,opt);
 return panel('决策摘要',rows.slice(1).map(([title,text])=>'<div class="briefLine"><strong>'+esc(title)+'</strong><span>'+esc(text)+'</span></div>').join('')+
 '<details class="trace"><summary>查看参数来源与估算依据</summary>'+table(traceRows(p,o))+'</details>',btn('下载交付包','bundle','Download','primary noPrint'))
}
let intake=null;
function startReview(parts){
 intake={parts,choices:{}};
 refreshIntake()
}
function refreshIntake(){
 const {project,conflicts}=extractProject(intake.parts,intake.choices);
 const keys=Object.keys(conflicts);
 if(!keys.length){
  intake=null;
  return prepare(project)
 }
 // 相关换算需在基础值选定后复算，例如日销量改变会影响年销量。
 const pending=keys.filter(k=>!(k==='qty'&&(conflicts.daily||conflicts.openDays))&&!(k==='wages'&&(conflicts.staff||conflicts.salary)));
 const rows=pending.map(k=>{
  const options=conflicts[k].map((x,i)=>'<option value="'+i+'">'+esc(x.v+' '+(unit[k]||'')+' · '+x.source)+'</option>').join('');
  return '<label class="conflict">'+esc(label[k]||inputNames[k])+'<select required data-conflict="'+k+'"><option value="">请选择本次采用的值</option>'+options+'</select></label>'
 });
 modal('发现资料冲突','<p>同一项出现多个数值。选择依据后再生成，原方案暂时保留。</p>'+rows.join('')+btn('确认取值','resolve','Check','primary'))
}
function resolveValues(){
 for(const el of document.querySelectorAll('#modal [data-conflict]')){
  if(!el.reportValidity())return;
  intake.choices[el.dataset.conflict]=Number(el.value)
 }
 refreshIntake()
}
function reviewTable(q){
 const rows=traceRows(q,q.constraints||o);
 const assumptions=rows.filter(r=>r[2]==='模板估算');
 return '<p>'+esc(q.name)+' · '+esc(q.industry)+'</p><div class="band">'+esc(q.source)+'</div>'+
 (assumptions.length?'<p class="bad">请优先核实 '+assumptions.length+' 项模板估算。单价与单位成本已换算为元。</p>':'')+
 '<div class="trace">'+table(rows)+'</div>'
}
