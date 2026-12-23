
// Whole-game cultivation ranking (offline report only). Based on training140.js.
(function(G){
'use strict';
const avg=a=>a.reduce((s,x)=>s+x,0)/a.length;
function merge(a,b,k=1){
  for(const [id,v] of Object.entries(b))a[id]=(a[id]||0)+k*v;
  return a;
}
function towerPay(f,record,paid){
  const out={bp:0,stepBP:0,eggs:0};
  for(let n=record+1;n<=f;n++)out.bp+=PCT.bpOf(n);
  for(const s of PCT.steps(f)){
    if(s.floor<=paid)continue;
    out.stepBP+=s.bp;
    if(s.egg)out.eggs++;
  }
  return out;
}
function payout(kind,f,o){
  if(kind==='tower')return towerPay(f,o.record,o.paid);
  if(kind==='candy')return PCF.predictRewards(f);
  const out={got:0,rb:0};
  for(const s of PCB.steps(o.taste).slice(1,f+1)){out.got+=s.g||0;out.rb+=s.rb||0}
  return out;
}
function summarize(kind,values,o){
  const pay={};
  for(const f of values)merge(pay,payout(kind,f,o),1/values.length);
  const score=kind==='tower'?pay.bp+pay.stepBP:kind==='bloc'?pay.got+pay.rb:PCF.rewardScore(values).mean;
  return {values,mean:avg(values),pay,score};
}
function compare(kind,base,after,o){
  const delta=merge({...after.pay},base.pay,-1),gain=after.mean-base.mean;
  return {delta,gain,score:after.score-base.score,mean:after.mean};
}
const upgraded=m=>({...m,l:100,r:5});
const trainable=m=>(m.r||0)<5||m.l<100;
function better172(a,b){return a.score-b.score||a.mean-b.mean}
function improves172(a,b){return better172(a,b)>1e-9}

function positive(kind,row){
  const d=row.delta||{};
  if(kind==='candy')return row.score>1e-9&&(d['rare-candy']==null||d['rare-candy']>=-1e-8);
  if(kind==='tower')return row.gain>1e-9;
  return row.score>1e-9||row.gain>1e-9||Object.values(d).some(v=>+v>1e-9);
}

function calculate(job,deadline,progress=()=>{}){
  const {kind,day,arg,taste}=job,F=PCF,B=PCB,bloc=kind==='bloc',tower=kind==='tower';
  const snap=job.snap;
  const ctx=PCC.shinyCtx(snap),shb=x=>ctx.bonus(x)||0;
  const record=snap.tower?.bestWeek===arg?+snap.tower.bestFloor||0:0;
  const paid=Math.max(0,Math.floor(+((snap.tower?.paid||{})[arg]??record)||0));
  const o={paid,record,taste},maxDex=F.maxDexFromSnap(snap)||721;
  const away=new Set([...(job.held||[]),...(snap.under?.slots||[]).flatMap(x=>x?.mons||[])].map(String));
  // owned pool = baseline (current situation)
  const ownedPool=tower?PCT.pool(snap):bloc?B.pool(snap.mons):snap.mons.filter(m=>!away.has(String(m.u))&&F.available141(m)&&F.supports140(m));
  // candidate pool = whole game
  const virt=job.virt||[];
  const candPool=[...ownedPool,...virt];
  const by=new Map(candPool.map(m=>[String(m.u),m]));
  let base,trial,roster,history=null,towerTarget=200,session,options=null;
  const log={};
  if(tower){
    const frozen=snap.lastTick||Date.now();
    session=PCT.trainingSession?.({...snap,lastTick:frozen},arg);
    const run=(s,i)=>PCT.run({...s,autoSwitch:true,lastTick:frozen},arg,i+1,null,deadline-250,session);
    const t0=Date.now(),first=run(snap,0),time=Math.max(1,Date.now()-t0);
    const n=job.towerSamples||Math.min(5,Math.max(2,Math.floor((deadline-Date.now())/(time*10))));
    const values=[first.floor];
    while(values.length<n)values.push(run(snap,values.length).floor);
    base=summarize(kind,values,o);
    towerTarget=PCT.nextTarget?PCT.nextTarget(snap,arg,base.mean):(Math.floor(Math.max(record,base.mean)/10)+1)*10;
    history={first,values,clock:frozen};
    log.towerTime=time;
    trial=m=>{
      const up=upgraded(m);
      const has=snap.mons.some(x=>String(x.u)===String(m.u));
      const mons=has?snap.mons.map(x=>String(x.u)===String(m.u)?up:x):[...snap.mons,up];
      const test={...snap,mons};
      const floors=[];
      for(let i=0;i<values.length;i++){
        const result=run(test,i);
        floors.push(result.floor);
      }
      return summarize(kind,floors,o);
    };
  }else{
    const count=bloc?Math.max(1,job.left):1,attempt=(job.used||0)+1;
    const pool=ownedPool;
    const byOwn=new Map(pool.map(m=>[m.u,m]));
    const teams=Array.from({length:count},(_,i)=>{
      if(bloc)return B.best(+arg,taste,pool,shb,{today:day,attempt:attempt+i,cand:24,deadline})?.team;
      const r=F.best(pool,arg,shb,{quick:true,cand:24,maxDex,deadline,today:day,last:snap.candy?.last});
      return r?.team.map(u=>byOwn.get(u));
    });
    if(teams.some(t=>!t?.length))throw Error('empty');
    roster=teams.flat();
    const days=Array(12).fill(day);
    const memo172=new Map(),units=new Map(),waves=[],safe311=new WeakMap();
    function simulate172(t){
      const key=JSON.stringify(t.map(m=>[m.u,m.i,m.l,m.r,!!m.s]));
      if(!memo172.has(key)){
        const a=t.map(m=>{
          const k=JSON.stringify([m.u,m.i,m.l,m.r,!!m.s]);
          if(!units.has(k))units.set(k,Object.assign(F._ally(m,shb),{table176:[]}));
          return units.get(k);
        });
        const safeStart=Math.min(...a.map(x=>F.safeStart311(x,safe311,waves,day,arg,maxDex)));
        memo172.set(key,days.map((d,j)=>F.run(a,d,arg,{maxDex,waves,safeStart,sticky:j%2===0,shift:j/days.length})).sort((a,b)=>a-b));
      }
      return memo172.get(key);
    }
    const play=(t,i)=>bloc?[B.plan(t,{day,boss:+arg,taste,attempt:attempt+i},shb).step]:simulate172(t);
    if(!bloc){
      // keep baseline as the owned recommended team (same as training140 start; bench swaps omitted for speed unless requested)
    }
    const current=teams.map((t,i)=>play(t,i));
    base=summarize(kind,current.flat(),o);
    options={teams,play};
    trial=m=>{
      const up=upgraded(m),lineups=[];
      const values=teams.flatMap((team,i)=>{
        const own=team.findIndex(x=>String(x.u)===String(m.u)),size=bloc?10:6;
        let best=null,chosen=null;
        for(let j=0;j<Math.min(size,team.length+1);j++){
          if(own>=0&&own!==j)continue;
          const t=team.slice();t[j]=up;
          if(!(bloc?B:F).legal(t))continue;
          const candidate=summarize(kind,play(t,i),o);
          if(!bloc){
            if(!improves172(candidate,base))continue;
            if(own<0){
              const free=t.slice();free[j]=m;
              if(!improves172(candidate,summarize(kind,play(free,i),o)))continue;
            }
          }
          if(!best||(bloc?candidate.score>best.score||candidate.score===best.score&&candidate.mean>best.mean:better172(candidate,best)>0)){
            best=candidate;chosen=t;
          }
        }
        const before=summarize(kind,current[i],o);
        if(!best||bloc&&own<0&&(best.score<before.score||best.score===before.score&&best.mean<before.mean)){
          lineups.push(team.map(x=>x.u));return current[i];
        }
        lineups.push(chosen.map(x=>x.u));return best.values;
      });
      return {...summarize(kind,values,o),lineups};
    };
  }

  // ---- whole-game candidate list: owned best individual per species+shiny, plus unowned ----
  const cands=(job.candidates||[]).filter(m=>trainable(m)&&by.has(String(m.u))===false||true).filter(trainable);
  // screening by cheap upgraded score (does not drop unowned for being unowned)
  let screened=cands;
  const scoreOf=new Map();
  if(tower){
    const ST=(G.D&&G.D.species&&G.D.species.statTotal)||{};
    for(const m of cands)scoreOf.set(String(m.u),(ST[m.i]||0)*(m.s?1.1:1));
  }else if(bloc){
    try{
      const rk=B.best(+arg,taste,cands.map(upgraded),shb,{rankOnly:true})||[];
      rk.forEach((x,i)=>scoreOf.set(String(x.u),-i));
    }catch(e){log.screenErr=String(e.message||e)}
  }else{
    for(const m of cands){try{scoreOf.set(String(m.u),F.trainingScore(upgraded(m),arg,shb,maxDex,Math.max(60,Math.floor(base.mean)+1)))}catch(e){}}
  }
  const limit=job.screenLimit||60;
  if(scoreOf.size){
    screened=cands.slice().sort((a,b)=>(scoreOf.get(String(b.u))??-1e9)-(scoreOf.get(String(a.u))??-1e9)).slice(0,limit);
    // always include owned roster members that are trainable
    if(roster)for(const m of roster)if(trainable(m)&&!screened.includes(m))screened.push(m);
  }
  if(job.shardN>1)screened=screened.filter((_,i)=>i%job.shardN===job.shard);
  log.candidates=cands.length;log.screened=screened.length;
  const rows=[];let checked=0;
  for(const m of screened){
    if(Date.now()>deadline-(job.reserveMs||1500))break;
    let after;
    try{after=trial(m)}catch(e){if(e.message==='timeout')break;throw e}
    checked++;
    const r=m.r||0,need=15-r*(r+1)/2;
    const row={u:m.u,need,lineups:after.lineups,...compare(kind,base,after,o)};
    if(tower)row.hits=after.values.filter(f=>f>=towerTarget).length;
    rows.push(row);
    progress(checked);
  }
  const allRows=rows.slice();
  let pos=rows.filter(r=>positive(kind,r));
  if(tower){
    const bh=base.values.filter(x=>x>=towerTarget).length;
    pos=pos.filter(r=>r.hits>=bh);
  }
  pos.sort((a,b)=>b.score-a.score||b.gain-a.gain||a.need-b.need);
  const shown=pos.slice(0,10);
  const target=bloc?Math.floor(base.mean)+1:tower?towerTarget:(Math.floor(base.mean/5)+1)*5;
  const nextGate={f:target,n:base.values.length,before:base.values.filter(f=>f>=target).length};
  // joint top1/2/3
  const joint=[];
  const topMons=shown.slice(0,3).map(r=>by.get(String(r.u))).filter(Boolean);
  for(let k=1;k<=topMons.length;k++){
    const pick=topMons.slice(0,k);
    try{
      if(tower){
        const ups=new Map(pick.map(m=>[String(m.u),upgraded(m)]));
        let mons=snap.mons.map(x=>ups.has(String(x.u))?ups.get(String(x.u)):x);
        for(const m of pick)if(!snap.mons.some(x=>String(x.u)===String(m.u)))mons=[...mons,upgraded(m)];
        const run=(s,i)=>PCT.run({...s,autoSwitch:true,lastTick:history.clock},arg,i+1,null,deadline-200,session);
        const floors=[];
        for(let i=0;i<base.values.length;i++)floors.push(run({...snap,mons},i).floor);
        const sK=summarize(kind,floors,o),cK=compare(kind,base,sK,o);
        const hits=sK.values.filter(v=>v>=target).length;
        joint.push({k,uids:pick.map(m=>m.u),mean:sK.mean,delta:cK.delta,hits,n:base.values.length,target,reachesNextTier:hits>nextGate.before});
      }else{
        const ups=pick.map(m=>({m,up:upgraded(m)}));
        const vals=options.teams.flatMap((team,ti)=>{
          let curT=team.slice();
          const size=bloc?10:6;
          for(const {m,up} of ups){
            const own=curT.findIndex(x=>String(x.u)===String(m.u));
            let bestS=null,bestT=null;
            for(let j=0;j<Math.min(size,curT.length+1);j++){
              if(own>=0&&own!==j)continue;
              if(own<0&&ups.some(z=>curT[j]&&String(curT[j].u)===String(z.m.u)))continue;
              const cand=curT.slice();cand[j]=up;
              if(!(bloc?B:F).legal(cand))continue;
              const sc=summarize(kind,options.play(cand,ti),o);
              if(!bestS||(bloc?(sc.score>bestS.score||sc.score===bestS.score&&sc.mean>bestS.mean):better172(sc,bestS)>0)){bestS=sc;bestT=cand}
            }
            if(bestT)curT=bestT;
          }
          return options.play(curT,ti);
        });
        const sK=summarize(kind,vals,o),cK=compare(kind,base,sK,o);
        const hits=sK.values.filter(v=>v>=target).length;
        joint.push({k,uids:pick.map(m=>m.u),mean:sK.mean,delta:cK.delta,hits,n:sK.values.length,target,baseHits:nextGate.before,reachesNextTier:hits>nextGate.before,lineup:null});
      }
    }catch(e){joint.push({k,error:String(e.message||e)})}
  }
  return {kind,base,record,paid,rows:shown,allPositive:pos.length,joint,checked,next:nextGate,log,towerTarget,allRows:job.keepAll?allRows:undefined,roster:roster?.map(x=>x.u)};
}
G.PCWhole={calculate};
})(globalThis);
