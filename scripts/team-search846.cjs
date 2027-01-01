'use strict';
// Keep the released teams in the contest. The model scores only a shortlist;
// player boxes and their private identifiers are never inputs to this script.
const previous=require('./endgame-controls846.json');
const {makeReplay,days}=require('./team-replay846.cjs');
const pair=m=>[m.i,+!!m.s], key=t=>t.map(m=>m.u).join(','), mega=t=>t.find(m=>PCC.isMegaForm(m.i))?.i||0;
const screen=days('2026-12-22',8), validation=days('2026-12-01',15), confirmation=days('2026-11-01',20);
// The current client's eligibility check also admits chosen shiny Arceus forms.
const allowedForm=(m,all,D)=>PCGraduate.open408(m,D.whole403,all,{client640:true});
const byScore=(a,b)=>b.reward-a.reward||b.score-a.score;

function variations(team,pool,legal,visit){
  // A new Mega can displace BOTH the old Mega and its own base (possibly
  // in both colours). Preserve the other slots and fill only actual holes.
  for(const m of pool){
    if(team.includes(m))continue;
    const conflicts=[];
    for(let j=0;j<team.length;j++)if(!legal([m,team[j]]))conflicts.push(j);
    if(!conflicts.length){
      for(let i=0;i<team.length;i++)visit(team.with(i,m));
    }else for(const i of conflicts){
      const t=team.with(i,m);
      if(conflicts.length===1){visit(t);continue}
      for(const j of conflicts)if(i!==j)t[j]=null;
      for(const j of conflicts)if(i!==j){
        const kept=t.filter(Boolean);
        const x=pool.find(a=>!kept.includes(a)&&legal([...kept,a]));
        if(!x)break;
        t[j]=x;
      }
      if(t.every(Boolean))visit(t);
    }
  }
  for(let i=0;i<team.length;i++)for(let j=i+1;j<team.length;j++){
    visit(team.with(i,team[j]).with(j,team[i]));
  }
}
function alternatives(mode,name,all,pool,seed,evaluate,legal){
  const by=new Map(pool.map(m=>[PCGraduate.key(m),m]));
  const incumbent=previous[mode][+all][name];
  const original=incumbent.map(p=>by.get(p.join(':')));
  if(!original.every(Boolean)||!legal(original))throw Error('Missing release reference '+mode+' '+name);
  // Keep the independently verified no-shiny-Arceus lineups for every
  // type and scope. A wider pool must not crowd a good team out of the beam.
  const backup=mode==='candy'?previous.withoutShinyArceus[+all][name].map(p=>by.get(p.join(':'))):null;
  if(backup&&(!backup.every(Boolean)||!legal(backup)))throw Error('Missing regular control '+name);
  const rows=new Map();
  function visit(t){
    if(t.length!==original.length||!legal(t))return;
    const id=key(t);
    if(rows.has(id))return;
    const v=evaluate(t);
    if(v)rows.set(id,{team:t,reward:v.reward,score:v.score});
  }
  const candidates=pool.slice(0,mode==='candy'?26:32);
  const solo=new Set(candidates.map(m=>m.i));
  for(const m of pool)if(PCC.isMegaForm(m.i)&&!solo.has(m.i)){
    candidates.push(m);solo.add(m.i);
  }
  const normal=[];
  for(const m of pool)if(!PCC.isMegaForm(m.i)&&legal([...normal,m])){
    normal.push(m);if(normal.length===original.length)break;
  }
  for(const t of [original,seed,normal]){
    visit(t);
    if(t.length===original.length)variations(t,candidates,legal,visit);
  }
  // Revisit earlier positions after the roster changes, preserving the
  // best non-Mega path even if the unconstrained search starts with one.
  const ranked=()=>[...rows.values()].sort(byScore);
  const explored=new Set();
  for(let round=0;round<2;round++){
    const top=ranked();
    for(const r of [top[0],top.find(x=>!mega(x.team)),top.find(x=>mega(x.team))]){
      if(!r||explored.has(key(r.team)))continue;
      explored.add(key(r.team));variations(r.team,candidates,legal,visit);
    }
  }
  const top=ranked(),sent=new Map(),seen=new Set();
  const add=team=>sent.set(key(team),team);
  add(original);add(seed);
  // Keep both sides and the strongest representative of each shortlisted Mega.
  for(const r of top){
    const id=mega(r.team);
    if(!seen.has(id)){add(r.team);seen.add(id)}
  }
  for(const present of [false,true]){
    for(const r of top.filter(x=>!!mega(x.team)===present).slice(0,8))add(r.team);
  }
  // Score same-slot upgrades of the previous release with the battle engine
  // even if the proxy prefers a different member of that family.
  for(const m of candidates)if(m.s&&PCC.isMegaForm(m.i)){
    const i=original.findIndex(x=>x.i===Math.floor((m.i-70000)/10));
    if(i>=0&&legal(original.with(i,m)))add(original.with(i,m));
  }
  return {original,backup,teams:[...sent.values()],candidates,visit,ranked};
}
function contest(mode,name,D,races,legal,run,final,confirm){
  const uniq=list=>[...new Map(list.map(t=>[key(t),t])).values()];
  const first=uniq(races.flatMap(r=>r.teams));
  const ranked=run(first);
  const next=new Map();
  const take=t=>next.set(key(t),t);
  const allowed=(r,all)=>all||r.team.every(m=>allowedForm(m,false,D));
  for(const [index,race] of races.entries()){
    take(race.original);if(race.backup)take(race.backup);
    const scope=ranked.filter(r=>allowed(r,index));
    for(const present of [false,true]){
      const best=scope.filter(r=>!!mega(r.team)===present);
      if(!best.length)throw Error('Unopposed '+mode+' '+name+' '+present);
      for(const r of best.slice(0,4))take(r.team);
      const t=best[0].team;
      // An ordered battle can give different results with the same six.
      for(let j=1;j<t.length;j++)take(t.with(0,t[j]).with(j,t[0]));
      const additions=[];
      const used=new Set(race.ranked().map(r=>key(r.team)));
      // Re-screen the native winner's whole neighbourhood, not just the
      // final slot of a single left-to-right pass.
      variations(t,race.candidates,legal,team=>{
        if(team.every(m=>allowedForm(m,index,D)))race.visit(team);
      });
      for(const r of race.ranked())if(!used.has(key(r.team)))additions.push(r);
      for(const r of additions.slice(0,6))take(r.team);
    }
  }
  const checked=final([...next.values()]);
  // Re-test a short list on a separate schedule. A candidate must improve
  // on the released team in both sets. Exact ties retain the incumbent.
  const finalists=new Map(races.map(r=>[key(r.original),r.original]));
  for(const r of races)if(r.backup)finalists.set(key(r.backup),r.backup);
  for(const scope of [false,true])for(const present of [false,true]){
    for(const r of checked.filter(r=>allowed(r,scope)&&!!mega(r.team)===present).slice(0,2))
      finalists.set(key(r.team),r.team);
  }
  const retest=confirm([...finalists.values()]);
  const before=new Map(checked.map(r=>[key(r.team),r]));
  const diff=(a,b)=>mode==='candy'?PCF.compareSettled450(a,b):byScore(b,a);
  const firstPass=(a,b)=>diff(before.get(key(a.team)),before.get(key(b.team)));
  const result=[];
  for(const [i,race] of races.entries()){
    const scope=retest.filter(r=>allowed(r,i));
    const old=scope.find(r=>key(r.team)===key(race.original));
    if(!old)throw Error('Missing control '+name);
    let best=old;
    for(const r of scope)if(diff(r,old)>0&&firstPass(r,old)>0){best=r;break}
    // The expanded roster can always field the verified open winner.
    if(i){
      const open=scope.find(r=>JSON.stringify(r.team.map(pair))===JSON.stringify(result[0].team));
      if(diff(open,best)>0&&firstPass(open,old)>=0)best=open;
    }
    const other=scope.find(r=>!!mega(r.team)!==!!mega(best.team));
    if(!other)throw Error('Missing alternative '+name);
    const summary=r=>mode==='candy'?[r.payout.mean,r.avg]:[r.reward,r.score];
    result.push({team:best.team.map(pair),proof:{best:summary(best),old:summary(old),
      other:summary(other),alternative:other.team.map(pair),checked:scope.length,
      ...(race.backup&&key(best.team)!==key(race.backup)?{backup:race.backup.map(pair)}:{})}});
  }
  return {result,screened:first.length,finalists:checked.length};
}

function candySolver(D){
  const {compare}=makeReplay(PCF,D);
  return function solve(type,generate,tastes){
    const races=[false,true].map(all=>{
      const {pool,best,evalFast}=generate(type,all,tastes,true);
      return alternatives('candy',type,all,pool,best.team,evalFast,PCF.legal);
    });
    return contest('candy',type,D,races,PCF.legal,teams=>compare(teams,type,screen),teams=>compare(teams,type,validation),
      teams=>compare(teams,type,confirmation,32));
  };
}
function blocSolver(D,boss,generate,tastes){
  const races=[false,true].map(all=>{
    const {pool,win,wr}=generate(boss,all,tastes,true);
    return alternatives('bloc',boss,all,pool,win.team,t=>wr.evaluate(t),PCB.legal);
  });
  const score=(teams,n,offset)=>{
    // Single-colour days do not share the rainbow boss's HP, speed or
    // payoff schedule. Give every taste equal weight in the long-term card.
    const rows=teams.map(team=>({team,reward:0,score:0}));
    const tastes=['atk','def','spa','spd','spe','all'];
    for(const taste of tastes){
      const arena=PCGraduate.blocArena({B:PCB,day:{day:'2026-12-26',boss,taste},shb:()=>.2,
        world:true,samples:n,worldOffset:offset});
      for(const row of rows){
        const r=arena.evaluate(row.team);
        row.reward+=r.reward;row.score+=r.score;
      }
    }
    for(const r of rows){r.reward/=tastes.length;r.score/=tastes.length}
    return rows.sort(byScore);
  };
  return contest('bloc',boss,D,races,PCB.legal,t=>score(t,24,6),t=>score(t,96,30),t=>score(t,256,126));
}
module.exports={candySolver,blocSolver,variations,screen,validation,confirmation};
