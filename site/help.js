'use strict';
const examples=[
 {name:'咖啡店开业',topic:'日销量换算',text:'南京咖啡店，总预算30万元，月租8000元，每天卖150杯，单价18元，全年营业300天，希望三年内回本',check:'核对年设计销量。每天 150 杯，营业 300 天，合计 45,000 杯。'},
 {name:'工厂扩产',topic:'人员成本',text:'精密部件工厂扩产，建设投资1000万元，年产量10000件，单价750元，首年订单7200件，定员12人，人均年薪11万元',check:'核对年工资福利。12 人，每人年薪 11 万元，合计 132 万元。'},
 {name:'软件订阅',topic:'收入测算',text:'企业软件订阅，建设投资180万元，年销量2000，单价1800元，单位成本260元，贷款比例30%，运营期6年',check:'查看 Excel 的“需求与销量”表。按软件模板首年 60% 负荷，预计售出 1,200 份订阅，收入 216 万元。'}
];
function updateBanner(){
 const {version,notes}=releases[0];
 return `<button class="updateBar" data-act="updates"><strong>${esc(version)} 本次更新</strong><span>${esc(notes[0])}</span><b>更新记录 ${icon('ChevronRight',15)}</b></button>`
}
function showUpdates(){
 const [current,...past]=releases;
 const items=entry=>'<ul>'+entry.notes.map(s=>'<li>'+esc(s)+'</li>').join('')+'</ul>';
 modal('版本更新记录',`<div class="updates"><h3>${esc(current.version)}　<span class="tag">当前版本</span></h3>${items(current)}
 <h3>历史版本</h3>${past.map(entry=>'<details><summary>'+esc(entry.version)+'</summary>'+items(entry)+'</details>').join('')}</div>`);
 $('modal').scrollTop=0
}
function quickGuide(){
 const steps=[
  ['写下项目需求','写清行业、预算、单价、销量和时间，金额带上单位。也可以用“导入资料”同时选择多份文件。'],
  ['生成并核对','初次使用建议选标准模式，点击“一键生成方案”。检查换算结果和模板估算，遇到冲突先选择取值。'],
  ['看结论，下载报告','确认后查看“决策摘要”和“备选方案”。点击“下载交付包”获取 Word、Excel、交互报告和摘要。']
 ];
 const walkthrough='<ol class="steps">'+steps.map(([name,tip],i)=>'<li><strong><span>'+(i+1)+'</span>'+name+'</strong><p>'+tip+'</p></li>').join('')+'</ol>';
 const rows=examples.map((x,i)=>`<div class="exampleItem"><div><strong>${esc(x.name)}</strong>　<span class="tag">${x.topic}</span><p>${esc(x.text)}</p><small>${esc(x.check)}</small></div>${btn('填入工作台','example'+i,'ArrowRight','small')}</div>`).join('');
 return panel('三步生成项目报告',walkthrough,btn('返回工作台','go0','House','text'))+
  panel('选择一个示例','<p>以下为虚拟数据。填入后还可以修改，点击生成前不会改变当前方案。</p>'+rows)
}
function useExample(index){
 const sample=examples[index];
 if(desc.trim()&&desc!==sample.text&&!examples.some(x=>x.text===desc)&&!window.confirm('用示例替换工作台里尚未生成的描述？'))return;
 desc=sample.text;
 if(view!==0)render(0);
 $('desc').value=desc;
 $('desc').focus()
}
