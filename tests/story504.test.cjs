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
vm.runInContext(appSrc.slice(0, sfxCut).replace('function Is(l,b){let Ke=b[0],ua=-1;', 'globalThis.e4={Is,Jn,Bt,Sr,ko,cr};function Is(l,b){let Ke=b[0],ua=-1;') + ';globalThis.__APP=a})();', vm.createContext(appWin));
const APP = appWin.__APP;

// 2. Load chrome/core.js + chrome/calc.js (with read-only internal hooks) + public data/*.json
const calcCtx = vm.createContext({ console });
calcCtx.self = calcCtx.window = calcCtx.globalThis = calcCtx;
vm.runInContext(readTarget('chrome/core.js'), calcCtx);
const calcSrc = readTarget('chrome/calc.js');
const hookedCalc = calcSrc.replace(
  'G.PCC=C;',
  'G.__INT={LZT,ENG_SZ,ENG_SD,ENG_SM,ENG_MH,ENG_RADJ,ENG_RPL,ENG_WX,ENG_EL_HURT,ENG_EL_RES,ENG_FADE_SL,ENG_FADE_PA,ENG_MH_ODDS,ENG_ST_IMM,ENG_STRUGGLE,dayZones:[...dayZones],SINGLE_BASES:[...SINGLE_BASES],MEGA_FORMS:[...MEGA_FORMS],bossModeCfg,compileAlly,compileLite,engBestMove,engMoveSpec,engStatusMoves,engUnitOf,engBossWin,battleBonus472,ugCompileAlly,ugFoeBaseOf,ugAttackForm,ugBest,ugOpening,storyPairSpec,storyFoeOpt,storyWinUnits,storyRun2v2Trial,storySingleTrial,storySpecABuf,storySpecFBuf,storyAHpBuf,storyStatus,storyAge,storyLocks,storyConf,storyReset,storyStrike,storyBlocked,storyAfter,storyTargetScore};G.PCC=C;'
);
vm.runInContext(hookedCalc, calcCtx);
const D = {};
for (const name of ['bloc', 'moves', 'species', 'boss', 'ug', 'story', 'taste', 'evo']) {
  D[name] = JSON.parse(readTarget(`chrome/data/${name}.json`));
}
calcCtx.PCC.setData(D);
const C = calcCtx.PCC;
const INT = calcCtx.__INT;
function runOfficialBattles({ setupState, setupBattle, trials = 400, seedBase = 1001 }) {
  let wins = 0, totalTurns = 0, totalBossNormDmg = 0, bossNormHits = 0;
  let totalStatusInflicted = 0, totalDmgSum = 0;
  const origRand = Math.random;
  for (let i = 0; i < trials; i++) {
    const st = APP.Game.freshState();
    let turns = 0, won = false;
    try {
      APP.Game.sandbox(st, () => {
        APP.Adventure.ensure();
        setupState(st);
        const dice = APP.Game.awayDice(seedBase + i);
        Math.random = dice;
        APP.Game.setDice(dice);
        setupBattle(st);
        for (let step = 0; step < 3000; step++) {
          const evs = APP.Adventure.step();
          for (const ev of evs) {
            if (ev.type === 'attack' && ev.side === 'enemy' && !ev.counter && !ev.rage && ev.damage > 0) {
              totalBossNormDmg += ev.damage;
              bossNormHits++;
            }
            if (ev.type === 'attack' && ev.side === 'ally' && ev.damage > 0) totalDmgSum += ev.damage;
            if (ev.inflict) totalStatusInflicted++;
            if (ev.type === 'victory' || ev.type === 'eliteWin' || ev.type === 'zoneDone') { won = true; break; }
            if (ev.type === 'defeat' || ev.type === 'fled') { won = false; break; }
          }
          const b = APP.Game.S.adv?.battle;
          if (b) turns = Math.max(turns, b.turn || 0);
          if (!b) break;
        }
      });
    } finally {
      Math.random = origRand;
      APP.Game.setDice(null);
    }
    if (won) wins++;
    totalTurns += turns;
  }
  return {
    trials,
    wins,
    winRate: wins / trials,
    meanTurns: totalTurns / trials,
    meanBossNormDmg: bossNormHits ? totalBossNormDmg / bossNormHits : 0,
    bossNormHits,
    totalStatusInflicted,
    totalDmgSum
  };
}

// Synthetic shiny context helper
function makeSynthSnap(dexShiny = [], extra = {}) {
  return { seed: { id: 'syn503', since: 1 }, dexShiny, dexCaught: [], mons: [], story: { chapter: 0, unlocked: 100, badges: [] }, ...extra };
}
  const sh = C.shinyCtx(makeSynthSnap([], { bossNight: true }));
  // 1) Status omission: Breloom (#286, learns Spore) vs Snorlax (#143) in Gym/League
  const ally = [{ u: 's1', i: 286, l: 100, r: 0, s: false }];
  const foe = [{ i: 143, l: 100, r: 0, s: false }];
  const appStatusRun = runOfficialBattles({
    trials: 300,
    seedBase: 50341,
    setupState: st => {
      st.mons = [{ uid: 's1', id: 286, level: 100, rank: 0, shiny: false, xp: 0 }];
      st.team = ['s1']; st.road = ['s1'];
    },
    setupBattle: st => {
      APP.WEATHER.force('clear');
      APP.DAYTIME.force('day');
      const e1 = APP.Game.makeMon(143, 100, { shiny: false });
      e1.foe = true;
      st.adv.nodes = [{ name: 'Gym', bg: 'gym', type: 'gym', gym: { leader: 'Test', power: 1, reward: 0 } }];
      st.adv.node = 0;
      st.adv.battle = {
        kind: 'gym', enemies: [e1], gym: { leader: 'Test', power: 1, reward: 0 },
        turn: 0, calm: 0, slots: 1, allies: [], foes: [], queue: [], brought: 1
      };
      e1.hpMult = APP.CONFIG.GYM_HP_MULT * Math.pow(6, APP.CONFIG.GYM_TEAM_EXP);
      e1.hp = APP.Game.maxHp(e1);
      APP.Game.healTeam();
    }
  });
  const calcStoryWin = C.storyWin(ally, foe, sh, 200, INT.storyFoeOpt({ power: 1 }, 1, { training: { autoSwitch: true } }));
  const appEliteTimeout = runOfficialBattles({
    trials: 10,
    seedBase: 50342,
    setupState: st => {
      st.mons = [{ uid: 'sh1', id: 242, level: 100, rank: 5, shiny: false, xp: 0 }];
      st.team = ['sh1']; st.road = ['sh1'];
    },
    setupBattle: st => {
      APP.WEATHER.force('clear');
      APP.DAYTIME.force('day');
      const e1 = APP.Game.makeMon(213, 100, { shiny: false });
      e1.foe = true; e1.rank = 1; e1.elite = 1;
      st.adv.league = { reg: 'kanto', tier: 1, back: 0 };
      st.adv.nodes = [{ name: 'League', bg: 'gym', type: 'gym', leagueElite: 1, gym: { leader: 'Test', power: 0.01, reward: 0 } }];
      st.adv.node = 0;
      st.adv.battle = {
        kind: 'gym', enemies: [e1], elite: 1, gym: { leader: 'Test', power: 0.01, reward: 0 },
        turn: 0, calm: 0, slots: 1, allies: [], foes: [], queue: [], brought: 1
      };
      e1.hpMult = 150;
      e1.hp = APP.Game.maxHp(e1);
      APP.Game.healTeam();
    }
  });
  APP.DAYTIME.force(null);
  APP.WEATHER.force(null);

  // 3) Lethal finisher (Jn) omitted: Charizard (#6 Lv100) vs 1-HP Caterpie (#10)
const unit=(i,opt={},r=0)=>C.storyUnit({i,l:100,r},null,opt);
const stub=INT.storyFoeOpt({power:1},1,{bossNight:true});
assert.equal(stub.night,true);
const A=unit(94),B=unit(65);
const day=INT.storyPairSpec(A,B,false),night=INT.storyPairSpec(A,B,true);
assert.ok(Math.abs(night.base/day.base-1.1)<1e-9);
const bl=[unit(242,{},5)],sk=[unit(213,{hpMult:150,dmgMult:.013},1)];
for(const elite of [0,1]){
 const z=INT.storyWinUnits(bl,sk,32,-1,null,{elite});
 console.log('timeout',elite,z);
 assert.equal(z.win,elite?0:1);assert.equal(z.turns,200);
}
const game=APP.Game;
game.sandbox(game.freshState(),()=>{
 APP.Adventure.ensure();APP.WEATHER.force('clear');APP.DAYTIME.force('day');
 const mon=i=>{const m=game.makeMon(i,100,{shiny:false});m.hp=game.maxHp(m);return m};
 const char=mon(6),cat=mon(10);cat.hp=1;
 const spec=INT.storyPairSpec(unit(6),unit(10));
 const fin=appWin.e4.Jn({kind:'gym'},char,cat,true).mv;
 assert.equal(spec.lethal[0].sp.key,fin.key);assert.equal(fin.acc,100);
 assert.ok(spec.acc<fin.acc);
 const team=[unit(6)],foe=[{...unit(10),hp:1}];
 assert.equal(C.storyFightOnce(team,foe,()=>.999),true);
 assert.equal(INT.storyAHpBuf[0],team[0].hp);
 const pairs=[6,94,143,286,65,213,149,130,248,373,384,445];
 vm.runInContext('Math.random=()=>.5',appWin);
 let n=0,reversed=0;
 for(const a of pairs)for(const b of pairs)for(const c of pairs){
   if(b>=c)continue;
   const m=mon(a),x=mon(b),y=mon(c),sx=INT.storyPairSpec(unit(a),unit(b)),sy=INT.storyPairSpec(unit(a),unit(c));
   const official=appWin.e4.Is(m,[x,y])===x;
   const local=INT.storyTargetScore(sx,0,8,x.hp,()=>.5)>=INT.storyTargetScore(sy,0,9,y.hp,()=>.5);
   if(local!==official)console.log(x.hp,y.hp,sx.mv,sy.mv,appWin.e4.Bt(m,x),appWin.e4.Bt(m,y));assert.equal(local,official,[a,b,c].join(','));
   n++;if((sx.ev/x.hp>=sy.ev/y.hp)!==local)reversed++;
 }
 assert.ok(reversed>0); console.log('Is',n,'different from old',reversed,'Jn',fin.key);
 game.setDice(null);
});
const z=INT.storyWinUnits([unit(286)],[unit(143,INT.storyFoeOpt({power:1},1,{}))],4000);
console.log('gym',appStatusRun.winRate,z.win,appStatusRun.totalStatusInflicted,'elite',appEliteTimeout.winRate);
assert.equal(appEliteTimeout.winRate,0);
assert.ok(appStatusRun.totalStatusInflicted>20);
assert.ok(Math.abs(appStatusRun.winRate-z.win)<.09);
const team=[286,65,94,6,149,384].map(i=>unit(i)),enemies=[143,130,445,373,248,213].map(i=>unit(i,{hpMult:1.3,dmgMult:1.3}));
for(const double of [false,true]){
 const start=performance.now(),cache=new Map(),opt={autoSwitch:true,double,elite:1};
 const x=INT.storyWinUnits(team,enemies,8000,-1,cache,opt);
 assert.deepEqual(INT.storyWinUnits(team,enemies,8000,-1,cache,opt),x);
 console.log('6v6',double,x,Math.round(performance.now()-start),'ms / 16000');
}



game.sandbox(game.freshState(),()=>{
 APP.Adventure.ensure();APP.WEATHER.force('clear');APP.DAYTIME.force('day');
 const b={kind:'gym',gym:{power:1},calm:0};
 const make=i=>{const m=game.makeMon(i,100,{shiny:false});m.hp=game.maxHp(m);return m};
 const a=make(286),d=make(143);d.foe=true;
 const u=unit(286),v=unit(143),p=INT.storyPairSpec(u,v);
 INT.storyReset([u],[v]);const hp=[v.hp];
 const roll=()=>.1;appWin.roll=roll;vm.runInContext('Math.random=roll',appWin);
 const ev=appWin.e4.Sr(b,a,d,true)[0];
 assert.equal(ev.inflict,'sleep');
 assert.ok(INT.storyStrike(p,0,8,hp,roll,0));
 assert.equal(INT.storyStatus[8],3);assert.equal(INT.storyAge[8],d.sleep);
 assert.equal(INT.storyLocks[8],1);
 for(let j=0;j<2;j++)assert.equal(!!INT.storyBlocked(8,v,hp,roll),appWin.e4.ko(b,d,false).skip);
 for(const [code,name] of [[1,'burn'],[2,'poison'],[5,'paralysis']]){
   INT.storyReset([u],[v]);INT.storyStatus[8]=code;
   d.status=name;delete d.bit;d.hp=hp[0]=v.hp;
   for(let j=0;j<(code===5?3:5);j++){
     assert.equal(!!INT.storyBlocked(8,v,hp,roll),appWin.e4.ko(b,d,false).skip);
     appWin.e4.cr(b,d,false);INT.storyAfter(8,v,hp);
     assert.equal(hp[0],d.hp);assert.equal(!!INT.storyStatus[8],!!d.status);
   }
 }
 console.log('official status steps OK');
});
// Force repeated failed status moves, with no damage and no successful effects.
const stall=[unit(286)],other=[unit(143)];
const fake={mv:{tl:true},lethal:[],status:[{code:3,ch:0}],immune:0};
INT.storySpecABuf[0]=INT.storySpecFBuf[0]=fake;
const stalled=INT.storySingleTrial(stall,other,1,1,false,()=>.5,1);
assert.equal(stalled.turns,APP.CONFIG.STALL_ROUNDS);
assert.equal(stalled.won,false);
console.log('stall rounds',stalled.turns);
const ids=[6,9,3,65,94,130,143,149,248,286,373,445,448,212,376,242,135,131,59,230,214,196,197,468];
const snap=makeSynthSnap([],{mons:ids.map(i=>({i,u:String(i),l:100,r:1,w:'box'})),bossNight:true,autoSwitch:true});
const gyms=Array.from({length:5},(_,j)=>({power:1,team:ids.slice(j*3,j*3+6).map(i=>[i,100]),leader:'test'+j}));
const before=performance.now(),league=C.league89(snap,gyms,1,'kanto');
assert.equal(league.rows.length,5);
console.log('league synthetic ms',Math.round(performance.now()-before),'checked',league.checked);

