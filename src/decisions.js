// Planner decisions are independent of the DOM and never issue game actions.
// Read only finished calculations. The home screen never starts a simulation.
(function(G){
'use strict';
const P=G.PCP;
const measured=new Set(['direct','legend','mega']);
function nextWild(s,q,lock){
  const owner=JSON.stringify(s.seed),key=s.seed?.since+':'+s.seed?.id;
  const valid=x=>x&&Number.isSafeInteger(x.at)&&(!x.seed||x.seed===key)&&
    (!x.owner||x.owner===owner)&&!['settled','missed','cancelled'].includes(x.status)&&
    (!Number.isSafeInteger(s.wildN)||x.at>=s.wildN);
  const first=P.wildLockQueueActive({items:[lock,...(q?.items||[])].filter(valid)});
  const wishes=(q?.wishes||[]).filter(w=>w.owner===owner);
  const wanted=wishes.find(w=>!w.auto)||wishes[0];
  return {first,wanted,left:first&&Number.isSafeInteger(s.wildN)?first.at-s.wildN+1:null};
}
function plan(s,{now=Date.now(),queue,lock,roster=P.ugRoster(s,P.ugDate(now)),result,missingStones=0}={}){
  const day=P.ugDate(now),guard=roster.guard,slots=(s.under?.slots||[]).filter(Boolean);
  const due=x=>x.rc!=null||x.end>0&&x.end<=now;
  const back=slots.filter(due),inRaid=x=>x.mons?.some(u=>guard.held.includes(String(u)));
  const raidBack=back.some(inRaid),away=slots.filter(x=>inRaid(x)&&!due(x));
  const end=guard.active?G.PCR.nextParis(null,0,0,now):null;
  const latest=away.length?Math.max(...away.map(x=>x.end||Infinity)):0;
  const wild=nextWild(s,queue,lock);
  const candy=P.eventDaily(s,'candy',now),eggs=(s.eggs||[]).filter(e=>e.hatchAt>0&&e.hatchAt<=now);
  const goal=P.ugGoal(s),best=result?.goal===goal&&result.plan?.filter(r=>r.team?.length===3&&
    roster.canPick(r.b,r.bay)&&roster.valid(r.team,r.bay)).sort((a,b)=>b.value-a.value||a.seconds-b.seconds)[0];
  const open=[];
  if(roster.current&&roster.runs)for(let i=0;i<roster.size;i++){
    const b=s.under?.next?.[i];
    if(roster.canPick(b,i))open.push(i);
  }
  const canSend=!!best||open.some(bay=>{
    let n=0;
    for(const mon of roster.byUid.values())if(!roster.reason(mon.u,bay)&&++n===3)return true;
    return false;
  });
  const actions=[],add=(kind,tab)=>actions.push({kind,tab});
  if(s.rst?.battleShiny||wild.left>0&&wild.left<=6)add('catch','wild');
  if(raidBack)add('return','ug');
  if(guard.active)add('raid','raids');
  if(back.length&&!raidBack)add('return','ug');
  if(s.candy?.run)add('running','candy');
  if(wild.left>6&&wild.left<=20)add('catch','wild');
  if(canSend)add('dispatch','ug');
  if(candy.left)add('factory','candy');
  if(eggs.length)add('egg','breed');
  if(!actions.some(a=>a.tab==='wild')&&(wild.first||wild.wanted))add('book','wild');
  if(missingStones>0&&!P.stoneCheck(null,'',s).block)add('stone','mega');
  if(!roster.current&&s.under)add('sync','ug');
  add('dex','dex');
  return {day,guard,end,latest,raidBack,back:back.length,open,canSend,best,wild,candy,eggs:eggs.length,goal,
    actions:actions.filter((a,i)=>actions.findIndex(x=>x.tab===a.tab)===i)};
}
// No dependency on gold, HUD clock or adventure counters. Cache the last
// priced result only, and re-price on changes to XP, rules or inventory.
function makeBudget(calc){
  let previous=null;
  return (s,result,reserve,data)=>{
    const goal=P.ugGoal(s),list=result?.investments;
    if(!measured.has(goal)||result?.goal!==goal||!list?.length)return null;
    const ids=new Set(list.map(x=>String(x.u)));
    const sign=JSON.stringify([P.ugOwner(s),goal,reserve,s.under?.gems,s.story?.badges,s.story?.unlocked,s.linkSide,s.travelTo,
      ['rare-candy','exp-candy-big','exp-candy-xl','exp-candy-m','exp-candy-s'].map(k=>s.items?.[k]),
      s.mons.filter(m=>ids.has(String(m.u))).map(m=>[m.u,m.i,m.l,m.r,m.x,m.w])]);
    if(previous?.list===list&&previous.data===data&&previous.sign===sign)return previous.value;
    const value=calc(s,list,goal,reserve,data);
    previous={list,data,sign,value};
    return value;
  };
}
// Simulations depend on the team and stage. Price the completed trials
// separately, so collecting one candy never repeats a battle simulation.
function* raidTrials(team,simulate){
  const seeds=[84001,84002],base=[],rows=[];
  const good=r=>!r?.invalid&&Number.isFinite(r?.win)&&r.win>=0&&r.win<=1;
  for(const seed of seeds){
    const r=simulate(team,seed);if(!good(r))return null;
    base.push(r);yield;
  }
  const floor=Math.min(...base.map(r=>r.win));
  if(floor>=.8)return {floor,rows};
  for(const m of team){
    if(m.w&&m.w!=='box')continue;
    for(const kind of ['step','level','rank']){
      if(kind==='step'&&m.l>=95||kind==='level'&&m.l>=100||kind==='rank'&&m.r>=5)continue;
      const level=kind==='step'?m.l+5:100,rank=m.r+Number(kind==='rank');
      const next=team.map(x=>x===m?{...x,l:level,r:rank,x:0,_o:{...x._o,level,rank}}:x);
      const wins=[],deltas=[];
      for(const [j,seed] of seeds.entries()){
        const r=simulate(next,seed);yield;
        if(!good(r))break;
        wins.push(r.win);deltas.push(r.win-base[j].win);
      }
      if(wins.length===2&&Math.min(...deltas)>0)rows.push({u:m.u,kind,level,rank,win:Math.min(...wins),gain:Math.min(...deltas)});
    }
  }
  return {floor,rows};
}
function raidAdvice(s,report,C,D,reserve=0){
  if(!report)return null;
  const rules=C.candyRules(s,D);
  const choices=[],blocked=[];
  for(const x of report.rows){
    const m=s.mons.find(m=>String(m.u)===String(x.u));
    if(!m||m.w&&m.w!=='box')continue;
    const option={...x,i:m.i,shiny:m.s,from:m.l};
    if(x.kind==='step'){
      const stock=Object.fromEntries(['big','xl','m','s','rare'].map(k=>[k,Math.max(0,(s.items?.[k==='rare'?'rare-candy':'exp-candy-'+k]||0)-(k==='rare'?reserve:0))]));
      const feed=C.candyToTarget(m,x.level,rules,stock);
      if(!feed?.enough){blocked.push({...option,cost:feed?'经验糖不足':'先核对等级上限和培养规则'});continue}
      option.cost=C.candyText(feed.dose);option.rare=feed.dose.rare;
    }else{
      const budget=C.ugBudget106(s,[{u:m.u,kind:x.kind,b:'raid',before:{win:0},after:{win:x.gain}}],'win',reserve,D);
      const pick=budget.picks[0];
      if(!pick){blocked.push({...option,cost:budget.pending[0]?.cost||'核对资源'});continue}
      option.cost=pick.cost;option.rare=budget.stock.rare-budget.left.rare;
    }
    choices.push(option);
  }
  const sort=(a,b)=>b.win-a.win||b.gain-a.gain;
  const passed=choices.filter(x=>x.win>=.8).sort((a,b)=>Number(a.kind==='rank')-Number(b.kind==='rank')||a.rare-b.rare||a.level-a.from-(b.level-b.from)||sort(a,b));
  return {floor:report.floor,pick:passed[0]||choices.sort(sort)[0],short:blocked.sort(sort)[0]};
}
// A stage advances at most once per completed battle. Keep the distribution
// when changing teams. Missing phases are unknown, never assumed to be wins.
function raidPath(stage,segments){
  if(!Number.isInteger(stage)||stage<0||stage>6)return null;
  const mass=Array(8).fill(0);mass[stage]=1;
  let fights=0;
  for(const {n,rates} of segments){
    if(!Number.isInteger(n)||n<0||n>2880||!Array.isArray(rates)||rates.length!==7||
       !Array.from(rates).slice(stage).every(v=>Number.isFinite(v)&&v>=0&&v<=1))return null;
    fights+=n;
    for(let t=0;t<n;t++)for(let j=6;j>=stage;j--){
      const gain=mass[j]*rates[j]*(j===0||j===6 ? .01 : 1);
      mass[j]-=gain;mass[j+1]+=gain;
    }
  }
  return {fights,shiny:Math.min(1,mass[7]),unlocked:Math.min(1,mass[6]+mass[7])};
}
function raidWindow(report,seconds,cycle){
  if(![30,60,120].includes(cycle)||!Number.isFinite(seconds)||seconds<0||seconds>86400)return [];
  const out=[];
  for(const r of report.routes){
    if(!Number.isFinite(r.ready)||r.ready<0)continue;
    const before=Math.floor(Math.min(seconds,r.ready)/cycle);
    const after=Math.max(0,Math.floor((seconds-r.ready)/cycle));
    const main={n:after,rates:report.main};
    const add=(kind,segments)=>{
      const row=raidPath(report.stage,segments);
      if(row)out.push({...row,kind,legend:r.legend,before:kind==='backup'?before:0});
    };
    add(r.kind,[main]);
    if(r.kind==='held'&&!r.ready){
      let best=out.find(x=>x.kind==='held');
      for(const pick of report.training||[]){
        const next=raidPath(report.stage,[{n:after,rates:pick.rates}]);
        if(next&&best&&next.shiny>best.shiny+1e-9)best={...next,kind:'trained',pick,legend:r.legend};
      }
      if(best?.pick)out.push(best);
    }
    if(before&&r.backup)add('backup',[{n:before,rates:r.backup},main]);
  }
  return out;
}
function audit(items){
  const rows=[],legacy=[];
  for(const row of items){
    if(!row||!Number.isFinite(row.delta)||!Array.isArray(row.range)||row.range.length!==2)continue;
    (row.model==='ug108'?rows:legacy).push(row);
  }
  const metrics=list=>list.length?{
    n:list.length,mae:list.reduce((n,r)=>n+Math.abs(r.delta),0)/list.length,
    bias:list.reduce((n,r)=>n+r.delta,0)/list.length,
    inside:list.filter(r=>r.inside).length
  }:null;
  const latest=rows.filter(r=>Number.isFinite(r.end)&&r.done!==false)
    .sort((a,b)=>b.end-a.end).slice(0,12);
  return {rows,current:metrics(rows),legacy:metrics(legacy),recent:metrics(latest)};
}
function summarize(x,now,end){
  const valid=x.trips.every(t=>Number.isFinite(t.begin)&&Number.isFinite(t.finish));
  const rows=x.trips.filter(t=>t.begin==null||now+t.begin*1000<end);
  const total=k=>rows.reduce((v,t)=>v+t[k],0);
  // Older callers supply only the aggregate. New comparisons keep the
  // current slots separate so impossible future departures do not block a raid.
  let ready=x.ready,used=x.used;
  if(Object.hasOwn(x,'alreadyAway')){
    const active=rows.filter(t=>t.held>0);
    used=active.reduce((a,t)=>a+t.held,0);
    ready=x.alreadyAway==null||active.some(t=>t.finish==null)?null:
      Math.max(x.alreadyAway,...active.map(t=>t.finish));
  }
  return {...x,ready,used,count:rows.length,late:x.trips.length-rows.length,valid,
    elapsed:Math.max(0,...rows.map(t=>t.finish||0)),value:total('value'),legend:total('legend'),
    risk:ready==null||now+ready*1000>=end};
}
G.PCDecisions=Object.freeze({raidPath,raidWindow,audit,summarize,nextWild,plan,makeBudget,raidTrials,raidAdvice});
})(typeof window!=='undefined'?window:globalThis);
