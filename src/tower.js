(function (root) {
  'use strict';
  const build = '2df7d0f5fb';
  if (!root.createTowerEngine && typeof module !== 'undefined' && module.exports) require('./tower-engine.js');
  let catalog,catalog184;
  const tower = () => (catalog ||= root.createTowerEngine(Math, Date).Tower);
  const weekKey = (time = Date.now()) => {
    const date = new Date(time);
    date.setUTCDate(date.getUTCDate() - (date.getUTCDay() + 6) % 7);
    return date.toISOString().slice(0, 10);
  };
  // Match Tower.newRun's allMons + underMons order, including tied stats.
  // A linked destination group is excluded regardless of which side is open.
  function pool(snap) {
    const home=[],under=[],seen=new Set(),to=snap.towerInput?.to;
    for(const m of snap.mons){
      const region=m.towerRegion==='kanto2'?'johto':m.towerRegion||'kanto';
      if(m.towerLocked||m.link89===true||to&&region===to||m.u==null||seen.has(String(m.u)))continue;
      const list=!m.w||m.w==='box'||m.w==='candy'?home:/^under\d+$/.test(m.w)?under:null;
      if(list){seen.add(String(m.u));list.push(m)}
    }
    return home.concat(under);
  }
  const switching = snap => (snap.autoSwitch ?? snap.training?.autoSwitch) !== false;
  const inputs = snap => JSON.stringify([build, switching(snap), snap.towerInput, snap.dexShiny, new Date(snap.lastTick || Date.now()).getHours(),
      pool(snap).map(mon => [mon.u, mon.i, mon.l, mon.r, mon.s, mon.taste, mon.towerBan || mon.b, mon.towerRegion, mon.w])]);
  const signature = snap => {
    const input=inputs(snap);
    let hash = 2166136261;
    for (let index = 0; index < input.length; index++) hash = Math.imul(hash ^ input.charCodeAt(index), 16777619);
    return hash >>> 0;
  };
  function stateOf(engine, snap) {
    const state = engine.Game.freshState();
    state.trainer = {};
    for(const id of snap.dexShiny||[])state.dex[id]={caught:1,shiny:true};
    for(const m of snap.mons)if(m.s)state.dex[m.i]={caught:1,shiny:true};
    state.autoSwitch = switching(snap);
    state.mons = pool(snap).map(mon => ({uid:mon.u, id:mon.i, level:mon.l, rank:mon.r,
      shiny:!!mon.s, taste:mon.taste, ban:mon.towerBan || mon.b, reg:mon.towerRegion}));
    engine.Game.sandbox(state, () => {
      const adventure = engine.Adventure.ensure();
      adventure.chapter = snap.towerInput?.chapter ?? 0;
      adventure.unlocked = snap.towerInput?.unlocked ?? engine.STORY.CHAPTERS.length;
    });
    if (snap.towerInput?.to) state.link = {to:snap.towerInput.to};
    return state;
  }
  function indexTeam(engine) {
    const {Tower, CONFIG} = engine;
    const available = limit => {
      const run = Tower.run(), result = [];
      if (!run) return result;
      const need = CONFIG.TOWER.MARGIN==null?-Infinity:Tower.levelOf(run.floor)-CONFIG.TOWER.MARGIN;
      for (const mon of run.mons) {
        if (mon.level >= need && (mon.hp == null || mon.hp > 0)) result.push(mon.uid);
        if (result.length === limit) break;
      }
      return result;
    };
    Tower.team = () => available(CONFIG.TEAM_SIZE);
    Tower.left = () => available(Infinity).length;
  }
  // One engine per tower trial. Reuse only stable move inputs in this run.
  // Damage, targeting, HP, effects and dice are always evaluated by the engine.
  function cacheTowerMoves140(game){
    for(const key of ['movePower','moveAcc','minPower']){
      const raw=game[key],learn=Object.create(null),normal=Object.create(null);
      game[key]=function(id,m){
        const map=m?.learn?learn:normal;
        return map[id]??=raw.call(this,id,m);
      };
    }
    const learnOf=game.learnOf,cache=new WeakMap();
    game.learnOf=function(m){
      const prev=cache.get(m);
      if(prev&&prev.i===m.id&&prev.l===m.level&&prev.b===m.ban&&prev.learn===m.learn)return prev.value;
      const value=learnOf.call(this,m);
      cache.set(m,{i:m.id,l:m.level,b:m.ban,learn:m.learn,value});
      return value;
    };
  }
  // Training and combined training can request an identical trial. A trace
  // must still emit every event. Include shiny bench members excluded by pool.
  const trials176=new Map(),openings176=new Map();
  function run(snap,week,seed,observe,until=Infinity){
    if(observe||!snap.lastTick||!Number.isSafeInteger(seed)||typeof structuredClone!=='function')
      return trial176(snap,week,seed,observe,until);
    if(Date.now()>=until)throw Error('timeout');
    const key=JSON.stringify([snap.seed,week,seed,snap.lastTick,inputs(snap),snap.mons.filter(m=>m.s).map(m=>m.i)]);
    if(trials176.has(key))return structuredClone(trials176.get(key));
    // Re-run official selection after an upgrade. An unchanged starting
    // roster, dex, chapter, phase and seed gives the very same trial.
    let opening;
    const result=trial176(snap,week,seed,observe,until,(run,clock,state)=>{
      opening=JSON.stringify([snap.seed,week,seed,clock,switching(snap),snap.towerInput,state.dex,run.mons]);
      const hit=openings176.get(opening);
      return hit&&structuredClone(hit);
    });
    if(opening&&!openings176.has(opening)){
      if(openings176.size>=12)openings176.delete(openings176.keys().next().value);
      openings176.set(opening,structuredClone(result));
    }
    if(trials176.size>=16)trials176.delete(trials176.keys().next().value);
    trials176.set(key,structuredClone(result));
    return result;
  }
  function trial176(snap, week, seed, observe, until=Infinity,lookup=null,live=null) {
    const time = snap.lastTick || Date.now();
    const clock = time + Date.parse(week) - Date.parse(weekKey(time));
    const dice = Object.create(Math);
    let stream = seed;
    dice.random = () => (stream = (Math.imul(stream, 1664525) + 1013904223) >>> 0) / 4294967296;
    const engine = root.createTowerEngine(dice, class extends Date {static now() {return clock;}});
    const {Game, Tower, Adventure, DAYTIME} = engine;
    const state = stateOf(engine, snap);
    indexTeam(engine);
    cacheTowerMoves140(Game);
    return Game.sandbox(state, () => {
      if(Tower.weekKey()!==week)throw Error('tower week');
      if(live){
        const point=structuredClone(live);
        state.tower={run:point.run};
        Object.assign(state.adv,point.adv,{paused:false});
        if(Tower.run()!==point.run)throw Error('tower resume');
        Tower.resume();
      }else if(!Adventure.startTower(true))throw new Error('tower start');
      const repeated=lookup?.(Tower.run(),clock,state);
      if(repeated)return repeated;
      const roster = Tower.run().mons.map(mon => mon.src);
      const firstFloor=new Map(),losses=new Set();
      let floor=Tower.run().floor;
      const enter=uid=>{
        const src=Tower.runMon(uid)?.src;
        if(src!=null&&!firstFloor.has(src))firstFloor.set(src,floor);
      };
      const team = Tower.team().map(uid => Tower.runMon(uid).src);
      const ids = Tower.team().map(uid => Tower.runMon(uid).id);
      const eligible = Tower.fit(), phase = DAYTIME.phase().key, theme = Tower.themeOf(1);
      let actions = 0, doubles = 0, bossDoubles = 0, endStream;
      if (observe) {
        const finish = Tower.finish;
        Tower.finish = () => {endStream = stream; return finish();};
      }
      stream = seed;
      while (state.adv.tower) {
        if(!(actions%64)&&Date.now()>=until)throw Error('timeout');
        if (++actions > 100000) throw new Error('tower tick limit');
        const events = Adventure.tick();
        if (observe) observe(events, engine, endStream ?? stream);
        for (const event of events) {
          if(event.type==='battleStart'){
            floor=event.node?.tower||floor;
            for(const uid of event.allies||[])enter(uid);
          }
          if((event.type==='send'||event.type==='attack')&&event.side==='ally')enter(event.uid);
          if(event.type==='allyKo'){enter(event.uid);losses.add(event.uid)}
          if (event.type === 'battleStart' && event.slots === 2) {
            doubles++;
            if (event.node.boss) bossDoubles++;
          }
          if (event.type === 'towerEnd') return {floor:event.floor, seed, actions, doubles, bossDoubles,
            ms:actions * engine.CONFIG.STEP_MS, gameMs:actions * (engine.CONFIG.ACTION_MS || 2800), roster, team, ids, eligible, bench:eligible-team.length,
            entered:[...firstFloor],knockedOut:losses.size,openingLimit:engine.CONFIG.TEAM_SIZE,
            phase, theme, maxDex:Tower.maxDex()};
        }
      }
      throw new Error('missing towerEnd');
    });
  }
  // Keep only deterministic trials from the most recent roster and clock.
  let recentKey, recent=[];
  function simulate(snap, week, pace, samples, progress, deadline=Infinity) {
    const start = Date.now();
    if (!Number.isSafeInteger(samples) || samples < 1) throw new Error('invalid samples');
    const key=week+'|'+(snap.lastTick||Date.now())+'|'+inputs(snap);
    if(key!==recentKey){recentKey=key;recent=[]}
    const runs = [], clock=()=>root.performance?.now?.()??Date.now(), t0=clock();
    for(let index=0;index<samples;index++){
      // Only count complete runs. Leave room for the final simulation.
      if(index>0&&(clock()-t0)*(index+1)/index>25500)break;
      if(index&&Date.now()+(clock()-t0)/index>=deadline-450)break;
      const result = recent[index] || run(snap, week, index+1,null,deadline-200);
      if(index<32)recent[index]=result;
      progress?.(index+1);
      runs.push(result);
    }
    samples=runs.length;
    const floors = runs.map(result => result.floor);
    runs.sort((left, right) => left.floor-right.floor);
    const quantile = fraction => runs[Math.floor((samples-1)*fraction)].floor;
    const median = runs[Math.floor(samples/2)];
    const floor = (median.floor + quantile(.5))/2;
    return {...median,roster:median.roster.slice(),team:median.team.slice(),ids:median.ids.slice(), kind:'tower', model:4, build, week, samples, floors, range:[quantile(.1),quantile(.9)],
      autoSwitch:switching(snap), autoOrder:true, signature:signature(snap), pace,
      floor, msCalc:Date.now()-start, at:Date.now()};
  }
  function plan(snap, week = weekKey(snap.lastTick || Date.now()), pace = 2.5, samples = 11, progress, deadline) {
    return simulate(snap,week,pace,samples,progress,deadline);
  }
  // Rank all possible promotions, even underlevelled reserves and duplicates.
  // The tower still builds and de-duplicates the entire roster on every replay.
  function trainingOrder(snap,first){
    const engine=root.createTowerEngine(Math,Date),state=stateOf(engine,snap);
    const available=pool(snap).filter(m=>m.l<100||(m.r||0)<5);
    const by=new Map(available.map(m=>[m.u,m]));
    const opening=new Set(first.team),late=first.entered.filter(([u])=>!opening.has(u)).reverse();
    const full=engine.Game.sandbox(state,()=>{
      const sum=m=>Object.values(engine.Game.statsOf(m)).reduce((a,b)=>a+b,0);
      return state.mons.filter(m=>by.has(m.uid)).map(m=>{
        const current=sum({...m,src:m.uid,uid:'t:'+m.uid});
        const total=sum({...m,src:m.uid,uid:'t:'+m.uid,level:100,rank:5});
        return {u:m.uid,total,gain:total-current};
      });
    });
    const top=full.sort((a,b)=>b.total-a.total||b.gain-a.gain).map(x=>x.u);
    const uplift=full.sort((a,b)=>b.gain-a.gain||b.total-a.total).map(x=>x.u);
    const queues=[top,late.map(([u])=>u),uplift,first.roster].map(q=>q.filter(u=>by.has(u)));
    const order=new Set();
    for(let i=0;i<Math.max(...queues.map(q=>q.length));i++)for(const q of queues)if(i<q.length)order.add(by.get(q[i]));
    return [...order];
  }
  // This path never shares a cache with a fresh start. Every trial owns its HP and battle queue.
  function checkpoint184(S){
    const r=S?.tower?.run,a=S?.adv;
    if(!r||!Number.isSafeInteger(r.floor)||r.floor<1||!Array.isArray(r.mons)||!r.mons.length||
       !a?.tower||(a.tower.kind||'tower')!=='tower'||a.nodes?.[a.node]?.tower!==r.floor)return null;
    return {run:{week:r.week,floor:r.floor,ms:r.ms||0,mons:r.mons,plated:r.plated,log:[]},
      adv:{tower:a.tower,node:a.node,nodes:a.nodes,battle:a.battle||null}};
  }
  function compare184(snap,week,live,until=Infinity){
    const start=live?.run.floor||1,auto=switching(snap),pairs=[[],[]],begin=Date.now();
    if(live&&(live.run.week!==week||start!==snap.tower?.runFloor||!live.run.mons.every(m=>m.uid!=null&&m.src!=null&&m.id&&m.level)))throw Error('invalid checkpoint');
    for(let i=1;i<=11;i++){
      if(i>1&&Date.now()+(Date.now()-begin)/(i-1)>until-400)break;
      const test=enabled=>trial176({...snap,autoSwitch:enabled},week,i,null,until-200,null,live).floor;
      try{
        const current=test(auto),other=test(!auto);
        if(Math.min(current,other)<start-1)throw Error('invalid floor');
        pairs[0].push(current);pairs[1].push(other);
      }catch(e){if(e.message==='timeout'&&pairs[0].length)break;throw e}
    }
    const summarize=values=>{
      const a=values.slice().sort((x,y)=>x-y),n=a.length;
      return {median:(a[(n-1)>>1]+a[n>>1])/2,min:a[0],max:a[n-1],hits:a.filter(x=>x>=200).length};
    };
    return {start,auto,n:pairs[0].length,current:summarize(pairs[0]),other:summarize(pairs[1]),
      alive:live?.run.mons.filter(m=>m.hp==null||m.hp>0).length,roster:live?.run.mons.length,
      turn:live?.adv.battle?.turn,ms:live?.run.ms};
  }
  root.PCT = {group184:id=>(catalog184??=root.createTowerEngine(Math,Date).Game).singleOf(id)||id,checkpoint184,compare184,trainingOrder,bpOf:f=>tower().bpOf(f),steps:f=>tower().steps(f),weekKey, signature, pool, plan, run, RULES:{SPEED_PACE:2.5}, set() {},
    ZH:{normal:'一般',fire:'火',water:'水',grass:'草',electric:'电',ice:'冰',fighting:'格斗',poison:'毒',ground:'地面',flying:'飞行',psychic:'超能力',bug:'虫',rock:'岩石',ghost:'幽灵',dragon:'龙',dark:'恶',steel:'钢',fairy:'妖精'},
    floorOf:(week, floor) => tower().floorOf(floor, week),
    themeOf:(floor, week) => tower().themeOf(floor, week),
    poolOf:theme => tower().poolOf(theme).map(mon => mon.id),
    levelOf:floor => tower().levelOf(floor), isBoss:floor => tower().isBoss(floor),
    rankPtsOf:(floor, boss) => tower().rankPtsOf(floor, boss),
    ranksOf:(points, size) => tower().ranksOf(points, size),
    ready:() => typeof root.createTowerEngine === 'function',
    best:(mons, bonus, options={}) => plan({mons, autoSwitch:options.autoSwitch, lastTick:options.lastTick}, options.week, options.pace, options.samples)};
})(globalThis);
