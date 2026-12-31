'use strict';
const noon=new Date(2026,11,13,12).getTime();
let clock=noon;
Date.now=()=>clock;
importScripts((self.__PCP_BASE||'')+'turn-order.js',(self.__PCP_BASE||'')+'candy-engine.js');
// Equal speeds draw once per comparison. Use this browser's native builtin
// without letting the hot loop switch to a different inlined small-array
// algorithm partway through the same batch of simulated battles.
const sortCandy654=(queue,roll)=>Reflect.apply(Array.prototype.sort,queue,[(a,b)=>b.spe-a.spe||roll()-.5]);
const {Game,Adventure,CONFIG,WEATHER}=giantEngine;
WEATHER.force('clear');
const originalCap=giantEngine.STORY.levelCap;
let capKey,capValue;
giantEngine.STORY.levelCap=function(adv){
  const key=JSON.stringify([adv?.unlocked,adv?.badges]);
  if(key!==capKey){capKey=key;capValue=originalCap.call(this,adv)}
  return capValue;
};
const minimum=70,trainMinimum=70,trials=32;
function strength(mon){
  const stats=Game.statsOf(mon),move=Game.mainMove(mon);
  const attack=move.cat==='phys'?stats.atk:stats.spa;
  const stab=Game.DEX[mon.id].types.includes(move.type)?1.5:1;
  const damage=(2*mon.level/5+2)*move.power*attack*move.acc*stab/5000;
  return Math.sqrt(damage*Game.maxHp(mon)*Math.sqrt(stats.def*stats.spd));
}
function select(state){
  const reference=strength({id:73821,level:100,rank:5}),potentialByForm=new Map(),picked=[];
  for(const [index,mon] of state.mons.entries()){
    const key=mon.id+':'+mon.shiny;
    if(!potentialByForm.has(key)){
      const full={...mon,level:100,rank:5,ban:[]};
      potentialByForm.set(key,Math.max(...['atk','def','spa','spd','spe'].map(stat=>
        strength({...full,taste:{up:{[stat]:CONFIG.TASTES.MAX}}}))));
    }
    const potential=potentialByForm.get(key),power=100*potential/reference;
    const training=potential?Math.min(100,100*strength(mon)/potential):null;
    const fav=!!mon.fav,why=power>=minimum?'power':training>=trainMinimum?(fav?'trained+fav':'trained'):fav?'fav':null;
    if(why)picked.push({index,name:giantNames[mon.id],power:+power.toFixed(2),training:training==null?null:+training.toFixed(2),fav,why,adjusted:state.road.slice(1).includes(mon.uid)});
  }
  return picked.sort((left,right)=>right.power-left.power||left.index-right.index);
}
function prepare(input){
  const modern=input.client640===true;
  if(giantEngine.client640!==modern){
    giantEngine.client640=modern;
    self.PCPCombatCore569?.applyMoves736?.(giantEngine);
  }
  const mons=input.mons.map(mon=>({uid:mon.u,id:mon.i,level:input.mode==="candy"?Math.min(100,mon.l):mon.l,xp:mon.x,rank:mon.r,shiny:!!mon.s,taste:mon.taste,ban:mon.b,fav:mon.fav,
    ...(modern&&(mon.i===493||mon.i>=49301&&mon.i<=49317)&&!String(mon.u).startsWith('f:')?
       {god736:mon.god736??input.god736??0}:{})}));
  const state=Object.assign(Game.freshState(),{mons,road:input.team,team:input.team,trainer:input.seed,wildN:input.wildN,autoSwitch:input.autoSwitch,buffs:input.buffs,items:input.items});
  const {stones,gifts,townAt,townAny}=input.giantContext||{};
  state.stonesFound=stones||{};
  state.roam=input.roam;
  state.buddy.uid=input.buddy;
  state.buddy.ko=input.giantContext?.buddyKo||0;
  state.keepDup=input.giantContext?.keepDup;
  state.adv={chapter:83,unlocked:Math.max(83,input.unlocked),badges:input.badges,gifts:gifts||{},townAt,townAny,nodes:[{}],node:0,battle:null,pending:null,capture:{},speed:4,paused:false,loops:[83],runs:0,kept:{},layout:6};
  state.adv.paidLeaders=Object.fromEntries((input.story?.paid||[]).map(key=>[key,true]));
  for(const id of input.dexCaught)state.dex[id]={caught:1};
  for(const id of input.dexShiny)state.dex[id]={caught:1,shiny:true};
  return state;
}
function simulate(base,row,byUid=new Map(base.mons.map((m,i)=>[m.uid,i])),until=Infinity){
  const lead=base.mons[row.index],road=base.road;
  const team=[lead.uid,...road.slice(1).filter(uid=>uid!==lead.uid)];
  if(row.adjusted&&road[0]&&!team.includes(road[0]))team.push(road[0]);
  const slots=team.map(uid=>byUid.get(uid));
  let wins=0,clean=0,down=0,elapsed=0;
  const delay=Math.max(CONFIG.ACTION_MS,CONFIG.STEP_MS);
  const template={...base,team,road:team.slice(),mons:[],dex:{}},dexRows=Object.entries(base.dex);
  const original=Math.random;
  try{for(let seed=1;seed<=trials;seed++){
    if(performance.now()>=until)return false;
    clock=noon;
    const state=structuredClone(template);
    state.mons=base.mons.map(mon=>({...mon}));
    state._party=new Map(slots.map(index=>[state.mons[index].uid,state.mons[index]]));
    state.dex=Object.fromEntries(dexRows.map(([id,entry])=>[id,{...entry}]));
    Game.sandbox(state,()=>{
      Math.random=Game.awayDice(10000+seed);
      Game.setDice(Game.awayDice(seed));
      if(!Adventure.setChapter(83))throw Error('chapter');
      const stepMs=delay/Adventure.speed();
      let fainted=false,ms=0;
      for(let step=1;step<=3000;step++){
        const batch=Adventure.step();
        Adventure.addTime(delay);
        ms+=stepMs;
        state.lastTick=clock+=stepMs;
        for(const event of batch){
          if(event.type==='allyKo'&&event.uid===lead.uid)fainted=true;
          if(event.type==='waiting'||event.type==='noTeam')throw Error(event.type);
          if(event.type==='chapterEnd'||event.type==='defeat'){
            if(fainted)down++;
            if(event.type==='chapterEnd'){
              wins++;
              if(!fainted){clean++;elapsed+=ms}
            }
            return;
          }
        }
      }
      throw Error('step limit');
    });
    Game.setDice(null);
  }}finally{Math.random=original;Game.setDice(null);clock=noon}
  Object.assign(row,{wins,clean,down,seconds:clean?+(elapsed/clean/1000).toFixed(2):null});
}
const order=(left,right)=>right.clean-left.clean||(left.seconds??Infinity)-(right.seconds??Infinity)||right.wins-left.wins||right.power-left.power||left.index-right.index;
// Opt-in verification for a single selected team, never used during box search.
function candySummary224(results){
  const sorted=results.slice().sort((a,b)=>a-b),n=sorted.length;
  if(!n)throw Error('empty');
  const rate=f=>100*sorted.filter(x=>x>=f).length/n;
  return {n,conservative:sorted[Math.floor(n/10)],average:sorted.reduce((a,b)=>a+b,0)/n,p90:rate(90),p95:rate(95)};
}
// A worker receives several teams in the same comparison. Only immutable
// move/matchup tables can cross jobs. All combat state, random streams
// and receipts are still recreated for each independent run.
let batch415=null;
function batchKey415(x){
  // Native candy only. Tower opponents use day/type/floor and both XP rates
  // use currentRegion(unlocked). Keep chapter for the actual return to story.
  return JSON.stringify(['native654',x.client640,x.god736,x.day,x.type,x.seed,x.autoSwitch,x.unlocked,x.badges,
    x.buddy,x.dexCaught,x.dexShiny,x.items,x.buffs,x.roam,x.giantContext]);
}
// A storage lookup and a worker message have different trust boundaries.
// Bind the ordered input independently of the requested trial count. Store
// only a compact cache label, never a second copy of the trainer snapshot.
function source450(x,scope){
  const text=JSON.stringify([scope,x.team,x.story?.paid,x.wildN,
    x.mons.map(m=>[m.u,m.i,m.l,m.r,!!m.s,m.god736,m.b||[],m.taste?.h,
      ...['atk','spa','def','spd','spe'].map(k=>m.taste?.up?.[k]||0)])]);
  let a=0x811c9dc5,b=0x9e3779b1;
  for(let i=0;i<text.length;i++){
    const v=text.charCodeAt(i);
    a=Math.imul(a^v,16777619);b=Math.imul(b+v,2246822519);b^=b>>>13;
  }
  return (a>>>0).toString(36)+'-'+(b>>>0).toString(36);
}
function cloneInput574(input){
  return {
    ...input,
    team:Array.isArray(input.team)?input.team.slice():input.team,
    badges:Array.isArray(input.badges)?input.badges.slice():input.badges,
    buffs:input.buffs?Object.fromEntries(Object.entries(input.buffs).map(([k,v])=>[k,v&&typeof v==='object'?{...v}:v])):input.buffs,
    items:input.items?{...input.items}:input.items,
    roam:input.roam?{...input.roam}:input.roam,
    giantContext:input.giantContext?{...input.giantContext,stones:input.giantContext.stones?{...input.giantContext.stones}:undefined,gifts:input.giantContext.gifts?{...input.giantContext.gifts}:undefined}:input.giantContext
  };
}
function replayTeam(input){
  const candy=input.mode==='candy',n=candy?(input.native224?(input.deep224?256:input.light224||input.paired403===12?12:32):16):96;
  const z=candy?null:giantEngine.LegendZones.get(+input.bid);
  if(!candy&&(!z||z.mc||z.wb||z.mch||!z.level))throw Error('zone');
  const night=!!(z?.night||z?.when==='night'||z?.moon);
  const baseTime=candy?Date.parse(input.day+'T12:00:00'):noon+(night?10:0)*3600000;
  if(!Number.isFinite(baseTime))throw Error('day');
  const native=candy&&input.native224,scope=native&&batchKey415(input);
  const marked=native&&input.floors313,tail=marked&&input.prefix404;
  const source=marked&&source450(input,scope);
  const resume=tail&&tail.source450===source&&Array.isArray(tail.floors)&&Array.isArray(tail.receipts)&&
    tail.floors.length<=n&&tail.receipts.length===tail.floors.length&&
    tail.floors.every((f,i)=>Number.isInteger(f)&&f>=0&&tail.receipts[i]&&typeof tail.receipts[i]==='object');
  // The receipt history never participates in the battle.
  if(tail)input={...input,prefix404:undefined};
  const orig=Math.random,results=resume?tail.floors.slice():[],receipts=resume?tail.receipts.slice():[];
  const delay=Math.max(CONFIG.STEP_MS,CONFIG.ACTION_MS);
  let doubles=resume&&Number.isSafeInteger(tail.doubles)&&tail.doubles>=0?tail.doubles:0,aura=null,wx=null;
  const previous=Game.pcpReplay123;
  const fast415=candy&&input.native224&&input.fast415!==false&&input.fast405!==false&&input.fast403!==false;
  // Deployment choices may be shared by trials of this exact lineup only.
  const lineup434=fast415&&input.autoSwitch!==false&&input.mons.length<=6&&!input.mons.some(m=>+m.i===132)?[]:null;
  if(fast415&&batch415?.scope===scope&&batch415.memo.unitNames405.size<768){
    Game.pcpReplay123=batch415.memo;
  }else if(candy&&input.native224){
    Game.pcpReplay123={order408:sortCandy654,objects:new WeakMap(),ids:new Map(),table:[],
      direct481:[],dex481:fast415?{}:null,factory415:fast415?[]:null,chosen434:fast415?[]:null,status434:fast415?[]:null,power415:fast415?[Object.create(null),Object.create(null)]:null,
      matchup405:input.fast405!==false?new Map():null,move405:new Map(),unit405:new WeakMap(),unitNames405:new Map()};
    batch415=fast415?{scope,memo:Game.pcpReplay123}:null;
  }
  capKey=undefined;
  try{
    for(let seed=results.length+1;seed<=n;seed++){
      clock=baseTime;
      const state=prepare(fast415?cloneInput574(input):structuredClone(input)),a=state.adv;
      // batchKey415 includes both dex lists. Candy battles cannot add captures.
      if(fast415)state.dex481=Game.pcpReplay123.dex481;
      a.unlocked=input.unlocked;a.chapter=input.chapter;
      Game.sandbox(state,()=>{
        Math.random=Game.awayDice(30000+seed);
        Game.setDice(Game.awayDice(seed));
        WEATHER.force(candy?'clear':input.weather||'clear');
        let run;
        if(candy){
          run={day:input.day,type:input.type,from:1,floor:1,ms:0,at:clock,mons:state.mons.map(m=>({...m,uid:'c:'+m.uid,src:m.uid})),got:{},skipPaid:true};
          state.candy={total:{},day:input.day,run};
          Adventure.startTower(true,'candy',1);
          if(!a.nodes?.[0]?.candy)throw Error('candy');
        }else{
          a.zone={id:z.id,foe:z.id,level:z.level,back:a.chapter};
          a.nodes=[{type:'static',name:z.zone,id:z.id,level:z.level,zone:z.id,ch:a.chapter,
            bg:z.bg,sky:z.sky,habitat:z.habitat,...('weather' in z?{weather:z.weather}:{})}];
        }
        Game.healTeam();
        // Replay-only snapshot has finished all startup migrations. Do not scan every
        // badge, quest and egg table three times per turn while this same run is active.
        if(candy&&input.fast403!==false){
          state.pcpReady403=state.adv;
          if(input.native224&&input.fast405!==false)state.pcpStats405=new WeakMap();
          if(fast415){
            state.pcpFast415={lineup434,hp:new WeakMap(),party:new Map(run.mons.map(m=>[m.uid,m]))};
            for(const m of run.mons)if(m.id!==132&&!m.learn){m.limit439=Game.maxHp(m);m.shape439=m.id;m.spe439=Game.statsOf(m).spe}
          }
        }
        // The player cannot change speed inside a worker trial.
        // CandyRun.addMs is the native tower branch of Adventure.addTime.
        // After finish() the receipt already contains its final elapsed ms.
        const pace=fast415?delay/Adventure.speed():0;
        for(let step=0;step<20000;step++){
          const events=Adventure.step();
          if(fast415){
            if(state.candy.run===run)giantEngine.CandyRun.addMs(delay);
            state.lastTick=clock+=pace;
          }else{
            Adventure.addTime(delay);
            state.lastTick=clock+=delay/Adventure.speed();
          }
          // Both kinds of events can occur in one step. Inspect the batch once.
          let started=false,ended=false;
          for(let i=0;i<events.length;i++){
            const type=events[i].type;
            if(type==='battleStart')started=true;
            else if(type==='towerEnd')ended=true;
          }
          if(started){
            if(a.battle?.slots===2)doubles++;
            if(!candy){
              if(+a.battle?.enemies?.[0]?.id!==z.id)throw Error('foe');
              aura=a.battle.enemies[0].aura||1;wx=a.battle.weather||null;
            }
          }
          if(candy){
            if(ended){
              const floor=state.candy.last?.floor;
              if(!Number.isInteger(floor)||floor!==run.floor-1)throw Error("floor");
              if(input.floors313)receipts.push({...state.candy.last.got});
              results.push(floor);return;
            }
          }else if(events.some(e=>e.type==='victory'||e.type==='defeat'||e.type==='fled')){
            results.push(+events.some(e=>e.type==='victory'));return;
          }
        }
        throw Error('timeout');
      });
      if(candy&&input.native224&&seed<n&&(seed%(n<=32?4:16)===0))postMessage({...candySummary224(results),total:n,partial:true,...input.floors313?{floors:results,receipts,source450:source,doubles}:{}});
    }
    return {...(candy?candySummary224(results):{}),...(candy&&input.floors313?{floors:results,receipts}:{}),...(marked?{source450:source}:{}),n,sum:results.reduce((s,v)=>s+v,0),low:Math.min(...results),high:Math.max(...results),doubles,aura,wx};
   }finally{if(previous===undefined)delete Game.pcpReplay123;else Game.pcpReplay123=previous;
    Math.random=orig;Game.setDice(null);clock=noon;WEATHER.force('clear')}
}

onmessage=({data})=>{
  if(data.experiment){
    try{
      const result=replayTeam(data.experiment);
      if(data.compareSwitch)result.other=replayTeam({...data.experiment,autoSwitch:!data.experiment.autoSwitch});
      postMessage(result);
    }catch(_){postMessage({err:true})}
    return;
  }
  // Mirror the game's travel unlocks and map live buff expiry to the replay clock.
  for(const region of giantEngine.STORY.REGIONS)if(region.key)region.open=region.key==='kanto'||!!data.travelTo?.includes(region.key);
  if(data.readTime)for(const buff of Object.values(data.buffs||{})){
    buff.until=noon+(buff.until-data.readTime);
    delete buff.side;
  }
  const until=performance.now()+Math.min(25000,data.budget||25000);
  const state=prepare(data),picked=Game.sandbox(state,()=>select(state));
  const rows=picked.filter(row=>!row.adjusted),adjusted=picked.filter(row=>row.adjusted);
  const rank={total:state.mons.length,minimum,trainMinimum,trials,signature:data.signature,rows,adjusted};
  postMessage({...rank,pending:true});
  const byUid=new Map(state.mons.map((mon,i)=>[mon.uid,i]));
  // Keep complete 32-seed records. A continuation uses the exact frozen
  // input and only runs candidates still missing from this ranking.
  const saved=new Map((data.completedRows||[]).map(r=>[r.index,r]));
  for(const row of picked)if(saved.has(row.index))Object.assign(row,saved.get(row.index));
  for(const [index,row] of picked.entries()){
    if(row.clean!=null)continue;
    if(performance.now()>=until){rank.partial=true;break}
    if(simulate(state,row,byUid,until)===false){rank.partial=true;break}
    if(index%10===9)postMessage({signature:rank.signature,pending:true,completed:index+1});
  }
  const ranked=(a,b)=>a.clean==null?Number(b.clean!=null):b.clean==null?-1:order(a,b);
  rows.sort(ranked);adjusted.sort(ranked);
  rank.completed=picked.filter(r=>r.clean!=null).length;
  postMessage(rank);
};
