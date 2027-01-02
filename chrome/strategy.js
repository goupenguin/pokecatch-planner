// On-demand counterfactuals. This worker has no storage or game controls.
'use strict';
if(typeof importScripts==='function')importScripts('combat-core569.js','core.js','calc.js','compute.js','decisions.js');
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
  const alreadyAway=unknown?null:ready;
  let waveEnd=0;
  for(const wave of [...new Set(rows.map(x=>x.wave))].sort((a,b)=>a-b)){
    const group=rows.filter(x=>x.wave===wave&&x.team.length===3);
    if(wave>0)waveEnd=waveEnd==null||[...ends.values()].includes(null)?null:Math.max(waveEnd,...ends.values())+delay;
    for(const r of group){
      const start=(waveEnd==null||ends.get(r.bay)===null)?null:Math.max(waveEnd,ends.get(r.bay)||0);
      const end=start!=null&&r.seconds>0?start+r.seconds:null;
      const held=r.team.filter(u=>busy.has(String(u))).length;
      trips.push({...r,begin:start,finish:end,held});ends.set(r.bay,end);
      if(held){used+=held;if(end==null)unknown=true;else ready=Math.max(ready,end)}
    }
  }
  return {trips,ready:unknown?null:ready,used,alreadyAway};
}
// Use the same reference roster for each counterfactual. Only a trained
// plate changes the face pool or the shared rank-five bonus.
function trainedSnapshot736(s,apply){
  const changed=[],slots=[];
  const mons=s.mons.map((m,i)=>{
    const next=apply(m);
    if(m.god736!=null){
      slots.push(i);
      if(m!==next)changed.push(next);
    }
    return next;
  });
  if(!changed.length)return {...s,mons};
  const god736=P.refreshGod736(s,changed);
  for(const i of slots){
    const bonus=P.colourGod422(god736,mons[i]).bonus;
    if(mons[i].god736!==bonus)mons[i]={...mons[i],god736:bonus};
  }
  return {...s,mons,god736};
}
function scenario(s,result,now,delay,emit,picks=[],showStarts,memo665){
  const roster=P.ugRoster(s,P.ugDate(now)),guard=roster.guard,goal=P.ugGoal(s);
  if(!roster.matches({res:result,tag:'ugday'},'ugday')||!result.route?.length||result.goal!==goal)throw Error('请先更新地下计划');
  C.setTiers(s);
  const rules=C.BOSSRULE.ug,sh=C.shinyCtx(s);
  const current=result.route.filter(x=>x.b&&x.wave===0&&x.team.length===3&&roster.canPick(x.b,x.bay));
  const dailyKey=m=>roster.dailyKey?roster.dailyKey(m):String(m.u);
  const usedLater=new Set(result.route.filter(x=>!current.includes(x)).flatMap(r=>r.team.map(u=>{
    const m=roster.byUid.get(String(u));return m?dailyKey(m):String(u);
  })));
  // Reuse only the most recent manual comparison. Clocks, occupancy and
  // training/raid decisions are always recalculated from the current save.
  const stamp=roster.stamp();
  const all=memo665?.stamp===stamp&&Array.isArray(memo665.rows)&&memo665.rows.length<=48?new Map(memo665.rows):new Map();
  const lookup=new Map(),seen=new Set();
  function send(kind,rows){
    const list=rows.filter(r=>r.team?.length===3),ids=list.flatMap(r=>r.team.map(String));
    if(!list.length||ids.length!==new Set(ids).size||seen.has(kind))return;
    seen.add(kind);
    const {trips,ready,used,alreadyAway}=timeline(list,s,now,delay,guard.ids);
    const compact=trips.map(r=>({bay:r.bay,wave:r.wave,b:r.b,start:r.start,team:r.team,value:r.value,legend:r.legend,
      finish:r.finish,begin:r.begin,floor:r.floor,held:r.held}));
    emit({kind,ready,used,alreadyAway,trips:compact});
  }
  send(guard.ids.length?(guard.released?'released':'held'):'current',result.route);
  // Hold all later assignments fixed to isolate differences in the open bays.
  // Only on explicit comparison. All starts for one bay use the same three
  // members and 128 trials. Average payouts per trial, never from a rounded
  // finish floor. A failed first floor takes time but drops nothing.
  const loot=new Map();
  function score(row,team,start){
    const key=JSON.stringify([row.b,start,...team.map(m=>m.u)]);
    if(!all.has(key)){
      const samples=[],meta={},floor=C.ugDepth(row.b,team,sh,start,128,7,samples,meta);
      if(!Number.isFinite(floor)||samples.length!==128)throw Error('当前区域模拟数据不足');
      let legend=0,value=0,direct=0,mega=0,passed=0,failed=0;
      for(const f of samples){
        const k=start*1001+f;
        let ev=loot.get(k);
        if(!ev){
          const payout=C.ugLootEV(f,start,s.under),l=J.ugLegend(payout);
          ev={legend:l,direct:payout.geode3,mega:payout.geode4,value:goal==='legend'?l:P.ugPayout161(goal,payout,f)};
          loot.set(k,ev);
        }
        passed+=Math.max(0,f-start+1);
        if(f<start)failed++;
        legend+=ev.legend;direct+=ev.direct;mega+=ev.mega;value+=ev.value;
      }
      all.set(key,{team:team.map(m=>m.u),start,floor,passed:passed/128,failed,
        value:value/128,legend:legend/128,direct:direct/128,mega:mega/128,seconds:meta.seconds||0});
    }
    return {...row,...all.get(key)};
  }
  const replace=rows=>result.route.map(r=>rows.get(r)||r);
  if(P.ugPeak611(s.under)>=150&&current.length){
    const fixed=new Map(current.map(r=>[r,score(r,r.team.map(u=>roster.byUid.get(String(u))),150)]));
    send('start150',replace(fixed));
  }
  if(showStarts&&current.length){
    const peak=P.ugPeak611(s.under);
    const levels=P.ugStartFloors602.filter(v=>v===1||v>1&&v<=peak);
    const chosen=new Map();
    showStarts(current.map(row=>{
      const team=row.team.map(u=>roster.byUid.get(String(u)));
      const tests=levels.map(st=>{
        const {start,floor,passed,failed,value,legend,direct,mega,seconds}=score(row,team,st);
        return {start,floor,passed,failed,value,legend,direct,mega,seconds};
      });
      const good=tests.filter(t=>t.passed>0&&t.value>0);
      const best=good.slice().sort((a,b)=>b.value-a.value||(a.seconds||Infinity)-(b.seconds||Infinity))[0];
      const quick=goal==='depth'?null:good.filter(t=>t.seconds>0).sort((a,b)=>b.value/b.seconds-a.value/a.seconds||b.value-a.value)[0];
      if(best)chosen.set(row,{...row,...best});
      return {bay:row.bay,b:row.b,team:row.team.slice(),planned:row.start,best:best?.start,quick:quick?.start,options:tests};
    }));
    // The best start may differ by team. Leave later trips untouched and
    // reuse the usual time/raid feasibility checks on the combined route.
    if(chosen.size===current.length&&current.some(r=>chosen.get(r).start!==r.start)&&
        current.some(r=>chosen.get(r).start!==150))send('byBay665',replace(chosen));
  }
  if(current.length>1){
    for(const row of current){
      const available=[...roster.byUid.values()].filter(m=>!usedLater.has(dailyKey(m))&&!roster.reason(m.u,row.bay));
      lookup.set(row,C.ugPool(row.b,available,sh,54));
    }
    function fill(order,balanced){
      const picked=new Set(),teams=new Map(order.map(r=>[r,[]]));
      for(let turn=0;turn<(balanced?3:1);turn++)for(const row of turn===1?[...order].reverse():order){
        const team=teams.get(row);
        for(const m of lookup.get(row)){
          if(picked.has(dailyKey(m))||!C.canAdd(team,m,rules))continue;
          picked.add(dailyKey(m));team.push(m);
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
  if(memo665){memo665.stamp=stamp;memo665.rows=all.size<=48?[...all]:[]}
  let funded;
  if(picks.length){
    const train=new Map(picks.map(p=>[String(p.u),p.kind]));
    const trained=trainedSnapshot736(s,m=>{
      const kind=train.get(String(m.u));
      if(!kind||m.w!=='box')return m;
      return {...m,l:100,r:Math.min(5,m.r+Number(kind==='rank')),x:0};
    });
    const plan=J.run({k:'ugday',routeOnly:true},trained,'trained108');
    if(plan?.route&&P.ugRoster(trained).matches({res:plan,tag:'ugday'},'ugday')){
      if(!plan.over)funded=plan;
      send('trained',plan.route);
    }
  }
  if(guard.token){
    // A release here exists only on the isolated copy. Never save or dispatch it.
    const alt={...s,release106:guard.released?'':guard.token};
    const plan=J.run({k:'ugday',routeOnly:true},alt,'compare108');
    if(plan?.route&&P.ugRoster(alt).matches({res:plan,tag:'ugday'},'ugday'))send(guard.released?'held':'released',plan.route);
  }
  return funded;
}
// Only run for an explicitly requested comparison. The selected six remain
// fixed across stages. A substitute cannot appear in any planned expedition.
function compareRaid(s,rows,now,end,D,reserve=0){
  const guard=P.raidGuard106(s,P.ugDate(now)),bid=guard.id;
  const routes=rows.filter(x=>['held','released'].includes(x.kind))
    .map(x=>G.PCDecisions.summarize(x,now,end)).filter(x=>x.valid&&Number.isFinite(x.ready)&&Number.isFinite(x.legend));
  if(!guard.active||!routes.length||guard.ids.length!==6||!(end>now)||s.linkSide)return null;
  const stage=['普通捕获','精英 I','精英 II','精英 III','精英 IV','精英 V','异色捕获'].indexOf(guard.stage);
  const step=C.bossStage('boss|'+bid+'|6',s)?.split(':')[1];
  if(stage<0||step!==['initial','1','2','3','4','5','capture'][stage]||C.bossIdx(bid)<0)return null;
  const byId=new Map(s.mons.map(m=>[String(m.u),m])),team=guard.ids.map(id=>byId.get(id));
  const away=new Set(s.under.slots.flatMap(t=>t.mons||[]).map(String));
  const blocked=new Set([...(s.under.regionBlocked||[]),...(s.candy?.run?.mons||[])].map(String));
  const rule=C.BOSSRULE.mega,sh=C.shinyCtx(s);
  const usable=m=>m&&D.bloc.sp[m.i]&&!blocked.has(String(m.u))&&(!m.w||m.w==='box'||(/^under\d+$/.test(m.w)&&away.has(String(m.u))));
  if(!team.every(usable)||!C.teamLegal(team,rule))return null;
  function rates(party){
    const result=Array(7).fill(null);
    for(let j=stage;j<=6;j++){
      // Ordinary capture uses the planner's initial (tier I) battle model.
      if(!C.setBattleMode(bid,Math.min(5,Math.max(j,1)),j===6))return null;
      let low=1;
      for(const trialSeed of [11001,11002]){
        const r=C.bossWin(bid,party,sh,128,{trialSeed});
        if(r.invalid||r.cut||r.trial?.n!==128||!(r.win>=0&&r.win<=1))return null;
        low=Math.min(low,r.win);
      }
      result[j]=low;
    }
    return result;
  }
  try{
    C.setTiers(s);
    const main=rates(team);
    if(!main)return null;
    const report={stage,main,routes:[],training:[]};
    for(const r of routes){
      const row={kind:r.kind,ready:r.ready,legend:r.legend};
      report.routes.push(row);
      if(r.kind!=='released'||r.ready<30)continue;
      const busy=new Set([...away,...r.trips.flatMap(t=>t.team.map(String))]);
      C.setTiers(s);
      const free=s.mons.filter(m=>usable(m)&&m.w==='box'&&!busy.has(String(m.u)));
      const backup=[];
      for(const {m} of free.map(m=>({m,p:C.bossPower(bid,[m],sh)})).sort((a,b)=>b.p-a.p)){
        if(C.canAdd(backup,m,rule))backup.push(m);
        if(backup.length===6)break;
      }
      if(backup.length===6&&C.teamLegal(backup,rule)){
        row.backup=rates(backup);row.members=backup.map(m=>m.u);
      }
    }
    if(!report.routes.some(r=>r.kind==='held'&&r.ready===0))return report;
    for(const m of team){
      if(m.w!=='box'||away.has(String(m.u)))continue;
      for(const kind of ['level','rank']){
        if(kind==='rank'?m.r>=5:m.l>=100)continue;
        const candidate={u:m.u,kind,b:'raid',before:{win:0},after:{win:1}};
        const pick=C.ugBudget106(s,[candidate],'win',reserve,D).picks[0];
        if(!pick)continue;
        const rank=m.r+Number(kind==='rank');
        const upgraded=team.map(a=>a===m?{...a,l:100,r:rank,x:0,_o:{...a._o,level:100,rank}}:a);
        const values=rates(upgraded);
        if(values)report.training.push({u:m.u,kind,rank,cost:pick.cost,rates:values});
      }
    }
    return report;
  }finally{C.setTiers(s)}
}
// Isolated statistical comparisons always use the same model and budget.
function jointTrials(s,weights,picks,emit,funded){
  const run=state=>{
    const plan=J.run({k:'ugday',routeOnly:true},state,'joint216');
    if(!plan?.over&&plan?.route&&P.ugRoster(state).matches({res:plan,tag:'ugday'},'ugday'))return plan;
  };
  const baseline=run(s);
  if(!baseline)return;
  if(weights){
    const w={};
    for(const key of ['legend','mega','rare','money']){
      const n=Number(weights[key]||0);
      if(!Number.isFinite(n)||n<0||n>100000)return;
      w[key]=n;
    }
    if(Object.values(w).some(Boolean)){
      const plan=run({...s,ugCompareWeights:w});
      if(plan)emit({weights:w,points:plan.income,route:plan.route.map(({team,bay,start,b})=>({team,bay,start,b}))});
    }
  }
  const singles=[];
  for(const pick of picks||[]){
    const m=s.mons.find(x=>String(x.u)===String(pick.u));
    if(!m||m.w!=='box'||!['level','rank'].includes(pick.kind))continue;
    const trained=trainedSnapshot736(s,x=>x!==m?x:{...x,l:100,r:Math.min(5,x.r+Number(pick.kind==='rank')),x:0});
    const plan=picks.length===1&&funded?funded:run(trained);
    if(plan&&plan.route.filter(x=>x.team.length).length===baseline.route.filter(x=>x.team.length).length)
      {singles.push({pick,after:plan.income,mon:trained.mons[s.mons.indexOf(m)]});
       emit({pick,before:baseline.income,after:plan.income})}
  }
  // All subsets of the funded shortlist share the original budget.
  // No additional stock is assumed. Full-set trial is already shown.
  if(singles.length>=2&&singles.length<=4){
    const full=(1<<singles.length)-1;
    for(let mask=1;mask<=full;mask++){
      const group=singles.filter((_,i)=>mask&(1<<i));
      if(group.length<2)continue;
      const byId=new Map(group.map(x=>[String(x.mon.u),x.mon]));
      if(byId.size!==group.length)continue;
      const plan=group.length===picks.length&&funded?funded:run(trainedSnapshot736(s,m=>byId.get(String(m.u))||m));
      if(plan&&plan.route.filter(r=>r.team.length).length===baseline.route.filter(r=>r.team.length).length)
        emit({group:group.map(x=>x.pick),before:baseline.income,after:plan.income,
          extra:plan.income-baseline.income-group.reduce((total,x)=>total+x.after-baseline.income,0)});
    }
  }
}
G.PCStrategy={timeline,scenario,compareRaid,jointTrials};
if(typeof importScripts==='function')G.onmessage=async({data})=>{
  try{
    const D={};
    await Promise.all(['species','ug','taste','evo','bloc','moves'].map(async k=>{
      const f=await fetch('data/'+k+'.json');if(!f.ok)throw Error('地下数据未读完');D[k]=await f.json();
    }));
    C.validateCombat(D);J.setData(D);
    const rows=[],memo665=data.memo665||{};
    const funded=scenario(data.s,data.result,data.now,data.delay,row=>{rows.push(row);postMessage({row})},data.picks,starts665=>postMessage({starts665}),memo665);
    if(data.end>data.now&&P.raidGuard106(data.s,P.ugDate(data.now)).ids.length===6){
      try{
        await Promise.all(['boss','live','xp'].map(async k=>{
          const r=await fetch('data/'+k+'.json');if(!r.ok)throw Error(k);D[k]=await r.json();
        }));
        J.setData({...D});
        const raid=compareRaid(data.s,rows,data.now,data.end,D,data.reserve);
        postMessage({raid,unavailable:!raid});
      }catch{postMessage({unavailable:true})}
    }
    if(data.weights||data.picks?.length)jointTrials(data.s,data.weights,data.picks,trial=>postMessage({trial}),funded);
    postMessage({done:true,memo665});
  }catch(e){postMessage({error:e.message})}
};
})(globalThis);
