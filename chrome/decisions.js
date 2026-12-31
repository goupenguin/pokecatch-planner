// Planner decisions are independent of the DOM and never issue game actions.
// Read only finished calculations. The home screen never starts a simulation.
(function(G){
'use strict';
const P=G.PCP;
const measured=new Set(['direct','legend','mega']);
function nextWild(s,q,lock){
  if(!lock&&!q?.items?.length&&!q?.wishes?.length)return {first:null,wanted:undefined,left:null,manual:false};
  const owner=JSON.stringify(s.seed),key=s.seed?.since+':'+s.seed?.id;
  const valid=x=>x&&Number.isSafeInteger(x.at)&&(!x.seed||x.seed===key)&&
    (!x.owner||x.owner===owner)&&!['settled','missed','cancelled'].includes(x.status)&&
    (!Number.isSafeInteger(s.wildN)||x.at>=s.wildN);
  const items=[lock,...(q?.items||[])].filter(valid);
  const first=P.wildLockQueueActive({items});
  let wanted;
  for(const w of q?.wishes||[]){
    if(!w||w.owner!==owner)continue;
    if(!w.auto){wanted=w;break}
    wanted??=w;
  }
  // Change the order of the reminders only. The queue still runs in encounter order.
  const manual=!!(wanted&&!wanted.auto)||items.some(x=>!x.rescue102&&!x.smart690&&!x.auto);
  return {first,wanted,left:first&&Number.isSafeInteger(s.wildN)?first.at-s.wildN+1:null,manual};
}
// Keep this read-only. Only the owner of the cache can validate its model,
// weather and roster stamps. A hit is still unusable until it is complete.
function completed542(read,tag){
  const entry=read?.(tag),r=entry?.res;
  return entry?.tag===tag&&!entry.stale&&!entry.partial&&r&&!r.err&&!r.none&&
    !r.over&&!r.quick&&!r.budgetLimited&&!r.partial&&!r.invalid&&!r.cut?r:null;
}
function nextTeam542(s,result,roster,goal,now){
  if(!roster.current||!roster.runs||result?.goal!==goal||!Array.isArray(result.plan)||
     result.search?.reset?.at<=now||result.ugSig!==roster.stamp())return null;
  // For a fixed route, a later cave's outcome belongs to its departure
  // number. Sorting those rewards independently gives the wrong first team.
  const ordered=!!result.fixedPlan252||result.plan.some(p=>p?.conditional252||p?.fixed252);
  const first=Number(s.under?.sent||0)+1;
  let best=null;
  for(const p of result.plan){
    if(!p?.b||p.wave||ordered&&p.number!==first||!Number.isInteger(p.bay)||
       s.under?.next?.[p.bay]!==p.b||!roster.canPick(p.b,p.bay)||!roster.valid(p.team,p.bay)||
       !Number.isInteger(p.start)||p.start<1||!Number.isFinite(p.value)||p.value<0)continue;
    const seq=p.conditional252?.seq??p.fixed252?.seq;
    if(ordered&&(s.under?.seqKnown252===false||seq!=null&&s.under?.seq!==seq||
       p.conditional252?.night!=null&&p.conditional252.night!==!!s.bossNight))continue;
    if(!best||p.value>best.value||p.value===best.value&&Number.isFinite(p.seconds)&&p.seconds>0&&
       (!(best.seconds>0)||p.seconds<best.seconds))best=p;
  }
  return best;
}
function battle542(s,guard,slots,roster,read){
  const r=completed542(read,'boss|'+guard.id+'|6'),t=r?.trial;
  if(!r?.raidStamp440||!r.roster91||r.savedBest||!Array.isArray(r.team)||r.team.length!==6||
    new Set(r.team.map(String)).size!==6||t?.n!==4000||!Number.isInteger(t.wins)||
    t.wins<0||t.wins>t.n||t.wins/t.n!==r.win)return null;
  const busy=new Set([...slots.flatMap(x=>x.mons||[]),...(s.candy?.run?.mons||[])].map(String));
  if(r.team.some(u=>busy.has(String(u))||roster.byUid.get(String(u))?.w!=='box'))return null;
  const assigned=guard.ids.length===6&&r.team.every((u,i)=>String(u)===guard.ids[i]);
  const steps=r.win===1&&Number.isFinite(t.meanWinSteps)&&t.meanWinSteps>0?t.meanWinSteps:null;
  return {assigned,steps,win:r.win,team:r.team};
}
function plan(s,{now=Date.now(),queue,lock,roster=P.ugRoster(s,P.ugDate(now)),result,read,budget,missingStones=0,dexComplete=false}={}){
  const day=P.ugDate(now),guard=roster.guard,slots=(s.under?.slots||[]).filter(Boolean);
  const due=x=>x.rc!=null||Number.isFinite(x.end)&&x.end>0&&x.end<=now;
  const back=slots.filter(due),inRaid=x=>x.mons?.some(u=>guard.held.includes(String(u)));
  const raidBack=back.some(inRaid),away=slots.filter(x=>inRaid(x)&&!due(x));
  const dueOnly=back.filter(x=>x.rc==null).length;
  const end=guard.active?G.PCR.nextParis(null,0,0,now):null;
  const latest=away.length?Math.max(...away.map(x=>x.end||Infinity)):0;
  const wild=nextWild(s,queue,lock);
  const candy=P.eventDaily(s,'candy',now,day),bloc=P.eventDaily(s,'bloc',now,day);
  const eggs=(s.eggs||[]).filter(e=>e?.hatchAt>0&&e.hatchAt<=now);
  const dailyId=P.dailyTarget727(s,day);
  const goal=P.ugGoal(s);
  if(read)result=roster.current&&roster.runs&&!back.length?completed542(read,'ugday'):null;
  const best=nextTeam542(s,result,roster,goal,now);
  const open=[];
  if(roster.current&&roster.runs)for(let i=0;i<roster.size;i++){
    const b=s.under?.next?.[i];
    if(b&&roster.canPick(b,i))open.push(i);
  }
  const canSend=!!best||open.some(bay=>roster.canFill(bay));
  const actions=[],add=(kind,tab)=>actions.push({kind,tab});
  const urgent=s.rst?.battleShiny||wild.left>0&&wild.left<=20;
  if(urgent)add('catch','wild');
  if(raidBack)add('return','ug');
  if(guard.active)add('raid','raids');
  else if(dailyId>0)add('daily','raids');
  if(!urgent&&wild.manual)add('book','wild');
  if(back.length&&!raidBack)add('return','ug');
  if(s.candy?.run)add('running','candy');
  if(s.bloc?.run)add('bloc','bloc');
  if(eggs.length)add('egg','breed');
  if(canSend)add('dispatch','ug');
  if(candy.left)add('factory','candy');
  if(bloc.left)add('bloc','bloc');
  if(!urgent&&!wild.manual&&(wild.first||wild.wanted))add('book','wild');
  if(missingStones>0&&!P.stoneCheck(null,'',s).block)add('stone','mega');
  if(!roster.current&&s.under)add('sync','ug');
  if(!dexComplete)add('dex','dex');
  const raid=guard.active&&now<end?battle542(s,guard,slots,roster,read):null;
  const training=best&&budget?.(result,s)?.picks?.find(p=>p.bay===best.bay&&p.b===best.b&&
    Number.isFinite(p.gain)&&p.gain>0&&best.team.some(u=>String(u)===String(p.u)))||null;
  const seen=new Set();
  return {day,guard,end,latest,raidBack,back:back.length,dueOnly,open,canSend,best,wild,candy,bloc,dailyId,eggs:eggs.length,goal,
    raid,training,ordered:!!(best&&(result.fixedPlan252||best.conditional252||best.fixed252)),actions:actions.filter(a=>!seen.has(a.tab)&&seen.add(a.tab))};
}
// No dependency on gold, HUD clock or adventure counters. Cache the last
// priced result only, and re-price on changes to XP, rules or inventory.
function makeBudget(calc){
  let previous=null;
  return (s,result,reserve,data,readOnly=false)=>{
    const goal=P.ugGoal(s),list=result?.investments;
    if(!measured.has(goal)||result?.goal!==goal||!list?.length)return null;
    if(readOnly&&(previous?.list!==list||previous.data!==data))return null;
    const ids=new Set(list.map(x=>String(x.u)));
    const sign=JSON.stringify([P.ugOwner(s),!!s.client640,goal,reserve,s.under?.gems,s.story?.badges,s.story?.unlocked,s.linkSide,s.travelTo,
      ['rare-candy','exp-candy-big','exp-candy-xl','exp-candy-m','exp-candy-s'].map(k=>s.items?.[k]),
      s.mons.filter(m=>ids.has(String(m.u))).map(m=>[m.u,m.i,m.l,m.r,m.x,m.w,m.pickType735])]);
    if(previous?.list===list&&previous.data===data&&previous.sign===sign)return previous.value;
    if(readOnly)return null;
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
  if(report.counters640){
    // For a fixed cycle the UI displays how many fights fit, even if caught early.
    return timedWindow(report,seconds,Array(7).fill(cycle)).map(row=>{
      const route=report.routes.find(r=>r.kind===(row.kind==='backup'?'released':row.kind==='trained'?'held':row.kind));
      const before=row.kind==='backup'?Math.floor(Math.min(seconds,route.ready)/cycle):0;
      return {...row,before,fights:before+Math.max(0,Math.floor((seconds-route.ready)/cycle))};
    });
  }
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
  const rows=[],legacy=[],growing=[];
  for(const row of items){
    if(!row||!Number.isFinite(row.delta)||!Array.isArray(row.range)||row.range.length!==2)continue;
    if(row.model==='ug123')growing.push(row);
    (['ug108','ug123'].includes(row.model)?rows:legacy).push(row);
  }
  const metrics=list=>list.length?{
    n:list.length,mae:list.reduce((n,r)=>n+Math.abs(r.delta),0)/list.length,
    bias:list.reduce((n,r)=>n+r.delta,0)/list.length,
    inside:list.filter(r=>r.inside).length
  }:null;
  const latest=rows.filter(r=>Number.isFinite(r.end)&&r.done!==false)
    .sort((a,b)=>b.end-a.end).slice(0,12);
  return {rows,...(growing.length?{growth:metrics(growing)}:{}),current:metrics(rows),legacy:metrics(legacy),recent:metrics(latest)};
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
// Same per-slot pace in both counterfactuals. Do not count an unknown as zero.
function trainingHours(rows,k){
  let sum=0,parallel=0,blocked=0,n=0;
  for(const {t,rate} of rows){
    const v=t[k];if(v?.done)continue;
    if(!v||v.blocked||!Number.isFinite(v.xp)||v.xp<0||!(rate>0&&Number.isFinite(rate))){blocked++;continue}
    const hours=v.xp/rate;
    parallel=Math.max(parallel,hours);sum+=hours;n++;
  }
  return {n,blocked,parallel,sum};
}
const sources123=new WeakMap();
function speciesSources(table){
  if(sources123.has(table))return sources123.get(table);
  const index=new Map();
  for(const [kind,list] of Object.entries(table)){
    list.forEach(([where,ids,ch],i)=>{
      for(const id of new Set(ids)){
        if(!index.has(id))index.set(id,[]);
        index.get(id).push({kind,where,ch,row:i+1});
      }
    });
  }
  for(const [n,r] of (P.huntRoutes||[]).entries()){
    if(!index.has(r.id))index.set(r.id,[]);
    index.get(r.id).push({kind:'狙击路线',where:[r.place,r.hint].filter(Boolean).join(' · '),ch:r.chapter,row:n+1});
  }
  for(const r of P.firstEvents||[]){
    if(!index.has(r.id))index.set(r.id,[]);
    index.get(r.id).unshift({kind:'首次事件',where:[r.place,r.hint].filter(Boolean).join(' · '),ch:r.chapter,event:r});
  }
  sources123.set(table,index);return index;
}
function agenda(s,options,stones){
  const missingStones=options?.missingStones??Number(!!stones?.some(x=>!P.ownCnt(s.mega,x.k,false)||!P.ownCnt(s.mega,x.k,true)));
  return plan(s,{...options,missingStones});
}
// Track only failed balls, not lost fights. A new team picks up each earlier
// counter with its own probability mass. Truncate only below roundoff.
function captureWindow640(tries,win,old){
  const chances=[];
  for(let left=1;left>1e-17;){
    const p=P.megaRate640(tries+chances.length);
    chances.push(p);left*=1-p;
  }
  const mass=old?.slice()||new Float64Array(chances.length);
  let total=old?mass.reduce((a,b)=>a+b,0):0;
  let last=old?mass.length-1:0;
  return {
    mass,
    get total(){return total},
    add(w){mass[0]+=w;total+=w},
    step(){
      if(total<=1e-16||!win)return 0;
      let caught=0;
      for(let i=last;i>=0;i--){
        const won=mass[i]*win;if(!won)continue;
        const gain=won*chances[i];
        mass[i]-=won;caught+=gain;
        if(i+1<mass.length)mass[i+1]+=won-gain;
      }
      if(last+1<mass.length)last++;
      total=Math.max(0,total-caught);
      return caught;
    }
  };
}
// Convolve stage entry time with a geometric waiting time. With a team
// switch, keep progress but discard an unfinished fight at the boundary.
function timedWindow(report,seconds,delays){
  if(!Number.isInteger(report.stage)||report.stage<0||report.stage>6||!Number.isFinite(seconds)||seconds<0||seconds>86400||
     delays?.length!==7||!Array.from(delays).every(x=>Number.isInteger(x)&&x>=3&&x<=300))return [];
  const out=[],stage=report.stage;
  function run(rates,budget,state,carry){
    if(rates?.length!==7||!Array.from(rates).slice(stage).every(v=>Number.isFinite(v)&&v>=0&&v<=1))return null;
    const t=Math.floor(budget),done=Array(8).fill(0);
    done[7]=state[7];let attempts=0;
    let arr=new Float64Array(t+1),next=new Float64Array(t+1);
    const pending={};
    for(let j=stage;j<=6;j++){
      const p=rates[j]*((j===0||j===6) ? .01:1),d=delays[j];
      if(report.counters640&&(j===0||j===6)){
        const cap=captureWindow640(report.counters640[j],rates[j],carry?.[j]);
        if(!carry?.[j])cap.add(state[j]);
        // Stage 0 can only start at time 0. At the final stage, group
        // entries by remaining whole fights before the next switch.
        if(j===6){
          const buckets=new Float64Array(Math.floor(t/d)+1);
          for(let i=0;i<=t;i++)if(arr[i])buckets[Math.floor((t-i)/d)]+=arr[i];
          for(let n=buckets.length-1;n>=0;n--){
            cap.add(buckets[n]);
            if(n){attempts+=cap.total;done[7]+=cap.step()}
          }
        }else{
          for(let i=d;i<=t&&cap.total>1e-16;i+=d){
            attempts+=cap.total;next[i]+=cap.step();
          }
          [arr,next]=[next,arr];
        }
        done[j]=cap.total;pending[j]=cap.mass;
        continue;
      }
      arr[0]+=state[j];
      for(let i=0;i<=t;i++){
        const w=arr[i];arr[i]=0;
        if(!w)continue;
        if(i+d>t){done[j]+=w;continue}
        attempts+=w;arr[i+d]+=w*(1-p);next[i+d]+=w*p;
      }
      if(j===6){for(const w of next)done[7]+=w}
      else [arr,next]=[next,arr];
    }
    return {done,attempts,pending};
  }
  const init=Array(8).fill(0);init[stage]=1;
  for(const route of report.routes){
    if(!Number.isFinite(route.ready)||route.ready<0)continue;
    const time=Math.max(0,seconds-route.ready);
    const row=(kind,rates,prev=null,pick=null)=>{
      const r=run(rates,time,prev?.done||init,prev?.pending);if(!r)return null;
      return {kind,legend:route.legend,pick,before:Math.round(prev?.attempts||0),fights:Math.round((prev?.attempts||0)+r.attempts),
        shiny:Math.min(1,r.done[7]),unlocked:Math.min(1,r.done[6]+r.done[7])};
    };
    const baseline=row(route.kind,report.main);if(!baseline)continue;
    out.push(baseline);
    if(route.kind==='held'&&!route.ready){
      let best=baseline;
      for(const pick of report.training||[]){
        const r=row('trained',pick.rates,null,pick);
        if(r&&r.shiny>best.shiny+1e-9)best=r;
      }
      if(best!==baseline)out.push(best);
    }
    if(route.ready&&route.backup){
      const pre=run(route.backup,Math.min(seconds,route.ready),init);
      const r=pre&&row('backup',report.main,pre);
      if(r&&pre.attempts>0)out.push(r);
    }
  }
  return out;
}
function horizon123(chance,missing,trend,days=56){
  const delay=(1-chance)*days;
  const pace=trend?.hours>=6&&trend.hours<=24&&trend.gain>0?trend.hours/trend.gain/24:null;
  const other=pace==null?null:Math.max(0,missing-1)*pace;
  return {delay,days:other==null?null:other+(1-chance)*Math.max(0,days-other)};
}
function skillKey(s,data,version,kind,spec){
  return P.inputHash(JSON.stringify(['130',P.ugOwner(s),version,kind,data.meta?.game?.bundle,data.moves?.ver,data.bloc?.ver,spec]));
}
function skillValid(spec,r){
  if(!r||typeof r!=='object'||Array.isArray(r))return false;
  if(spec.compareMissing)return spec.zones.every(z=>Array.isArray(r[z.b]?.missing)&&r[z.b].missing.every(x=>x&&Number.isInteger(+x.id)&&Number.isFinite(x.delta)));
  if(!Array.isArray(r.changes)||!r.changes.every(x=>x&&Number.isInteger(x.i)&&spec.team[x.i]&&typeof x.name==='string'))return false;
  if(spec.status93)return !r.changes.length||[r.from,r.to].every(Number.isFinite);
  const valid=x=>spec.biome?Number.isFinite(x?.floor):Number.isFinite(x?.win)&&Number.isFinite(x?.turns);
  return valid(r.base)&&r.changes.every(x=>valid(x.result));
}
G.PCDecisions=Object.freeze({skillKey,skillValid,timedWindow,horizon123,agenda,trainingHours,speciesSources,raidPath,raidWindow,audit,summarize,nextWild,plan,makeBudget,raidTrials,raidAdvice});
})(typeof window!=='undefined'?window:globalThis);
