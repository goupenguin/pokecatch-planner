'use strict';
// Combat parity & rule-discrepancy audit test suite (synthetic samples only).
// Compares current chrome/calc.js (+ specialized engines: bloc.js, tower.js/tower-engine.js,
// candy-engine.js, giant-engine.js) against public dist/public478-app.js.
// Read-only against repo sources; touches no private saves and makes no network calls.

const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const assert = require('node:assert/strict');

const ROOT = path.resolve(__dirname, '..');
const readDisk = rel => fs.readFileSync(path.join(ROOT, rel), 'utf8');
const readTarget = readDisk;
function makeSandboxWindow() {
  const noop = () => {};
  const win = {
    document: { documentElement: {}, addEventListener: noop, querySelector: () => null, querySelectorAll: () => [] },
    location: { hostname: 'localhost', search: '' },
    navigator: { language: 'fr' },
    localStorage: { getItem: () => null, setItem: noop, removeItem: noop },
    LANG_PICK: { pref: 'fr', lang: 'fr', LANGS: ['fr'] },
    fetch: () => new Promise(noop),
    performance: { now: () => Date.now() },
    setTimeout: () => 1, clearTimeout: noop,
    setInterval: () => 1, clearInterval: noop,
    requestAnimationFrame: () => 1, cancelAnimationFrame: noop,
    addEventListener: noop, removeEventListener: noop, dispatchEvent: noop,
    CustomEvent: function (t, o) { this.type = t; this.detail = o && o.detail; },
    Node: function () {},
    AbortController, crypto, structuredClone, atob, btoa, TextEncoder, TextDecoder, URL, URLSearchParams, Intl,
    console: { log: noop, warn: noop, error: noop, info: noop }
  };
  win.window = win;
  win.self = win;
  win.globalThis = win;
  return win;
}

// 1. Load headless official core from dist/public478-app.js (up to a.Sfx)
const appSrc = readDisk('dist/public478-app.js');
const sfxCut = appSrc.indexOf(',a.Sfx=new Proxy');
assert.ok(sfxCut > 0, 'public478-app.js headless cut marker found');
const appWin = makeSandboxWindow();
vm.runInContext(appSrc.slice(0, sfxCut).replace('const bt=new WeakSet;function ss(l,b,Ke=null,ua=l)', 'globalThis.pick=Bt;const bt=new WeakSet;function ss(l,b,Ke=null,ua=l)') + ';globalThis.__APP=a})();', vm.createContext(appWin));
const APP = appWin.__APP;

// 2. Load chrome/core.js + chrome/calc.js (with read-only internal hooks) + public data/*.json
const calcCtx = vm.createContext({ console });
calcCtx.self = calcCtx.window = calcCtx.globalThis = calcCtx;
vm.runInContext(readTarget('chrome/core.js'), calcCtx);
const calcSrc = readTarget('chrome/calc.js');
const hookedCalc = calcSrc.replace(
  'G.PCC=C;',
  'G.__INT={ugOptions,ugMatch,storyRollSpec,engLearnOf,LZT,ENG_SZ,ENG_SD,ENG_SM,ENG_MH,ENG_RADJ,ENG_RPL,ENG_WX,ENG_EL_HURT,ENG_EL_RES,ENG_FADE_SL,ENG_FADE_PA,ENG_MH_ODDS,ENG_ST_IMM,ENG_STRUGGLE,dayZones:[...dayZones],SINGLE_BASES:[...SINGLE_BASES],MEGA_FORMS:[...MEGA_FORMS],bossModeCfg,compileAlly,compileLite,engBestMove,engMoveSpec,engStatusMoves,engUnitOf,engBossWin,battleBonus472,ugCompileAlly,ugFoeBaseOf,ugAttackForm,ugBest,ugOpening,storyPairSpec,storyFoeOpt,storyWinUnits,storyRun2v2Trial};G.PCC=C;'
);
vm.runInContext(hookedCalc, calcCtx);
const D = {};
for (const name of ['bloc', 'moves', 'species', 'boss', 'ug', 'story', 'taste', 'evo']) {
  D[name] = JSON.parse(readTarget(`chrome/data/${name}.json`));
}
calcCtx.PCC.setData(D);
const C = calcCtx.PCC;
const INT = calcCtx.__INT;

const g=APP.Game;
const sh=C.shinyCtx({seed:{id:'synthetic',since:1},dexShiny:[],dexCaught:[],mons:[]});
C.setTiers(null);
const mon=(i,l=100,b=null)=>({i,l,b,r:0,s:false,u:'syn'+i});
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-10, a+' != '+b);
g.sandbox(g.freshState(),()=>{
  const noLearn=Object.keys(D.moves.learn).filter(i=>g.DEX[i]&&!g.DEX[i].learnAll.some(([l])=>l<=1));
  assert.deepEqual(noLearn,['90025','90225']);
  for(const id of [384,150,382]){
    const ditto=mon(132),cfg=INT.bossModeCfg(id,C.bossIdx(id),[ditto],null,sh);
    const al=INT.compileAlly(ditto,sh,cfg),copy=INT.compileAlly(mon(id),sh,cfg);
    assert.equal(al.aStats.atk,101);
    assert.deepEqual([...al.aTy],['normal']);
    assert.deepEqual(al.aBest,copy.aBest);
    assert.deepEqual(INT.compileLite(ditto,sh,cfg,true),al.aBest[0]);
    assert.deepEqual(INT.compileLite(ditto,sh,cfg).aBest[0],al.aBest[0]);
    for(let j=0;j<9;j++)assert.deepEqual(al.lethal(false,j,1),copy.lethal(false,j,1));
    const a={...g.makeMon(132,100,{shiny:false}),id},d=g.makeMon(id,100,{shiny:false});d.foe=true;
    const mv=appWin.pick(a,d),p=mv.cat==='phys',ty=g.DEX[id].types;
    const base=(42*mv.power*g.statsOf(a)[p?'atk':'spa']/g.statsOf(d)[p?'def':'spd']/50+2)*(ty.includes(mv.type)?1.5:1)*APP.Adventure.effectiveness(mv.type,ty);
    const pair=INT.storyPairSpec(C.storyUnit(ditto,sh),C.storyUnit(mon(id),null));
    close(pair.base,base);
    if(id===384){assert.equal(g.statsOf(a).atk,305);close(al.aBest[0].base,base)}
    for(const l of [37,79]){
      const t=C.storyUnit(mon(id,90),null);
      const unit=i=>C.storyUnit({...mon(i,l),r:3},sh);
      const x=INT.storyPairSpec(unit(132),t),y=INT.storyPairSpec(unit(id),t);
      assert.deepEqual(x.mv,y.mv);assert.deepEqual(x.lethal,y.lethal);assert.equal(x.ev,y.ev);
    }
  }
  for(const [id,l,foe,ban,expected] of [
    [129,10,10,null,'nothing'],[129,15,10,['tackle'],'tackle'],[129,14,10,null,'nothing'],
    [129,15,92,null,'struggle'],[129,14,92,null,'nothing'],[63,10,10,null,'nothing'],
    [132,10,132,null,'nothing'],[90025,3,10,null,'struggle'],[90025,4,10,null,'nothing'],[90225,4,10,null,'nothing'],[90225,1,10,null,'struggle'],
    [10,10,10,['bug-bite'],'tackle'],[10,10,10,['bug-bite','tackle'],'bug-bite']
  ]){
    const a={...g.makeMon(id,l,{shiny:false}),ban},d=g.makeMon(foe,l,{shiny:false});
    const off=appWin.pick(a,d);assert.equal(off.power?off.key:'nothing',expected);
    const u=C.storyUnit(mon(id,l,ban),sh),t=C.storyUnit(mon(foe,l),null);
    const move=INT.engBestMove(id,l,ban,u,u.types,t,t.types,l,null,false,null,false,false,false,false);
    assert.equal(move.key,expected);assert.equal(move.pow,off.power);
    const pair=INT.storyPairSpec(u,t),opts=INT.ugOptions(id,l,ban,u.types,t.types);
    const att={st:u,lv:l},def={st:t,lv:l},side=INT.ugMatch(att,def,opts,1);
    assert.equal(INT.ugBest(side,0).info.key,expected);
    assert.equal(INT.ugOpening(att,def,opts.options,1)>0,!!off.power);
    assert.equal(pair.ev>0,!!off.power);
    if(!off.power){
      assert.equal(move.base,0);assert.equal(pair.coEv,0);
      const pity=[1];
      assert.equal(INT.storyRollSpec(pair,100,assert.fail,pity,0),0);
      assert.equal(INT.storyRollSpec(pair.mv,100,assert.fail,pity,0,1),0);
      assert.equal(pity[0],1);
    }
  }
});
console.log('PASS C2/C3 synthetic parity');
g.sandbox(g.freshState(),()=>{
  let n=0;
  for(const key of Object.keys(D.moves.learn)){
    const id=Number(key);
    if(!g.DEX[id]||!D.bloc.sp[id])continue;
    const lvs=new Set([1,100,...g.DEX[id].learnAll.map(x=>x[0]).filter(l=>l>=1&&l<=100)]);
    for(const l of lvs){
      const u=C.storyUnit(mon(id,l),sh),t=C.storyUnit(mon(10,l),null);
      const m=INT.engBestMove(id,l,null,u,u.types,t,t.types,l,null,false,null,false,false,false,false);
      const off=appWin.pick({id,level:l,rank:0,shiny:false},{id:10,level:l,foe:true});
      assert.equal(m.pow>0,off.power>0,id+' Lv'+l+' '+off.key+' '+m.key);
      n++;
    }
  }
  console.log('Verified attack availability at '+n+' species/level combinations');
});
