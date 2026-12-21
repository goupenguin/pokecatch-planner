'use strict';
// One fresh worker per replay. Keep the game's dice, battle loop and capture rules.
let clock306;
Date.now=()=>clock306;
importScripts('giant-engine.js');
const {Game,Adventure,CONFIG}=giantEngine;
giantEngine.UI={fmt:String};
let balls306=0,wins306=0,loss306=0,target306,stop306,answer306;
function observe306(e,at){
  if(e.type==='victory')wins306++;
  if(e.type==="defeat"||e.type==="fled"&&e.lost)loss306++;
  if(e.type==='captureSkip')throw Error('无法投球，检查盒子空位');
  if(e.type==='capture'&&+e.enemy.id===target306){
    balls306++;
    if(e.success){answer306=at;throw stop306}
  }
  if(e.type==='zoneDone')throw Error('已离开目标战');
}
self.onmessage=({data:raw})=>{
  try{
    const s=JSON.parse(raw),z=s.adv?.zone;
    if(!z||z.mch||z.riddle||z.wb||+z.id===493||z.elite&&z.chroma!==2||s.adv.event||s.adv.pending||s.adv.paused)throw Error('请进入普通传说捕获战');
    if(!s.trainer?.id||s.trainer.since==null||!(s.lastTick>0&&Number.isSafeInteger(s.lastTick))||!s.team?.length||!s.mons?.length)throw Error('缺离线起点或队伍');
    const ms=Math.min(8*3600000,CONFIG.OFFLINE_MAX_MS);
    target306=+(z.foe??z.id);clock306=s.lastTick+ms;stop306={};
    const start=s.lastTick;
    let summary;
    try{Game.sandbox(s,()=>{summary=Adventure.simulate(ms)})}catch(e){if(e!==stop306)throw e}
    if(!answer306&&!summary?.steps)throw Error('当前战斗未推进');
    self.postMessage({start,ms,target:target306,balls:balls306,wins:wins306,loss:loss306,elapsed:answer306==null?null:answer306-start});
  }catch(e){self.postMessage({error:/^[\u4e00-\u9fff]/.test(e?.message)?e.message:'当前存档与模拟器不兼容'})}
};
