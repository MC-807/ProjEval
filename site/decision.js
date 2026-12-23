'use strict';
const goals=['综合均衡','收益最大化','投资效率','快速回本','风险最小','自定义'];
const defaults={goal:goals[0],budget:0,maxDebt:80,maxPay:0,minIRR:0,minDS:0,low:80,high:120,step:10,move:5,cut:0,weights:'40,20,20,20',locks:'price,mat',priceRisk:12,qtyRisk:15,costRisk:10,capRisk:10,count:1000,seed:42};
function rescale(p,k){
 return {...p,cap:p.cap*k,qty:p.qty*(1+(k-1)*p.scaleCost/100),wages:p.study?.staff?p.wages:p.wages*(1+(k-1)*p.scaleStaff/100),machine:p.machine*k,prep:p.prep*k}
}
function change(p,key,v){
 let q={...p,[key]:p[key]*(1+v)};
 if(key==='price'&&p.annual)q.annual=seq(p.annual).map(x=>x*(1+v)).join(',');
 if(key==='qty'){if(p.study?.demand)q.study={...p.study,demand:String(+p.study.demand*(1+v))};for(let a of ['annual','flow'])if(p[a])q[a]=seq(p[a]).map(x=>x*(1+v)).join(',')}
 if(key==='mat'){if(p.flow)q.flow=seq(p.flow).map(x=>x*(1+v)).join(',');else for(let f of ['fuel','fixed','wages'])q[f]=p[f]*(1+v)}
 return q
}
function rng(seed){let n=seed>>>0;return ()=>((n=(Math.imul(1664525,n)+1013904223)>>>0)/4294967296)}
function simulate(p,o){
 const r=rng(o.seed),sample=v=>(r()+r()-1)*v/100;
 let values=[],pays=[],short=0,hit=0;
 for(let i=0;i<o.count;i++){
 let q=change(change(change(p,'price',sample(o.priceRisk)),'qty',sample(o.qtyRisk)),'mat',sample(o.costRisk));
 let m=calc({...q,cap:Math.max(q.land+q.open+q.patent+q.machine+q.prep,q.cap*(1+sample(o.capRisk)))},true);
 values.push(m.npv);if(m.pay!=null)pays.push(m.pay);if(m.minCash<-.001)short++;if(pv(m.c,p.hurdle/100)>=0)hit++;
 }
 for(let x of [values,pays])x.sort((a,b)=>a-b);
 const pct=a=>[.05,.5,.95].map(t=>a[Math.floor(t*(a.length-1))]??null);
 return {values,pays,loss:100*values.filter(v=>v<0).length/o.count,short:100*short/o.count,hit:100*hit/o.count,pct:pct(values),pay:pct(pays)}
}
function reverse(p,key,target,goal){
 let value=q=>{let m=calc(q);return target==='pay'?(m.pay??1e6)-goal:target==='irr'?(m.irr??-1e6)-goal:m.npv-goal};
 let lo=key==='cap'?Math.max(.000001,p.machine+p.prep+p.land+p.open+p.patent):.000001,hi=p[key]*8+1,a=value({...p,[key]:lo}),b=value({...p,[key]:hi});
 if(a*b>0)return null;
 for(let i=0;i<60;i++){let mid=(lo+hi)/2,v=value({...p,[key]:mid});if(v*a>0)lo=mid;else hi=mid}
 return Math.abs(value({...p,[key]:hi}))<1e-4?hi:null
}
function optimize(p,o){
 let locked=k=>o.locks.split(',').includes(k),options=[],problems={},tried=0;
 const range=(a,b,s,extra)=>{let a1=[extra];for(let x=a;x<=b+1e-7;x+=s)a1.push(x);return [...new Set(a1)]};
 let sizes=locked('cap')||locked('qty')||p.flow||p.annual?[100]:range(o.low,o.high,o.step,100),
 ratios=locked('loan')?[p.loan]:range(0,Math.min(100,o.maxDebt),10,p.loan),
 prices=locked('price')||p.annual?[0]:[...new Set([-o.move,0,o.move])],
 cuts=locked('mat')||p.flow?[0]:[...new Set([o.cut,0])];
 for(let sz of sizes)for(let ratio of ratios)for(let pr of prices)for(let cut of cuts){
 let q=rescale(p,sz/100);q.loan=ratio;q.price*=1+pr/100;q.qty*=Math.max(.02,1-pr*p.elastic/100);q.mat*=1-cut/100;
 if(locked('qty')&&q.qty!==p.qty)continue;
 tried++;
 let reasons=[];
 if(Object.keys(validate(q)).length)reasons.push('参数边界');
 else{
 let m=calc(q),stress=calc(change(change(q,'price',-o.priceRisk/100),'qty',-o.qtyRisk/100),true);
 if(o.budget&&m.total>o.budget+.00001)reasons.push('总投资上限');
 if(ratio>o.maxDebt)reasons.push('借款比例');
 if(o.maxPay&&(m.pay==null||m.pay>o.maxPay))reasons.push('回收期限');
 if(o.minIRR&&(m.irr==null||!(m.irr>=o.minIRR)))reasons.push('收益率底线');
 if(o.minDS&&m.minDS!=null&&m.minDS<o.minDS)reasons.push('偿债备付率');
 if(m.minCash<-.01)reasons.push('资金缺口');
 if(!reasons.length){
 let risk=Math.max(0,-stress.npv)+Math.max(0,-stress.minCash)+m.total*ratio/100*.08;
 options.push({q,m,risk,stress:stress.npv,vector:[m.npv,m.npv/m.total,-(m.pay??100),-risk]})
 }}
 for(let x of reasons)problems[x]=(problems[x]||0)+1
 }
 let bound=[0,1,2,3].map((_,i)=>{let z=options.map(x=>x.vector[i]);return [Math.min(...z),Math.max(...z)]});
 for(let x of options)x.norm=x.vector.map((v,i)=>(v-bound[i][0])/(bound[i][1]-bound[i][0]||1));
 let weights=[[35,20,15,30],[100,0,0,0],[0,100,0,0],[0,0,100,0],[0,0,0,100],seq(o.weights)][goals.indexOf(o.goal)];
 let picks=[];
 for(let [name,w] of [[o.goal===goals[0]?'均衡型':o.goal,weights],['稳健型',[10,10,15,65]],['进取型',[75,15,5,5]],['均衡型',[35,20,15,30]]]){
 let score=x=>sum(x.norm.map((y,i)=>y*w[i]));
 let best=options.filter(x=>!picks.some(z=>z.item===x)).sort((a,b)=>score(b)-score(a))[0];
 if(best&&picks.length<3&&!picks.some(z=>z.name===name))picks.push({name,item:best});
 }
 let peak=-Infinity;
 let frontier=options.slice().sort((a,b)=>a.risk-b.risk||b.m.npv-a.m.npv).filter(x=>{if(x.m.npv<=peak)return false;peak=x.m.npv;return true});
 return {options,picks,problems,tried,frontier}
}
if(typeof module!=='undefined')module.exports={optimize,simulate,defaults,reverse};
