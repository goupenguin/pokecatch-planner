'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

// Offline game453.js: STALL_ROUNDS / teamMons, LEGEND_ZONE.RAGE_TEAM
// and STATUS immunity. Keep compileAlly, engStatusMoves and engBossWin real.
// Inject synthetic stats and moves inside a fresh closure to isolate memo tables.
const source = fs.readFileSync(require.resolve('../chrome/calc.js'), 'utf8');
const script = new vm.Script(source.replace('G.PCC=C;', `
  G.sim = fixture => {
    const {cfg, team, stats, attack, boss, counter, burst, status} = fixture;
    D.bloc = {sp:fixture.sp, tc:{}};
    C.bossIdx = () => 0;
    bossModeCfg = () => cfg;
    engStatsOf = id => stats[id];
    engBestMove = id => id === cfg.bid ? boss : attack;
    engCounterMove = () => counter;
    engBurstMove = () => burst;
    engLethalMoves = () => [];
    if (status) ENG_SM[status] = [1, ENG_SZ.findIndex(m => m[0] === 'glare')];
    return engBossWin(cfg.bid, team, {}, fixture.samples, {trialSeed:455});
  };
`), {filename:'calc.js'});

const move = (base, extra={}) => ({base, pow:base ? 1 : 0, eff:base ? 1 : 0, acc:100, ...extra});
function fight({size=1, elite=false, hp=1000, allyTypes=['normal'], bossTypes=['normal'],
                attack=move(1), boss=move(0), counter=move(0), burst=move(10000),
                status, samples=1, legacyBoss677=false}={}) {
  const team = Array.from({length:size}, (_,i) => ({i:10001+i,l:100}));
  const stats = {}, sp = {};
  for (const {i} of team) {
    stats[i] = {hp:40, spe:200-i%10, atk:10, def:10};
    sp[i] = [[],allyTypes];
  }
  const cfg = {bid:20001,bLv:100,bTy:bossTypes,bStats:{spe:100,atk:10,def:10},
    bMaxHp:hp,bYn:1,pwr:1,ss:1,elRes:1,hurtDiv:8,burstKey:'fixture',isElite:elite,legacyBoss677};
  const env = {};
  script.runInNewContext(env);
  return env.sim({team,stats,sp,cfg,attack,boss,counter,burst,samples,status});
}

function stall(hp, elite=false) {
  // One point of damage, one fatal counter, then neither side can deal damage.
  let first = true;
  const attack = {base:1,pow:1,acc:100,get eff(){const hit=first; first=false; return +hit;}};
  const result = fight({size:2,hp,elite,attack,counter:move(10000)});
  // 0.6.32 increments calm at turn end, including the opening damage turn.
  assert.equal(result.trial.meanTurns,9);
  return result.win;
}
test('stall counts fallen members and a tied HP fraction loses', () => {
  assert.equal(stall(10),0); // 100/200 vs 9/10
  assert.equal(stall(2),0);
});
test('stall requires a strict lead and never awards an elite victory', () => {
  // Give the opening hit enough damage for a lead, without killing the boss.
  for (const elite of [false,true]) {
    let first=true;
    const attack={base:70,pow:1,acc:100,get eff(){const hit=first; first=false; return +hit;}};
    const r=fight({size:2,hp:100,elite,attack,counter:move(10000)});
    assert.equal(r.trial.meanTurns,9);
    assert.equal(r.win,+!elite);
  }
});

for (const size of [1,2,3,4,5,6]) {
  test('fatal burst at 8 rage, brought='+size, () => {
    // Each hit deals exactly one. Only the burst can end the battle.
    const r = fight({size});
    assert.equal(Math.round(r.dealt*1000),Math.ceil(8*size/6));
    assert.equal(r.win,0);
  });
}
for (const legacyBoss677 of [true,false]) test((legacyBoss677?'0.6.353 fixed':'0.6.354/0.6.40 live')+' rage divisor after a counter KO', () => {
  let first=true;
  const counter={pow:1,acc:100,eff:1,get base(){const hit=first; first=false; return hit?10000:1;}};
  // Fixed divisor gives 2+2+2+2. Surviving members give 2+3+3.
  assert.equal(Math.round(fight({size:3,counter,legacyBoss677}).dealt*1000),legacyBoss677?4:3);
});

for (const target of ['ally','boss']) {
  for (const kind of ['secondary','glare']) {
    test(target+' paralysis immunity, '+kind, () => {
      function run(types,enabled) {
        const opts={samples:64,hp:100,attack:move(8),boss:move(18),burst:move(0)};
        opts[target+'Types']=types;
        if (kind==='glare') {
          if (enabled) opts.status=target==='ally'?20001:10001;
        } else {
          // Both runs consume the same chance roll, including immune targets.
          Object.assign(target==='ally'?opts.boss:opts.attack,{stCode:5,stCh:enabled?100:0});
        }
        const {win,dealt,trial}=fight(opts);
        return [win,dealt,trial.meanTurns];
      }
      assert.notDeepEqual(run(['water'],true),run(['water'],false));
      for (const types of [['electric'],['water','electric'],['electric','water']])
        assert.deepEqual(run(types,true),run(types,false),types.join('/'));
    });
  }
}
