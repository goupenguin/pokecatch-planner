'use strict';
// Each replay resets its state. Keep the game's dice, battle loop and capture rules.
let clock306;
Date.now=()=>clock306;
importScripts('giant-engine.js');
const {Game,Adventure,CONFIG}=giantEngine;
giantEngine.UI={fmt:String};
// These rules apply only to the bundled offline replay. The live game is never patched.
// The bundled replay predates FriendLend. Resolve a verified road copy
// without adding it to owned mons (which would change shiny dex bonuses).
const ally690=giantEngine.Raids.allyMon;
giantEngine.Raids.allyMon=function(uid){
  if(!String(uid).startsWith('f:'))return ally690?.(uid);
  const m=Game.S.fl?.copies?.[uid];
  if(!m||!m.lent||m.uid!==uid||uid!=='f:'+m.lent.from+':'+m.lent.u||
     !Number.isInteger(m.id)||!Game.DEX[m.id]||Game.isLegend(m.id)||!Number.isInteger(m.level)||m.level<1||m.level>100)
    throw Error('借用队员信息不全，请先核对队伍');
  return m;
};
CONFIG.LEGEND_ZONE.RAGE_TEAM=true;
Adventure.observeAway=observe306;
Adventure.awayPity=(enemy,zone,species)=>{
  if(!zone||zone.elite||zone.chroma||enemy.shiny||!(species.legendary||species.mythical))return 0;
  const place=giantEngine.LegendZones.get(zone.id),p=CONFIG.LEGEND_PITY;
  if(!place||place.mega||place.wb||!p)return 0;
  return Math.max(0,(Game.S.legTries?.[enemy.id]||0)-p.FROM+1)*p.STEP;
};
let first677=false,miss677=false;
let prob307,safe685,shiny685,shots690,origin690;
// A warm tab rolls from the previous catch-up or online step. Its battle
// clock still starts at the hidden save, including the real berry expiry.
const originalDice690=Game.awayDice,elite690=giantEngine.LegendZones.eliteKnobs;
function warm690(s,ms,anchor){
  if(!Number.isSafeInteger(anchor)||anchor<=0||anchor>s.lastTick||s.lastTick-anchor>20000)
    throw Error('无法确认上一轮结算时间');
  Game.awayDice=()=>originalDice690(anchor);
  try{return {...replay307(s,ms),anchor}}
  finally{Game.awayDice=originalDice690}
}
let balls306=0,wins306=0,loss306=0,target306,stop306,answer306;
// The native loop enters a step with *any* time left. The first playable
// millisecond is the start of the step plus one, even for a partial last step.
function observe306(e,at){
  if(safe685&&e.type==='battleStart'&&e.kind==='wild'&&e.enemy?.shiny)throw Error('沿途可能遇到野闪，请先手动核对');
  if(safe685&&e.type==='capture'&&e.enemy?.shiny&&!e.zone)throw Error('沿途可能遇到野闪，请先手动核对');
  if(e.type==='victory')wins306++;
  if(e.type==="defeat"||e.type==="fled"&&e.lost)loss306++;
  if(e.type==='captureSkip')throw Error('无法投球，检查盒子空位');
  if(e.type==='capture'&&+e.enemy.id===target306){
    if(safe685&&(!e.zone||!!e.enemy.shiny!==shiny685))throw Error('捕获对象不匹配');
    balls306++;prob307=e.prob;
    if(shots690)shots690.push([at-origin690,e.prob]);
    if(e.success){answer306=at;throw stop306}
    if(first677){miss677=true;throw stop306}
  }
  if(e.type==='zoneDone')throw Error('已离开目标战');
}

function replay307(s,ms){
  balls306=wins306=loss306=0;prob307=answer306=null;miss677=false;
  target306=+(s.adv.zone.foe??s.adv.zone.id);clock306=s.lastTick+ms;stop306={};
  const start=s.lastTick;
  let summary;
  try{Game.sandbox(s,()=>{summary=Adventure.simulate(ms)})}catch(e){if(e!==stop306)throw e}
  if(!miss677&&answer306==null&&!summary?.steps)throw Error('当前战斗未推进');
  return {start,ms,target:target306,balls:balls306,wins:wins306,loss:loss306,elapsed:answer306==null?null:answer306-start,p:prob307};
}
// A run ends on capture. Divide by the exposure actually simulated, including losses.
function compare307(raw,offsets,limit){
  const pairs=[true,false].map(on=>({on,balls:0,exposure:0,loss:0,hit:0}));
  for(const offset of offsets){
    for(const pair of pairs){
      const s=JSON.parse(raw);
      s.lastTick+=offset;s.autoSwitch=pair.on;
      const d=replay307(s,limit);
      pair.exposure+=d.elapsed==null?limit:Math.max(1,d.elapsed);
      pair.balls+=d.balls;pair.loss+=d.loss;pair.hit+=Number(d.elapsed!=null);
    }
  }
  return pairs.map(x=>({...x,rate:x.balls*3600000/x.exposure}));
}
// Compare only members admitted by the engine. Never edit a live game or reorder its party.
function speed308(raw,limit=20000,choices=[]){
  const start=performance.now(),s=JSON.parse(raw),zone=s.adv.zone;
  const members=a=>Game.sandbox(a,()=>Game.teamMons().map(m=>({uid:m.uid,id:m.id,shiny:!!m.shiny,loan:!!m.lent})));
  const party=members(s);
  if(!party?.length||party.length>6)throw Error('请先检查首领战队伍');
  const rows=[],key='zone:'+zone.id;
  const add=(team,alt)=>{
    const uid=team[0].uid,id=team[0].id;
    for(const on of [true,false])rows.push({uid,id,on,team,alt,balls:0,loss:0,exposure:0,rate:0});
  };
  for(const member of party)add([member,...party.filter(m=>m.uid!==member.uid)],false);
  function arrange(a,ids){
    a.road=ids.slice();
    (a.eventTeams||={})[key]=ids.slice();
  }
  for(const ids of choices.slice(0,2)){
    if(ids?.length!==6||new Set(ids).size!==6||ids.some(id=>String(id).startsWith('f:')&&!party.some(m=>m.uid===id))||
       rows.some(x=>x.team.length===6&&x.team.every((m,i)=>m.uid===ids[i])))continue;
    const a=JSON.parse(raw);
    arrange(a,ids);
    const alt=members(a);
    if(alt.length===6&&alt.every((m,i)=>m.uid===ids[i]))add(alt,true);
  }
  const ordered=()=>rows.slice().sort((x,y)=>y.rate-x.rate||x.loss-y.loss);
  const current=rows.find(x=>!x.alt&&x.uid===party[0].uid&&x.on===(s.autoSwitch!==false));
  function trial(row,delta){
    const a=JSON.parse(raw);
    a.lastTick+=delta;a.autoSwitch=row.on;
    arrange(a,row.team.map(m=>m.uid));
    // Compare fresh parties at the same route node. Do not give a challenger
    // the current lead's saved HP, move or turn queue from an ongoing fight.
    a.adv.battle=null;
    Game.sandbox(a,()=>Game.healTeam());
    const d=replay307(a,180000);
    row.balls+=d.balls;row.loss+=d.loss;
    row.exposure+=d.elapsed==null?180000:Math.max(1,d.elapsed);
    row.rate=row.balls*3600000/row.exposure;
  }
  for(const delta of [0,3107])for(const row of rows){
    if(performance.now()-start>limit)return {partial:true};
    trial(row,delta);
  }
  const finalists=[...new Set([current,...ordered().slice(0,2)])];
  for(const delta of [139,8191,19001,29600])for(const row of finalists){
    if(performance.now()-start>limit)return {partial:true};
    trial(row,delta);
  }
  const best=finalists.sort((a,b)=>b.rate-a.rate)[0];
  return {best,current,size:party.length,extras:rows.length/2-party.length,ongoing:!!s.adv.battle};
}
self.onmessage=({data:input})=>{
  try{
    const compare=input?.compare===true,raw=typeof input==='string'?input:input.raw;
    const s=JSON.parse(raw),z=s.adv?.zone;
    if(!z||z.mch||z.riddle||z.wb||+z.id===493||z.elite&&z.chroma!==2||s.adv.event||s.adv.pending||s.adv.paused)throw Error('请进入普通传说捕获战');
    if(!s.trainer?.id||s.trainer.since==null||!(s.lastTick>0&&Number.isSafeInteger(s.lastTick))||!s.team?.length||!s.mons?.length)throw Error('缺离线起点或队伍');
    safe685=input?.safe685===true;shiny685=z.chroma===2;
    if(z.chroma===2){
      const pair=input.chroma685;
      if(!Array.isArray(pair)||pair.length!==2||!pair.every(v=>Number.isFinite(v)&&v>0))throw Error('未核对异色首领参数');
      const zones=giantEngine.LegendZones,base=elite690;
      CONFIG.ELITE.CHROMA.STAT=.15;
      zones.eliteKnobs=(id,foe,tier,chroma)=>{
        if(!chroma)return base(id,foe,tier,chroma);
        if(+id!==+z.id||+foe!==+(z.foe??z.id)||tier!==5)throw Error('异色首领已变化');
        return {hp:pair[0],power:pair[1]};
      };
    }
    const fast=input?.window310===30&&safe685&&input?.anchor690!==undefined&&input?.first===false;
    shots690=fast?[]:null;origin690=s.lastTick;
    first677=input?.first===true&&[5,10].includes(input?.window310);
    const ms=Math.min(fast||[5,10].includes(input?.window310)?input.window310*60000:8*3600000,CONFIG.OFFLINE_MAX_MS);

    if(input?.anchor690!==undefined){
      if(!safe685||!fast&&![5,10].includes(input.window310))throw Error('离线窗口无效');
      const d=warm690(s,ms,input.anchor690);
      if(shots690)d.shots=shots690;
      self.postMessage(d);
    }else if(input?.speed){
      self.postMessage({speed:speed308(raw,20000,Array.isArray(input.teams690)?input.teams690:[]),target:+(z.foe??z.id)});
    }else if(compare){
      const pairs=compare307(raw,[0,1,250,1000,5000,15000],300000);
      self.postMessage({pairs,target:+(z.foe??z.id),on:s.autoSwitch!==false});
    }else self.postMessage(replay307(s,ms));
  }catch(e){self.postMessage({error:/^[\u4e00-\u9fff]/.test(e?.message)?e.message:'当前存档与模拟器不兼容'})}
};
