'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const text=fs.readFileSync('chrome/away310.js','utf8');
const start=text.indexOf('async function extensionAway677()');
const end=text.indexOf('if(/^(moz|chrome)-extension:',start);
assert(start>=0&&end>start);
async function session({os='android',protocol='moz-extension:',keep=true,shared=false}={}){
  let host,n=0;
  const game={id:12,windowId:8,status:'complete',active:false,incognito:false,pinned:false};
  const timer={id:18,windowId:shared?8:16,status:'complete',active:true,incognito:false};
  const state={game,timer,count:1};
  const api={runtime:{getPlatformInfo:async()=>{n++;return {os}}},tabs:{
    getCurrent:async()=>({...timer}),get:async id=>({...id===game.id?game:timer}),
    query:async pick=>{assert.equal(pick.url,'https://pokecatch-online.app/*');return Array.from({length:state.count},()=>({...game}))}
  }};
  const ctx={browser:api,window:{},location:{protocol,hash:'#12,10,'+'0'.repeat(36)+',1'+(keep?',keep':'')},runAway677:async h=>{host=h}};
  vm.runInNewContext(text.slice(start,end),ctx);
  await ctx.extensionAway677();
  return {state,guard:host.guard,platformCalls:()=>n};
}
(async()=>{
  const a=await session();
  await a.guard(false);
  a.state.game.active=true;a.state.timer.active=false;
  await a.guard(true);
  assert.equal(a.platformCalls(),1);
  for(const config of [{os:'linux'},{os:'win'},{os:'mac'},{protocol:'chrome-extension:'},{keep:false}]){
    const b=await session(config);
    await assert.rejects(b.guard(false),/窗口已变化/);
    const desktop=await session({...config,shared:true});
    await desktop.guard(false);
  }
  for(const [patch,reason] of [[{windowId:7},/窗口已变化/],[{active:true},/离开计时页/],[{incognito:true},/窗口已变化/],
    [{id:19},/窗口已变化/],[{pinned:true},/已固定/],[{discarded:true},/已释放/],[{status:'loading'},/加载/],
    [{pendingUrl:'https://invalid.invalid/'},/跳转/]]){
    const b=await session();Object.assign(b.state.game,patch);
    await assert.rejects(b.guard(false),reason);
  }
  for(const patch of [{windowId:9},{active:false},{incognito:true},{id:21}]){
    const b=await session();Object.assign(b.state.timer,patch);
    await assert.rejects(b.guard(false),'active' in patch?/离开计时页/:/窗口已变化/);
  }
  for(const count of [0,2]){
    const b=await session();b.state.count=count;
    await assert.rejects(b.guard(false),count?/多个游戏页/:/找不到原游戏页/);
  }
  const late=await session();
  await assert.rejects(late.guard(true),/未能确认已切回原游戏页/);
  console.log('PASS AWAY699 Firefox Android, bound game and timer, transitions, desktop and refresh guards, 14 invalid pairs');
})().catch(e=>{console.error(e);process.exitCode=1});
