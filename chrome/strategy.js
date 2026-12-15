// On-demand counterfactuals. This worker has no storage or game controls.
'use strict';
if(typeof importScripts==='function')importScripts('core.js','calc.js','compute.js','decisions.js');
(function(G){
const C=G.PCC,J=G.PCJ,P=G.PCP;
function timeline(rows,s,now,delay,ids){
  const ends=new Map(),busy=new Set(ids.map(String)),trips=[];
  let ready=0,unknown=false,used=0;
  for(const slot of s.under.slots||[]){
    const t=slot.rc!=null?0:slot.end?Math.max(0,(slot.end-now)/1000):null;
    ends.set(slot.bay,t);
    if(slot.mons?.some(u=>busy.has(String(u)))){if(t==null)unknown=true;else ready=Math.max(ready,t)}
  }
  let waveEnd=0;
  for(const wave of [...new Set(rows.map(x=>x.wave))].sort((a,b)=>a-b)){
    const group=rows.filter(x=>x.wave===wave&&x.team.length===3);
    if(wave>0)waveEnd=waveEnd==null||[...ends.values()].includes(null)?null:Math.max(waveEnd,...ends.values())+delay;
    for(const r of group){
      const start=(waveEnd==null||ends.get(r.bay)===null)?null:Math.max(waveEnd,ends.get(r.bay)||0);
      const end=start!=null&&r.seconds>0?start+r.seconds:null;
      trips.push({...r,begin:start,finish:end});ends.set(r.bay,end);
      const held=r.team.filter(u=>busy.has(String(u))).length;
      if(held){used+=held;if(end==null)unknown=true;else ready=Math.max(ready,end)}
    }
  }
  return {trips,ready:unknown?null:ready,used};
}
function scenario(s,result,now,delay,emit,picks=[]){
  const roster=P.ugRoster(s,P.ugDate(now)),guard=roster.guard,goal=P.ugGoal(s);
  if(!roster.matches({res:result,tag:'ugday'},'ugday')||!result.route?.length||result.goal!==goal)throw Error('请先更新地下计划');
  const rules=C.BOSSRULE.ug,sh=C.shinyCtx(s);
  const current=result.route.filter(x=>x.b&&x.wave===0&&x.team.length===3);
  const usedLater=new Set(result.route.filter(x=>!current.includes(x)).flatMap(r=>r.team.map(String)));
  const all=new Map(),lookup=new Map(),seen=new Set();
  function send(kind,rows){
    const list=rows.filter(r=>r.team?.length===3),ids=list.flatMap(r=>r.team.map(String));
    if(!list.length||ids.length!==new Set(ids).size||seen.has(kind))return;
    seen.add(kind);
    const {trips,ready,used}=timeline(list,s,now,delay,guard.ids);
    const compact=trips.map(r=>({bay:r.bay,wave:r.wave,b:r.b,start:r.start,team:r.team,value:r.value,legend:r.legend,
      finish:r.finish,begin:r.begin,floor:r.floor}));
    emit({kind,ready,used,trips:compact});
  }
  send(guard.ids.length?(guard.released?'released':'held'):'current',result.route);
  // Hold all later assignments fixed to isolate differences in the open bays.
  function score(row,team,start){
    const key=JSON.stringify([row.b,start,...team.map(m=>m.u)]);
    if(!all.has(key)){
      const samples=[],meta={},floor=C.ugDepth(row.b,team,sh,start,128,7,samples,meta);
      if(!Number.isFinite(floor)||samples.length!==128)throw Error('当前区域模拟数据不足');
      let legend=0,value=0;
      for(const f of samples){
        const ev=C.ugLootEV(f,start),l=J.ugLegend(ev);
        legend+=l;
        value+=goal==='legend'?l:goal==='direct'?ev.geode3:goal==='mega'?ev.geode4:goal==='depth'?f:ev[goal];
      }
      all.set(key,{team:team.map(m=>m.u),start,floor,value:value/128,legend:legend/128,seconds:meta.seconds||0});
    }
    return {...row,...all.get(key)};
  }
  const replace=rows=>result.route.map(r=>rows.get(r)||r);
  if(s.under.best>=150&&current.length){
    const fixed=new Map(current.map(r=>[r,score(r,r.team.map(u=>roster.byUid.get(String(u))),150)]));
    send('start150',replace(fixed));
  }
  if(current.length>1){
    for(const row of current){
      const available=[...roster.byUid.values()].filter(m=>!usedLater.has(String(m.u))&&!roster.reason(m.u,row.bay));
      lookup.set(row,C.ugPool(row.b,available,sh,54));
    }
    function fill(order,balanced){
      const picked=new Set(),teams=new Map(order.map(r=>[r,[]]));
      for(let turn=0;turn<(balanced?3:1);turn++)for(const row of turn===1?[...order].reverse():order){
        const team=teams.get(row);
        for(const m of lookup.get(row)){
          if(picked.has(String(m.u))||!C.canAdd(team,m,rules))continue;
          picked.add(String(m.u));team.push(m);
          if(balanced||team.length===3)break;
        }
      }
      for(const [r,t] of teams)if(!roster.valid(t.map(m=>m.u),r.bay)||!C.teamLegal(t,rules))return;
      return new Map([...teams].map(([r,t])=>[r,score(r,t,r.start)]));
    }
    const balanced=fill(current,true);
    if(balanced)send('balanced',replace(balanced));
    let deep=null,top=-1;
    for(const first of current){
      const rows=fill([first,...current.filter(r=>r!==first)],false);
      if(rows&&rows.get(first).floor>top){deep=rows;top=rows.get(first).floor}
    }
    if(deep)send('focus',replace(deep));
  }
  if(picks.length){
    const train=new Map(picks.map(p=>[String(p.u),p.kind]));
    const trained={...s,mons:s.mons.map(m=>{
      const kind=train.get(String(m.u));
      if(!kind||m.w!=='box')return m;
      return {...m,l:100,r:Math.min(5,m.r+Number(kind==='rank')),x:0};
    })};
    const plan=J.run({k:'ugday',routeOnly:true},trained,'trained108');
    if(plan?.route&&P.ugRoster(trained).matches({res:plan,tag:'ugday'},'ugday'))send('trained',plan.route);
  }
  if(guard.token){
    // A release here exists only on the isolated copy. Never save or dispatch it.
    const alt={...s,release106:guard.released?'':guard.token};
    const plan=J.run({k:'ugday',routeOnly:true},alt,'compare108');
    if(plan?.route&&P.ugRoster(alt).matches({res:plan,tag:'ugday'},'ugday'))send(guard.released?'held':'released',plan.route);
  }
}
G.PCStrategy={timeline,scenario};
if(typeof importScripts==='function')G.onmessage=async({data})=>{
  try{
    const D={};
    await Promise.all(['species','ug','taste','evo','bloc','moves'].map(async k=>{
      const f=await fetch('data/'+k+'.json');if(!f.ok)throw Error('地下数据未读完');D[k]=await f.json();
    }));
    C.validateCombat(D);J.setData(D);
    scenario(data.s,data.result,data.now,data.delay,row=>postMessage({row}),data.picks);
    postMessage({done:true});
  }catch(e){postMessage({error:e.message})}
};
})(globalThis);
