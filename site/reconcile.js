'use strict';
// 仅适用于指定历史模板。读取 Excel 已计算的缓存值，不执行工作簿宏和公式。
async function reconcileClass(sheet,base,names){
 const book=await Promise.all(Array.from({length:16},(_,i)=>sheet(i+1)));
 const get=(i,k)=>{let v=book[i][k];return v!=null&&String(v).trim()!==''&&Number.isFinite(+v)?+v:null};
 let q={...course},skipped=[];
 function set(k,i,addr,scale=1){
 let v=get(i,addr);if(v==null){skipped.push(names[i]+'!'+addr);return}
 q[k]=v*scale
 }
 for(let [k,addr] of Object.entries({years:'C9',build:'C8',price:'C24',qty:'C23',limit:'C15',dlimit:'C16'}))set(k,0,addr);
 for(let [k,addr] of Object.entries({rate:'C17',tax:'C19',vat:'C20',discount:'C14',wRate:'C18'}))set(k,0,addr,100);
 for(let [k,i,a,scale] of [['land',1,'C29'],['open',1,'C30'],['patent',1,'C31'],['wcLoan',2,'C30',100],['loan',4,'C23',100],['life',5,'D4'],['eLife',5,'D7'],['landLife',5,'D10'],['res',5,'E4',100],['amort',6,'D7'],['mat',7,'D25'],['fuel',7,'D28'],['repairs',7,'D32',100],['misc',7,'D33',100],['reserve',9,'C20',100],['welfare',9,'C21',100]])set(k,i,a,scale);
 if(q.years!==4||q.build!==2)throw Error('逐年对账仅支持原 2 年建设、4 年运营的示例表。');
 function series(i,cells,scale=1){return cells.map(c=>{let v=get(i,c);if(v==null)throw Error(names[i]+'!'+c+' 缺少数值，请在 Excel 中重算并保存');return v*scale}).join(',')}
 q.load=series(0,['C11','C12','C13','C13'],100);
 q.days=series(2,['C22','C23','C24','C25','C26','C27','C28']);
 q.spend=series(4,['C19','D19'],100);
 q.extra=((get(0,'C21')??.04)+(get(0,'C22')??.02))*100;
 q.wages=(get(7,'D30')??100)*(get(7,'D31')??10);
 q.eDiscount=q.discount;q.hurdle=q.discount;
 let building=0,eq=0;
 for(let row=36;row<=39;row++){building+=get(1,'C'+row)||0;eq+=get(1,'D'+row)||0}
 q.machine=eq*(1+(get(1,'C22')??.1));
 let total=building+q.machine+q.land+q.open+q.patent;
 q.prep=total*(get(1,'C24')??.1)+(building+q.machine)*(get(1,'C25')??.1);q.cap=total+q.prep;
 q.source='历史模板 · 映射建设、负荷、融资、成本及税费参数，未映射项沿用示例规则';
 if(Object.keys(validate(q)).length)return prepare(q);
 const x=calc(q),rows=[],statsBySheet=new Map();
 function check(i,coord,key,value){
 let src=get(i,coord),diff=src!=null&&value!=null?value-src:null;
 if(!statsBySheet.has(i))statsBySheet.set(i,[names[i],0,0,0]);
 let status=diff==null?3:Math.abs(diff)>.005?2:1;
 statsBySheet.get(i)[status]++;
 rows.push([names[i]+'!'+coord,key,src,value,diff,['','通过','差异','待核'][status]])
 }
 for(let [a,k,v] of [['G18','建设投资',q.cap],['G15','预备费',q.prep],['G5','工程费用',building+q.machine]])check(1,a,k,v);
 let ops=x.rows.slice(2);
 for(let [i,c,rr,map] of [
 [2,4,ops,{5:'ar',6:'stock',11:'cash',13:'ap',14:'wc',15:'change',16:'draw',17:'wi'}],
 [3,4,x.rows,{6:'borrow',7:'interest',9:'principal',10:'interestDebt',11:'debt',17:'ic',18:'ds'}],
 [4,3,x.rows,{5:'cost',6:'interest',7:'change',9:'own',13:'borrow',15:'draw'}],
 [5,5,ops,{5:'db',8:'de',11:'dl',14:'d'}],
 [6,4,ops,{11:'am'}],
 [7,3,ops,{5:'raw',6:'fuel',7:'wage',8:'repair',9:'d',10:'am',11:'fee',12:'interestDebt',13:'wi',14:'other',15:'costAll',18:'op'}],
 [8,3,ops,{5:'rev',6:'levy',7:'vat'}],
 [9,3,ops,{8:'earn',9:'income',10:'net',12:'reserve',13:'welfare',14:'kept',15:'retained'}],
 [10,3,x.rows,{5:'sources',14:'uses',20:'free',21:'surplus'}],
 [11,3,x.series,{15:'post',16:'cum',17:'pre'}],
 [12,3,x.series,{16:'eq',18:'epre'}],
 [13,2,x.rows,{5:'assets',14:'liab',18:'debt',20:'capital'}]
 ])rr.forEach((r,j)=>{for(let [line,k] of Object.entries(map)){
 let cell=col(c+j)+line;if(r[k]===undefined&&get(i,cell)==null)continue;
 check(i,cell,'第'+r.i+'年 · '+(book[i]['B'+line]||book[i]['A'+line]||k),r[k]??0)
 }});
 for(let [r,k,v] of [[4,'总投资',x.total],[41,'净现值',x.npv],[52,'资本金净现值',x.equity.npv],[42,'静态回收期',x.pay],[43,'动态回收期',x.dyn]])check(15,'C'+r,k,v);
 const gaps=rows.filter(r=>r[5]!=='通过');
 changeSet={...q,constraints:{}};
 modal('历史 Excel 逐年对账',`<div class="band">${statsBySheet.size} 张表 · ${rows.length} 项映射，${rows.length-gaps.length} 项相符，${gaps.length} 项差异或待核。</div><p>复算值减去工作簿缓存值，绝对差超过 0.005 标记差异。只检查下列字段。${skipped.length?'以下缺失输入沿用基准值：'+esc(skipped.join('、')):''}</p>`+
 (gaps.length?table([['单元格','项目','原值','复算','差额','结果'],...gaps]):'')+table([['报表','通过','差异','待核'],...Array.from(statsBySheet.values(),a=>a.map(String))])+`<details><summary>展开全部映射明细</summary>${table([['单元格','项目','原值','复算','差额','结果'],...rows])}</details>`+btn('检查导入参数','importCourse','Upload'));
}
