'use strict';
// Offline oracle for two single-member upgrades against one fixed six.
// No box-wide search, joint training, or reordering of the other five slots.
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
global.self = global;
for (const file of ['core','calc','cf','graduation403','grad-view403']) require('../chrome/'+file+'.js');
const {PCF:F, PCGraduate:G, PCGraduateView:V} = global;
const D = {};
for (const name of ['species','bloc','evo','moves','live','taste','xp'])
  D[name] = require('../chrome/data/'+name+'.json');
PCC.setData(D);
F.set(D.bloc,D.moves,D.species,D.evo);

function engine() {
  const ctx = vm.createContext(vm.constants.DONT_CONTEXTIFY);
  function load(file) {
    const source = fs.readFileSync(path.join(__dirname,'../chrome',file),'utf8');
    vm.runInContext(source,ctx,{filename:file});
  }
  Object.assign(ctx,{self:ctx,onmessage:null,postMessage(){},CustomEvent,structuredClone,
    performance,console,importScripts:(...files)=>files.forEach(load)});
  load('candy-worker.js');
  return experiment => structuredClone(ctx.replayTeam(structuredClone(experiment)));
}

const n = 32, day = '2026-12-24', arg = 'normal';
const mons = [74481,64601,464,639,48701,485,638,471].map((i,j)=>({
  i,u:'synthetic-'+j,l:96,r:4,s:j%2,w:'box',taste:{up:{spa:j+2},h:'atk'},b:[]
}));
const base = mons.slice(0,6), candidates = mons.slice(6);
const snap = {mons,seed:{id:7,since:1},autoSwitch:true,story:{chapter:100,unlocked:101,badges:[]},
  items:{},under:{gems:{}}};
const replace = (m,slot) => base.map((x,i)=>i===slot?m:x);
const train = m => ({...m,r:5});
const id = team => team.map(m=>[m.u,m.i,m.r].join('/')).join(',');
const mean = xs => xs.reduce((a,b)=>a+b,0)/xs.length;
const items = ['exp-candy-xl','exp-candy-big','rare-candy'];
const xp = [F.expCandyXp(items[0]),F.expCandyXp(items[1]),F.xpForNext(99)];
const compare = (a,b) => a.reward-b.reward || a.rewardLow-b.rewardLow || a.score-b.score;
const best = rows => rows.reduce((a,b)=>compare(b,a)>0?b:a);

async function test() {
  const simulate = engine(), expected = new Map();
  function evaluate(team) {
    assert(F.legal(team));
    const {floors,receipts} = simulate(F.experiment414(snap,team,day,arg,n));
    assert.equal(floors.length,n);
    assert.equal(receipts.length,n);
    const rewards = receipts.map((receipt,j)=>{
      const predicted = F.predictRewards(floors[j]);
      return items.reduce((sum,k,i)=>{
        assert.equal(receipt[k]??0,predicted[k]??0);
        return sum+(receipt[k]??0)*xp[i];
      },0);
    });
    const pay = Object.fromEntries(items.map(k=>[k,mean(receipts.map(r=>r[k]??0))]));
    const row = {team,floors,receipts,pay,score:mean(floors),reward:mean(rewards),rewardLow:Math.min(...rewards)};
    expected.set(id(team),row);
    return row;
  }
  const controls = [evaluate(base)], winners = new Map(), rows = [];
  for (const m of candidates) {
    const variants = [];
    for (let slot=0;slot<6;slot++) {
      const raw = replace(m,slot), trained = replace(train(m),slot);
      if (!F.legal(raw)||!F.legal(trained)) continue;
      const back = evaluate(raw);
      controls.push(back);
      variants.push({...evaluate(trained),back});
    }
    assert.equal(variants.length,6);
    winners.set(G.key(m),best(variants));
    // The initial restored proposals must leave the fixed reference in first place.
    const first = variants[1];
    assert(compare(controls[0],first.back)>0,'fixture changed the refinement reference: '+m.i);
    rows.push({keys:[G.key(m)],key:G.key(m),now:m,can:true,after:{team:first.team}});
  }
  assert.equal(expected.size,25);
  const control = best(controls);
  const replay = engine(), seen = [];
  const makeWorker = async()=>({
    terminate(){},
    postMessage({experiment}) {
      assert.equal(experiment.paired403,n);
      assert.deepEqual(experiment.team,experiment.mons.map(m=>m.u));
      seen.push(id(experiment.mons));
      const data = replay(experiment);
      queueMicrotask(()=>this.onmessage({data}));
    }
  });
  // Candidate summaries omit raw receipts. Inspect the actual settled plan too.
  let plan;
  const original = G.compare405;
  G.compare405 = (...args) => (plan=original(...args));
  let result;
  try {
    result = await V.replay416({kind:'candy',day,arg,snap},structuredClone({
      now:{team:base,score:controls[0].score},rows,joint:[],route:[]
    }),n,{refine448:true,makeWorker,signal:new AbortController().signal,valid:()=>true});
  } finally {
    G.compare405 = original;
  }
  assert.deepEqual(seen.sort(),[...expected.keys()].sort());
  function check(actual,want,full=false) {
    assert.equal(id(actual.team),id(want.team));
    for (const k of ['score','reward','rewardLow','pay',...(full?['floors','receipts']:[])])
      assert.deepEqual(actual[k],want[k],id(want.team)+' '+k);
  }
  assert.deepEqual(plan.targets.map(t=>id(t.team)).sort(),seen);
  for (const t of plan.targets) check(t,expected.get(id(t.team)),true);
  const [current,...trained] = result.rows;
  check(current,control,true);
  assert.deepEqual(trained.map(r=>r.keys).sort(),rows.map(r=>r.keys).sort());
  for (const r of trained) {
    const win = winners.get(r.keys[0]);
    check(r,win);
    assert.equal(r.ownReward,win.back.reward);
    assert.equal(r.ownScore,win.back.score);
    assert.equal(r.ownGain,win.score-win.back.score);
    assert.equal(r.gain,win.score-control.score);
    assert.equal(r.improves,win.reward>control.reward && win.reward>win.back.reward);
  }
  console.log('PASS fixed six, two upgrades, 25 ordered teams x 32 trials per run');
  for (const r of result.rows) console.log(r.keys??'control',id(r.team),r.reward,r.rewardLow,r.score);
}
test().catch(err=>{console.error(err);process.exitCode=1});
