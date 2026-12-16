// Isolated what-if calculations. Samples are paired and paid individually.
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
function calculate(job,deadline,progress=()=>{}){
  const {snap,kind,day,arg,taste}=job,F=PCF,B=PCB,bloc=kind==='bloc',tower=kind==='tower';
  const ctx=PCC.shinyCtx(snap),shb=x=>ctx.bonus(x)||0;
  const record=snap.tower?.bestWeek===arg?+snap.tower.bestFloor||0:0;
  const paid=Math.max(0,Math.floor(+((snap.tower?.paid||{})[arg]??record)||0));
  const o={paid,record,taste},maxDex=F.maxDexFromSnap(snap)||721;
  const pool=tower?PCT.pool(snap):bloc?B.pool(snap.mons):snap.mons.filter(m=>(!m.w||m.w==='box')&&F.supports140(m));
  if(!pool.length)throw Error('empty');
  const by=new Map(pool.map(m=>[m.u,m])),eligible=pool.filter(trainable);
  let order,base,trial,roster;
  if(tower){
    const t0=Date.now(),run=(s,i)=>PCT.run(s,arg,i+1,null,deadline-250);
    const first=run(snap,0),time=Math.max(1,Date.now()-t0);
    const n=Math.min(7,Math.max(2,Math.floor((deadline-Date.now())/(time*10))));
    const values=[first.floor];
    while(values.length<n)values.push(run(snap,values.length).floor);
    base=summarize(kind,values,o);
    roster=first.roster.map(u=>by.get(u)).filter(Boolean);
    const ranks=new Map(roster.map((m,i)=>[m.u,i]));
    order=eligible.sort((a,b)=>(ranks.get(a.u)??Infinity)-(ranks.get(b.u)??Infinity));
    trial=m=>{
      const test={...snap,mons:snap.mons.map(x=>x.u===m.u?upgraded(x):x)};
      return summarize(kind,values.map((_,i)=>run(test,i).floor),o);
    };
  }else{
    const count=bloc?Math.max(1,job.left):1,attempt=job.used+1;
    const teams=Array.from({length:count},(_,i)=>{
      if(i===0&&Array.isArray(job.team)&&job.team.length===Math.min(pool.length,bloc?10:6)){
        const cached=job.team.map(u=>by.get(u));
        if(cached.every(Boolean)&&new Set(cached).size===cached.length&&(bloc?B:F).legal(cached))return cached;
      }
      if(bloc)return B.best(+arg,taste,pool,shb,{today:day,attempt:attempt+i,cand:14,deadline})?.team;
      const r=F.best(pool,arg,shb,{maxDex,deadline,today:day,last:snap.candy?.last});
      return r?.team.map(u=>by.get(u));
    });
    if(teams.some(t=>!t?.length))throw Error('empty');
    roster=teams.flat();
    const days=Array(12).fill(day);
    const play=(t,i)=>bloc?[B.plan(t,{day,boss:+arg,taste,attempt:attempt+i},shb).step]:
      F.evalTeam(t,arg,shb,{days,today:day,maxDex}).floors;
    const current=teams.map((t,i)=>play(t,i));
    base=summarize(kind,current.flat(),o);
    const ranked=bloc?B.best(+arg,taste,eligible.map(upgraded),shb,{rankOnly:true}):
      eligible.map(m=>({u:m.u,v:F.trainingScore(upgraded(m),arg,shb,maxDex,Math.max(60,Math.floor(base.mean)+1))})).sort((a,b)=>b.v-a.v);
    order=[...new Set([...roster.filter(trainable),...(ranked||[]).map(x=>by.get(x.u))])];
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
          if(!best||candidate.score>best.score||candidate.score===best.score&&candidate.mean>best.mean){
            best=candidate;chosen=t;
          }
        }
        // A bench upgrade is optional. Never force a worse replacement.
        const before=summarize(kind,current[i],o);
        if(!best||own<0&&(best.score<before.score||best.score===before.score&&best.mean<before.mean)){
          lineups.push(team.map(x=>x.u));return current[i];
        }
        lineups.push(chosen.map(x=>x.u));return best.values;
      });
      return {...summarize(kind,values,o),lineups};
    };
  }
  const rows=[],limit=tower?7:bloc?48:36;
  for(const m of order.slice(0,limit)){
    if(Date.now()>deadline-550)break;
    let after;
    try{after=trial(m)}catch(e){if(e.message==='timeout')break;throw e}
    const r=m.r||0,need=15-r*(r+1)/2;
    const lack=snap.under?.gems&&PCC.gemTier(m.i)!=null?PCC.reserveRanks({...m,r},{...snap.under.gems}).missing:null;
    rows.push({u:m.u,need,lack,lineups:after.lineups,...compare(kind,base,after,o)});
    if(tower)progress(rows.length);
  }
  if(!rows.length&&order.length)throw Error('timeout');
  rows.sort((a,b)=>b.score-a.score||b.gain-a.gain||a.need-b.need);
  const shown=rows.slice(0,5);
  if(bloc)for(const row of shown)if(row.gate)row.gate.label=B.stepName(row.gate.f,taste);
  const target=bloc?Math.floor(base.mean)+1:tower?
    (Math.floor(Math.max(base.mean,paid)/10)+1)*10:(Math.floor(base.mean/5)+1)*5;
  const nextGate=bloc&&target>=B.steps(taste).length?null:{
    f:target,label:bloc?B.stepName(target,taste):null,n:base.values.length,before:base.values.filter(f=>f>=target).length,
    extra:merge(payout(kind,target,o),payout(kind,target-1,o),-1)};
  return {kind,base,record,paid,rows:shown,checked:rows.length,total:eligible.length,
    next:nextGate,flavor:bloc?B.ITEM[taste]:null};
}
G.PCInvest={calculate,compare,summarize,towerPay,payout};
})(globalThis);
