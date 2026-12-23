// Isolated what-if calculations. Samples are paired and paid individually.
(function(G){
'use strict';
const avg=a=>a.reduce((s,x)=>s+x,0)/a.length;
function merge(a,b,k=1){
  for(const [id,v] of Object.entries(b))a[id]=(a[id]||0)+k*v;
  return a;
}
// Four nearby guaranteed payouts. Reuse the existing battle samples.
function candySteps164(base){
  const start=Math.floor(base.mean),prior=PCF.predictRewards(start);
  return [1,2,3,4].map(k=>{
    const f=5*(Math.floor(start/5)+k);
    const gain=merge(PCF.predictRewards(f),prior,-1);
    return {f,gain,hits:base.values.filter(v=>v>=f).length};
  });
}
function towerPay(f,record,paid){
  const out={bp:0,stepBP:0,eggs:0};
  for(let n=record+1;n<=f;n++)out.bp+=PCT.bpOf(n);
  for(const s of PCT.steps(f)){
    if(s.floor<=paid)continue;
    out.stepBP+=s.bp;
    if(s.egg)out.eggs++;
    if(s.item)out[s.item]=(out[s.item]||0)+s.n;
    if(s.frame)out[s.frame]=1;
    if(s.look)out.look=1;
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
  const marks=kind==='bloc'?PCB.steps(o.taste).map((_,i)=>i).slice(1):
    kind==='tower'?PCT.steps(Math.max(o.paid,...after.values,...base.values)+10).filter(x=>x.floor>o.paid).map(x=>x.floor):
    Array.from({length:Math.floor(Math.max(...after.values,...base.values)/5)+1},(_,i)=>5*i+5);
  const gates=[];
  for(const f of marks){
    const hits=r=>r.values.filter(v=>v>=f).length,before=hits(base),next=hits(after),n=base.values.length;
    if(before===n&&next===n)continue;
    const extra=merge(payout(kind,f,o),payout(kind,f-1,o),-1);
    const impact=(next-before)*(kind==='tower'?extra.bp+extra.stepBP:kind==='bloc'?extra.got+extra.rb:
        PCF.rewardScore([f]).mean-PCF.rewardScore([f-1]).mean);
    gates.push({f,before,next,n,extra,impact});
  }
  const main=gates.slice().sort((a,b)=>b.impact-a.impact)[0];
  return {delta,gain,score:after.score-base.score,mean:after.mean,gate:main?.impact>0?main:gates[0]};
}
const upgraded=m=>({...m,l:100,r:5});
const trainable=m=>(m.r||0)<5||m.l<100;
// Restrict battles, never the legal team itself. Retain attack specialists.
function screen(pool,ctx,protectedIds,limit=24){
  const board=G.PCGIANT_GLOBAL;
  if(!board)return {short:pool,scores:new Map()};
  const {scores}=PCC.scoreIndex(board)(pool,ctx);
  const best=(arr,key,n)=>arr.slice().sort((a,b)=>(scores.get(b.u)?.[key]||0)-(scores.get(a.u)?.[key]||0)).slice(0,n);
  const trainPool=pool.filter(trainable);
  const keep=new Set([
    ...protectedIds,
    ...best(pool,'now',limit),
    ...best(pool,'after',limit),
    ...best(pool,'base',limit/2),
    ...best(trainPool,'after',limit),
    ...best(trainPool,'base',limit)
  ].map(x=>String(x?.u??x)));
  return {short:pool.filter(m=>keep.has(String(m.u))||!scores.has(m.u)),scores};
}
function routes(m,stones,bonus){
  const out=[];
  if(m.l<100&&m.r<5)out.push(['仅练级 / 喂糖',{...m,l:100}]);
  if(!m.s&&bonus({...m,s:true})>0)out.push(['同练度换异色',{...m,s:true}]);
  for(const a of stones||[])if(a.base===m.i&&a.mega&&a.spots?.length)
    out.push(['刷'+a.zh+' → '+a.megaZh+'（'+a.spots[0].ch+'）',{...m,i:a.mega}]);
  return out;
}
function underTest(job,deadline){
  const {snap,team,b,start}=job,by=new Map(snap.mons.map(m=>[String(m.u),m]));
  const front=team.map(u=>by.get(String(u))),ctx=PCC.shinyCtx(snap);
  const {short,scores}=screen(snap.mons,ctx,team,10);
  ctx.ugXp123=PCC.candyRules(snap);
  const goal=PCP.ugGoal(snap),prices=new Map();
  function run(t){
    const samples=[],mean=PCC.ugDepth(b,t,ctx,start,12,71,samples);
    if(!samples.length)throw Error('sample');
    let value=0;
    for(const floor of samples){
      if(!prices.has(floor))prices.set(floor,PCP.ugPayout161(goal,PCC.ugLootEV(floor,start),floor));
      value+=prices.get(floor);
    }
    return {mean,value:value/samples.length};
  }
  if(front.length!==3||!PCC.canEngUg(b,front))throw Error('invalid');
  const base=run(front),rows=[];
  const spare=short.filter(x=>!front.includes(x)).sort((a,b)=>(scores.get(b.u)?.after||0)-(scores.get(a.u)?.after||0)).slice(0,5);
  outer:for(const m of [...front,...spare]){
    const variants=front.includes(m)?routes(m,job.stones,x=>ctx.bonus(x)):[['直接换入',m]];
    if(trainable(m))variants.push(['五阶 100 级',upgraded(m)]);
    for(const [action,to] of variants)for(let j=0;j<3;j++){
      if(Date.now()>deadline-500)break outer;
      if(front.includes(m)&&front[j]!==m)continue;
      const t=front.slice();t[j]=to;
      if(!PCC.canEngUg(b,t)||!PCC.teamLegal(t,PCC.BOSSRULE.ug))continue;
      const {mean,value}=run(t);
      if(value>base.value||value===base.value&&mean>base.mean)
        rows.push({u:m.u,action,from:front[j].u,mean,value});
    }
  }
  const seen=new Set();
  const picks=rows.sort((a,b)=>b.value-a.value||b.mean-a.mean).filter(x=>!seen.has(x.u)&&seen.add(x.u)).slice(0,3);
  for(const row of picks)if(row.action==='五阶 100 级')row.cost=pairPrice([by.get(String(row.u))],snap);
  return {kind:'under',base:base.mean,value:base.value,goal,rows:picks};
}
const pairPrice=(team,snap)=>PCC.trainingPrice172(team,snap);
const rare172=t=>t.pay['rare-candy']||0;
const improves172=(a,b)=>a.score>b.score&&rare172(a)+1e-8>=rare172(b);
const better172=(a,b)=>a.score-b.score||PCF.teamScore(a.values)-PCF.teamScore(b.values);
function candyOptions({teams,play,base,order,job,deadline,shb,scores,rows}){
  const team=teams[0],F=PCF,by=new Map(order.concat(team).map(m=>[m.u,m]));
  const ranked=rows;
  const ids=[...new Set([...ranked.slice(0,3).map(r=>r.u),...team.map(x=>x.u),...order.slice(0,4).map(x=>x.u)])];
  const cmp=better172;
  const memo=new Map();
  function test(t){
    if(!F.legal(t)||Date.now()>=deadline-450)return null;
    const key=JSON.stringify(t.map(x=>[x.u,x.i,x.l,x.r,!!x.s]));
    if(!memo.has(key))memo.set(key,summarize('candy',play(t,0),{}));
    return memo.get(key);
  }
  const trials=[];
  function consider(actions){
    let best,slots;
    function fill(t,k){
      if(k===actions.length){
        const r=test(t);
        if(!r||!improves172(r,base)||best&&cmp(r,best)<=0)return;
        // A pair must outperform each of its two one-upgrade alternatives.
        for(const a of actions){
          const before=test(t.map(x=>x===a.to?a.m:x));
          if(!before||!improves172(r,before))return;
        }
        best=r;slots=t
        return;
      }
      const {m,to}=actions[k],own=team.indexOf(m);
      for(let i=0;i<t.length;i++){
        if(own>=0?i!==own:t[i]!==team[i]||actions.some(a=>a.m===team[i]))continue;
        const next=t.slice();next[i]=to;fill(next,k+1);
      }
    }
    fill(team,0);
    if(best&&cmp(best,base)>0){
      const steps=actions.map(({m,to,action})=>({u:m.u,action,from:team[slots.indexOf(to)].u}));
      trials.push({...compare('candy',base,best,{}),steps,team:slots.map(x=>x.u),values:best.values});
    }
  }
  const multi=ids.map(u=>by.get(u)).filter(m=>m&&!m.protected&&trainable(m)).slice(0,5);
  for(const [i,m] of multi.entries())for(const x of multi.slice(0,i))
    consider([m,x].map(v=>({m:v,to:upgraded(v),action:'五阶 100 级'})));
  for(const u of ids){
    const m=by.get(u);if(!m)continue;
    const options=routes(m,job.stones,shb);
    if(m.protected)continue;
    for(const [action,to] of options)if(F.supports140(to))consider([{action,m,to}]);
  }
  const target=(Math.floor(base.mean/10)+1)*10,count=vs=>vs.filter(x=>x>=target).length;
  trials.sort((a,b)=>b.score-a.score||count(b.values)-count(a.values)||b.mean-a.mean);
  const beatsSingle=x=>!ranked.length||x.delta['rare-candy']+1e-8>=ranked[0].delta['rare-candy']&&x.score>ranked[0].score;
  const joint=trials.find(x=>x.steps.length===2&&beatsSingle(x)),alt=trials.find(x=>x.steps.length===1);
  if(joint)joint.price=pairPrice(joint.steps.map(x=>by.get(x.u)),job.snap);
  return {joint,alt,target,hits:count(base.values),extra:merge(F.predictRewards(target),F.predictRewards(target-1),-1)};
}

// Replay each prefix with identical seeds. Keep only steps that improve the current route.
function used184(result,u){
  return result.roster?.includes(u)&&result.entered?.some(([uid])=>uid===u);
}
function towerRoute(job,deadline,progress,session){
  const res=job.route174,n=res.base.values.length,target=res.next?.f||200;
  session??=PCT.trainingSession?.({...job.snap,lastTick:res.clock174},job.arg);
  const path=res.path174||[res.rows[0]],selected=new Set(path.map(r=>r.u));
  let index=res.next174??1;
  for(;index<res.rows.length;index++){
    const prev=path.at(-1),u=res.rows[index].u;
    if(prev.hits===n)break;
    const mons=job.snap.mons.map(m=>selected.has(m.u)||m.u===u?upgraded(m):m);
    const values=res.partial174||[];let valid=true;
    try{
      while(values.length<n){
        if(Date.now()>=deadline-500)throw Error('timeout');
        const trial=PCT.run({...job.snap,autoSwitch:true,mons,lastTick:res.clock174},job.arg,values.length+1,null,deadline-250,session);
        if(!used184(trial,u)||path.some(x=>!used184(trial,x.u))){valid=false;break}
        values.push(trial.floor);
      }
    }catch(e){
      if(e.message!=='timeout')throw e;
      res.partial174=values;break;
    }
    delete res.partial174;
    if(!valid){progress(index+1);continue}
    const mean=avg(values),hits=values.filter(f=>f>=target).length;
    if(mean>prev.mean&&hits>=prev.hits){
      selected.add(u);path.push({u,mean,hits,gain:mean-prev.mean});
    }
    progress(index+1);
  }
  return {...res,path174:path,next174:index,done174:index===res.rows.length||path.at(-1).hits===n};
}
function calculate(job,deadline,progress=()=>{}){
  if(job.kind==='tower'&&job.route174)return towerRoute(job,deadline,progress);
  if(job.kind==='under')return underTest(job,deadline);
  const {snap,kind,day,arg,taste}=job,F=PCF,B=PCB,bloc=kind==='bloc',tower=kind==='tower';
  const ctx=PCC.shinyCtx(snap),shb=x=>ctx.bonus(x)||0;
  const record=snap.tower?.bestWeek===arg?+snap.tower.bestFloor||0:0;
  const paid=Math.max(0,Math.floor(+((snap.tower?.paid||{})[arg]??record)||0));
  const o={paid,record,taste},maxDex=F.maxDexFromSnap(snap)||721;
  const away=new Set([...(job.held||[]),...(snap.under?.slots||[]).flatMap(x=>x?.mons||[])].map(String));
  const pool=tower?PCT.pool(snap):bloc?B.pool(snap.mons):snap.mons.filter(m=>!away.has(String(m.u))&&F.available141(m)&&F.supports140(m));
  if(!pool.length)throw Error('empty');
  const by=new Map(pool.map(m=>[m.u,m]));
  const {short,scores}=tower?{short:pool,scores:new Map()}:screen(pool,ctx,[...(job.team||[]),...(snap.candy?.last?.team||[])]);
  let eligible=pool.filter(m=>trainable(m)&&(bloc||!m.protected)),options=null;
  let order,base,trial,roster,history=null,towerTarget=200,session;
  const resume=tower&&job.resume;
  if(tower){
    const frozen=resume?.clock||snap.lastTick||Date.now();
    session=PCT.trainingSession?.({...snap,lastTick:frozen},arg);
    const run=(s,i)=>PCT.run({...s,autoSwitch:true,lastTick:frozen},arg,i+1,null,deadline-250,session);
    const t0=Date.now(),first=resume?.first||run(snap,0),time=Math.max(1,Date.now()-t0);
    const n=resume?.values.length||Math.min(5,Math.max(2,Math.floor((deadline-Date.now())/(time*10))));
    const values=resume?.values||[first.floor];
    while(values.length<n)values.push(run(snap,values.length).floor);
    base=summarize(kind,values,o);
    towerTarget=PCT.nextTarget?PCT.nextTarget(snap,arg,base.mean):(Math.floor(Math.max(record,base.mean)/10)+1)*10;
    order=resume?resume.ids.map(u=>by.get(u)):PCT.trainingOrder(snap,first);
    if(record>Math.max(...values))return {kind,base,record,paid,rows:[],checked:0,total:order.length,rotation:first,uncalibrated184:true};
    history={first,values,clock:frozen,ids:order.map(m=>m.u)};
    trial=m=>{
      const test={...snap,mons:snap.mons.map(x=>x.u===m.u?upgraded(x):x)};
      const floors=[];
      for(let i=0;i<values.length;i++){
        const result=run(test,i);
        if(!used184(result,m.u))return {...base,invalid184:true};
        floors.push(result.floor);
      }
      return summarize(kind,floors,o);
    };
  }else{
    const count=bloc?Math.max(1,job.left):1,attempt=job.used+1;
    const teams=Array.from({length:count},(_,i)=>{
      if(i===0&&Array.isArray(job.team)&&job.team.length===Math.min(pool.length,bloc?10:6)){
        const cached=job.team.map(u=>by.get(u));
        if(cached.every(Boolean)&&new Set(cached).size===cached.length&&(bloc?B:F).legal(cached))return cached;
      }
      if(bloc)return B.best(+arg,taste,pool,shb,{today:day,attempt:attempt+i,cand:24,deadline})?.team;
      const r=F.best(pool,arg,shb,{quick:true,cand:24,maxDex,deadline,today:day,last:snap.candy?.last});
      return r?.team.map(u=>by.get(u));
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
    const play=(t,i)=>bloc?[B.plan(t,{day,boss:+arg,taste,attempt:attempt+i},shb).step]:
      simulate172(t);
    if(!bloc){
      const initial=teams[0],start=summarize(kind,play(initial),o);
      let best=start;
      // Free substitutions must be counted before any training.
      const bench=short.filter(m=>!initial.includes(m)).map(m=>({m,v:F.trainingScore(m,arg,shb,maxDex,Math.max(60,Math.floor(start.mean)+1))})).sort((a,b)=>b.v-a.v);
      outer:for(const {m} of bench.slice(0,8))for(let i=0;i<initial.length;i++){
        if(Date.now()>deadline-4000)break outer;
        const t=initial.slice();t[i]=m;
        if(!F.legal(t))continue;
        const r=summarize(kind,play(t),o);
        if(better172(r,best)>0){best=r;teams[0]=t}
      }
      roster=teams[0];
    }
    const current=teams.map((t,i)=>play(t,i));
    base=summarize(kind,current.flat(),o);
    const ranked=bloc?B.best(+arg,taste,eligible.map(upgraded),shb,{rankOnly:true}):
      eligible.map(m=>({u:m.u,v:F.trainingScore(upgraded(m),arg,shb,maxDex,Math.max(60,Math.floor(base.mean)+1))})).sort((a,b)=>b.v-a.v);
    order=[...new Set([...roster.filter(m=>trainable(m)&&(bloc||!m.protected)),...(ranked||[]).map(x=>by.get(x.u))])].filter(Boolean);
    options={teams,play,order,job,deadline,shb,scores};
    trial=m=>{
      const up=upgraded(m),lineups=[];
      const values=teams.flatMap((team,i)=>{
        const own=team.indexOf(m),size=bloc?10:6;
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
        // A bench upgrade is optional. Never force a worse replacement.
        const before=summarize(kind,current[i],o);
        if(!best||bloc&&own<0&&(best.score<before.score||best.score===before.score&&best.mean<before.mean)){
          lineups.push(team.map(x=>x.u));return current[i];
        }
        lineups.push(chosen.map(x=>x.u));return best.values;
      });
      return {...summarize(kind,values,o),lineups};
    };
  }
  const rows=[],limit=tower?Math.min(order.length,(resume?.checked||0)+12):bloc?28:24,start=resume?.checked||0;
  for(const m of order.slice(start,limit)){
    if(Date.now()>deadline-550||!tower&&rows.length>=2&&Date.now()>deadline-3200)break;
    let after;
    try{after=trial(m)}catch(e){if(e.message==='timeout')break;throw e}
    const r=m.r||0,need=15-r*(r+1)/2;
    const lack=snap.under?.gems&&PCC.gemTier(m.i)!=null?PCC.reserveRanks({...m,r},{...snap.under.gems}).missing:null;
    rows.push({u:m.u,need,lack,...(tower?{group184:PCT.group184(m.i),hits:after.values.filter(f=>f>=towerTarget).length}:{}),lineups:after.lineups,...compare(kind,base,after,o)});
    if(tower){
      progress(start+rows.length);
      if(Date.now()>=deadline-14500)break;
    }
  }
  if(!rows.length&&order.length)throw Error('timeout');
  const checked=start+rows.length;
  if(resume)rows.push(...resume.best);
  if(tower){
    for(let i=rows.length-1;i>=0;i--)if(rows[i].gain<=0||rows[i].hits<base.values.filter(x=>x>=towerTarget).length)rows.splice(i,1);
    rows.sort((a,b)=>b.gain-a.gain||b.hits-a.hits||a.need-b.need);
  }else rows.sort((a,b)=>b.score-a.score||b.gain-a.gain||a.need-b.need);
  if(kind==='bloc'){
    for(let i=rows.length-1;i>=0;i--){
      const d=rows[i].delta||{};
      const pos=rows[i].score>1e-9||rows[i].gain>1e-9||Object.values(d).some(v=>+v>1e-9);
      if(!pos)rows.splice(i,1);
    }
    rows.sort((a,b)=>b.score-a.score||b.gain-a.gain||a.need-b.need);
  }
  if(kind==='candy'){
    for(let i=rows.length-1;i>=0;i--)if(!(rows[i].score>0&&rows[i].delta['rare-candy']>=-1e-8))rows.splice(i,1);
    rows.sort((a,b)=>b.score-a.score||b.mean-a.mean||a.need-b.need);
  }
  if(tower){
    const groups=new Set();
    for(let i=0;i<rows.length;i++){
      const mon=by.get(rows[i].u);
      const key=rows[i].group184+':'+(mon&&mon.s?1:0);
      if(groups.has(key))rows.splice(i--,1);else groups.add(key);
    }
    rows.sort((a,b)=>Number(b.hits===base.values.length)-Number(a.hits===base.values.length)||
      (a.hits===base.values.length&&b.hits===base.values.length?a.need-b.need:0)||(job.goalFirst215?b.hits-a.hits:0)||b.gain-a.gain);
  }
  const shown=rows;
  if(kind==='candy')for(const row of shown)row.price=pairPrice([by.get(row.u)],snap);
  for(const row of shown){const s=scores.get(row.u);if(s)row.rating=[s.base,s.training]}
  const extra=!bloc&&options?candyOptions({...options,base,rows}):null;
  if(bloc)for(const row of shown)if(row.gate)row.gate.label=B.stepName(row.gate.f,taste);
  const target=bloc?Math.floor(base.mean)+1:tower?
    towerTarget:(Math.floor(base.mean/5)+1)*5;
  const nextGate=bloc&&target>=B.steps(taste).length?null:{
    f:target,label:bloc?B.stepName(target,taste):null,n:base.values.length,before:base.values.filter(f=>f>=target).length,
    extra:merge(payout(kind,target,o),payout(kind,target-1,o),-1)};
  // 4.0.3: real joint lineup simulation for top 1, 1+2, 1+2+3 (never approximate by summing single deltas)
  const jointTop3=[];
  if(shown.length && nextGate){
    const topMons=shown.slice(0,3).map(r=>by.get(r.u)).filter(Boolean);
    const baseHits=nextGate.before;
    const targetF=nextGate.f;
    const sampleN=base.values.length;
    for(let k=1;k<=topMons.length;k++){
      if(Date.now()>deadline-350)break;
      const pick=topMons.slice(0,k);
      const uids=pick.map(m=>m.u);
      try{
        if(k===1){
          const r0=shown[0];
          const hits1=r0.hits!=null?r0.hits:(r0.gate&&r0.gate.f===targetF?r0.gate.next:null);
          // compute exact hits if we can
          let exactHits=hits1;
          let mean1=r0.mean;
          let delta1=r0.delta||{};
          if(exactHits==null && !tower && options && options.teams){
            const m0=pick[0], up0=upgraded(m0);
            const vals=options.teams.flatMap((team,ti)=>{
              const lu=r0.lineups&&r0.lineups[ti];
              const t=lu?lu.map(u=>u===m0.u?up0:(by.get(u)||team.find(x=>x.u===u))).filter(Boolean):team.map(x=>x.u===m0.u?up0:x);
              return (bloc?B:F).legal(t)?options.play(t,ti):[];
            });
            if(vals.length){
              const sum1=summarize(kind,vals,o);
              exactHits=sum1.values.filter(v=>v>=targetF).length;
              mean1=sum1.mean;
              delta1=compare(kind,base,sum1,o).delta;
            }
          }
          if(exactHits==null) exactHits=mean1>=targetF?sampleN:baseHits;
          jointTop3.push({k:1,uids,mean:mean1,delta:delta1,hits:exactHits,n:sampleN,target:targetF,baseHits,reachesNextTier:exactHits>baseHits||mean1>=targetF});
        }else if(tower){
          const sel=new Set(uids);
          const mons=snap.mons.map(m=>sel.has(m.u)?upgraded(m):m);
          const floors=[];
          for(let i=0;i<base.values.length;i++){
            if(Date.now()>deadline-250)throw Error('timeout');
            const tr=PCT.run({...snap,autoSwitch:true,mons,lastTick:history.clock},arg,i+1,null,deadline-200,session);
            floors.push(tr.floor);
          }
          const sumK=summarize(kind,floors,o);
          const cmpK=compare(kind,base,sumK,o);
          const hitsK=sumK.values.filter(v=>v>=targetF).length;
          jointTop3.push({k,uids,mean:sumK.mean,delta:cmpK.delta,hits:hitsK,n:sampleN,target:targetF,baseHits,reachesNextTier:hitsK>baseHits||sumK.mean>=targetF});
        }else if(options && options.teams){
          // bloc or candy: place all k upgraded mons into each team greedily to maximize legal score
          const ups=pick.map(m=>({m,up:upgraded(m)}));
          const vals=options.teams.flatMap((team,ti)=>{
            let curT=team.slice();
            const size=bloc?10:6;
            for(const {m,up} of ups){
              const own=curT.findIndex(x=>x.u===m.u);
              let bestS=null,bestT=null;
              for(let j=0;j<Math.min(size,curT.length+1);j++){
                if(own>=0&&own!==j)continue;
                if(own<0&&ups.some(z=>curT[j]&&curT[j].u===z.m.u))continue;
                const cand=curT.slice();cand[j]=up;
                if(!(bloc?B:F).legal(cand))continue;
                const sc=summarize(kind,options.play(cand,ti),o);
                if(!bestS||(bloc?(sc.score>bestS.score||sc.score===bestS.score&&sc.mean>bestS.mean):better172(sc,bestS)>0)){
                  bestS=sc;bestT=cand;
                }
              }
              if(bestT)curT=bestT;
            }
            return options.play(curT,ti);
          });
          const sumK=summarize(kind,vals,o);
          const cmpK=compare(kind,base,sumK,o);
          const hitsK=sumK.values.filter(v=>v>=targetF).length;
          jointTop3.push({k,uids,mean:sumK.mean,delta:cmpK.delta,hits:hitsK,n:sampleN,target:targetF,baseHits,reachesNextTier:hitsK>baseHits||sumK.mean>=targetF});
        }
      }catch(e){ if(e&&e.message==='timeout')break; }
    }
  }
  const outcome={kind,base,record,paid,rows:shown,jointTop3,checked,total:tower?order.length:pool.filter(trainable).length,
    filtered:short.length,extra,steps164:kind==='candy'?candySteps164(base):null,team:roster?.map(x=>x.u),
    rotation:history?.first,clock174:history?.clock,
    resume:history&&checked<order.length?{...history,checked,best:shown}:null,
    next:nextGate,flavor:bloc?B.ITEM[taste]:null};
  // Use spare time in this same worker to verify the cumulative route. No extra background job.
  if(tower&&job.goalFirst215&&shown.length>1&&nextGate.before<nextGate.n&&shown[0].hits<nextGate.n&&Date.now()<deadline-1000)
    return towerRoute({...job,route174:outcome},deadline,progress,session);
  return outcome;
}
G.PCInvest={candySteps164,pairPrice,screen,calculate,compare,summarize,towerPay,payout};
})(globalThis);
