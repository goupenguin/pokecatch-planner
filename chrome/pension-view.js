(function(PCP){
'use strict';
// Both the native screen and the planner read the same simulation. A family
// appears only once, even with multiple normal, shiny or Mega donors.
function familyReport528(entries,name,eta,esc,label){
  const groups=new Set(),output=[];
  let count=0,soonest=null,maxed=0;
  const who=m=>(m.s?'✨ ':'')+esc(name(m.i));
  for(const row of entries){
    const g=row.family;
    if(!g||groups.has(g))continue;
    groups.add(g);
    const from=g.pens.map(m=>who(m)+' '+m.l+' 级').join('、');
    const donors=g.pens.filter(m=>m.l>=100).length;
    maxed+=donors;
    const parts=[];
    if(g.unknown)parts.push(esc(g.unknown));
    else if(!g.members.length)parts.push('暂无同侧未满级成员可分，换家族才有经验收益');
    else{
      count+=g.members.length;
      for(const m of g.members){
        if(m.levelMs!=null&&(!soonest||m.levelMs<soonest.levelMs))soonest=m;
        const feed=m.line!=null&&m.line<=m.cap?(m.mon.l>=m.line?label+'已到':label+' '+m.line+' 级 '+eta(m.feedMs)):
          m.line>m.cap?'升上限后再到'+label:label==='红线'?'红线不喂':'';
        const cap=m.cap===100?'满级 ':'当前上限 '+m.cap+' 级 ';
        const next=m.nextXp==null?'':('下次 +'+m.nextXp.toLocaleString('zh-CN')+' 经验');
        parts.push('<div data-recipient528 style="margin:5px 0"><b>'+who(m.mon)+'</b> '+m.mon.l+' 级 · '+m.mon.r+' 阶 · '+next+
          '<br>升级 '+eta(m.levelMs)+(feed?' · '+feed:'')+' · '+cap+eta(m.capMs)+'</div>');
      }
    }
    output.push('<div data-family528 style="padding:6px 8px;margin:5px 0;border-left:3px solid #54cbb4;background:#76c8a40e;overflow-wrap:anywhere"><b>'+
      from+'</b> · '+(donors?'满级仍产糖 · ':'')+'每 5 分钟 '+g.units+' 点'+(g.members.length?' · '+g.members.length+' 只分摊':'')+
      (g.nextMs&&g.members.length?' · 下次产糖 '+eta(g.nextMs):'')+'<div>'+parts.join('')+'</div></div>');
  }
  const summary=count?(maxed?maxed+' 只满级仍产糖 · ':'')+'带练 '+count+' 只'+
    (soonest?' · '+who(soonest.mon)+' 升级 '+eta(soonest.levelMs):''):groups.size?'展开看家族收益':'';
  return {summary,html:!groups.size?'':'<section data-pen-family528 style="white-space:normal;overflow-wrap:anywhere"><b>家族带练</b>'+
    output.join('')+'<small>按连续在线估算，离线最多结算 8 小时，未计额外战斗或喂糖。每只单独计时，升级后重新分配。'+
    ([...groups].some(g=>g.approx&&!g.unknown)?'地区未同步，经验按参考表估算。':'')+'</small></section>'};
}
PCP.familyReport528=familyReport528;
})(PCP);
