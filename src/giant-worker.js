'use strict';
const noon=new Date(2026,11,13,12).getTime();
let clock=noon;
Date.now=()=>clock;
importScripts('giant-engine.js');
const {Game,Adventure,CONFIG,WEATHER}=giantEngine;
WEATHER.force('clear');
const originalCap=giantEngine.STORY.levelCap;
let capKey,capValue;
giantEngine.STORY.levelCap=function(adv){
  const key=adv?.unlocked+':'+adv?.badges?.length;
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
  const mons=input.mons.map(mon=>({uid:mon.u,id:mon.i,level:mon.l,xp:mon.x,rank:mon.r,shiny:!!mon.s,taste:mon.taste,ban:mon.b,fav:mon.fav}));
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
function simulate(base,row){
  const lead=base.mons[row.index],road=base.road;
  const team=[lead.uid,...road.slice(1).filter(uid=>uid!==lead.uid)];
  if(row.adjusted&&road[0]&&!team.includes(road[0]))team.push(road[0]);
  const slots=team.map(uid=>base.mons.findIndex(mon=>mon.uid===uid));
  let wins=0,clean=0,down=0,elapsed=0;
  const delay=Math.max(CONFIG.ACTION_MS,CONFIG.STEP_MS);
  for(let seed=1;seed<=trials;seed++){
    clock=noon;
    const state=structuredClone({...base,team,road:team.slice(),mons:[],dex:{}});
    state.mons=base.mons.map(mon=>({...mon}));
    state._party=new Map(slots.map(index=>[state.mons[index].uid,state.mons[index]]));
    state.dex=Object.fromEntries(Object.entries(base.dex).map(([id,entry])=>[id,{...entry}]));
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
  }
  Object.assign(row,{wins,clean,down,seconds:clean?+(elapsed/clean/1000).toFixed(2):null});
}
const order=(left,right)=>right.clean-left.clean||(left.seconds??Infinity)-(right.seconds??Infinity)||right.wins-left.wins||right.power-left.power||left.index-right.index;
function scoreRoster(state,previous={}){
  const start=performance.now(),reference=strength({id:73821,level:100,rank:5});
  const forms=new Map(),values=new Map(),rows=[];
  let computed=0,prepared=0;
  for(const [index,mon] of state.mons.entries()){
    if(!Game.DEX[mon.id])continue;
    const form=JSON.stringify([mon.id,mon.shiny,Game.shinyStat(mon)]);
    const key=JSON.stringify([form,mon.level,mon.rank,mon.taste,mon.ban]);
    let best=forms.get(form)??previous.forms?.get(form);
    if(!Number.isFinite(best)){
      const full={...mon,level:100,rank:5,ban:[]};
      best=Math.max(...['atk','def','spa','spd','spe'].map(stat=>strength({...full,taste:{up:{[stat]:CONFIG.TASTES.MAX}}})));
      prepared++;
    }
    forms.set(form,best);
    let current=values.get(key)??previous.values?.get(key);
    if(!Number.isFinite(current)){
      current=strength(mon);
      computed++;
    }
    values.set(key,current);
    const targetKey=JSON.stringify([form,100,5,mon.taste,mon.ban]);
    let target=values.get(targetKey)??previous.values?.get(targetKey);
    if(!Number.isFinite(target)){
      target=strength({...mon,level:100,rank:5});
      computed++;
    }
    values.set(targetKey,target);
    rows.push({index,now:100*current/reference,after:100*target/reference,power:100*best/reference,training:best?Math.min(100,100*current/best):null});
  }
  rows.sort((left,right)=>right.power-left.power||right.now-left.now||left.index-right.index);
  return {forms,values,rows,stats:{computed,prepared,ms:Math.round(performance.now()-start)}};
}
function scoreDatabase(){
  return new Promise((resolve,reject)=>{
    const request=indexedDB.open('pcp-training',1);
    request.onupgradeneeded=()=>request.result.createObjectStore('scores');
    request.onsuccess=()=>resolve(request.result);
    request.onerror=request.onblocked=()=>reject();
  });
}
async function scoreOnly(data){
  const state=prepare(data);
  let database,previous;
  const version='strength-1:'+data.version;
  try{
    database=await scoreDatabase();
    if(!data.force)previous=await new Promise((resolve,reject)=>{
      const read=database.transaction('scores').objectStore('scores').get(version);
      read.onsuccess=()=>resolve(read.result);read.onerror=()=>reject(read.error);
    });
  }catch{}
  const {forms,values,rows,stats}=Game.sandbox(state,()=>scoreRoster(state,previous));
  try{
    if(database&&(stats.computed||stats.prepared||previous?.values.size!==values.size)){
      await new Promise((resolve,reject)=>{
        const transaction=database.transaction('scores','readwrite');
        transaction.oncomplete=resolve;transaction.onabort=reject;
        const store=transaction.objectStore('scores');store.clear();store.put({forms,values},version);
      });
    }
  }catch{}finally{database?.close()}
  postMessage({rows,stats});
}
onmessage=({data})=>{
  if(data.scoreOnly){scoreOnly(data).catch(()=>postMessage({failed:true}));return}
  const state=prepare(data),picked=Game.sandbox(state,()=>select(state));
  const rows=picked.filter(row=>!row.adjusted),adjusted=picked.filter(row=>row.adjusted);
  const rank={total:state.mons.length,minimum,trainMinimum,trials,signature:data.signature,rows,adjusted};
  postMessage({...rank,pending:true});
  for(const [index,row] of picked.entries()){
    simulate(state,row);
    if(index%10===9)postMessage({...rank,pending:true,completed:index+1});
  }
  rows.sort(order);adjusted.sort(order);
  postMessage(rank);
};
