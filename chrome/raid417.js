// One six-tier comparison for the native raid entry, planner and idle queue.
(function(G){
'use strict';
// VX590: route a swallowed error into diag569's zero-PII telemetry (best-effort).
function swallow417(tag,err){try{globalThis.PCPD?.swallow?.(tag,err)}catch{return}}
const slot='pcpRaid417',MODEL='mega6-671.1',SAMPLES=4000;
const pct=q=>q&&Number.isFinite(q.win)?(Math.round(q.win*10000)/100)+'%':'缺员';
// Read only the game's public day file. Never copy the raw response, any
// contributor fields, or the derived preview into the game or the saved team.
function progress878(){
  const url='https://qglircqqrtgdvxawisoz.supabase.co/storage/v1/object/public/day/wb.json';
  let data,pending,last=-Infinity,failed=false,view=new WeakMap();
  function fresh(d,now){
    return d&&now-d.at>=-60000&&now-d.at<=900000&&
      PCP.wbDay736(now)===PCP.wbDay736(d.at)&&d.ed.n===1+Math.floor((PCP.wbDay736(now)-PCP.wbDay736(d.first))/7);
  }
  function parse({first,at,ed},now){
    const time=t=>Number.isSafeInteger(t)&&t>=first&&t<=at;
    if(!Number.isSafeInteger(first)||first<=0||!time(at)||!Number.isSafeInteger(ed?.n)||ed.n<1||
       !fresh({first,at,ed},now))throw Error('edition');
    const q={n:ed.n,fallAt:ed.fallAt||0},s=ed.s2;
    if(q.fallAt&&!time(q.fallAt))throw Error('ended');
    if(s?.at){
      if(!time(s.at)||!q.fallAt||s.at<q.fallAt||s.fallAt&&(!time(s.fallAt)||s.fallAt<s.at))throw Error('phase');
      const types=s.types??[null,null,null],hpx=s.hpx;
      if(!Array.isArray(types)||types.length!==3||types.some(t=>t!=null&&!Object.hasOwn(PCP.TYPE_ZH,t))||
        new Set(types.filter(Boolean)).size!==types.filter(Boolean).length||
        hpx!=null&&(!Array.isArray(hpx)||hpx.length<2||hpx.length>4||!hpx.every(x=>Number.isFinite(x)&&x>0)))throw Error('types');
      q.s2={at:s.at,fallAt:s.fallAt||0,types:types.slice(),hpx:hpx?.slice()};
    }
    return {first,at,ed:q};
  }
  function read(force=false){
    const now=Date.now();
    if(pending)return pending;
    if(now-last>=0&&now-last<(force?5000:60000)&&PCP.wbDay736(now)===PCP.wbDay736(last))return null;
    last=now;failed=false;
    pending=(async()=>{
      const abort=new AbortController(),timer=setTimeout(()=>abort.abort(),6500);
      try{
        const r=await fetch(url,{credentials:'omit',referrerPolicy:'no-referrer',redirect:'error',cache:'no-store',signal:abort.signal});
        if(!r.ok||Number(r.headers?.get('content-length'))>65536)throw Error('response');
        const raw=await r.text();
        if(raw.length>65536)throw Error('length');
        const next=parse(JSON.parse(raw),Date.now());
        if(data&&next.at<data.at)throw Error('older');
        data=next;view=new WeakMap();
      }catch{failed=true}
      finally{clearTimeout(timer)}
    })().finally(()=>{pending=null});
    return pending;
  }
  function snapshot(s,now=Date.now()){
    if(!s?.client641||!fresh(data,now))return s;
    const old=s.world736,n=data.ed.n;
    if(old?.n>n||old?.first&&old.first!==data.first||!PCC.arcRaid873(s,now).issue)return s;
    const hit=view.get(s);
    if(hit&&(!hit.world736.captureEnd||hit.world736.captureEnd>now))return hit;
    const same=old?.n===n;
    const w=PCP.worldState736({wb:{caught:same&&old.caught?n:0}},data,now,s.god736?.normal);
    if(!w||w.stale||same&&!old.stale&&(old.stage==='over'||old.stage==='gone'||
       (old.types?.filter(Boolean).length||0)>(w.types?.filter(Boolean).length||0)))return s;
    const result={...s,world736:w};
    view.set(s,result);
    return result;
  }
  function status(s,now=Date.now()){
    const w=s?.world736;
    if(pending)return '正在查本期属性…';
    if(failed)return '未能读取官方进度，可稍后重试。';
    if(!fresh(data,now)||data.ed.n!==w?.n||data.first!==w.first)return '';
    const t=new Date(data.at+28800000).toISOString().slice(11,16);
    return '官方进度 · 第 '+w.n+' 期 · '+t+' 北京时间';
  }
  return {read,snapshot,status,get busy(){return !!pending}};
}
const arc878=progress878();
function signature(s,id,day){
  if(!s?.mons?.length)return '';
  const zone=PCC.bossZone(+id),owner=PCP.ugOwner(s);
  if(!owner||s.lockOnly)return '';
  if(+id===493){
    const {issue,stage}=PCC.arcRaid873(s);
    if(issue)return '';
    return PCP.inputHash(JSON.stringify(['arc873',PCC.bossModel677(s),owner,day,stage,PCC.battleStamp736(s,id),
      PCC.raidStamp440(s,id),s.bossWeather?.[id],!!s.bossNight]));
  }
  if(!PCP.megaIds417.includes(+id))return '';
  return PCP.inputHash(JSON.stringify([MODEL,PCC.bossModel677(s),owner,day,+id,PCC.bossSideStamp671(s,id),PCC.roster91(s),s.mons.map(m=>[m.w||'box',!!m.link89]),
    PCC.raidIds417(s,+id),PCC.zoneStamp507(s,+id),s.elite?.[zone]?.r?.t??s.elite?.[zone]?.t,s.elite?.[zone]?.mcCaught,s.elite?.[zone]?.cx?.caught,s.bossWeather?.[id],
    !!s.bossNight,s.story?.unlocked,s.story?.badges,s.travelTo,s.linkSide,s.under?.slots?.map(x=>x.mons),s.candy?.run?.mons]));
}
// Daily draws depend on shiny ownership & family keep-slots, not XP, coins or a snapshot timestamp.
let lastDraw;
function daily(s,program,tables,day=PCP.ugDate()){
  if(!s||program?.day!==day||!tables?.species?.sp||!tables.evo)return null;
  const key=JSON.stringify([day,PCP.ugOwner(s),program.bosses,program.seed,s.raidDaily,s.story?.badges,s.story?.unlocked,
    s.dexShiny,s.travelTo,s.capture505?.open,s.capture505?.to??s.league89?.link??s.towerInput?.to??null,
    (s.capture505?.trades||[]).filter(x=>x&&x[1]),!!tables.wild?.catch505,
    (s.mons||[]).filter(m=>m&&!m.lent&&!m.borrowed&&(m.s||m.shiny)).map(m=>m.link89?m.i+':1':m.i)]);
  if(lastDraw?.key!==key||lastDraw.tables!==tables){
    lastDraw={key,tables,report:PCP.raids8({...s,program8:program},tables,day)};
  }
  return lastDraw.report;
}
// Daily only. Caller supplies the current unlocked, anonymous offers and
// options.npcs in actual fill order (flat slim rows). No guessed random bots.
// Gt in game440 fills the suffix automatically. Only friend IDs are actionable.
function friends472(snap,bid,own,offers,options={}){
  const C=G.PCC,rule=C?.BOSSRULE?.daily;
  const valid=m=>m&&Number.isInteger(m.i)&&m.i>0&&Number.isInteger(m.l)&&m.l>0&&
    Number.isInteger(m.r??0)&&(m.r??0)>=0&&(m.r??0)<=5&&Number.isFinite(m.statMult??1)&&(m.statMult??1)>=1;
  const guest=m=>m?.borrowed||m?.npc||m?.bot||/^(?:f:|rl-f-)/.test(m?.u??m?.uid);
  const uid=m=>typeof m?.u==='string'&&m.u.length>0||Number.isSafeInteger(m?.u);
  if(!snap||!rule||!Number.isInteger(+bid)||bid<=0||!Array.isArray(own)||own.length!==2||
    !own.every(m=>valid(m)&&!guest(m))||!C.teamLegal(own,rule)||!Array.isArray(offers))return null;
  const priority=new Set(options.priorityFriends?.groups||[]);
  const only=priority.size&&options.priorityFriends.mode==='only';
  const seen=new Set(own.map(m=>String(m.u))),pool=[];
  for(const m of offers){
    if(only&&!priority.has(m?.group))continue;
    if(m?.selected&&(!valid(m)||!Number.isFinite(m.statMult)))return null;
    if(!valid(m)||!uid(m)||m.l>100||C.isLegend(m.i)||m.borrowed!==true||m.locked||m.npc||seen.has(String(m.u))||
      m.group&&(!Number.isInteger(m.quota)||m.quota<1||m.quota>3))continue;
    seen.add(String(m.u));
    if(C.canAdd([],m,rule))pool.push(m);
  }
  const bots=[];
  for(const raw of options.npcs||options.npc||[]){
    const m=raw?.bot||/^rl-f-/.test(raw?.uid??raw?.u)?{
      ...raw,i:raw.i??raw.id,l:raw.l??raw.level,r:raw.r??raw.rank??0,s:raw.s??raw.shiny??false
    }:raw;
    if(!valid(m)||bots.length===4)break;
    bots.push({...m,npc:true,u:'npc472:'+bots.length});
  }
  const sh=C.shinyCtx(snap),values=new Map(),eligible=pool.length;
  function strength(m){
    if(!values.has(m))values.set(m,C.dailyStrength472(m,bid,sh));
    return values.get(m);
  }
  let reserves=null;
  function pairFor(pick){
    if(C.teamLegal(own.concat(pick),rule))return own;
    if(!options.roster)return null;
    if(!reserves)reserves=[...new Set(own.concat(options.roster.filter(m=>valid(m)&&uid(m)&&!guest(m)&&!m.locked)))].sort((a,b)=>strength(b)-strength(a));
    // Replace the incompatible starter, keeping both permanent slots player-owned.
    for(let i=0;i<reserves.length-1;i++){
      const a=reserves[i];
      if(!C.canAdd(pick,a,rule))continue;
      const left=pick.concat(a);
      for(let j=i+1;j<reserves.length;j++)if(C.canAdd(left,reserves[j],rule))return [a,reserves[j]];
    }
    return null;
  }
  const screened=new Set(),order=new Map(pool.map((m,i)=>[m,i]));
  let limited=false;
  function simulate(row,n){
    const team=row.pair.concat(row.pick,bots.slice(0,4-row.pick.length));
    const q=C.bossWin(+bid,team,sh,n,{trialSeed:472103,daily472:true});
    if(!q?.trial||q.invalid){limited=true;return null}
    if(row.pick.length===1)screened.add(row.pick[0]);
    return {...row,q,missing:6-team.length};
  }
  const cmp=(a,b)=>a.missing-b.missing||b.q.win-a.q.win||
    (a.q.win===1?(a.q.trial.meanWinSteps-b.q.trial.meanWinSteps||a.pick.length-b.pick.length):0)||b.q.dealt-a.q.dealt||
    a.q.trial.meanTurns-b.q.trial.meanTurns||a.pick.length-b.pick.length;
  // Every legal loan gets its own seeded trial. Only combinations use a beam.
  // Keep distinct lenders when their quota can change the next legal choice.
  let beam=[{pick:[],pair:own,start:0}],finalists=[],nextPool=pool;
  for(let depth=0;depth<=4&&beam.length;depth++){
    const scored=[],unscored=[];
    for(const row of beam){
      const result=simulate(row,32);
      if(result)scored.push(result);else unscored.push(row);
    }
    scored.sort(cmp);
    finalists.push(...scored.slice(0,3));
    if(depth===4)break;
    const heads=scored.slice(0,8).concat(unscored.slice(0,2));
    if(depth===1&&pool.length>16){
      const keep=new Set(heads.map(row=>row.pick[0])),keys=new Set();
      for(const m of [...pool].sort((a,b)=>strength(b)-strength(a))){
        const key=C.teamKey(m.i,m.s,rule);
        if(keys.has(key))continue;
        keys.add(key);keep.add(m);
        if(keys.size===16)break;
      }
      for(const m of pool)if(m.selected)keep.add(m);
      nextPool=pool.filter(m=>keep.has(m));
      limited=nextPool.length<pool.length;
    }
    beam=[];
    const queued=new Set();
    for(const row of heads){
      for(const m of nextPool){
        if(!C.canAdd(row.pick,m,rule)||m.group&&row.pick.filter(x=>x.group===m.group).length>=m.quota)continue;
        const pick=row.pick.concat(m).sort((a,b)=>order.get(a)-order.get(b));
        const key=JSON.stringify(pick.map(x=>order.get(x)));
        if(queued.has(key))continue;
        queued.add(key);
        const pair=pairFor(pick);
        if(pair)beam.push({pick,pair});
      }
    }
  }
  // Missing slots are the primary sort key. Refine complete teams only
  // and compare close teams on equal streams.
  const ranked=finalists.map(r=>simulate(r,256)).filter(Boolean).sort(cmp);
  let best=ranked[0];
  if(best&&!best.missing&&best.q.win<1){
    const close=ranked.slice(0,3).filter(r=>!r.missing&&best.q.win-r.q.win<=.04);
    if(close.length>1){
      const checked=close.map(r=>simulate(r,1024));
      if(checked.every(Boolean))best=checked.sort(cmp)[0];
    }
  }
  if(!best)return null;
  let priorityCount633=0;
  if(priority.size){
    const count=row=>row.pick.reduce((n,m)=>n+priority.has(m.group),0);
    priorityCount633=count(best);
    // Keep the normal search intact. Recheck the strongest legal priority
    // combinations even when their individual scores missed the beam.
    const locked=pool.filter(m=>priority.has(m.group)).sort((a,b)=>strength(b)-strength(a));
    const others=pool.filter(m=>!priority.has(m.group)).sort((a,b)=>strength(b)-strength(a));
    const normal=best,seenTeams=new Set();
    const accept=row=>{
      if(!row||row.missing>normal.missing)return;
      const n=count(row),q=row.q;
      if(!n||n<priorityCount633||(!only&&(q.win<.90&&q.win<normal.q.win-.05||
        normal.q.win===0&&!(q.dealt>=.9*normal.q.dealt))))return;
      if(n>priorityCount633||q.win>best.q.win||q.win===best.q.win&&
        ((q.trial.meanWinSteps??Infinity)<(best.q.trial.meanWinSteps??Infinity)||
         q.trial.meanWinSteps===best.q.trial.meanWinSteps&&cmp(row,best)<0)){
        best=row;priorityCount633=n;
      }
    };
    for(const row of ranked)accept(row);
    const legal=(pick,m)=>C.canAdd(pick,m,rule)&&
      (!m.group||pick.filter(x=>x.group===m.group).length<m.quota);
    for(let target=Math.min(4,locked.length);target>=Math.max(1,priorityCount633);target--){
      let trials=0;
      function build(pick,start){
        if(pick.length<target){
          for(let i=start;i<=locked.length-(target-pick.length)&&trials<8;i++){
            if(legal(pick,locked[i]))build(pick.concat(locked[i]),i+1);
          }
          return;
        }
        let pair=pairFor(pick);
        if(!pair)return;
        for(const m of others){
          if(pick.length===4)break;
          if(!legal(pick,m))continue;
          const next=pairFor(pick.concat(m));
          if(next){pick.push(m);pair=next}
        }
        if(!C.teamLegal(pair.concat(pick),rule))return;
        const key=pick.map(m=>order.get(m)).join(',');
        if(seenTeams.has(key))return;
        seenTeams.add(key);trials++;
        accept(simulate({pick,pair},normal.q.samples||256));
      }
      build([],0);
      if(priorityCount633>=target)break;
    }
  }
  return {...(priority.size?{priorityCount633}:{}),team:best.pick.map(m=>m.u),own:best.pair.map(m=>m.u),eligible,checked:screened.size,
    npcCount:4-best.pick.length-best.missing,unknown:best.missing,limited,approximate:true,
    ...(!best.missing?{estimate:best.q.win,samples:best.q.samples,
       meanWinSteps:best.q.trial.meanWinSteps,meanTurns:best.q.trial.meanTurns}:{})};
}
function validRows(rows,snap,overview=false,id=PCP.megaIds417[0]){
  const arc=+id===493;
  if(arc&&snap&&PCC.arcRaid873(snap).issue)return false;
  const available=snap&&PCC.bossRoster670(snap,id).byUid;
  let preset;
  function currentLoan(team){
    if(!team?.some(m=>m?.borrowed))return true;
    if(!snap)return false;
    preset??=PCC.zoneTeam164(snap,PCC.raidIds417(snap,id),id,1);
    return preset.length===6&&team.length===6&&team.every((m,i)=>m?.u===preset[i].u&&
      (!m.borrowed||JSON.stringify(m)===JSON.stringify(preset[i])));
  }
  function member(m){
    if(!m?.i||m.u==null||arc&&PCP.isGod736(m.i))return false;
    if(arc&&m.borrowed)return true; // Validated against the whole preset below.
    if(!available)return true;
    const live=available.get(String(m.u));
    return live&&m.i===live.i&&!!m.s===!!live.s&&m.l===live.l&&m.r===live.r;
  }
  const q=x=>x&&Number.isFinite(x.win)&&x.win>=0&&x.win<=1&&x.trial?.n===SAMPLES&&x.samples===SAMPLES&&
    Number.isInteger(x.trial.wins)&&x.trial.wins/SAMPLES===x.win&&Array.isArray(x.streams)&&x.streams.length===2&&
    x.streams.every(w=>Number.isFinite(w)&&w>=0&&w<=1)&&Math.abs(x.streams[0]+x.streams[1]-2*x.win)<1e-8;
  const top=(xs,n,box)=>Number.isSafeInteger(n)&&n>=0&&Array.isArray(xs)&&xs.length===Math.min(10,n)&&
    xs.every((x,j)=>Number.isInteger(x?.i)&&(!box||member(x))&&Number.isFinite(x.hit)&&x.hit>=0&&(!j||x.hit<=xs[j-1].hit))&&
    new Set(xs.map(x=>x.i)).size===xs.length;
  function ranks(r){
    const z=r.ranking;
    if(!z)return overview&&r.overview===true&&r.list?.length===0;
    const dmg=r.base.damage;
    return Array.isArray(dmg)&&dmg.length===6&&dmg.every(x=>Number.isFinite(x)&&x>=0)&&
      dmg.reduce((a,b)=>a+b,0)<=1+1e-8&&top(z.box,z.boxCount,true)&&top(z.dex,z.dexCount,false)&&
      Array.isArray(z.singles)&&z.singles.length<=10&&z.singles.every(p=>
        member(p?.from)&&p.m?.i===p.from.i&&p.m.u===p.from.u&&!!p.m.s===!!p.from.s&&
        Number.isInteger(p.j)&&p.j>=0&&p.j<6&&p.swap===(String(p.from.u)!==String(r.roster[p.j].u))&&
        Number.isInteger(p.m.r)&&p.m.r>=p.from.r&&p.m.r<=5&&Number.isInteger(p.m.l)&&p.m.l>=p.from.l&&p.m.l<=100&&
        (p.m.r>p.from.r||p.m.l>p.from.l)&&PCC.teamLegal(r.roster.with(p.j,p.m),PCC.BOSSRULE.mega)&&
        q(p.q)&&q(p.before)&&[p.big,p.gems,p.xp].every(x=>Number.isFinite(x)&&x>=0));
  }
  return Array.isArray(rows)&&rows.length===6&&rows.every((r,i)=>r?.stage===['精英 I','精英 II','精英 III','精英 IV','精英 V','异色捕获'][i]&&
    Array.isArray(r.roster)&&r.roster.length===6&&r.roster.every(member)&&PCC.teamLegal(r.roster,arc?PCC.BOSSRULE.elite:PCC.BOSSRULE.mega)&&
    (!arc||r.overview===true&&!r.ranking&&!r.list?.length&&new Set(r.roster.map(m=>String(m.u))).size===6&&currentLoan(r.roster)&&currentLoan(r.before))&&
    (!r.current||q(r.current))&&q(r.base)&&ranks(r)&&Array.isArray(r.list)&&r.list.every(p=>q(p?.q)&&Array.isArray(p.edits)&&p.edits.length&&
      p.edits.every(e=>member(e?.from)&&e.m?.u===e.from.u&&e.m.i===e.from.i&&r.roster.some(m=>m.u===e.m.u))));
}
// A level-up invalidates the fights. Partial XP only changes the number
// of candies still needed. Reprice the chosen upgrades on a cache hit.
function price(rows,rules,snap){
  if(!rules||!rows.some(r=>r.list.length||r.ranking?.singles.length))return rows;
  const by=new Map(snap.mons.map(m=>[String(m.u),m]));
  const reprice=e=>{
    const from=by.get(String(e.m.u));
    return from.x===e.from.x?e:{...e,from,...PCC.expense304(from,e.m.r,e.m.l,rules)};
  };
  return rows.map(r=>({...r,ranking:r.ranking&&{...r.ranking,singles:r.ranking.singles.map(reprice)},list:r.list.map(p=>{
    const edits=p.edits.map(reprice);
    return {...p,edits,big:edits.reduce((n,e)=>n+e.big,0)};
  })}));
}
const costKey=rows=>JSON.stringify(rows.map(r=>[r.list.map(p=>p.big),r.ranking?.singles.map(p=>p.big)]));
async function load({snap,id,day,key},{store,makeWorker,url,signal,valid,onOverview}){
  const check=()=>{if(signal.aborted||day!==PCP.ugDate()||!valid())throw Error('过期')};
  let old;
  if(key)try{old=(await store?.get(slot))?.[slot]}catch(err){swallow417('raid.load.read',err)}
  check();
  // Keep one validated entry per selectable boss. An A → B → A switch
  // must not evict A or overwrite its price with B's squad.
  const previous=old?.owner===PCP.ugOwner(snap)&&old.day===day&&old.model===MODEL?old.byBoss:{};
  const hit=old?.key===key?old:previous?.[id];
  if(key&&hit?.key===key&&validRows(hit.rows,snap,+id===493,id))return {rows:price(hit.rows,hit.rules,snap),rules:hit.rules,hit:true};
  const data=await G.PCPIdle416.execute(makeWorker,'evtworker.js',{t:'run',kind:'prep304',bid:id,snap,base:url,overview:!!onOverview},signal,({rows})=>{
    check();
    if(onOverview&&validRows(rows,snap,true,id))onOverview(rows);
  });
  check();
  const rows=data?.rows;
  if(Array.isArray(rows)&&!rows.length)return {rows};
  if(!validRows(rows,snap,+id===493,id))throw Error('缺少完整对战结果');
  if(key)try{
    const byBoss={...previous};
    if(old?.id&&old.id!==id&&old?.owner===PCP.ugOwner(snap)&&old.day===day&&old.model===MODEL&&(+old.id===493||PCP.megaIds417.includes(+old.id)))
      byBoss[old.id]={key:old.key,rows:old.rows,rules:old.rules};
    delete byBoss[id];
    await store?.set({[slot]:{model:MODEL,owner:PCP.ugOwner(snap),day,id,key,rows,rules:data.rules,byBoss}});
  }catch(err){swallow417('raid.load.store',err)}
  check();
  return {rows,rules:data.rules,hit:false};
}
function rank(r){
  return [...r.list].sort((a,b)=>b.q.win-a.q.win||a.gems-b.gems||a.big-b.big||'低中高'.indexOf(a.label)-'低中高'.indexOf(b.label));
}
const points=(q,base)=>{
  const wins=q.trial.wins-base.trial.wins;
  return (wins>0?'+':wins<0?'−':'')+Math.round(Math.abs(wins)*10000/SAMPLES)/100+' 个百分点';
};
function improved(q,base){
  return q.win>base.win&&q.streams.every((w,i)=>w>base.streams[i]);
}
function training458(r){
  const singles=(r.ranking?.singles||[]).slice().sort((a,b)=>b.q.win-a.q.win||a.gems-b.gems||a.big-b.big);
  // Don't recommend paying to train a reserve if just swapping it in
  // does as well. Both independent streams must improve.
  const free=singles.filter(p=>p.swap&&improved(p.before,r.base)).sort((a,b)=>b.before.win-a.before.win)[0];
  const baseline=free?.before||r.base;
  const best=singles.find(p=>improved(p.q,baseline)&&improved(p.q,p.before)&&improved(p.q,r.base));
  return {singles,best,free};
}
function advice458(detail,r,add,nm){
  const z=r.ranking;
  if(!z)return;
  const {singles,best,free}=training458(r);
  const team=r.roster.map((m,j)=>({...m,j,hit:r.base.damage[j]})).sort((a,b)=>b.hit-a.hit||a.j-b.j);
  const percent=x=>Math.round(x*10000)/100+'%';
  const notes='color:#b5c6dc;font-size:12px;line-height:1.55';
  const summary='cursor:pointer;min-height:40px;line-height:1.5;padding:10px 0 6px;color:#d8e7ff;font-weight:650';
  const group=add(detail,'div',null,'display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,245px),1fr));gap:7px;min-width:0');
  const top=add(group,'div',null,'min-width:0;background:#242f45;border:1px solid #3a4963;border-radius:12px;padding:10px 12px');
  top.dataset.rank458='';add(top,'div','本队场均直接伤害最高',notes);
  add(top,'b',team[0].hit>0?nm(team[0])+'  ·  '+percent(team[0].hit)+' 首领血量':'本队没有造成直接伤害','display:block;font-size:16px;color:#ffda81;line-height:1.65');
  for(const [label,first] of [['可用单击第一',z.box[0]],['图鉴单击第一',z.dex[0]]]){
    if(!first?.hit)continue;
    const row=add(top,'div',null,'display:flex;justify-content:space-between;gap:6px;margin-top:3px;align-items:baseline');
    add(row,'span',label,notes);
    add(row,'b',nm(first)+' · '+percent(first.hit),'color:#e2edff;text-align:right');
  }
  const card=add(group,'div',null,'min-width:0;background:#16333b;border:1px solid #28555b;border-radius:12px;padding:10px 12px');
  card.dataset.train458='';
  const steps=p=>p.from.l+' 级 '+p.from.r+' 阶 → '+p.m.l+' 级 '+p.m.r+' 阶';
  const cost=p=>p.gems+' 宝石 · 约 '+p.big+' 颗特大糖';
  const exchange=p=>p.swap?'换下 '+nm(r.roster[p.j]):'原队第 '+(p.j+1)+' 位';
  const names=p=>nm(p.m)+' · '+exchange(p);
  const lead='display:block;color:#85f3da;font-size:16px;line-height:1.55';
  add(card,'div','只练一只',notes);
  if(best){
    add(card,'b','优先练 '+nm(best.m),lead);
    add(card,'div',exchange(best)+' · '+steps(best));
    add(card,'b',pct(r.base)+' → '+pct(best.q)+'　'+points(best.q,r.base),'color:#94f6df');
    if(best.swap)add(card,'div','只换人 '+pct(best.before)+' · 练后再增 '+points(best.q,best.before),notes);
    add(card,'div',cost(best),notes);
  }else if(free){
    add(card,'b','先换上 '+nm(free.from),lead);
    add(card,'div',exchange(free)+' · 不用培养');
    add(card,'div',pct(r.base)+' → '+pct(free.before)+'　'+points(free.before,r.base));
  }else{
    const full=r.roster.every(m=>m.l>=100&&m.r===5);
    add(card,'b',r.base.win===1?'先用这队':'暂时不用升',lead);
    add(card,'div',r.base.win===1?'4,000 场全胜，未观察到提升空间。':
      (full?'六只均已 100 级、5 阶。':'')+(singles.length?'单练未能在两组复测中都提高胜率。':'当前没有能升的入围成员。'));
    if(singles.length)add(card,'div','已复核 '+singles.length+' 种单练方案',notes);
  }
  const expand=add(detail,'details',null,'min-width:0;border-bottom:1px solid #364158');
  add(expand,'summary','查看个人排名和培养对比',summary);
  const nav=add(expand,'div',null,'display:flex;gap:5px;margin:5px 0 10px');
  nav.setAttribute('role','group');nav.setAttribute('aria-label','个人排名范围');
  const chart=add(expand,'div',null,'display:grid;gap:6px;margin:6px 0 12px');
  chart.dataset.chart458='';
  const tabs=[['本队',team],['可用前十',z.box],['图鉴前十',z.dex]];
  const buttons=tabs.map(([title],k)=>{
    const b=add(nav,'button',title,'flex:1;min-width:0;min-height:40px;padding:4px;border:1px solid #445470;border-radius:9px;font:inherit;cursor:pointer');
    b.type='button';b.dataset.rankTab458=String(k);
    b.onclick=e=>{e.preventDefault();e.stopPropagation();select(k)};
    return b;
  });
  function select(k){
    buttons.forEach((b,i)=>{
      b.setAttribute('aria-pressed',String(i===k));
      b.style.background=i===k?'#17605a':'#26354b';b.style.color=i===k?'#c3ffef':'#d2def2';
    });
    chart.replaceChildren();
    const rows=tabs[k][1],max=rows[0]?.hit||1;
    add(chart,'div',k===0?'按每场直接伤害占首领总血量的比例排名，不计中毒、灼伤和溢出伤害。':
      (k===1?'可用的 '+z.boxCount+' 种形态 · 按现有等级、阶级、异色、口味和禁招。':
        '共 '+z.dexCount+' 种形态 · 假设均为普通色、100 级、5 阶、无口味加成且不禁招。')+
      '同档单击伤害估计已计命中和暴击，不代表整队胜率。',notes);
    rows.forEach((m,i)=>{
      const line=add(chart,'div',null,'display:grid;grid-template-columns:20px minmax(0,1fr) auto;align-items:center;gap:7px;min-height:33px;font-variant-numeric:tabular-nums');
      add(line,'b',String(i+1),i===0?'color:#ffda81':'color:#aac0df');
      const main=add(line,'div');
      add(main,'span',nm(m)+(k===0?' · '+(m.j+1)+' 号位':k===1?' · '+m.l+' 级 '+m.r+' 阶':''),'color:#e6efff');
      const bar=add(main,'div',null,'height:4px;background:#344057;border-radius:4px;margin-top:3px');
      add(bar,'div',null,'height:4px;border-radius:4px;background:'+(i?'#68cbbd':'#ffcf77')+';width:'+Math.min(100,100*m.hit/max)+'%');
      add(line,'b',percent(m.hit),'color:#cadcf3');
    });
  }
  expand.ontoggle=()=>{if(expand.open&&!chart.childElementCount)select(0)};
  if(singles.length){
    add(expand,'b','单练后的整队胜率','color:#b2eadf');
    for(const p of singles){
      const box=add(expand,'div',null,'padding:8px 0;border-top:1px solid #35445a');
      add(box,'b',names(p));
      add(box,'div',steps(p)+' · '+cost(p),notes);
      add(box,'div',(p.swap?'只换 '+pct(p.before)+' · ':'')+'练后 '+pct(p.q)+' · 较首选队 '+points(p.q,r.base),
        p===best?'color:#84f2d8':'color:#c0cde1');
    }
    add(expand,'p','每个方案复核 4,000 场。只有两组都提高才建议投入。替补先筛选合法位置，最多复核四只，未穷举全箱组合。',notes);
  }
}
function paint(host,rows,{name,id,snap,stage,asset,head,title,onSelect,teamHTML}){
  const arc=+id===493?PCC.arcRaid873(snap):null;
  const progress=arc?{t:arc.stage==='normal'?0:arc.stage==='done'||arc.stage==='capture'?5:Number(arc.stage)-1,
    mcCaught:arc.stage!=='normal',cx:{caught:arc.stage==='done'}}:snap.elite?.[PCC.bossZone(+id)];
  const at=Math.min(5,Math.max(0,Number.isInteger(stage)?stage:+(progress?.r?.t??progress?.t)||0));
  const add=(where,tag,text,styles='')=>{
    const el=document.createElement(tag);if(text!=null)el.textContent=text;
    if(styles)el.style.cssText=styles;
    where.append(el);return el;
  };
  const root=document.createDocumentFragment();
  if(!rows?.length){add(root,'div','空闲队员不足六只');host.replaceChildren(root);return}
  const nm=m=>(m.s?'✨':'')+name(m.i);
  const info=add(root,'div',null,'margin:6px 0;color:#b7cbe3;font-size:12px;line-height:1.5');
  add(info,'span',arc?'阿尔宙斯 · 每队模拟 4,000 场 · 选择档位看出战顺序':rows[0].overview?'每队模拟 4,000 场 · 正在复核个人排名和培养收益…':'每队模拟 4,000 场 · 箭头后为换人或培养后的胜率');
  if(progress?.cx?.caught)add(info,'div','异色已捕获');
  else if(!progress?.mcCaught&&!(progress?.r?.t??progress?.t))add(info,'div','先捕获普通形态');
  // The six buttons never move. Only the one shared detail below them changes.
  const nav=add(root,'div',null,'display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:4px');
  nav.setAttribute('role','group');nav.setAttribute('aria-label','选择团战档位');
  const body=add(root,'div',null,'padding:8px 0 3px;display:grid;grid-template-columns:minmax(0,1fr);gap:6px;font-size:13px;line-height:1.5;overflow-wrap:anywhere;color:#e1ebfa;font-variant-numeric:tabular-nums');
  body.dataset.raidTeam440='';
  const tabs=rows.map((r,i)=>{
    const {best:single,free}=training458(r);
    const first=single?.q||free?.before||r.base;
    const plans=rank(r),best=plans.find(p=>improved(p.q,first));
    const next=best?.q||first;
    const toggle=add(nav,'button',null,'display:grid;gap:2px;place-content:center;min-height:50px;min-width:0;padding:4px 1px;border-radius:8px;cursor:pointer;font:600 12px/1.4 system-ui;white-space:normal;text-align:center;overflow-wrap:anywhere');
    toggle.type='button';toggle.dataset.tier417=String(i+1);
    add(toggle,'span',arc?r.stage:(i+1)+' 档 · '+(i===5?'异色捕获':i===2?'边框':'宝石'));
    add(toggle,'span',pct(r.base)+(next!==r.base?' → '+pct(next):''),'font-variant-numeric:tabular-nums;letter-spacing:-.25px');
    toggle.onclick=e=>{e.preventDefault();e.stopPropagation();select(i)};
    return {toggle,best,plans,next};
  });
  let active=-1;
  function select(i){
    if(active===i)return;
    active=i;
    for(const [j,{toggle}] of tabs.entries()){
      toggle.setAttribute('aria-pressed',String(i===j));
      toggle.style.color=i===j?'#abffea':'#e2edff';
      toggle.style.background=i===j?'#143e41':'#26354b';
      toggle.style.border='1px solid '+(i===j?'#61ddbe':'#445470');
    }
    const r=rows[i],{best,plans,next}=tabs[i];
    const saved=r.savedBest&&r.current&&r.before?.some(m=>m.borrowed);
    if(head)head.textContent=title+' · '+(i+1)+' 档胜率 '+(saved?pct(r.current)+' · 保留好友预设':pct(r.base)+(next!==r.base?' → '+pct(next):''));
    const detail=document.createDocumentFragment();
    const hero=add(detail,'div',null,'display:flex;flex-wrap:wrap;align-items:baseline;gap:4px 10px;margin:4px 0;font-variant-numeric:tabular-nums');
    if(saved)add(hero,'b','建议保留好友预设 · '+pct(r.current)+PCC.bossPace514(r.current),'color:#a2e9de;flex-basis:100%');
    add(hero,'b',(arc?r.stage:(i+1)+' 档')+' · '+(r.roster.some(m=>m.borrowed)?'保留好友预设':r.before?.some(m=>m.borrowed)?'自有队':r.useAlt?'首选队':'保留现队'),'color:#e3eefe;font-size:14px');
    add(hero,'strong',pct(r.base),'font-size:24px;line-height:1.2;color:#81ebd4');
    add(hero,'span',r.base.trial.wins+' / 4,000 胜'+PCC.bossPace514(r.base),'color:#bfcee5');
    if(r.current&&r.useAlt&&!saved)add(hero,'span','现队 '+pct(r.current)+PCC.bossPace514(r.current)+'（'+r.current.trial.wins+' 胜）'+(r.base.win===r.current.win?' · 胜率持平':' · '+points(r.base,r.current)),'color:#a2e9de');
    advice458(detail,r,add,nm);
    if(best)add(detail,'div','组合培养可达 '+pct(best.q)+' · '+points(best.q,r.base)+'，详见队伍下方','color:#aaf2dc');
    add(detail,'b','出战顺序','font-size:13px;color:#ceddf2;margin-top:3px');
    if(teamHTML)add(detail,'div').innerHTML=teamHTML(r.roster);
    else{
      const squad=add(detail,'div',null,'display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:4px');
      for(const [j,m] of r.roster.entries()){
        const cell=add(squad,'div',null,'text-align:center;min-width:0');
        const img=add(cell,'img');img.alt=nm(m);img.title=img.alt;img.loading='lazy';img.width=img.height=32;img.className='spr';
        img.src=asset(m);img.style.cssText='display:block;margin:auto;image-rendering:pixelated;object-fit:contain';
        add(cell,'div',(j+1)+' '+nm(m));
        add(cell,'small',m.l+' 级 · '+m.r+' 阶','color:#b7cbe3');
      }
    }
    if(r.before?.some(m=>m.borrowed)){
      add(detail,'span',arc?'现队含好友借宠，上方六只为自有队。':'现队含好友借宠，培养方案仅按自有队计算。');
    }else if(r.useAlt&&r.before?.length){
      const out=r.before.filter(m=>!r.roster.some(n=>n.u===m.u)),into=r.roster.filter(m=>!r.before.some(n=>n.u===m.u));
      if(r.current?.win===r.base.win)add(detail,'span',PCC.bossFaster514(r.base,r.current,SAMPLES)?'两队模拟均全胜，首选队平均更快':'与现队胜率相同，按伤害和回合选队');
      if(out.length)add(detail,'span','换下 '+out.map(nm).join('、')+'，换上 '+into.map(nm).join('、'));
      else add(detail,'span','按上图顺序出战');
    }
    if(arc&&i===5)add(detail,'span',progress.cx.caught?'本期异色已捕获':'每胜一球，每球捕获率 1%。');
    else if(i===5){
      const c=PCP.megaCapture640(snap,id,true);
      add(detail,'span',c.caught?'异色已捕获':'异色已投 '+c.tries+' 球 · 下一球 '+Math.round(c.rate*1000)/10+'%'+(c.pity>0?'（含保底）':''));
    }
    else if((progress?.r?.t??progress?.t)>i)add(detail,'span','已通过这一档');
    let extra;
    for(const p of plans){
      const better=p.q.win>r.base.win;
      if(p!==best&&!extra){
        const more=add(detail,'button','其他培养方案','justify-self:start;cursor:pointer;min-height:32px;border:1px solid #49617b;border-radius:7px;background:#223952;color:#d4eaff;padding:3px 8px;font:inherit');
        more.type='button';more.setAttribute('aria-expanded','false');
        extra=add(detail,'div',null,'margin:3px 0');extra.hidden=true;
        more.onclick=()=>{extra.hidden=!extra.hidden;more.setAttribute('aria-expanded',String(!extra.hidden));more.textContent=extra.hidden?'其他培养方案':'收起其他方案'};
      }
      const plan=add(p===best?detail:extra,'div',null,'border-left:2px solid '+(better?'#51dbc3':'#516079')+';padding-left:6px;color:'+(better?'#aaf2dc':'#b6c6db'));
      add(plan,'b',p.label+'配 '+pct(p.q)+' · '+points(p.q,r.base)+' · '+p.gems+' 宝石 · 约 '+p.big+' 颗特大糖');
      for(const {from,m} of p.edits)add(plan,'div',nm(m)+' '+from.r+' 阶 '+from.l+' 级 → '+m.r+' 阶 '+m.l+' 级');
    }
    const why=add(detail,'details');
    add(why,'summary','查看排名依据','cursor:pointer;padding:4px 0');
    add(why,'div','可用队伍按胜率、平均伤害、较少回合依次比较，完全相同保留现队。'+(arc?'':'培养方案同胜率先省宝石，再省糖。'));
    add(why,'div','两组各 2,000 场 · '+r.base.streams.map(win=>pct({win})).join(' / '));
    body.replaceChildren(detail);onSelect?.(i,r);
  }
  host.replaceChildren(root);select(at);
}
// Native split raids choose the last occupied seat of a full side at
// pointer-down, regardless of the drop point. Put an outgoing member there
// first. Otherwise the next drop would evict a member we just installed.
function raidMove530(before,wanted){
  const guest=u=>String(u).startsWith('f:');
  for(const lent of [false,true]){
    const next=wanted.find(u=>guest(u)===lent&&!before.includes(u));
    if(!next)continue;
    const seats=[];
    for(let i=0;i<before.length;i++)if(before[i]&&guest(before[i])===lent)seats.push(i);
    const cap=lent?4:2;
    if(seats.length>cap)throw Error('团战分栏人数发生变化');
    const out=seats.find(i=>!wanted.includes(before[i]));
    if(seats.length===cap){
      const last=seats[cap-1];
      if(out==null)throw Error('团战名额不足');
      return {uid:wanted.includes(before[last])?before[out]:next,to:last};
    }
    const to=out??before.indexOf('');
    if(to<0)throw Error('没有可用的团战空位');
    return {uid:next,to};
  }
  // Reordering already seated members is a native insertion, not a replacement.
  const i=wanted.findIndex((uid,i)=>uid!==before[i]);
  return i<0?null:{uid:wanted[i],to:i};
}
G.PCMega417={arc878,raidMove530,friends472,signature,load,paint,price,costKey,validRows,daily,rank,training458,points};
})(globalThis);
