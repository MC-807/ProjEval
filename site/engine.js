'use strict';
// 金额以万元计，利率输入按百分数，年度 0 为基准时点。
const sum=a=>a.reduce((s,x)=>s+x,0), div=(x,y)=>y>1e-10?x/y:null;
const seq=s=>String(s).trim().split(/[,，、\s]+/).map(Number);
const course={name:'新建生产线 · 投资测算',industry:'工业制造',mode:'历史口径',unit:'吨',years:4,build:2,load:'60,80,100,100',spend:'50,50',
 cap:6008,open:800,land:2000,patent:0,machine:440,prep:768,life:10,eLife:10,landLife:10,amort:4,res:10,sale:100,method:'直线法',loan:40,rate:5,term:4,repay:'等额本金',plan:'25,25,25,25',timing:'年初投入',draw:'全年',wcLoan:70,wRate:4,
 qty:100,price:140,mat:60,fuel:3,wages:1000,fixed:0,repairs:20,misc:5,growth:0,infl:0,vat:17,credit:17,extra:6,tax:25,reserve:10,welfare:10,loss:0,days:'60,30,30,20,30,30,60',base:360,
 discount:10,eDiscount:10,limit:5,dlimit:5.7,hurdle:10,cover:1,elastic:0.8,source:'历史工作簿 · 基础数据与附表 1–12',note:'',location:'',degrade:0,flow:'',taxes:'',annual:'',scaleCost:80,scaleStaff:70};
const templates={
 工业制造:['件',1000,10000,.075,.032,130,8,'60,80,100'],
 餐饮门店:['单',40,48000,.003,.0011,64,6,'75,95,100'],
 商业零售:['笔',90,30000,.012,.007,95,6,'70,90,100'],
 互联网软件:['付费用户',180,1600,.18,.026,170,6,'60,85,100'],
 新能源:['万千瓦时',1000,350,.46,.018,23,20,'100'],
 房地产:['平方米',3000,1100,1.6,.15,60,3,'50,80,100'],
 基础设施:['万车次',5000,120,8,.75,110,20,'60,80,95,100'],
 通用项目:['批',500,100,.35*10,1,80,8,'100']
};
function preset(ind='工业制造'){
 const [unit,cap,qty,price,mat,wages,years,load]=templates[ind];
 return {...course,name:ind+'项目',mode:'专业评估',industry:ind,unit,cap,qty,price,mat,wages,years,load,build:1,spend:'100',land:0,open:0,prep:0,machine:0,vat:0,credit:0,extra:0,fuel:0,fixed:0,repairs:5,misc:2,life:years,term:Math.min(5,years),res:5,welfare:0,wcLoan:0,rate:4,draw:'半年',limit:Math.min(years+1,6),dlimit:Math.min(years+1,7),days:ind==='餐饮门店'?'1,7,0,0,0,10,5':'30,20,10,10,10,10,20',degrade:ind==='新能源'?.5:0,growth:ind==='互联网软件'?5:0,source:'行业演示假设 · 待核实'};
}
const simple={...preset('通用项目'),name:'四年期投资案例',mode:'历史口径',unit:'万件',cap:1000,build:0,spend:'100',years:4,qty:10,price:60,wages:0,mat:0,fixed:200,loan:0,term:4,rate:0,days:'0,0,0,0,0,0,0',res:0,sale:0,life:4,tax:0,repairs:0,misc:0,source:'四年期算例 · 融资前税前'};
function validate(p){
 const e={};
 for(let k in course) if(typeof course[k]==='number'&&(!Number.isFinite(p[k])||p[k]>1e10||p[k]<(['infl','growth'].includes(k)?-99:0)))e[k]='请输入范围内的有效数字';
 for(let k of 'res loan wcLoan vat credit tax reserve welfare degrade'.split(' '))if(p[k]>100)e[k]='比例不能超过 100%';
 for(let [k,a,b] of [['years',1,50],['build',0,10],['life',1,100],['eLife',1,100],['landLife',1,100],['amort',1,100],['base',1,366],['term',1,p.years],['loss',0,50]])if(!Number.isInteger(p[k])||p[k]<a||p[k]>b)e[k]='应为 '+a+' 至 '+b+' 的整数';
 for(let k of ['cap','qty','price'])if(!(p[k]>0))e[k]='必须大于零';
 if(p.open+p.land+p.patent+p.prep+p.machine>p.cap+1e-8)e.cap='已列建设明细之和超过建设投资';
 if(p.welfare+p.reserve>100)e.reserve='两项提取比例合计超过 100%';
 if(!p.name.trim())e.name='请填写项目名称';
 for(const [k,n,full] of [['days',7],['load',0],['spend',Math.max(1,p.build),true],['plan',p.term,true],['taxes',p.years],['annual',p.years],['flow',p.years]]){
 if(k==='plan'&&p.repay!=='自定义'||!p[k]&&['annual','flow','taxes'].includes(k))continue;
 let ar=seq(p[k]); if(!String(p[k]).trim()||ar.some(x=>!Number.isFinite(x)||x<0||(['load','taxes'].includes(k)&&x>100))||(n&&ar.length!==n)||full&&Math.abs(sum(ar)-100)>.001)e[k]='检查序列'+(n?'，需要 '+n+' 项':'')+(full?'，合计 100%':'');
 }
 if(p.elastic>10||p.scaleStaff>100||p.scaleCost>100)e.elastic='弹性最大 10，联动比例上限 100%'; if(p.growth>100||p.infl>100)e.growth='年度增长率上限 100%'; if(p.rate>100||p.discount>100||p.eDiscount>100)e.rate='利率或折现率超过 100%';
 return e;
}
function pv(c,r){let v=0;for(let i=c.length-1;i>=0;--i)v=v/(1+r)+c[i];return v}
function pay(c){let total=c[0];for(let k=1;k<c.length;k++){if(total<0&&total+c[k]>=-1e-9&&c[k]>0)return k-1-total/c[k];total+=c[k]}return null}
function stats(c,r,quick=false){
 let disc=c.map((x,i)=>x/(1+r)**i),npv=sum(disc),irr=null,why='',nz=c.filter(x=>Math.abs(x)>1e-8),flips=nz.filter((x,i)=>i&&x*nz[i-1]<0).length;
 if(!quick){
 if(flips===1&&nz[0]<0){let l=-.99999,h=1;while(pv(c,h)>0&&h<1e6)h*=2;
 if(pv(c,l)>=0&&pv(c,h)<=0){for(let i=0;i<64;i++){let m=(l+h)/2;if(pv(c,m)>0)l=m;else h=m}irr=50*(l+h)}else why='超出求解区间'}
 else why=flips>1?'现金流多次变号，需检查多重根':'无常规投资收益率'}
 let n=c.length-1;
 return {npv,irr,why,pay:pay(c),dyn:pay(disc),nav:r?npv*r/(1-(1+r)**-n):npv/n,disc,c}
}
function demandCeiling(p,t){
 const s=p.study;
 return s?.demand!=null&&s.demand!==''?Number(s.demand)*(1+Number(s.trend||0)/100)**t:null
}
function calc(p,fast=false){
 const B=p.build,N=p.years,L=B+N,old=p.mode==='历史口径',periods=seq(p.spend),loads=seq(p.load),days=seq(p.days).map(x=>x/p.base),plan=seq(p.plan),annual=seq(p.annual),flow=seq(p.flow),taxes=seq(p.taxes);
 const grid=()=>Array(L+1).fill(0),pre=grid(),post=grid(),eq=grid(),epre=grid(),rows=[];
 const invest=(i,x,own)=>{let t=Math.max(0,i-(p.timing==='年初投入'?1:0));post[t]-=x;pre[t]-=x;eq[t]-=own;epre[t]-=own};
 let debt=0,ci=0,capital=0,acc=0,book=0,surplus=0,total=0,working=0,peak=0,losses=[],r=p.rate/100;
 for(let i=B?1:0;i<=B;i++){
 let cost=p.cap*periods[Math.max(0,i-1)]/100,borrow=cost*p.loan/100,interest=B?(debt+borrow*(p.draw==='半年'?.5:1))*r:0;
 debt+=borrow+interest;ci+=interest;capital+=cost-borrow;total+=cost+interest;invest(i,cost,cost-borrow);
 if(!fast)rows.push({i,cost,borrow,interest,debt,own:cost-borrow,capital,assets:total,liab:debt+capital,gap:total-debt-capital,sources:cost+interest,uses:cost+interest,build:total})
 }
 const original=debt,building=p.cap-p.land-p.open-p.patent-p.machine+ci,dep=(v,n,j,s=p.res/100)=>j>n?0:v*(1-s)*(p.method==='年数总和法'?(n-j+1)*2/(n+1):1)/n;
 const payment=r?original*r/(1-(1+r)**-p.term):original/p.term;
 let minDS=null,minIC=null,minCash=0,profit=0,atFull=null,wDebt=0,cumReserve=0,cumWelfare=0,unlevBook=0,unlevLoss=[];
 for(let j=1;j<=N;j++){
 let i=B+j,t=j-1,load=loads[Math.min(t,loads.length-1)]/100,units=Math.min(p.qty*load*(1-p.degrade/100)**t,demandCeiling(p,t)??Infinity),scale=units/p.qty,
 price=p.price*(1+p.growth/100)**t,rev=p.annual?annual[t]:price*units,
 db=dep(building,p.life,j),de=dep(p.machine,p.eLife,j),dl=dep(p.land,p.landLife,j,0),d=db+de+dl,am=j<=p.amort?(p.open+p.patent)/p.amort:0,ud=d-dep(ci,p.life,j),
 mult=(1+p.infl/100)**t,raw=p.mat*units*mult,fuel=p.fuel*units*mult,wage=p.wages*(old?scale:1)*mult,repair=(old?d:ud)*p.repairs/100,other=(raw+fuel+wage)*p.misc/100+p.fixed*mult,op=p.flow?flow[t]:raw+fuel+wage+repair+other,
 vat=Math.max(0,rev*p.vat/(100+p.vat)-(raw+fuel)*(old?p.vat:p.credit)/(100+(old?p.vat:p.credit))),surtax=vat*p.extra/100,levy=vat+surtax,
 ar=op*days[0],stock=raw*days[1]+fuel*days[2]+op*(days[3]+days[4]),cash=(wage+other)*days[5],ap=(raw+fuel)*days[6],wc=ar+stock+cash-ap,
 change=wc-working,wloan=Math.max(wc,0)*p.wcLoan/100,draw=wloan-wDebt,own=change-draw,wi=wloan*p.wRate/100,
 interestDebt=debt*r,principal=j>p.term?0:j===p.term?debt:p.repay==='等额本息'?payment-interestDebt:p.repay==='到期还本'?0:p.repay==='自定义'?original*plan[t]/100:original/p.term,
 fee=wi+interestDebt,costAll=op+d+am+fee,ebit=rev-levy-op-d-am,earn=ebit-fee,tx=(p.taxes?taxes[t]:p.tax)/100;
 const taxable=(x,a)=>{if(x<0){a.push({j,v:-x});return 0}for(let z of a)if(j-z.j<=p.loss){let used=Math.min(z.v,x);z.v-=used;x-=used}return x*tx};
 let income=taxable(earn,losses),adjTax=old?income:taxable(ebit+d-ud,unlevLoss),net=earn-income,
 reserve=Math.max(net,0)*p.reserve/100,welfare=Math.max(net,0)*p.welfare/100,kept=net-reserve-welfare;
 working=wc;wDebt=wloan;peak=Math.max(peak,wc);debt-=principal;book+=d+am;unlevBook+=ud+am;
 capital+=own;acc+=net;profit+=net;cumReserve+=reserve;cumWelfare+=welfare;
 let fixedBook=p.cap+ci-book,exit=j===N,rv=exit?fixedBook*p.sale/100:0,urv=exit?(p.cap-unlevBook)*p.sale/100:0,recover=exit?wc:0,settle=exit&&!old?wloan:0;
 invest(i,change,own);
 let baseFlow=rev-levy-op+recover,unlev=baseFlow+urv,levered=baseFlow+rv-fee-principal-settle;
 pre[i]+=unlev;post[i]+=unlev-adjTax;epre[i]+=levered;eq[i]+=levered-income;
 let ds=div(net+d+am+fee,principal+fee+settle),ic=div(ebit,fee),sources=earn+d+am+draw+own+rv+recover,uses=change+income+principal+settle,free=sources-uses;
 surplus+=free;minCash=Math.min(minCash,surplus);
 if(ds!=null)minDS=Math.min(minDS??Infinity,ds);
 if(ic!=null)minIC=Math.min(minIC??Infinity,ic);
 if(!fast){
 let assets=surplus+(exit?ap:ar+stock+cash+fixedBook),liab=ap+wloan-settle+debt+capital+acc+(exit?rv-fixedBook:0),
 variable=(raw+fuel+(old?wage:0))*(1+p.misc/100),bep=p.flow||p.annual?null:div((costAll-variable)*100*scale,rev-levy-variable);
 let row={i,load:load*100,units,price,rev,raw,fuel,wage,repair,other,op,d,db,de,dl,am,fixedBook,fee,costAll,vat,surtax,levy,ebit,earn,income,adjTax,net,reserve,welfare,kept,ar,stock,cash,ap,wc,change,draw,wloan,wi,own,capital,debt,principal,interestDebt,rv,urv,recover,settle,ds,ic,sources,uses,free,surplus,assets,liab,gap:assets-liab,cumReserve,cumWelfare,retained:acc-cumReserve-cumWelfare,bep,gearing:div((ap+debt+wloan-settle)*100,assets)};
 rows.push(row);if(!atFull||atFull.load<row.load)atFull=row;
 }
 }
 const core=stats(post,p.discount/100,fast);
 if(fast)return {...core,total:total+peak,minDS,minCash};
 const equity=stats(eq,p.eDiscount/100),before=stats(pre,p.discount/100),ebefore=stats(epre,p.eDiscount/100);
 let running=0,dr=0,series=post.map((v,i)=>({i,pre:pre[i],post:v,epre:epre[i],eq:eq[i],pv:core.disc[i],cum:running+=v,dcum:dr+=core.disc[i]}));
 return {...core,total:total+peak,ci,peak,capital,profit,minDS,minIC,minCash,rows,series,equity,before,ebefore,atFull,roe:div(atFull.net*100,capital),roi:div(atFull.ebit*100,total+peak)}
}
if(typeof module!=='undefined')module.exports={course,simple,calc,validate,preset,stats,templates};

