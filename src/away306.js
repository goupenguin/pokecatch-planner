'use strict';
// One fresh worker per replay. Keep the game's dice, battle loop and capture rules.
let clock306;
Date.now=()=>clock306;
importScripts('giant-engine.js');
const {Game,Adventure,CONFIG}=giantEngine;
giantEngine.UI={fmt:String};
let prob307;
let balls306=0,wins306=0,loss306=0,target306,stop306,answer306;
function observe306(e,at){
  if(e.type==='victory')wins306++;
  if(e.type==="defeat"||e.type==="fled"&&e.lost)loss306++;
  if(e.type==='captureSkip')throw Error('无法投球，检查盒子空位');
  if(e.type==='capture'&&+e.enemy.id===target306){
    balls306++;prob307=e.prob;
    if(e.success){answer306=at;throw stop306}
  }
  if(e.type==='zoneDone')throw Error('已离开目标战');
}

function replay307(s,ms){
  balls306=wins306=loss306=0;prob307=answer306=null;
  target306=+(s.adv.zone.foe??s.adv.zone.id);clock306=s.lastTick+ms;stop306={};
  const start=s.lastTick;
  let summary;
  try{Game.sandbox(s,()=>{summary=Adventure.simulate(ms)})}catch(e){if(e!==stop306)throw e}
  if(answer306==null&&!summary?.steps)throw Error('当前战斗未推进');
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
self.onmessage=({data:input})=>{
  try{
    const compare=input?.compare===true,raw=compare?input.raw:input;
    const s=JSON.parse(raw),z=s.adv?.zone;
    if(!z||z.mch||z.riddle||z.wb||+z.id===493||z.elite&&z.chroma!==2||s.adv.event||s.adv.pending||s.adv.paused)throw Error('请进入普通传说捕获战');
    if(!s.trainer?.id||s.trainer.since==null||!(s.lastTick>0&&Number.isSafeInteger(s.lastTick))||!s.team?.length||!s.mons?.length)throw Error('缺离线起点或队伍');
    const ms=Math.min(8*3600000,CONFIG.OFFLINE_MAX_MS);

    if(compare){
      const pairs=compare307(raw,[0,1,250,1000,5000,15000],300000);
      self.postMessage({pairs,target:+(z.foe??z.id),on:s.autoSwitch!==false});
    }else self.postMessage(replay307(s,ms));
  }catch(e){self.postMessage({error:/^[\u4e00-\u9fff]/.test(e?.message)?e.message:'当前存档与模拟器不兼容'})}
};
