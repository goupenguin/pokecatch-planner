/* Graduation targets are independent of the save. Never add expected single gains. */
(function(G){
'use strict';
const key=m=>m.i+':'+Number(!!m.s), tag=m=>String(m.u), sum=a=>a.reduce((s,x)=>s+x,0),
  mean=a=>sum(a)/Math.max(1,a.length),uniq=a=>[...new Set(a)],
  item={atk:'taste-spicy',spa:'taste-dry',spe:'taste-sweet',def:'taste-sour',spd:'taste-bitter'};
function compact(m){
  const row={i:m.i,s:+!!m.s,u:m.u,l:m.l,r:m.r,w:m.w};
  if(m.pickType735)row.pickType735=true;
  return row;
}
const TASTE_FULL=25-1e-6,TASTE_FED=9.5;
const qualified=(m,k)=>m?.l>=100&&m?.r>=5&&+(m?.taste?.up?.[k]||0)>=TASTE_FULL;
// Detect player-invested taste (> initial free 9.0377 roll) on another stat.
function otherTaste564(m,plus){
  const up=m?.taste?.up;
  if(!up)return null;
  let best=null;
  for(const [k,raw] of Object.entries(up)){
    if(k===plus)continue;
    const v=+raw||0;
    if(v>TASTE_FED&&(!best||v>best.v))best={k,v,full:v>=TASTE_FULL};
  }
  return best;
}
function target(m,k,h,snap){
  const down=m.taste?.h==='spe'&&k!=='spe'?'spe':h||(k==='atk'?'spa':'atk');
  const full={...m,l:100,r:5,taste:{h:down,up:{[k]:25},sw:{},n:25},plus:k,minus:down};
  return snap?.client640?G.PCF.promoted736(snap,full):full;
}
const metric=m=>m.l+101*(m.r||0);
// Planning includes the announced Primal Groudon rotation (2026-12-29).
// The expanded pool is for simulated builds only, never evidence of ownership.
const raidMegas610=new Set([71501,71502,73801,73811,73821,73831,73841,77191]);
function open408(m,whole,includeAllMega=false,snap){
  const src=whole.mons[m.i];
  if(!src||src.unconfirmed)return false;
  if(m.s&&(src.noShiny||!snap?.client640&&(m.i===493||m.i>=49301&&m.i<=49317)))return false;
  return src.src!=='mega-raid'||m.i===73801||m.i===73821||m.i===73831||
    (includeAllMega===true&&raidMegas610.has(m.i));
}
const endgameIdxCache565=new WeakMap();
function endgameIndex565(D){
  const eg=D?.endgame565;
  if(!eg?.cores)return null;
  let m=endgameIdxCache565.get(eg);
  if(!m){
    m=new Map();
    for(const [i,s,plus,minus,candy,bloc,ug,raid] of eg.cores){
      const total=candy.length+bloc.length+ug.length;
      m.set(i+':'+s,{i,s,plus,minus,total,candy:candy.length,bloc:bloc.length,ug:ug.length,raid:raid||0,candyList:candy,blocList:bloc,ugList:ug});
    }
    endgameIdxCache565.set(eg,m);
  }
  return m;
}
function collect(entries,whole,valid=()=>true,includeFuture=false,tastes565=null,includeAllMega=false,snap){
  const out=[],seen=new Set();
  for(const [i,k,p,h] of entries){
    const src=whole.mons[i];if(!src||src.unconfirmed&&!includeFuture)continue;
    const canon=tastes565?.[i];
    const pk=canon?canon[0]:k,ph=canon?canon[1]:h;
    for(const s of src.noShiny?[0]:[1,0]){
      const m=target({i:+i,s,u:'ref:'+i+':'+s,w:'box'},pk,ph,snap);
      const open=open408(m,whole,includeAllMega,snap);
      if(!includeFuture&&!open||!valid(m)||seen.has(key(m)))continue;
      if(!open)m.future=true;
      seen.add(key(m));out.push(m);
    }
  }
  return out;
}
// Strong builds are drawn from the type-specific precomputed shortlist. Keep
// regular and shiny candidates separate, irrespective of ownership or stock.
// Retain owned-but-busy (pension/underground) mons so they are never silently dropped.
const busyWhere678=m=>m&&(m.w==='pension'||/^under\d+$/.test(m.w||''))?m.w:'';
function list408(board,all,byKey,job){
  const eligible=x=>x.can||!!busyWhere678(x.now);
  const owned=all.filter(x=>eligible(x)&&!x.ready);
  const missing=all.filter(x=>!x.now);
  const first=board.filter(x=>!x.ready&&(!x.now||eligible(x)));
  const rest=owned.slice(0,job.deep?16:10);
  const pairs=uniq([...first,...rest,...missing.slice(0,job.deep?14:8)]);
  for(const x of [...first,...rest.slice(0,5)]){
    const second=byKey.get(x.ref.i+':'+Number(!x.ref.s));
    if(second&&!second.ready&&(!second.now||eligible(second))&&!pairs.includes(second))pairs.push(second);
  }
  return pairs;
}
function picked408(job,byKey){
  const keys=job.picks||[],xs=keys.map(k=>byKey.get(k));
  return xs.every(x=>x&&(!x.now||x.can||!!busyWhere678(x.now))&&!x.ready)?xs:[];
}
function owned(snap,allowed){
  const byKey=new Map(),available=[],byId=new Map();
  for(const m of snap.mons||[]){
    if(!m||m.u==null||String(m.u).startsWith('f:'))continue;
    // Keep the whole battle pool, but prefer a trainable copy of the same form.
    const can=allowed(m),k=key(m),v=(can?1e5:0)+(m.pickType735?0:metric(m)+Math.max(0,...Object.values(m.taste?.up||{}))/30);
    if(!byKey.has(k)||byKey.get(k).v<v)byKey.set(k,{v,m,can});
    if(can){byId.set(tag(m),m);available.push(m)}
  }
  return {byKey,byId,available};
}
function trainablePairs(board,extras,byKey,picks,limit){
  const pool=uniq([...board,...extras.filter(x=>x.can&&!x.ready).slice(0,limit),...(picks||[]).map(k=>byKey.get(k)).filter(Boolean)]);
  // A fully trained shiny is never evidence that its regular teammate is ready.
  for(const x of pool.slice()){
    const other=byKey.get(x.ref.i+':'+Number(!x.ref.s));
    if(other?.can&&!other.ready&&!pool.includes(other))pool.push(other);
  }
  return pool;
}
function related(x,D,job){
  const only=(row,n)=>row.slice(0,n).some(([i,k,,h])=>x.i===i&&x.plus===k&&(!h||x.minus===h));
  const other=[];
  for(const [type,entries] of Object.entries(D.shortlist403.candy)){
    if(type!==job.arg&&only(entries,8))other.push((G.PCF.ZH[type]||type)+'系糖厂');
  }
  for(const [id,entries] of Object.entries(D.shortlist403.bloc)){
    if(+id!==+job.boss&&only(entries,10))other.push((D.species.sp[id]?.n||id)+'方块');
  }
  return other;
}
function annotate(res,D,job){
  const cache=new Map();
  for(const x of [...res.sources,...res.rows,...(res.alternates||[])]){
    if(!cache.has(x.key))cache.set(x.key,related(x,D,job));
    x.reuse=cache.get(x.key);
  }
  return res;
}
// One reproducible recipe, independent of balances. Pay each rank separately:
// leveling beyond the cap cannot carry excess XP into the next rank.
const gemUsers406=xs=>xs.filter(x=>x.now?.r<5).map(x=>compact(x.now));
function buildCost406(snap,C,D){
  const rules=C.candyRules(snap),memo=new Map();
  function single(x){
    if(memo.has(x.key))return memo.get(x.key);
    const m=x.now,q={};
    if(!m)return null;
    const put=(k,n)=>{if(n>0)q[k]=(q[k]||0)+n};
    put('gems',15-m.r*(m.r+1)/2);
    if(m.l<100||m.r<5){
      if(rules?.cap===100&&rules.amount.big>0&&rules.amount.xl>0){
        for(let r=m.r;r<=5;r++){
          const xp=C.candyXpTo(r===m.r?m:{l:5,x:0,r},100,rules);
          const big=Math.floor(xp/rules.amount.big);
          put('exp-candy-big',big);
          put('exp-candy-xl',Math.ceil((xp-big*rules.amount.big)/rules.amount.xl));
        }
      }else q.unknownXp=rules?.cap?'当前等级上限 '+rules.cap+' 级':'还没读到地区经验倍率';
    }
    if(!x.ready){
      const {plus,minus}=x.full;
      const route=C.tasteRoute(m,snap.seed,D.live?.key,plus,minus,0,false,true)?.first;
      if(route?.fill!=null){put(item[plus],route.fill);put('mystery-candy',route.n)}
      else q.unknownTaste=!Number.isSafeInteger(m.td)?'还没读到这只的口味重抽次数':!D.live?.key||!snap.seed?'还没读到口味抽取记录':'没找到能练满的口味组合';
    }
    memo.set(x.key,q);return q;
  }
  return list=>{
    const q={};
    for(const x of list){
      const part=single(x);
      if(!part)return null;
      for(const [k,v] of Object.entries(part))q[k]=typeof v==='number'?(q[k]||0)+v:v;
    }
    return q;
  };
}
function describe(ref,own,whole,snap){
  const x=own.byKey.get(key(ref)),now=x?.m;
  const full=now?target(now,ref.plus,ref.minus,snap):ref;
  const bw=busyWhere678(now);
  const busyBackAt=bw&&/^under\d+$/.test(bw)?(snap?.under?.slots?.[+bw.slice(5)]?.end||null):null;
  return {key:key(ref),ref,now,full,can:!!x?.can&&!now?.pickType735,busyWhere:bw,busyBackAt,ready:qualified(now,ref.plus),where:whole.mons[ref.i]?.where||''};
}
function brief(x,egIdx=null){
  const otherTaste=x.now?otherTaste564(x.now,x.full.plus):null;
  const c565=egIdx?.get(x.key)||null;
  return {key:x.key,i:x.ref.i,s:x.ref.s,future:!!x.ref.future,now:x.now&&compact(x.now),can:x.can,busyWhere:x.busyWhere||'',busyBackAt:x.busyBackAt||null,ready:x.ready,where:x.where,plus:x.full.plus,minus:x.full.minus,level:+x.now?.taste?.up?.[x.full.plus]||0,h:x.now?.taste?.h,otherTaste,rewash:!!otherTaste,core565:c565?{total:c565.total,candy:c565.candy,bloc:c565.bloc,ug:c565.ug,raid:c565.raid}:null};
}
function legalAdd(team,pool,legal,size){
  const out=team.slice();
  if(!legal(out))return null;
  for(const m of pool){
    if(out.length>=size)break;
    if(legal([...out,m]))out.push(m);
  }
  return out;
}
function compare(a,b){return a.reward-b.reward||a.score-b.score}
function better(a,b){return !!a&&(!b||compare(a,b)>1e-8)}
function sortResult(rows){return rows.sort((a,b)=>compare(b,a))}
// Start with available builds actually fielded in a settled lineup. Keep
// both colours, but skip a second Mega or a mutually exclusive form.
function trainingSet453(rows,candy){
  const candidates=[],legal=candy?G.PCF.legal:G.PCB.legal;
  for(const x of rows){
    const a=x.after;
    if(!x.can||!x.now||x.ready||x.rewash||x.future||x.modeled||!a||a.screen||!Number.isFinite(a.score))continue;
    const m=a.team.find(m=>key(m)===x.key&&tag(m)===tag(x.now));
    if(!m||m.l!==100||m.r!==5||candy&&!qualified(m,x.plus))continue;
    const gain=candy?a.reward-x.baseline.reward:a.reward+a.rainbow;
    const safe=candy?!Object.values(a.delta).some(v=>v<0):a.reward>=0&&a.rainbow>=0;
    candidates.push({x,m,gain,safe:safe&&a.score>=x.baseline.score});
  }
  candidates.sort((a,b)=>+b.safe-+a.safe||b.gain-a.gain||b.x.after.score-a.x.after.score||
    a.x.i-b.x.i||b.x.s-a.x.s);
  const picks=[];
  for(const c of candidates){
    if(legal([...picks.map(x=>x.m),c.m]))picks.push(c);
    if(picks.length===3)break;
  }
  return picks;
}
function permutations(team,visit){
  for(let i=0;i<team.length;i++)for(let j=i+1;j<team.length;j++){
    const v=team.slice();[v[i],v[j]]=[v[j],v[i]];visit(v)
  }
}
// Retain only combat scores for the latest player frame. Picks and inventory
// can change without changing a battle. Rebuild teams and costs on every call.
let lastBloc600;
function blocReplay600(job,D,B){
  const {snap,day,boss,taste,used=0,left=1}=job;
  const frame=JSON.stringify([snap.seed,snap.client640,snap.god736?.colourKey??snap.god736?.mastered,day,boss,taste,used,left,job.ver,job.version,D.meta?.game?.version,
    snap.bossNight,snap.bossWeather,snap.dexShiny,D.bloc.cfg,D.bloc.bosses[boss],B.steps(taste)]);
  if(lastBloc600?.frame!==frame||lastBloc600.units.size>=4096||lastBloc600.data!==D.bloc||lastBloc600.moves!==D.moves||
     lastBloc600.battles!==D.bloc._bmv||lastBloc600.plan!==B.plan)
    lastBloc600={frame,data:D.bloc,moves:D.moves,battles:D.bloc._bmv,plan:B.plan,units:new Map(),scores:new Map()};
  return lastBloc600;
}
function blocArena({B,day,shb,used=0,left=1,world=false,samples=8,replay=null,worldOffset=0}){
  const memo=new Map(),templates=new Map(),ids=new Map();
  const steps=B.steps(day.taste),cap=steps.length-1;
  const prepare=team=>{
    let fresh=null;
    for(let i=0;i<team.length;i++)if(!templates.has(team[i]))(fresh??=[]).push(team[i]);
    if(fresh)for(const [m,t] of B.templates403(day.boss,fresh,shb)){
      let id=ids.size;
      if(replay){
        // A promotion or a different shortlist order must not invalidate teams
        // that still use exactly the same battle templates in the same slots.
        const unit=JSON.stringify([m.u,m.i,m.s,t.L,t.st,t.max,t.mv,t.cat,t.stab,t.types]);
        id=replay.units.get(unit);
        if(id===undefined){id=replay.units.size;replay.units.set(unit,id)}
      }
      // Each id takes exactly two code units, independent of uid text.
      templates.set(m,t);ids.set(m,String.fromCharCode(id>>>16,id));
    }
  };
  const dayObj575={day:day.day,boss:day.boss,taste:day.taste,attempt:1};
  function evaluate(team,n=world?samples:left){
    if(!team?.length||!B.legal(team)||n<1)return null;
    prepare(team);
    let id=String(n)+'|';
    for(let i=0;i<team.length;i++){
      const tid=ids.get(team[i]);
      if(tid===undefined)return null;
      id+=tid;
    }
    const hit=memo.get(id);
    if(hit)return hit.team.every((m,i)=>m===team[i])?hit:{...hit,team};
    const saved=replay?.scores.get(id);
    if(saved){
      // Keep the current search reusable even after several edits fill the cache.
      replay.scores.delete(id);
      replay.scores.set(id,saved);
      const out={team,...saved};
      if(memo.size<12000)memo.set(id,out);
      return out;
    }
    const values=new Array(n);
    let gSum=0,rbSum=0,sSum=0,stSum=0;
    for(let j=0;j<n;j++){
      dayObj575.attempt=j+used+1;
      const r=B.plan(team,dayObj575,shb,world?Math.imul(j+113+worldOffset,29461771)>>>0:undefined,templates,true,true);
      if(!r)return null;
      const progress=Math.min(cap,r.step+1-r.pct);
      values[j]={step:r.step,progress,got:r.got,rb:r.rb,dmg:r.dmg};
      gSum+=r.got;rbSum+=r.rb;sSum+=progress;stSum+=r.step;
    }
    const got=gSum/n,rb=rbSum/n;
    const out={team,values,got,rb,reward:got+rb,score:sSum/n,mean:stSum/n,cap};
    if(replay){
      if(replay.scores.size>=4096)replay.scores.delete(replay.scores.keys().next().value);
      replay.scores.set(id,{values,got,rb,reward:out.reward,score:out.score,mean:out.mean,cap});
    }
    if(memo.size<12000)memo.set(id,out);
    return out;
  }
  function search(pool,start,locked=[],options={}){
    if(!B.legal(locked))return null;
    const required=new Set(locked.map(tag));
    const other=pool.filter(m=>!required.has(tag(m)));
    const bases=[legalAdd(locked,other,B.legal,10)];
    const originals=start?.team||[];
    if(originals.length){
      const full=new Map(locked.map(m=>[tag(m),m]));
      const exact=originals.map(m=>full.get(tag(m))||m);
      const missing=locked.filter(m=>!exact.some(x=>x.u===m.u));
      if(!missing.length)bases.push(exact);
      else{
        for(let j=0;j<originals.length;j++){
          const ordered=exact.slice(j).concat(exact.slice(0,j));
          bases.push(legalAdd(locked,ordered.concat(other),B.legal,10));
        }
        if(missing.length===1)for(let i=0;i<exact.length;i++){
          if(required.has(tag(exact[i])))continue;
          const t=exact.slice();t[i]=missing[0];bases.push(t);
        }
      }
    }
    let best=null;
    function visit(t){
      if(!t||t.length<Math.min(10,originals.length))return;
      const val=evaluate(t);if(better(val,best))best=val;
    }
    bases.forEach(visit);
    if(!best)return null;
    const shortlist=other.slice(0,options.width??16);
    for(let pass=0;pass<(options.rounds??1);pass++){
      const first=best;
      for(let i=0;i<best.team.length;i++){
        if(required.has(tag(best.team[i])))continue;
        for(const m of shortlist){
          if(best.team.includes(m))continue;
          const t=best.team.slice();t[i]=m;visit(t);
        }
      }
      permutations(best.team,visit);
      if(first===best)break;
    }
    return best;
  }
  return {evaluate,search,rate:m=>B.rate433(m,day.boss,day.taste,shb),get count(){return memo.size}};
}
// A near miss in one of the two runs can change the *entire* training advice.
// Spend a bounded search here before asking for an upgrade, and stop at the
// first lineup that clears the missing payout on both attempts. No save IDs
// or species are baked into the order generator.
function freeOrder406(base,pool,evaluate,limit=384){
  const slots=base?.team?.length;
  if(!slots||base.values.length!==2)return base;
  const [a,b]=base.values,gate=Math.min(a.step,b.step)+1;
  if(a.step===b.step||gate>base.cap||base.score<gate-.14)return base;
  let best=base,seed=472;
  const rand=()=>((seed=(seed*16807)%2147483647)/2147483647);
  const cleared=()=>best.reward>base.reward&&best.values.every(v=>v.step>=gate);
  function visit(team){
    const candidate=evaluate(team);
    if(better(candidate,best))best=candidate;
  }
  for(let i=1;i<slots&&!cleared();i++)visit(base.team.slice(i).concat(base.team.slice(0,i)));
  if(!cleared())permutations(base.team,visit);
  for(let j=0;j<limit&&!cleared();j++){
    const t=(j%4===2?best.team:base.team).slice();
    if(j%3===2&&pool.length)t[Math.floor(rand()*slots)]=pool[Math.floor(rand()*pool.length)];
    for(let k=slots-1;k>0;k--){
      const i=Math.floor(rand()*(k+1));[t[i],t[k]]=[t[k],t[i]];
    }
    visit(t);
  }
  return best;
}
// Keep the same team, order, attempts and combat engine as the headline.
// Neither the save nor the team returned to the picker gets the tested switches.
function compareMoves433(base,boss,arena,B=G.PCB,P=G.PCP){
  if(!base?.team?.length||!B?.options433||!P?.plan98)return null;
  const slots=base.team.map(m=>B.options433(m,boss,P.plan98(m)?.target));
  if(slots.some(x=>!x||x.open<0||x.general<0))return null;
  const options=slots.map(x=>x.choices),n=base.values.length;
  const work=options.reduce((a,v)=>a+v.length-1,0),limit=Math.max(160,2*work+6);
  const combos=options.reduce((a,v)=>a*v.length,1),tested=new Map();
  const zeros=options.map(()=>0);
  function trial(ids){
    const k=ids.join();
    if(tested.has(k))return tested.get(k);
    const moves=ids.map((j,i)=>options[i][j]);
    const r=ids.some(Boolean)?arena.evaluate(moves.map(o=>o.m)):base;
    if(!r)return null;
    const cost=moves.reduce((v,x)=>v+x.on.length+x.off.length,0);
    const row={ids,r,cost,moves};
    tested.set(k,row);return row;
  }
  const current=trial(zeros),open=trial(slots.map(x=>x.open)),general=trial(slots.map(x=>x.general));
  if(!current||!open||!general)return null;
  const safe=x=>x.r.got>=base.got&&x.r.rb>=base.rb;
  const order=(a,b)=>b.r.reward-a.r.reward||b.r.rb-a.r.rb||b.r.score-a.r.score||a.cost-b.cost;
  const rank=()=>[...tested.values()].filter(safe).sort(order);
  if(combos<=limit){
    // For a small pool, compare every distinct lineup of actual attacks.
    for(let code=0;code<combos;code++){
      let k=code;
      trial(options.map(o=>{const j=k%o.length;k=Math.floor(k/o.length);return j}));
    }
  }else{
    const singles=options.map((o,i)=>{
      const rate=arena.rate?.(base.team[i]),profile=rate&&o.map(x=>rate(x.key));
      const all=o.map((_,j)=>j);
      let ids=all;
      if(profile?.every(Boolean)){
        // Keep the current hit, both fixed comparisons, and the strongest
        // alternatives across actual boss defense thresholds.
        const keep=new Set([0,slots[i].open,slots[i].general]);
        for(const j of all)if(o[j].on.length+o[j].off.length===1)keep.add(j);
        for(let p=0;p<=Math.min(base.cap,Math.ceil(base.score)+1);p++){
          const top=all.slice(1).sort((a,b)=>profile[b][p]-profile[a][p]);
          for(const j of top.slice(0,2))keep.add(j);
          for(const j of top)if(profile[j][p]>profile[0][p])keep.add(j);
        }
        ids=all.filter(j=>keep.has(j));
      }
      return ids.map(j=>trial(zeros.map((v,k)=>k===i?j:v))).filter(Boolean).sort(order);
    });
    trial(singles.map((rows,i)=>rows[0].ids[i]));
    // Two members can cross a reward threshold even when neither can do it alone.
    const leaders=singles.map((rows,i)=>({i,x:rows.find(x=>x.ids[i])})).filter(a=>a.x).sort((a,b)=>order(a.x,b.x));
    for(let i=0;i<leaders.length;i++)for(let j=0;j<i;j++){
      const a=leaders[i],b=leaders[j];
      trial(a.x.ids.map((v,k)=>v||b.x.ids[k]));
    }
    const visited=new Set(),budget=Math.min(limit,tested.size+25);
    while(tested.size<budget){
      const head=rank().find(x=>!visited.has(x)&&x!==current);
      if(!head)break;
      visited.add(head);
      for(let j=0;j<Math.max(...options.map(o=>o.length))&&tested.size<budget;j++){
        for(const [i,rows] of singles.entries()){
          const next=rows[j]?.ids[i];
          if(next===undefined||next===head.ids[i])continue;
          const ids=head.ids.slice();ids[i]=next;trial(ids);
          if(tested.size>=budget)break;
        }
      }
    }
  }
  const sorted=rank(),top=sorted[0];
  // When two plans pay the same, prefer fewer edits to the player's moves.
  let best=top.r.reward>base.reward?sorted.filter(x=>x.r.got===top.r.got&&x.r.rb===top.r.rb)
    .sort((a,b)=>a.cost-b.cost||order(a,b))[0]:top;
  // Prune whole switches first. The corresponding attack is picked by the
  // game again for the new setting. Never exchange a rainbow for normal cubes.
  if(best.r.reward>base.reward&&tested.size<combos){
    const slotsByCost=best.ids.map((_,i)=>i).sort((i,j)=>{
      const cost=i=>best.moves[i].on.length+best.moves[i].off.length;
      return cost(j)-cost(i);
    });
    for(const i of slotsByCost){
      if(!best.ids[i])continue;
      const prev=best.moves[i],cost=prev.on.length+prev.off.length;
      const order=options[i].map((m,j)=>({j,c:m.on.length+m.off.length})).filter(x=>x.c<=cost)
        .sort((a,b)=>a.c-b.c||a.j-b.j);
      for(const {j,c} of order){
        if(j===best.ids[i])continue;
        const test=best.ids.slice();test[i]=j;
        const x=trial(test);
        if(!x||!safe(x)||x.r.got<best.r.got||x.r.rb<best.r.rb)continue;
        if(x.r.reward>best.r.reward||x.cost<best.cost||x.r.score>best.r.score){
          best=x;if(c<cost)break;
        }
      }
    }
  }
  const summary=x=>({score:x.r.score,got:Math.round(x.r.got*n),rb:Math.round(x.r.rb*n),steps:x.r.values.map(v=>v.step)});
  const changes=best.moves.flatMap((o,i)=>best.ids[i]?[{i,from:options[i][0].name,to:o.name,on:o.on,off:o.off,restore:o.restore,disable:o.disable}]:[]);
  return {n,current:summary(current),open:summary(open),general:summary(general),best:summary(best),
    changes,cost:best.cost,paid:best.r.reward>base.reward,tried:tested.size,complete:tested.size===combos};
}
function blocBrief(r,next){
  if(!r)return null;
  return {gate:next,team:r.team.map(compact),score:r.score,mean:r.mean,got:r.got,rb:r.rb,cap:r.cap,
    runs:r.values.length<=2?r.values.map(({step,got,rb})=>({step,got,rb})):undefined,
    hits:r.values.filter(v=>v.step>=next).length,n:r.values.length,low:Math.min(...r.values.map(x=>x.step)),high:Math.max(...r.values.map(x=>x.step))};
}
function diffBloc(after,base,next){
  if(!after)return null;
  return {...blocBrief(after,next),gain:after.score-base.score,reward:after.got-base.got,rainbow:after.rb-base.rb};
}
const worldRef564=new Map();
function bloc(job,D){
  const {snap,boss,taste,day,left=1,used=0}=job,{PCB:B,PCC:C}=G;
  const entries=D.shortlist403.bloc[boss],byDamage=new Map(entries.map(([i,k,s])=>[i,s]));
  const egIdx=endgameIndex565(D),tastes565=D.endgame565?.tastes||null;
  const all=collect(entries,D.whole403,m=>!!D.bloc.sp[m.i]&&!!D.moves.learn[m.i],job.includeFuture,tastes565,false,snap);
  const spec={day,boss,taste};
  if(!all.length||!day||!taste)throw Error('missing-day');
  const rank=m=>(byDamage.get(m.i)||0)*(m.s?1.2:1),sort=(a,b)=>rank(b)-rank(a);
  const refPool=all.slice().sort(sort);
  const refKey=JSON.stringify([!!snap.client640,boss,taste,!!job.includeFuture,!!job.deep,
    refPool.map(m=>[m.i,m.s,m.plus,m.minus,m.god736])]);
  let cachedRef=worldRef564.get(refKey),worldCount=0;
  if(!cachedRef){
    const world=blocArena({B,day:spec,shb:()=>.2,world:true,samples:job.deep?12:2});
    const ref=world.search(refPool,null,[],{width:job.deep?20:10,rounds:1});
    if(!ref)throw Error('no-catalog-team');
    const win=world.evaluate(ref.team,job.deep?96:24);
    worldCount=world.count;
    if(worldRef564.size>=16)worldRef564.delete(worldRef564.keys().next().value);
    cachedRef={ref,win};worldRef564.set(refKey,cachedRef);
  }
  const {ref,win}=cachedRef;
  const own=owned(snap,m=>B.available453(m)&&!!D.bloc.sp[m.i]);
  const ctx=C.shinyCtx(snap),shb=m=>ctx.bonus(m)||0;
  const board=ref.team.slice().sort(sort).map(m=>describe(m,own,D.whole403,snap));
  const usedKeys=new Set(board.map(x=>x.key));
  const extras=refPool.filter(m=>!usedKeys.has(key(m))).map(m=>describe(m,own,D.whole403,snap));
  const knownKeys=new Set([...usedKeys,...extras.map(x=>x.key)]);
  const foeTypes=D.bloc.bosses?.[boss]?.t||[],wantKeys=new Set(job.picks||[]);
  const minBlocDmg=entries.length?Math.min(...entries.map(e=>e[2]))*0.85:0;
  const extraOpen=[];
  for(const [k,info] of own.byKey){
    if(knownKeys.has(k)||!open408(info.m,D.whole403,false,snap)||!D.bloc.sp[info.m.i]||!D.moves.learn[info.m.i])continue;
    if(!wantKeys.has(k)&&(!info.can||!(info.m.i>1000||job.deep)))continue;
    const cat=B.pick(info.m.i,100,[],foeTypes)?.cat==='spec'?'spa':'atk';
    extraOpen.push(target({i:+info.m.i,s:+!!info.m.s,u:'ref:'+info.m.i+':'+Number(!!info.m.s),w:'box'},cat,undefined,snap));
    knownKeys.add(k);
  }
  for(const k of wantKeys){
    if(knownKeys.has(k))continue;
    const [iStr,sStr]=String(k).split(':'),id=+iStr,s=+sStr;
    if(!D.bloc.sp[id]||!D.moves.learn[id])continue;
    const probe=target({i:id,s,u:'ref:'+id+':'+s,w:'box'},B.pick(id,100,[],foeTypes)?.cat==='spec'?'spa':'atk',undefined,snap);
    if(!job.includeFuture&&!open408(probe,D.whole403,false,snap))continue;
    if(!open408(probe,D.whole403,false,snap))probe.future=true;
    extraOpen.push(probe);knownKeys.add(k);
  }
  if(extraOpen.length){
    const kept=[];
    for(const [m,c] of B.templates403(boss,extraOpen,shb)){
      const mult=foeTypes.reduce((v,t)=>v*(D.bloc.tc[c.mv.type]?.[t]??1),1);
      const dmg=Math.round(c.mv.power*c.stab*Math.max(.25,mult)*c.st[c.cat]/(D.bloc.bosses?.[boss]?.st?.[c.cat==='atk'?2:4]||1)*100);
      if(!wantKeys.has(key(m))&&dmg<minBlocDmg)continue;
      byDamage.set(m.i,Math.max(byDamage.get(m.i)||0,dmg));
      kept.push(m);
    }
    kept.sort(sort);
    for(const m of kept){refPool.push(m);extras.push(describe(m,own,D.whole403,snap))}
  }
  const allRows=[...board,...extras],rowMap=new Map(allRows.map(x=>[x.key,x]));
  const box689=job.box689===snap?snap:null;
  const todayPool=B.best(boss,taste,own.available,shb,{rankOnly:true,box689})||[];
  const prior=(snap.eventTeams?.bloc||[]).map(u=>own.byId.get(String(u))).filter(Boolean);
  const fast=(job.team||[]).map(u=>own.byId.get(String(u))).filter(Boolean);
  const fastValid=fast.length===10&&B.legal(fast)?fast:null;
  const rivals=left?B.rivals846(B.references846(D.endgame565,boss),todayPool):[];
  const ranked=B.shortlist(todayPool,36),primary=uniq([...ranked,...prior,...(fastValid||[])]);
  // Only the overnight worker can offer a previous result. Rank the entire
  // live pool first. Include the ordered search inputs AND every training
  // option (including missing and busy forms), not just yesterday's winners.
  const memo=box689&&job.blocMemo752;
  if(memo){
    memo.key=G.PCP.inputHash(JSON.stringify([memo.rules,job.night689,day,boss,taste,used,left,
      snap.seed,snap.client640,snap.god736,snap.dexShiny,snap.dexCaught,snap.bossNight,snap.bossWeather,
      snap.story?.unlocked,snap.story?.badges,snap.travelTo,snap.linkSide,snap.bloc?.runs,snap.bloc?.played,
      snap.bloc?.last,snap.eventTeams?.bloc,snap.under?.slots?.map(x=>x.mons),
      job.picks,job.includeFuture,job.deep,ranked,prior,fastValid,rivals,refPool.map(key),allRows,win,worldCount]));
    if(memo.key===memo.previous)return {kind:'bloc',reused752:true,sources:[],rows:[]};
  }
  const a=blocArena({B,day:spec,shb,used,left:Math.max(1,left),replay:blocReplay600(job,D,B)});
  const best0=left&&!fastValid?B.best(boss,taste,primary,shb,{today:day,attempt:used+1,cand:10,box689}):null;
  const starts=sortResult([a.evaluate(prior),fastValid&&a.evaluate(fastValid),a.evaluate(best0?.team)].filter(Boolean));
  // Only a complete lineup is reusable by the native picker. A short prior
  // is still shown for comparison, and remains usable for genuinely small boxes.
  const start=starts.find(r=>r.team.length===10)||starts[0];
  let base=a.search(primary,start,[],{rounds:1,width:12});
  for(const t of rivals){
    const v=a.evaluate(t);
    if(better(v,base))base=v;
  }
  const sources=board.map(x=>brief(x,egIdx));
  if(!base||!left)return {kind:'bloc',left,reference:blocBrief(win,Math.min(win.cap,Math.ceil(win.mean))),sources,rows:[],joint:[],route:[],unavailable:!base};
  
  const training=list408(board,refPool.map(m=>rowMap.get(key(m))),rowMap,job);
  const options={width:job.deep?10:6,rounds:1};
  function test(selected,source=base){
    if(!selected.length)return {reason:'empty'};
    const required=selected.map(x=>x.full);
    if(!B.legal(required))return {reason:'conflict'};
    const missing=selected.some(x=>!x.can);
    // Compare identical attempts on both sides, even for an unowned build.
    const val=a.search(primary,source,required,options);
    if(!val||!required.every(x=>val.team.includes(x)))return {reason:'unused'};
    return {val,missing};
  }
  const trials=new Map();
  // A future reference team can reorder equal damage rows. Keep live training
  // trials in the same order, since each successful trial can improve base.
  const controls=allRows.filter(x=>x.can&&!x.ready&&!x.ref.future)
    .sort((x,y)=>sort(x.ref,y.ref)||x.ref.i-y.ref.i||Number(!!y.ref.s)-Number(!!x.ref.s)).slice(0,10);
  for(const x of controls){
    const r=test([x]);trials.set(x.key,r);
    if(r.val){
      const back=a.evaluate(r.val.team.map(m=>m===x.full?x.now:m));
      if(better(back,base))base=back;
    }
  }
  const recipe=buildCost406(snap,C,D);
  function report(list,r){
    const out={keys:list.map(x=>x.key),input:recipe(list),gemUsers:gemUsers406(list),reason:r.reason};
    if(!r.val)return out;
    const val=r.val;
    const cmp=base;
    const after=diffBloc(val,cmp,gate);
    return {...out,after,baseline:blocBrief(cmp,gate),modeled:!!r.missing,
      improves:!r.missing&&better(val,cmp),paid:!r.missing&&(after.reward>0||after.rainbow>0)};
  }
  base=freeOrder406(base,todayPool.slice(0,16),a.evaluate);
  const gate=Math.min(...base.values.map(v=>v.step))+1;
  const rows=training.filter(x=>!x.ready).map(x=>{
    const r=trials.get(x.key)||test([x]);return {...brief(x,egIdx),...report([x],r)};
  }).sort((a,b)=>+!!b.paid-+!!a.paid||+!!b.improves-+!!a.improves||+!!a.modeled-+!!b.modeled||(b.after?.reward??-100)-(a.after?.reward??-100)||(b.core565?.total||0)-(a.core565?.total||0)||(b.after?.gain??-100)-(a.after?.gain??-100));
  const focus=trainingSet453(rows,false).map(p=>rowMap.get(p.x.key)),joint=[];
  for(let count=2;count<=focus.length;count++){
    const xs=focus.slice(0,count),result=test(xs);
    if(result.val)joint.push(report(xs,result));
  }
  const selected=picked408(job,rowMap);
  const chosen=selected.length?report(selected,test(selected)):null;
  return {kind:'bloc',left,used,gate,now:blocBrief(base,gate),previous:blocBrief(a.evaluate(prior),gate),
    skills433:compareMoves433(base,boss,a),
    reference:blocBrief(win,Math.min(win.cap,Math.ceil(win.mean))),sources,rows:rows.filter(x=>x.after),alternates:[],joint,route:[],chosen,
    focus453:focus.map(x=>x.key),
    examined:training.length,simulations:a.count+worldCount};
}

// The cheap model screens candidate rosters. Only the separate full replay supplies probabilities.
function candyArena({F,type,day,shb,maxDex}){
  const waves=[],memo=new Map(),units=new Map(),ids=new Map();
  const batch=F.campBatch637(day,type,maxDex,waves);
  const combat=new Map(),orders=new Map(),solo=new WeakMap();
  function unit(m){
    if(!units.has(m)){
      // Identity, availability and costs still belong to the original team.
      // Share only identical damage inputs inside this day's arena.
      let a=F._ally(m,shb);
      const key=JSON.stringify([a.id,a.lv,a.st,m.b?.length?m.b:null]);
      if(combat.has(key))a=combat.get(key);
      else{a.table176=[];a.id641=combat.size;a.index=0;combat.set(key,a)}
      units.set(m,a);ids.set(m,ids.size);
    }
    return units.get(m);
  }
  function records(us){
    const sorted=us.slice().sort((a,b)=>a.id641-b.id641);
    let key=0;
    for(let i=0;i<sorted.length;i++){
      const a=sorted[i];
      if(a===sorted[i-1]||a.id641>=255)return null;
      key=key*256+a.id641+1;a.index=i;
    }
    let record=orders.get(key);
    if(!record){record={};orders.set(key,record)}
    return record;
  }
  function evaluate(team){
    if(!team?.length||!F.legal(team))return null;
    const us=team.map(unit),id=team.map(m=>ids.get(m)).join();
    if(memo.has(id))return memo.get(id);
    const start=us.length===1?F.safeStart311(us[0],solo,waves,day,type,maxDex):1;
    const fs=batch(us,start,300,records(us));
    const value={team,fs,reward:F.rewardScore(fs).mean,score:mean(fs),low:Math.min(...fs)};
    memo.set(id,value);return value;
  }
  function search(pool,start,locked=[],wide=false){
    if(locked.length>6||!F.legal(locked))return null;
    const keep=new Map(locked.map(m=>[tag(m),m]));
    const other=pool.filter(m=>!keep.has(tag(m)));
    const team=start?.team||[];
    let best;
    function visit(team){
      if(!team||team.length<Math.min(6,start?.team?.length||0)||!locked.every(m=>team.includes(m)))return;
      const r=evaluate(team);if(better(r,best))best=r;
    }
    if(team.length){
      const before=team.map(m=>keep.get(tag(m))||m);
      visit(before);
      for(let i=0;i<before.length;i++){
        const t=before.slice();t.splice(i,1);
        visit(legalAdd(locked,t.concat(other),F.legal,6));
        for(const m of locked){const u=before.slice();u[i]=m;visit(u)}
      }
    }
    visit(legalAdd(locked,other,F.legal,6));
    if(!best)return null;
    for(let r=0;r<(wide?2:1);r++){
      const original=best;
      for(let i=0;i<best.team.length;i++){
        if(keep.has(tag(best.team[i])))continue;
        for(const m of other.slice(0,wide?22:8)){
          if(best.team.includes(m))continue;
          const t=best.team.slice();t[i]=m;visit(t);
        }
      }
      permutations(best.team,visit);
      if(original===best)break;
    }
    return best;
  }
  return {evaluate,search,get count(){return memo.size}};
}
// A second, cheap check when many teams tie at the same predicted floor.
// Rank against the actual enemies in the final camp, then order by solo strength
// across that whole interval. Never treat these surrogate scores as rewards.
function gateTeam404(F,pool,day,type,gate,shb,maxDex){
  if(gate<10||pool.length<6)return null;
  const waves=[];
  for(let f=gate-4;f<gate;f++)for(const id of F.foes(day,f,type,maxDex))waves.push([id,f]);
  const rows=pool.slice(0,24).map(m=>{
    const unit=F._ally(m,shb);
    let value=0;
    for(const [id,f] of waves){
      const d=F._duel(m,shb,id,f);
      value+=d.dA/Math.max(1,d.eHp)*unit.st.max/Math.max(1,d.dE);
    }
    return {m,value};
  }).sort((a,b)=>b.value-a.value);
  const t=legalAdd([],rows.map(r=>r.m),F.legal,6);
  if(t?.length!==6)return null;
  const strength=new Map(t.map(m=>[m,[gate-5,gate-3,gate-1].reduce((s,f)=>s+F.trainingScore(m,type,shb,maxDex,f),0)]));
  return t.sort((a,b)=>strength.get(b)-strength.get(a));
}
// Preserve the actual encounter order of the untrained team. Insert only
// selected members, then refill slots vacated by form or mega restrictions.
// Evaluate all legal positions before choosing a challenger for native replay.
function place405(F,anchor,required,fill,score){
  if(anchor?.length!==6||!required?.length||required.length>6||!F.legal(required))return null;
  const fixed=new Map(required.map(m=>[key(m),m]));
  const rest=required.filter(m=>!anchor.some(x=>key(x)===key(m)));
  const slots=anchor.map(m=>fixed.get(key(m))||m);
  let best=null,keep=-1;
  for(let mask=0;mask<64;mask++){
    const team=slots.slice(),open=[];
    for(let i=0;i<6;i++)if(mask&(1<<i))open.push(i);
    if(open.length<rest.length||6-open.length<keep||open.some(i=>fixed.has(key(slots[i]))))continue;
    const kept=team.filter((m,i)=>!(mask&(1<<i)));
    if(!F.legal(kept.concat(rest)))continue;
    const merged=legalAdd(kept.concat(rest),fill,F.legal,6);
    if(merged?.length!==6)continue;
    open.forEach((pos,i)=>team[pos]=merged[kept.length+i]);
    const rank=score?score(team):{reward:0,score:0};
    if(!rank)continue;
    if(kept.length>keep||better(rank,best?.rank)){
      keep=kept.length;best={team,rank};
    }
  }
  return best?.team||null;
}
// A row is a training proposal, not a reason to exclude a comparison for
// lack of stock. All trained teams must field the requested individuals.
function compare405(res,snap,level=12){
  const F=G.PCF,ids=new Map(snap.mons.map(m=>[tag(m),m]));
  const targets=[],byTeam=new Map(),before=new Set(),groups=new Map();
  const legal=t=>t?.length===6&&F.legal(t);
  const sig=t=>JSON.stringify(t.map(m=>[m.u,m.i,m.l,m.r,!!m.s,m.taste?.h,
    ...['atk','spa','def','spd','spe'].map(k=>m.taste?.up?.[k]||0),m.b||[]]));
  function enroll(team){
    if(!legal(team))return;
    const id=sig(team);
    if(!byTeam.has(id)){
      const row={team};byTeam.set(id,row);targets.push(row);
    }
    return byTeam.get(id);
  }
  function baseline(team){
    const row=enroll(team);
    if(row)before.add(row);
    return row;
  }
  function submit(x){
    if(!x?.after||!x.keys?.length)return;
    const k=x.keys.join(),trials=groups.get(k)||{x,teams:new Map()};
    for(const variant of [x.paired,x.after]){
      const t=variant?.team;
      if(!legal(t)||!x.keys.every(a=>t.some(m=>key(m)===a)))continue;
      if(trials.teams.size&&level<32&&!x.modeled&&!x.keys.some(a=>res.chosen?.keys.includes(a))&&
         x.after.score<=res.now.score&&!x.paid)continue;
      const restored=t.map(m=>ids.get(tag(m))).filter(Boolean);
      const restoredFree=restored.length===6&&restored.every(m=>F.available141(m));
      const control=restoredFree?baseline(restored):null;
      if(!control&&!x.modeled&&!x.busyWhere)continue;
      const candidate=enroll(t);
      trials.teams.set(candidate,control);
    }
    if(trials.teams.size)groups.set(k,trials);
  }
  // Keep the complete trained six as a control even when the quick search
  // ranks them below its shortlist. Only enroll actual, available individuals.
  const ref=res.graduation654;
  const real=us=>us?.map(u=>ids.get(String(u)));
  for(const us of [ref?.team,ref?.other]){
    const team=real(us);
    if(team?.every(m=>m&&F.available141(m)))baseline(team);
  }
  for(const us of res.slate654||[]){
    const team=real(us);
    if(team?.every(m=>m&&F.available141(m)))baseline(team);
  }
  baseline(res.now?.team);baseline(res.matchup?.team);
  const prior=baseline(res.previous?.team);baseline(res.actual?.team);
  for(const x of (res.challengers||[]))baseline(x.team);
  const busyRows678=[];
  for(const x of (res.busy678||[])){
    const row=enroll(x.team);
    if(row)busyRows678.push(row);
  }
  const stepRows679=new Map();
  for(const x of (res.rows||[])){
    if(x?.step679?.trial?.team){
      const row=enroll(x.step679.trial.team);
      if(row)stepRows679.set(x.key,{row,meta:x.step679});
    }
  }
  submit(res.chosen);
  for(const x of [...res.rows,...(res.forecasts||[]),...res.joint,...res.route])submit(x);
  const pick=rows=>{
    let best;
    for(const row of rows)if(row?.floors?.length===level&&(!best||F.compareTeams654(row,best,ref)>0))best=row;
    return rows===before?F.prefer681(best,rows,ref,ids):best;
  };
  // Restored versions of training rosters are also real alternatives. Wait
  // for every control, keeping its original tie order regardless of worker order.
  const brief=(r,gate)=>({team:r.team,score:r.score,reward:r.reward,rewardLow:r.rewardLow,pay:r.pay,
    low:Math.min(...r.floors),high:Math.max(...r.floors),hits:r.floors.filter(f=>f>=gate).length});
  let checked;
  function current(){
    if(checked)return checked;
    for(const row of before)if(row.floors?.length!==level)return null;
    const best=pick(before);
    if(!best)return null;
    const gate=F.nextPay108(best.score).floor;
    const first={...brief(best,gate),title:'不培养 · 本批最佳',
      graduation654:F.comparison654(ref,[...before]),
      floors:best.floors.slice(),receipts:best.receipts?.map(r=>({...r}))};
    return checked={n:level,gate,prior:prior&&brief(prior,gate),rows:[first]};
  }
  function finish(){
    if(targets.some(r=>r.floors?.length!==level))return null;
    const result=current();
    if(!result)return null;
    const {gate,rows:[best]}=result,rows=[best];
    for(const {x,teams} of groups.values()){
      const win=pick(teams.keys()),back=teams.get(win);
      const delta=Object.fromEntries(Object.keys(win.pay).map(k=>[k,win.pay[k]-best.pay[k]]));
      const diffs=win.floors.map((f,i)=>f-best.floors[i]),gain=mean(diffs);
      const se=Math.sqrt(sum(diffs.map(g=>(g-gain)**2))/(level*(level-1)));
      const earned=win.reward>best.reward&&(!back||win.reward>back.reward);
      const pairs=win.floors.map((f,i)=>F.rewardScore([f]).mean-F.rewardScore([best.floors[i]]).mean);
      const money=mean(pairs),noise=Math.sqrt(sum(pairs.map(x=>(x-money)**2))/(level*(level-1)));
      rows.push({...brief(win,gate),keys:x.keys,...(x.cost?{affordable:!!x.cost.ok}:{}),modeled:!!x.modeled,
        gain,delta,improves:earned,stable:earned&&money>2*noise,spread:se,
        ownGain:back?win.score-back.score:null,ownScore:back?.score,ownReward:back?.reward});
    }
    let busyAdvice678=null;
    const busyWin=pick(busyRows678);
    if(busyWin&&(busyWin.reward>best.reward+1e-8||(Math.abs(busyWin.reward-best.reward)<=1e-8&&busyWin.score>best.score+0.05))){
      const pension=[],under=[];
      for(const m of busyWin.team){
        const live=ids.get(tag(m));
        if(!live)continue;
        if(live.w==='pension')pension.push(compact(live));
        else if(/^under\d+$/.test(live.w||'')){
          const backAt=snap?.under?.slots?.[+live.w.slice(5)]?.end||null;
          under.push({...compact(live),backAt});
        }
      }
      if(pension.length||under.length){
        const delta=Object.fromEntries(Object.keys(busyWin.pay).map(k=>[k,busyWin.pay[k]-best.pay[k]]));
        busyAdvice678={...brief(busyWin,gate),floors:busyWin.floors.slice(),delta,gain:busyWin.score-best.score,pension,under};
      }
    }
    const stepVerified679={};
    for(const [k,{row:sRow,meta}] of stepRows679){
      if(sRow.floors?.length!==level)continue;
      const delta=Object.fromEntries(Object.keys(sRow.pay).map(ik=>[ik,sRow.pay[ik]-best.pay[ik]]));
      const loses=Object.values(delta).some(v=>v<-1e-8);
      const improves=!loses&&sRow.reward>best.reward+1e-8;
      stepVerified679[k]={
        lv:meta.trialLv,score:sRow.score,gain:sRow.score-best.score,delta,improves,
        curLv:meta.curLv,maxAffordLv:meta.maxAffordLv,minBreakLv:meta.minBreakLv,
        affordCost:meta.affordCost,breakCost:meta.breakCost,bigHave:meta.bigHave,xlHave:meta.xlHave
      };
    }
    return {...result,rows,...(busyAdvice678?{busyAdvice678}:{}),...(Object.keys(stepVerified679).length?{stepVerified679}:{})};
  }
  // Re-open only a completed plan. Reuse the exact ordered teams and
  // compare each training result with its untrained counterpart too.
  function refine448(heldOnly=false){
    const base=pick(before),start=targets.length;
    if(!base)return [];
    // Freeze the same settled reference for every candidate. A restored
    // control can still win the final comparison, independent of task order.
    for(const g of groups.values()){
      if(g.x.keys.length!==1||g.x.rewash||heldOnly&&g.x.modeled)continue;
      const variants=new Map();
      for(const row of g.teams.keys()){
        const m=row.team.find(a=>key(a)===g.x.keys[0]);
        if(m)variants.set(sig([m]),m);
      }
      for(const m of variants.values())for(const {team,slot:i} of F.swaps450(base.team,m)){
        const real=ids.get(tag(m));
        if(!real&&!g.x.modeled)continue;
        const restored=team.slice();restored[i]=real;
        const control=real&&F.available141(real)?baseline(restored):null;
        if(!control&&!g.x.modeled&&!g.x.busyWhere)continue;
        g.teams.set(enroll(team),control);
      }
    }
    checked=null;
    return targets.slice(start);
  }
  // Choose the training order *after* the full engine has settled the
  // singles. Preserve each tested lead in turn. Re-evaluate the combined
  // lineup and its untrained control, never add separate gains.
  function joint453(){
    const start=targets.length,base=pick(before);
    const singles=[];
    for(const {x,teams} of groups.values()){
      if(x.keys.length!==1||!x.key||x.modeled)continue;
      const win=pick(teams.keys());
      if(!win)continue;
      const delta=Object.fromEntries(Object.keys(win.pay).map(k=>[k,win.pay[k]-base.pay[k]]));
      singles.push({...x,baseline:base,after:{...win,delta}});
    }
    const order=trainingSet453(singles,true);
    const focus453=order.map(p=>p.x.key);
    const pool=Array.from(new Set([...(res.search440?.pool||[]),...base.team.map(tag)])).map(u=>ids.get(String(u))).filter(Boolean);
    for(let count=2;count<=order.length;count++){
      const batch=order.slice(0,count),keys=focus453.slice(0,count);
      const builds=batch.map(p=>p.m);
      const k=keys.join(),g=groups.get(k)||{x:{keys},teams:new Map()};
      for(const anchor of [base,...batch.map(p=>p.x.after)]){
        const team=place405(F,anchor.team,builds,pool);
        if(!team||!builds.every(m=>team.includes(m)))continue;
        const restored=team.map(m=>ids.get(tag(m)));
        if(!restored.every(Boolean))continue;
        const back=baseline(restored);
        if(back)g.teams.set(enroll(team),back);
      }
      if(g.teams.size)groups.set(k,g);
    }
    checked=null;
    return {focus453,extra:targets.slice(start)};
  }
  return {targets,groups,before,current,finish,refine448,joint453};
}
function candyPay(F,fs){
  const pays=fs.map(f=>F.predictRewards(f));
  const keys=['exp-candy-xl','exp-candy-big','rare-candy'];
  return Object.fromEntries(keys.map(k=>[k,mean(pays.map(r=>r[k]||0))]));
}
function candyBrief(r,gate,F){
  if(!r)return null;
  const pay=candyPay(F,r.fs);
  return {gate,team:r.team.map(m=>({...compact(m),taste:m.taste,b:m.b})),score:r.score,mean:r.score,pay,
    reward:r.reward,hits:r.fs.filter(f=>f>=gate).length,n:r.fs.length,low:r.low,high:Math.max(...r.fs),screen:true};
}
function candy(job,D){
  const {PCF:F,PCC:C}=G,{snap,day,arg:type,left}=job;
  if(!F.TYPES.includes(type)||!day)throw Error('missing-day');
  const entries=D.shortlist403.candy[type],egIdx=endgameIndex565(D),tastes565=D.endgame565?.tastes||null;
  const worldPool=collect(entries,D.whole403,F.supports140,job.includeFuture,tastes565,false,snap);
  const weights=new Map(entries.map(([id,k,s])=>[id,s]));
  const rank=m=>(weights.get(m.i)||0)*(m.s?1:.79);
  worldPool.sort((a,b)=>rank(b)-rank(a));
  const held=new Set((job.held||[]).map(String));
  const own=owned(snap,m=>F.available141(m)&&!held.has(tag(m))&&F.supports140(m));
  const sh=C.shinyCtx(snap),shb=m=>sh.bonus(m)||0,maxDex=F.maxDexFromSnap(snap);
  const a=candyArena({F,type,day,shb,maxDex});
  const current=ids=>(ids||[]).map(u=>own.byId.get(String(u))).filter(Boolean);
  const graduation654=F.graduation654(snap.mons,D.endgame565,type,job.held);
  const prior=current(snap.eventTeams?.candy),last=current(job.team);
  // A new combination on this exact screen changes only the selected trial.
  // Resolve saved IDs against today's eligible monsters, never against a model.
  const priorSearch=job.picks?.length&&!job.deep&&job.search440;
  let pool,start,base;
  if(left&&Array.isArray(priorSearch?.pool)&&priorSearch.pool.length&&Array.isArray(priorSearch.team)&&priorSearch.team.length===6){
    pool=current(priorSearch.pool);
    const team=current(priorSearch.team);
    if(pool.length===priorSearch.pool.length&&team.length===6)base=a.evaluate(team);
  }
  const reused=!!base;
  // A verified same-screen combination needs only its selected builds.
  // The original catalog and its ranking stay on the existing card.
  const wr=candyArena({F,type,day,shb:()=>.2,maxDex:721});
  const win=reused?null:wr.search(worldPool,null,[],true);
  if(!reused&&!win)throw Error('no-catalog-team');
  const reference=win?win.team.slice().sort((a,b)=>rank(b)-rank(a)):[];
  const board=reference.map(m=>describe(m,own,D.whole403,snap));
  const extras=worldPool.filter(m=>reused?job.picks.includes(key(m)):!reference.includes(m)).map(m=>describe(m,own,D.whole403,snap));
  const knownKeys=new Set([...board.map(x=>x.key),...extras.map(x=>x.key)]);
  const wantKeys=new Set(job.picks||[]);
  const minCandyWeight=entries.length?Math.min(...entries.map(e=>e[2]))*0.85:0;
  const buildOpen557=(id,s,forced=false)=>{
    const stats=D.bloc.sp[id]?.[0];
    if(!stats||!F.supports140({i:id}))return null;
    let best=null,bestScore=-1;
    for(const k of ['atk','spa','spe']){
      const down=k==='spe'?(stats[1]>=stats[3]?'spa':'atk'):(k==='atk'?'spa':'atk');
      const m=target({i:id,s,u:'ref:'+id+':'+s,w:'box'},k,down,snap);
      const sc=F.trainingScore(m,type,shb,maxDex,89);
      if(sc>bestScore){bestScore=sc;best=m}
    }
    const w=Math.round(bestScore*10000);
    if(!best||!forced&&w<minCandyWeight)return null;
    weights.set(id,Math.max(weights.get(id)||0,w));
    return best;
  };
  const extraOpen=[];
  if(!reused){
    for(const [k,info] of own.byKey){
      if(knownKeys.has(k)||!open408(info.m,D.whole403,false,snap))continue;
      if(!wantKeys.has(k)&&(!info.can||!(info.m.i>1000||job.deep)))continue;
      const m=buildOpen557(+info.m.i,+!!info.m.s,wantKeys.has(k));
      if(m){extraOpen.push(m);knownKeys.add(k)}
    }
  }
  for(const k of wantKeys){
    if(knownKeys.has(k))continue;
    const [iStr,sStr]=String(k).split(':'),m=buildOpen557(+iStr,+sStr,true);
    if(!m||!job.includeFuture&&!open408(m,D.whole403,false,snap))continue;
    if(!open408(m,D.whole403,false,snap))m.future=true;
    extraOpen.push(m);knownKeys.add(k);
  }
  if(extraOpen.length){
    extraOpen.sort((a,b)=>rank(b)-rank(a));
    for(const m of extraOpen){worldPool.push(m);extras.push(describe(m,own,D.whole403,snap))}
  }
  const allRows=board.concat(extras),byKey=new Map(allRows.map(x=>[x.key,x]));
  const shown=allRows.slice(0,10).map(x=>brief(x,egIdx));
  if(!left||!own.available.length)return {kind:'candy',left,reference:candyBrief(win,Math.max(5,Math.ceil(win.score/5)*5),F),sources:shown,rows:[],joint:[],route:[],unavailable:!own.available.length};
  let specialists678=[];
  if(!reused){
    const cheap=own.available.filter(m=>m.l>=70&&m.r>=2||weights.has(m.i)||prior.includes(m)||last.includes(m));
    const candidates=cheap.length>=12?cheap:own.available;
    const score=m=>F.trainingScore(m,type,shb,maxDex,Math.min(89,Math.max(56,+snap.candy?.last?.floor||85)));
    const ranked=candidates.map(m=>[m,score(m)]).sort((a,b)=>b[1]-a[1]).map(([m])=>m);
    specialists678=F.specialists678(candidates,type,shb,maxDex,day,new Set(ranked.slice(0,6).map(m=>m.u)),6);
    pool=uniq([...ranked.slice(0,14),...specialists678,...ranked.slice(14,32),...prior,...last]);
    start=sortResult([a.evaluate(prior),a.evaluate(last),a.evaluate(legalAdd([],pool,F.legal,6))].filter(Boolean))[0];
    base=a.search(pool,start,[],true);
  }
  if(!base)throw Error('no-current-team');
  const control=r=>{
    if(!r)return null;
    const current=r.team.map(m=>own.byId.get(tag(m)));return current.every(Boolean)?a.evaluate(current):null;
  };
  const byRank=reused?[]:worldPool.map(m=>byKey.get(key(m)));
  const training=reused?[]:list408(board,byRank,byKey,job);
  function test(xs){
    const required=xs.map(x=>x.full);
    if(!xs.length||!F.legal(required))return {reason:'conflict'};
    const val=a.search(pool,base,required);
    if(!val)return {reason:'unused'};
    return {val,back:control(val),missing:xs.some(x=>!x.can&&!x.busyWhere)};
  }
  const trial=new Map();
  if(!reused)for(const x of byRank.filter(x=>x.can&&!x.ready&&!x.ref.future).slice(0,16)){
    const result=test([x]);trial.set(x.key,result);
    if(better(result.back,base))base=result.back;
  }
  const gate=(Math.floor(base.score/5)+1)*5;
  const briefPay=r=>candyBrief(r,gate,F);
  const counter=gateTeam404(F,pool,day,type,gate,shb,maxDex);
  const matchup=counter?briefPay(a.evaluate(counter)):null;
  const recipe=buildCost406(snap,C,D);
  function report(xs,r){
    const info={keys:xs.map(x=>x.key),input:recipe(xs),gemUsers:gemUsers406(xs),reason:r.reason};
    if(!r.val)return info;
    const cmp=better(r.back,base)?r.back:base,after=briefPay(r.val),baseline=briefPay(cmp);
    after.gain=r.val.score-cmp.score;
    after.delta=Object.fromEntries(Object.keys(after.pay).map(k=>[k,after.pay[k]-baseline.pay[k]]));
    const paired=place405(F,counter,xs.map(x=>x.full),pool,a.evaluate);
    return {...info,after,baseline,paired:paired&&briefPay(a.evaluate(paired)),modeled:r.missing,
      improves:!r.missing&&better(r.val,cmp),paid:!r.missing&&r.val.reward>cmp.reward};
  }
  const selected=picked408(job,byKey);
  const chosen=selected.length?report(selected,test(selected)):null;
  if(reused)return {kind:'candy',choice440:true,chosen,sources:[],rows:[],simulations:a.count+wr.count};
  const rows=training.filter(x=>!x.ready).map(x=>({...brief(x,egIdx),...report([x],trial.get(x.key)||test([x]))}))
    .sort((a,b)=>+!!b.paid-+!!a.paid||+b.can-+a.can||+!!b.improves-+!!a.improves||(b.core565?.total||0)-(a.core565?.total||0)||(b.after?.gain??-1e4)-(a.after?.gain??-1e4));
  // PLAN679: Stepwise bag-budget & minimum-breakpoint level solver for owned R5 under-Lv100 candidates.
  const rules679=C.candyRules(snap);
  if(rules679?.cap===100&&rules679.amount?.big>0&&rules679.amount?.xl>0){
    const bigXp=rules679.amount.big,xlXp=rules679.amount.xl;
    const bigHave=Math.max(0,+(snap.items?.['exp-candy-big']||0));
    const xlHave=Math.max(0,+(snap.items?.['exp-candy-xl']||0));
    const availXp=bigHave*bigXp+xlHave*xlXp;
    let enrolledSteps=0;
    for(const row of rows){
      if(enrolledSteps>=4)break;
      const m=row.now;
      if(!m||m.r<5||m.l>=100||row.rewash)continue;
      const costAt=lv=>{
        if(lv<=m.l)return {xp:0,big:0,xl:0,ok:true};
        const xp=C.candyXpTo(m,lv,rules679);
        const ok=xp<=availXp;
        let big=Math.min(bigHave,Math.floor(xp/bigXp));
        let rem=Math.max(0,xp-big*bigXp);
        let xl=rem>0?Math.ceil(rem/xlXp):0;
        if(ok&&xl>xlHave&&big<bigHave){big++;xl=0}
        if(!ok){big=Math.floor(xp/bigXp);xl=Math.ceil((xp-big*bigXp)/xlXp)}
        return {xp,big,xl,ok};
      };
      let lo=m.l,hi=100;
      while(lo<hi){
        const mid=(lo+hi+1)>>1;
        if(costAt(mid).ok)lo=mid;else hi=mid-1;
      }
      const maxAffordLv=lo;
      const curTaste=+(m.taste?.up?.[row.plus]||0);
      const rbNeed=+(row.input?.['mystery-candy']||0),rbHave=Math.max(0,+(snap.items?.['mystery-candy']||0));
      const blockHave=Math.max(0,+(snap.items?.[item[row.plus]]||0));
      const canTaste=curTaste>=TASTE_FULL||((m.taste?.h===row.minus||rbHave>=rbNeed)&&blockHave>0);
      const affordTasteVal=curTaste>=TASTE_FULL?25:canTaste?Math.min(25,curTaste+blockHave):curTaste;
      const partialMon=lv=>({
        ...m,w:'box',l:lv,r:5,
        taste:affordTasteVal>curTaste?{h:row.minus,up:{[row.plus]:affordTasteVal},sw:{},n:Math.round(affordTasteVal)}:m.taste,
        plus:row.plus,minus:row.minus
      });
      const milestones=[...new Set([70,75,80,84,88,90,92,95,98,maxAffordLv,100].filter(lv=>lv>m.l&&lv<=100))].sort((x,y)=>x-y);
      let minBreakLv=null,breakVal=null,affordVal=null;
      for(const lv of milestones){
        const pm=partialMon(lv);
        const val=a.search(pool,base,[pm]);
        if(lv===maxAffordLv)affordVal=val;
        if(!minBreakLv&&val&&better(val,base)){minBreakLv=lv;breakVal=val}
      }
      let trialVal=null,trialLv=null;
      if(minBreakLv&&minBreakLv<100&&minBreakLv<=maxAffordLv){
        trialLv=minBreakLv;trialVal=breakVal;
      }else if(maxAffordLv>m.l&&maxAffordLv<100&&affordVal){
        trialLv=maxAffordLv;trialVal=affordVal;
      }
      row.step679={
        curLv:m.l,maxAffordLv,minBreakLv,
        affordCost:costAt(maxAffordLv),
        breakCost:minBreakLv?costAt(minBreakLv):null,
        bigHave,xlHave,
        trial:trialVal?briefPay(trialVal):null,
        trialLv
      };
      if(row.step679.trial)enrolledSteps++;
    }
  }
  // A training run can finish before the player opens the picker. Include the
  // same ordered challengers here, even when none of them made the top four
  // in this search. An existing same-input picker batch needs no new search.
  const wb679=F.wallbreakers679(own.available,base.team,day,type,shb,maxDex,base.fs,4);
  const wall679=wb679?{foes:wb679.wallFoes.slice(0,3).map(x=>x.id),range:wb679.floorsRange,breakers:wb679.breakers.map(tag)}:null;
  let slate654=job.slate654;
  if(!slate654&&graduation654){
    const quick=F.best(own.available,type,shb,{maxDex,today:day,last:snap.candy?.last,owner:snap.seed&&[snap.seed.id,snap.seed.since]});
    const table=(D['candy-best']||D.candyBest)?.[maxDex]?.[type]?.obtainable;
    if(quick?.team?.length===6)slate654=F.shortlist314(snap,{type,maxDex,team:quick.team,top314:quick.top.map(x=>x.u),specialists678:quick.specialists678,wall679:quick.wall679||wall679},table,day,graduation654,job.held);
  }
  if(slate654)slate654=slate654.filter(us=>Array.isArray(us)&&us.length===6&&us.every(u=>own.byId.has(String(u))));
  // Keep alternative existing teams for a paired full-game replay, including
  // dual-type specialists, wallbreakers, and an all-shiny challenger when base includes a normal mon.
  const fastChallengers=(job.challengers557||[]).map(ids=>current(ids)).filter(t=>t.length===6&&F.legal(t)).map(t=>a.evaluate(t));
  const alternatives=[start,a.evaluate(prior),a.evaluate(last),...fastChallengers];
  for(const m of uniq([...(wb679?.breakers||[]),...specialists678,...pool.slice(0,14)])){
    if(base.team.includes(m))continue;
    const t=a.search(pool,base,[m]);if(t)alternatives.push(t);
  }
  const seen=new Set([base.team.map(tag).join()]);
  const challengers=sortResult(alternatives.filter(x=>x?.team.length===base.team.length)).filter(r=>{
    const k=r.team.map(tag).join();if(seen.has(k))return false;seen.add(k);return true;
  }).slice(0,8).map(briefPay);
  // The training search has its own leaders. Include same-slot upgrades
  // from the actual available box, never from hypothetical trained builds.
  if(slate654){
    const included=new Set(slate654.map(t=>JSON.stringify(t.map(String))));
    const controls=[base.team,prior,last,matchup?.team,...challengers.map(r=>r.team)]
      .filter(t=>t?.length===6&&F.legal(t)&&!included.has(JSON.stringify(t.map(tag))));
    if(controls.length)F.formChecks681(controls,own.available,t=>{
      const id=JSON.stringify(t.map(tag));
      if(!included.has(id)&&F.legal(t)){included.add(id);slate654.push(t.map(m=>m.u))}
    });
  }
  // Check if any strong mons currently in pension or underground would improve today's run.
  const busy678=[];
  const busyPool=(snap.mons||[]).filter(m=>F.own453(m)&&!held.has(tag(m))&&F.supports140(m)&&busyWhere678(m)&&(m.l>=70||m.r>=2));
  if(busyPool.length){
    const scoreBusy=m=>F.trainingScore(m,type,shb,maxDex,90);
    const topBusy=busyPool.map(m=>[m,scoreBusy(m)]).sort((a,b)=>b[1]-a[1]).slice(0,6).map(([m])=>m);
    const withBusy=uniq([...topBusy,...pool]);
    const bSeen=new Set();
    const bTrials=[a.search(withBusy,base,[],false),...topBusy.slice(0,3).map(bm=>a.search(withBusy,base,[bm],false))];
    for(const br of sortResult(bTrials.filter(Boolean))){
      if(!br.team.some(m=>busyWhere678(m)))continue;
      const bk=br.team.map(tag).join();
      if(bSeen.has(bk))continue;
      bSeen.add(bk);
      busy678.push(briefPay(br));
      if(busy678.length>=3)break;
    }
  }
  return {kind:'candy',left,gate,graduation654,slate654,busy678,...(wall679?{wall679}:{}),now:briefPay(base),previous:briefPay(a.evaluate(prior)),reference:candyBrief(win,Math.max(5,Math.ceil(win.score/5)*5),F),sources:shown,
    search440:job.deep?null:{pool:pool.map(tag),team:base.team.map(tag),prior:last.map(tag)},
    rows:rows.filter(x=>x.after),alternates:[],forecasts:[],joint:[],route:[],chosen,actual:briefPay(a.evaluate(last)),matchup,examined:training.length,simulations:a.count+wr.count,challengers};
}
// On demand only. Keep earlier investments on the field, and resolve each
// real UID again before making hypothetical upgrades. No inventory is spent.
function roadSearch441(job,D){
  const {snap,day,arg,taste,used,left,road441:q}=job,candy=job.kind==='candy';
  const {PCF:F,PCB:B,PCC:C}=G,engine=candy?F:B,capacity=candy?6:10;
  const held=new Set((job.held||[]).map(String)),ctx=C.shinyCtx(snap),shb=m=>ctx.bonus(m)||0;
  const available=candy?snap.mons.filter(m=>F.available141(m)&&!held.has(tag(m))):B.pool(snap.mons);
  const live=new Map(available.map(m=>[tag(m),m])),current=u=>live.get(String(u));
  const refs=collect(D.shortlist403[job.kind][arg],D.whole403,candy?F.supports140:m=>!!D.bloc.sp[m.i]&&!!D.moves.learn[m.i],false,D.endgame565?.tastes||null,false,snap);
  const builds=new Map(refs.map(m=>[key(m),m]));
  function resolve(x){
    const m=current(x.u);
    if(!m||m.pickType735||key(m)!==x.key)return null;
    const b=builds.get(x.key)||(open408(m,D.whole403,false,snap)&&(candy?F.supports140(m):!!D.bloc.sp[m.i]&&!!D.moves.learn[m.i])&&x.plus?target({i:m.i,s:+!!m.s,u:'ref:'+m.i+':'+Number(!!m.s),w:'box'},x.plus,x.minus,snap):null);
    if(!b||qualified(m,b.plus)||x.plus!==b.plus||x.minus!==b.minus)return null;
    return target(m,b.plus,b.minus,snap);
  }
  const done=q.done.map(resolve),initial=q.team.map(current);
  if(!left||initial.length!==capacity||initial.some(x=>!x)||!engine.legal(initial)||
    done.some(m=>!m||!initial.includes(current(m.u))))throw Error('stale training team');
  const kept=new Map(done.map(m=>[tag(m),m])),keep=m=>kept.get(tag(m))||m;
  const active=initial.map(keep),pool=uniq([...active,...q.pool.map(current).filter(Boolean).map(keep)]);
  const a=candy?candyArena({F,type:arg,day,shb,maxDex:F.maxDexFromSnap(snap)}):
    blocArena({B,day:{day,boss:+arg,taste},shb,used,left});
  const start=a.evaluate(active);
  if(!start)throw Error('invalid training lineup');
  const pending=q.queue.map(resolve).filter(m=>m&&!kept.has(tag(m))&&engine.legal([...done,m])).slice(0,4);
  const pairs=[],singles=[];
  function screen(xs,out){
    const locked=[...done,...xs];
    if(!engine.legal(locked))return;
    const r=a.search(pool,start,locked,candy?false:{width:6,rounds:1});
    if(r?.team.length===capacity&&locked.every(m=>r.team.includes(m)))out.push({...r,xs});
  }
  for(let i=0;i<pending.length;i++){
    for(let j=i+1;j<pending.length;j++)screen([pending[i],pending[j]],pairs);
    if(i<2||!pairs.length)screen([pending[i]],singles);
  }
  // The cheap model only chooses lineups to replay. Try each ordered team
  // unchanged, with just one new member restored, and with no upgrades.
  const targets=[],indices=new Map(),tests=[];
  function enroll(team){
    const r=a.evaluate(team);
    if(!r)throw Error('invalid training control');
    if(!indices.has(r)){
      const pack={...(candy?{}:blocBrief(r,0)),team:team.map(m=>({...compact(m),taste:m.taste,b:m.b}))};
      if(!candy)pack.next441=B.steps(taste)[pack.low+1]||null;
      indices.set(r,targets.length);targets.push(pack);
    }
    return indices.get(r);
  }
  for(const {team,xs} of [...sortResult(pairs).slice(0,candy?2:6),...sortResult(singles).slice(0,2)]){
    const original=enroll(team.map(m=>current(m.u)));
    const prior=enroll(team.map(m=>keep(current(m.u))));
    const without=xs.map(x=>enroll(team.map(m=>m===x?current(m.u):m)));
    tests.push({keys:xs.map(key),after:enroll(team),original,prior,without});
    if(xs.length===2)for(let i=0;i<2;i++)tests.push({keys:[key(xs[i])],after:without[1-i],original,prior,without:[prior]});
  }
  return {targets,tests,simulations:a.count};
}
const train441=fn=>(job,D)=>job.road441?roadSearch441(job,D):annotate(fn(job,D),D,job);
G.PCGraduate={compareMoves433,open408,candy:train441(candy),candyArena,candyPay,bloc:train441(bloc),blocArena,brief,buildCost406,freeOrder406,collect,owned,describe,qualified,otherTaste564,endgameIndex565,target,key,compact,trainablePairs,gateTeam404,place405,compare405};
})(globalThis);
