/* Graduation targets are independent of the save. Never add expected single gains. */
(function(G){
'use strict';
const key=m=>m.i+':'+Number(!!m.s), tag=m=>String(m.u), sum=a=>a.reduce((s,x)=>s+x,0),
  mean=a=>sum(a)/Math.max(1,a.length),uniq=a=>[...new Set(a)],
  item={atk:'taste-spicy',spa:'taste-dry',spe:'taste-sweet',def:'taste-sour',spd:'taste-bitter'};
const compact=m=>({i:m.i,s:+!!m.s,u:m.u,l:m.l,r:m.r,w:m.w});
const qualified=(m,k)=>m?.l>=100&&m?.r>=5&&m?.taste?.up?.[k]>=25;
function target(m,k,h){
  const down=h||(k==='atk'?'spa':'atk');
  return {...m,l:100,r:5,taste:{h:down,up:{[k]:25},sw:{},n:25},plus:k,minus:down};
}
const metric=m=>m.l+101*(m.r||0);
function collect(entries,whole,valid=()=>true){
  const out=[],seen=new Set();
  for(const [i,k,p,h] of entries){
    const src=whole.mons[i];if(!src||src.unconfirmed)continue;
    for(const s of src.noShiny?[0]:[1,0]){
      const m=target({i:+i,s,u:'ref:'+i+':'+s,w:'box'},k,h);
      if(!valid(m)||seen.has(key(m)))continue;
      seen.add(key(m));out.push(m);
    }
  }
  return out;
}
function owned(snap,allowed){
  const byKey=new Map(),available=[],byId=new Map();
  for(const m of snap.mons||[]){
    if(!m||m.u==null)continue;
    const can=allowed(m),k=key(m),v=(can?1e5:0)+metric(m)+Math.max(0,...Object.values(m.taste?.up||{}))/30;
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
      const route=C.tasteRoute(m,snap.seed,D.live?.key,plus,minus)?.first;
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
function describe(ref,own,whole){
  const x=own.byKey.get(key(ref)),now=x?.m;
  const full=now?target(now,ref.plus,ref.minus):ref;
  return {key:key(ref),ref,now,full,can:!!x?.can,ready:qualified(now,ref.plus),where:whole.mons[ref.i]?.where||''};
}
function brief(x){return {key:x.key,i:x.ref.i,s:x.ref.s,now:x.now&&compact(x.now),can:x.can,ready:x.ready,where:x.where,plus:x.full.plus,minus:x.full.minus,level:+x.now?.taste?.up?.[x.full.plus]||0,h:x.now?.taste?.h}}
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
function permutations(team,visit){
  for(let i=0;i<team.length;i++)for(let j=i+1;j<team.length;j++){
    const v=team.slice();[v[i],v[j]]=[v[j],v[i]];visit(v)
  }
}
function blocArena({B,day,shb,used=0,left=1,world=false,samples=8}){
  const memo=new Map(),templates=new Map(),ids=new Map();
  const steps=B.steps(day.taste),cap=steps.length-1;
  const prepare=team=>{
    const fresh=team.filter(m=>!templates.has(m));
    if(fresh.length)for(const [m,t] of B.templates403(day.boss,fresh,shb)){templates.set(m,t);ids.set(m,ids.size)}
  };
  function evaluate(team,n=world?samples:left){
    if(!team?.length||!B.legal(team)||n<1)return null;
    prepare(team);if(team.some(m=>!templates.has(m)))return null;
    const id=n+'|'+team.map(m=>ids.get(m)).join(',');
    if(memo.has(id))return memo.get(id);
    const values=[];
    for(let j=0;j<n;j++){
      const r=B.plan(team,{...day,attempt:j+used+1},shb,world?Math.imul(j+113,29461771)>>>0:undefined,templates);
      if(!r)return null;
      values.push({step:r.step,progress:Math.min(cap,r.step+1-r.pct),got:r.got,rb:r.rb,dmg:r.dmg});
    }
    const got=mean(values.map(r=>r.got)),rb=mean(values.map(r=>r.rb));
    const out={team,values,got,rb,reward:got+rb,score:mean(values.map(r=>r.progress)),mean:mean(values.map(r=>r.step)),cap};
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
    for(let pass=0;pass<(options.rounds??1);pass++){
      const first=best;
      for(let i=0;i<best.team.length;i++){
        if(required.has(tag(best.team[i])))continue;
        for(const m of other.slice(0,options.width??16)){
          if(best.team.includes(m))continue;
          const t=best.team.slice();t[i]=m;visit(t);
        }
      }
      permutations(best.team,visit);
      if(first===best)break;
    }
    return best;
  }
  return {evaluate,search,get count(){return memo.size}};
}
// A near miss in one of the two runs can change the *entire* training advice.
// Spend a bounded search here before asking for an upgrade, and stop at the
// first lineup that clears the missing payout on both attempts. No save IDs
// or species are baked into the order generator.
function freeOrder406(base,pool,evaluate,limit=3072){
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
function bloc(job,D){
  const {snap,boss,taste,day,left=1,used=0}=job,{PCB:B,PCC:C}=G;
  const entries=D.shortlist403.bloc[boss],byDamage=new Map(entries.map(([i,k,s])=>[i,s]));
  const all=collect(entries,D.whole403);
  const spec={day,boss,taste};
  if(!all.length||!day||!taste)throw Error('missing-day');
  const rank=m=>(byDamage.get(m.i)||0)*(m.s?1.2:1),sort=(a,b)=>rank(b)-rank(a);
  const refPool=all.slice().sort(sort);
  const world=blocArena({B,day:spec,shb:()=>.2,world:true,samples:job.deep?16:6});
  const ref=world.search(refPool,null,[],{width:26,rounds:2});
  if(!ref)throw Error('no-catalog-team');
  const win=world.evaluate(ref.team,job.deep?192:64);
  const own=owned(snap,m=>!m.link89&&(!m.w||m.w==='box'||m.w==='team'||m.w==='candy')&&!!D.bloc.sp[m.i]);
  const ctx=C.shinyCtx(snap),shb=m=>ctx.bonus(m)||0;
  const board=ref.team.slice().sort(sort).map(m=>describe(m,own,D.whole403));
  const usedKeys=new Set(board.map(x=>x.key));
  const extras=refPool.filter(m=>!usedKeys.has(key(m))).map(m=>describe(m,own,D.whole403));
  const allRows=[...board,...extras],rowMap=new Map(allRows.map(x=>[x.key,x]));
  const todayPool=B.best(boss,taste,own.available,shb,{rankOnly:true})||[];
  const prior=(snap.eventTeams?.bloc||[]).map(u=>own.byId.get(String(u))).filter(Boolean);
  const a=blocArena({B,day:spec,shb,used,left:Math.max(1,left)});
  const primary=uniq([...todayPool.slice(0,36),...prior]);
  const best0=left?B.best(boss,taste,primary,shb,{today:day,attempt:used+1,cand:14}):null;
  const start=sortResult([a.evaluate(prior),a.evaluate(best0?.team)].filter(Boolean))[0];
  let base=a.search(primary,start,[],{rounds:3,width:30});
  const sources=board.map(brief);
  if(!base||!left)return {kind:'bloc',left,reference:blocBrief(win,Math.min(win.cap,Math.ceil(win.mean))),sources,rows:[],joint:[],route:[],unavailable:!base};
  
  const limit=job.deep?20:10;
  const training=trainablePairs(board,extras,rowMap,job.picks,limit);
  const options={width:job.deep?20:12,rounds:1};
  function test(selected,source=base){
    if(!selected.length)return {reason:'empty'};
    const required=selected.map(x=>x.full);
    if(!B.legal(required))return {reason:'conflict'};
    const missing=selected.some(x=>!x.can);
    let val;
    if(missing){
      const current=source.team.filter(m=>!required.some(y=>tag(y)===tag(m)));
      const team=legalAdd(required,current.concat(primary),B.legal,10);
      if(!team||team.length<source.team.length)return {reason:'conflict'};
      const arena=blocArena({B,day:spec,shb,world:true,samples:32});
      val=arena.evaluate(team);
    }else val=a.search(primary,source,required,options);
    if(!val||!required.every(x=>val.team.includes(x)))return {reason:'unused'};
    return {val,missing};
  }
  const trials=new Map();
  for(const x of training){
    if(x.ready||!x.can)continue;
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
    const back=!r.missing&&a.evaluate(val.team.map(m=>list.find(x=>x.full===m)?.now||m));
    const cmp=better(back,base)?back:base;
    const after=diffBloc(val,cmp,gate);
    return {...out,after,baseline:blocBrief(cmp,gate),modeled:!!r.missing,
      improves:!r.missing&&better(val,cmp),paid:!r.missing&&(after.reward>0||after.rainbow>0)};
  }
  base=freeOrder406(base,todayPool.slice(0,16),a.evaluate);
  const gate=Math.min(...base.values.map(v=>v.step))+1;
  const rows=training.filter(x=>!x.ready).map(x=>{
    const r=trials.get(x.key)||test([x]);return {...brief(x),...report([x],r)};
  }).sort((a,b)=>+!!b.paid-+!!a.paid||+!!b.improves-+!!a.improves||+!!a.modeled-+!!b.modeled||(b.after?.reward??-100)-(a.after?.reward??-100)||(b.after?.gain??-100)-(a.after?.gain??-100));
  const order=rows.filter(r=>r.can&&r.after&&r.improves).map(r=>rowMap.get(r.key));
  for(const x of board)if(!x.ready&&!order.includes(x)&&x.can)order.push(x);
  const top=[];
  for(const x of order)if(top.length<4&&B.legal([...top,x].map(q=>q.full)))top.push(x);
  const joint=top.map((x,i)=>{
    const list=top.slice(0,i+1);
    if(!i){const tested=rows.find(row=>row.key===x.key);if(tested)return tested}
    return report(list,test(list));
  });
  const positions=new Map(rows.map((r,i)=>[r.key,i]));
  const sequence=board.filter(x=>!x.ready).sort((a,b)=>+b.can-+a.can||positions.get(a.key)-positions.get(b.key));
  const route=[];
  for(let n=0;n<sequence.length;n+=2){
    const list=sequence.slice(0,n+2),step=report(list,test(list));
    route.push({...step,add:sequence.slice(n,n+2).map(x=>x.key)});
  }
  const selected=(job.picks||[]).map(k=>rowMap.get(k)).filter(Boolean);
  const chosen=selected.length?report(selected,test(selected)):null;
  const playable=rows.filter(r=>r.improves&&r.can).slice(0,10);
  const listKeys=new Set(playable.map(x=>x.key));
  for(const x of rows)if(!listKeys.has(x.key)&&playable.length<10&&x.can){playable.push(x);listKeys.add(x.key)}
  return {kind:'bloc',left,used,gate,now:blocBrief(base,gate),previous:blocBrief(a.evaluate(prior),gate),
    reference:blocBrief(win,Math.min(win.cap,Math.ceil(win.mean))),sources,rows:playable,alternates:rows.filter(r=>r.can&&!listKeys.has(r.key)),joint,route,chosen,
    examined:training.length,simulations:a.count+world.count};
}

// The cheap model screens candidate rosters. Only the separate full replay supplies probabilities.
function candyArena({F,type,day,shb,maxDex}){
  const waves=[],safe=new WeakMap(),memo=new Map(),units=new Map(),ids=new Map(),cases=12;
  function unit(m){
    if(!units.has(m)){
      const a=F._ally(m,shb);a.table176=[];units.set(m,a);ids.set(m,ids.size);
    }
    return units.get(m);
  }
  function evaluate(team){
    if(!team?.length||!F.legal(team))return null;
    const us=team.map(unit),id=team.map(m=>ids.get(m)).join();
    if(memo.has(id))return memo.get(id);
    const safeStart=Math.min(...us.map(u=>F.safeStart311(u,safe,waves,day,type,maxDex)));
    const fs=Array.from({length:cases},(_,i)=>F.run(us,day,type,{waves,safeStart,maxDex,shift:i/cases,sticky:i%2===0}));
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
      const control=baseline(restored);
      if(!control&&!x.modeled)continue;
      const candidate=enroll(t);
      trials.teams.set(candidate,control);
    }
    if(trials.teams.size)groups.set(k,trials);
  }
  baseline(res.now?.team);baseline(res.matchup?.team);
  const prior=baseline(res.previous?.team);baseline(res.actual?.team);
  for(const x of (res.challengers||[]).slice(0,2))baseline(x.team);
  submit(res.chosen);
  for(const x of [...res.rows,...(res.forecasts||[]),...res.joint,...res.route])submit(x);
  const pick=rows=>sortResult([...rows].filter(r=>r?.floors?.length===level))[0];
  function finish(){
    if(targets.some(r=>r.floors?.length!==level))return null;
    const best=pick(before);
    if(!best)return null;
    const gate=F.nextPay108(best.score).floor;
    const brief=r=>({team:r.team,score:r.score,reward:r.reward,pay:r.pay,
      low:Math.min(...r.floors),high:Math.max(...r.floors),hits:r.floors.filter(f=>f>=gate).length});
    const rows=[{...brief(best),title:'不培养 · 本批最佳'}];
    for(const {x,teams} of groups.values()){
      const win=pick(teams.keys()),back=teams.get(win);
      const delta=Object.fromEntries(Object.keys(win.pay).map(k=>[k,win.pay[k]-best.pay[k]]));
      const diffs=win.floors.map((f,i)=>f-best.floors[i]),gain=mean(diffs);
      const se=Math.sqrt(sum(diffs.map(g=>(g-gain)**2))/(level*(level-1)));
      const earned=win.reward>best.reward&&(!back||win.reward>back.reward);
      const pairs=win.floors.map((f,i)=>F.rewardScore([f]).mean-F.rewardScore([best.floors[i]]).mean);
      const money=mean(pairs),noise=Math.sqrt(sum(pairs.map(x=>(x-money)**2))/(level*(level-1)));
      rows.push({...brief(win),keys:x.keys,...(x.cost?{affordable:!!x.cost.ok}:{}),modeled:!!x.modeled,
        gain,delta,improves:earned,stable:earned&&money>2*noise,spread:se,
        ownGain:back?win.score-back.score:null,ownScore:back?.score,ownReward:back?.reward});
    }
    return {n:level,gate,prior:prior&&brief(prior),rows};
  }
  return {targets,groups,before,finish};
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
  const entries=D.shortlist403.candy[type],worldPool=collect(entries,D.whole403,F.supports140);
  const weights=new Map(entries.map(([id,k,s])=>[id,s]));
  const rank=m=>(weights.get(m.i)||0)*(m.s?1:.79);
  worldPool.sort((a,b)=>rank(b)-rank(a));
  const wr=candyArena({F,type,day,shb:()=>.2,maxDex:721});
  const win=wr.search(worldPool,null,[],true);
  if(!win)throw Error('no-catalog-team');
  const held=new Set((job.held||[]).map(String));
  const own=owned(snap,m=>F.available141(m)&&!held.has(tag(m))&&F.supports140(m));
  const reference=win.team.slice().sort((a,b)=>rank(b)-rank(a));
  const board=reference.map(m=>describe(m,own,D.whole403));
  const extras=worldPool.filter(m=>!reference.includes(m)).map(m=>describe(m,own,D.whole403));
  const allRows=board.concat(extras),byKey=new Map(allRows.map(x=>[x.key,x]));
  const shown=allRows.slice(0,10).map(brief);
  if(!left||!own.available.length)return {kind:'candy',left,reference:candyBrief(win,Math.max(5,Math.ceil(win.score/5)*5),F),sources:shown,rows:[],joint:[],route:[],unavailable:!own.available.length};
  const sh=C.shinyCtx(snap),shb=m=>sh.bonus(m)||0,maxDex=F.maxDexFromSnap(snap);
  const a=candyArena({F,type,day,shb,maxDex});
  const current=ids=>(ids||[]).map(u=>own.byId.get(String(u))).filter(Boolean);
  const prior=current(snap.eventTeams?.candy),last=current(job.team);
  const cheap=own.available.filter(m=>m.l>=70&&m.r>=2||weights.has(m.i)||prior.includes(m)||last.includes(m));
  const candidates=cheap.length>=12?cheap:own.available;
  const score=m=>F.trainingScore(m,type,shb,maxDex,Math.min(89,Math.max(56,+snap.candy?.last?.floor||85)));
  const ranked=candidates.map(m=>[m,score(m)]).sort((a,b)=>b[1]-a[1]).map(([m])=>m);
  const pool=uniq([...ranked.slice(0,32),...prior,...last]);
  const start=sortResult([a.evaluate(prior),a.evaluate(last),a.evaluate(legalAdd([],pool,F.legal,6))].filter(Boolean))[0];
  let base=a.search(pool,start,[],true);
  if(!base)throw Error('no-current-team');
  const control=r=>{
    if(!r)return null;
    const current=r.team.map(m=>own.byId.get(tag(m)));return current.every(Boolean)?a.evaluate(current):null;
  };
  const training=uniq([...trainablePairs(board,extras,byKey,job.picks,job.deep?22:13),...allRows.slice(0,10).filter(x=>!x.now)]);
  function test(xs){
    const required=xs.map(x=>x.full);
    if(!xs.length||!F.legal(required))return {reason:'conflict'};
    const val=a.search(pool,base,required);
    if(!val)return {reason:'unused'};
    return {val,back:control(val),missing:xs.some(x=>!x.can)};
  }
  const trial=new Map();
  for(const x of training)if(!x.ready){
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
  const rows=training.filter(x=>!x.ready).map(x=>({...brief(x),...report([x],trial.get(x.key))}))
    .sort((a,b)=>+!!b.paid-+!!a.paid||+b.can-+a.can||+!!b.improves-+!!a.improves||(b.after?.gain??-1e4)-(a.after?.gain??-1e4));
  const top=[];
  for(const r of rows)if(r.can&&r.after&&top.length<4&&F.legal([...top.map(q=>q.full),byKey.get(r.key).full]))top.push(byKey.get(r.key));
  const joint=top.map((x,i)=>{
    const list=top.slice(0,i+1);
    if(!i){const tested=rows.find(row=>row.key===x.key);if(tested)return tested}
    return report(list,test(list));
  });
  const positions=new Map(rows.map((r,i)=>[r.key,i]));
  const sequence=board.filter(x=>!x.ready).sort((a,b)=>+b.can-+a.can||positions.get(a.key)-positions.get(b.key));
  const route=[];
  for(let n=0;n<sequence.length;n+=2){
    const list=sequence.slice(0,n+2);
    route.push({...report(list,test(list)),add:sequence.slice(n,n+2).map(x=>x.key)});
  }
  const selected=(job.picks||[]).map(k=>byKey.get(k)).filter(Boolean);
  const chosen=selected.length?report(selected,test(selected)):null;
  // Keep alternative existing teams for a paired full-game replay, including non-top bulk specialists.
  const alternatives=[start,a.evaluate(prior),a.evaluate(last)];
  for(const m of pool.slice(0,14)){
    if(base.team.includes(m))continue;
    const t=a.search(pool,base,[m]);if(t)alternatives.push(t);
  }
  const seen=new Set([base.team.map(tag).join()]);
  const challengers=sortResult(alternatives.filter(x=>x?.team.length===base.team.length)).filter(r=>{
    const k=r.team.map(tag).join();if(seen.has(k))return false;seen.add(k);return true;
  }).slice(0,4).map(briefPay);
  return {kind:'candy',left,gate,now:briefPay(base),previous:briefPay(a.evaluate(prior)),reference:candyBrief(win,Math.max(5,Math.ceil(win.score/5)*5),F),sources:shown,
    rows:rows.filter(r=>r.can).slice(0,10),alternates:rows.filter(r=>r.can).slice(10),
    forecasts:rows.filter(r=>!r.now&&r.after&&shown.some(x=>x.key===r.key)),joint,route,chosen,actual:briefPay(a.evaluate(last)),matchup,examined:training.length,simulations:a.count+wr.count,challengers};
}
G.PCGraduate={candy:(job,D)=>annotate(candy(job,D),D,job),candyArena,candyPay,bloc:(job,D)=>annotate(bloc(job,D),D,job),blocArena,brief,buildCost406,freeOrder406,collect,owned,describe,qualified,target,key,compact,trainablePairs,gateTeam404,place405,compare405};
})(globalThis);
