'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {execFileSync} = require('node:child_process');
const root = path.resolve(__dirname, '..');
// VX600 predates the switch to twelve themes. Never run its six-theme
// enumerator with a newer catalog: four bays would expand to 12P8 states.
const refs = ['702fcea42b1778c63c118d67f7ed11e5d08b1d94','364f32479cfa2c35f6eb2d1886e8cd34e21c8cbe'];
const catalog = 'dex species moves bloc wbstats evo boss xp live ug wild wx taste meta story route rewards whole403 shortlist403 endgame565 special'.split(' ');
const read = (ref,file) => ref
  ? execFileSync('git',['show',ref+':chrome/'+file],{cwd:root,encoding:'utf8',maxBuffer:16*1024*1024,windowsHide:true})
  : fs.readFileSync(path.join(root,'chrome',file),'utf8');
const day = '2026-12-26', now = Date.parse(day+'T12:00:00Z');
// Synthetic late-game roster, deliberately spread across all six regions.
function fixture() {
  const mons = Array.from({length:480}, (_,j) => ({
    u:'u'+j, i:1+(j*317)%721, s:+(j%3===0), l:j<90?100:45+j%55, r:j<60?5:j%5, w:'box',
    taste:j<90?{n:3,h:'spe',up:{atk:20},sw:{}}:null
  }));
  return {
    seed:{id:'vx600d',since:1700000000000}, lastTick:now,
    dexCaught:Array.from({length:721},(_,i)=>i+1), dexShiny:mons.filter(m=>m.s).map(m=>m.i),
    mons, team:mons.slice(0,6).map(m=>m.u), autoSwitch:true,
    story:{unlocked:101,chapter:100,badges:['Maître Hoenn','Maître Kalos']},
    under:{day,sent:0,seq:123,extra:3,used:[],regionBlocked:[],slots:[],plates:8,gems:{}},
    elite:{150:{t:5,cx:{won:0,caught:0}}}, tower:{top:60,bp:500,paid:{}}, eventTeams:{}, items:{}
  };
}
function load(ref) {
  // Separate closure and catalog per build, including all engine and planner caches.
  // Pin the game clock (including the underground reset), never the benchmark clock.
  const env = {Date:class extends Date {
    constructor(...args){super(...(args.length?args:[now]));}
    static now(){return now;}
  },performance};
  for(const name of ['combat-core569','engine-data570','turn-order','core','calc','compute','bloc','cf','graduation403','tower-engine','tower']) {
    const file = name+'.js';
    const src = read(ref,file);
    const imports = Object.keys(env);
    new Function('module','self','window','globalThis',...imports,src+'\n//# sourceURL='+file)(undefined,env,env,env,...imports.map(k=>env[k]));
  }
  const {PCC:C,PCJ:J,PCB:B,PCF:F,PCT:T,PCGraduate:G} = env;
  const D = Object.fromEntries(catalog.map(k=>[k,JSON.parse(read(ref,'data/'+k+'.json'))]));
  assert.equal(Object.keys(D.ug.biomes).length,ref?6:12,'catalog mismatch');
  assert.deepEqual([...C.UG_THEMES].sort(),Object.keys(D.ug.biomes).sort(),'engine and catalog must agree');
  D.live.routes105=D.route;
  C.setData(D); J.setData(D); B.set(D.bloc); B.setMoves(D.moves); F.set(D.bloc,D.moves,D.species,D.evo);
  return (s,{ver='5.9.0',picks=[],date=day,used=0,fixed=false}={}) => {
    const sh=C.shinyCtx(s);
    return {
      ug_day:()=>J.run({k:'ugday',goal:'legend',fixed252:fixed},s,ver),
      ug_joint:()=>J.ugJointPlan(s,sh,['flooded','volcanic','crystal'],3,[]),
      tower_plan:()=>T.plan(s,T.weekKey(s.lastTick),2.5,11),
      cf_best:()=>F.best(B.pool(s.mons),'water',m=>sh.bonus(m)||0,{today:date,maxDex:721}),
      grad_bloc:()=>G.bloc({kind:'bloc',day:date,arg:217,boss:217,taste:'atk',used,left:2-used,snap:s,picks,ver},D),
      boss_150:()=>J.run({k:'boss',bid:150,size:6,rule:C.BOSSRULE.elite,elite:1},s,ver),
      raid_73831:()=>J.run({k:'boss',bid:73831,size:6,rule:C.BOSSRULE.mega,elite:1},s,ver)
    };
  };
}
// Isolate the current catalog from the two legacy engines and their caches.
// Run it first, so a legacy timing failure cannot mask a current regression.
const live=process.argv.includes('--current');
if(!live)execFileSync(process.execPath,['--max-old-space-size=512',__filename,'--current'],
  {cwd:root,stdio:'inherit',windowsHide:true});
const a=load(live?null:refs[0]), b=live?null:load(refs[1]);
const labels=Object.keys(a(fixture()));
const timings={A:[],B:[]};
const total=xs=>xs.reduce((x,y)=>x+y,0);
const median=xs=>xs.slice().sort((x,y)=>x-y)[Math.floor(xs.length/2)];
function measure(build,visit) {
  const s=fixture();
  // Alternate reopens and changing the selected upgrade. Include both the
  // cold first request and a mid-session roster change in the measured total.
  s.money=visit*100;
  if(visit>=10){
    s.mons[22].l=97;
    s.mons[22].r=4;
    s.under.next=['volcanic','volcanic','crystal','dark'];
    s.autoSwitch=false;
  }
  const jobs=build(s,{picks:visit%2?['639:0']:[]});
  const results={},times={};
  const before=process.cpuUsage(),start=performance.now();
  for(const k of labels){
    const t=performance.now();
    results[k]=jobs[k]();
    times[k]=performance.now()-t;
  }
  const wall=performance.now()-start,usage=process.cpuUsage(before);
  return {results,times,wall,cpu:(usage.user+usage.system)/1000};
}
function check(r){
  assert.equal(r.ug_day.over,false);
  assert.equal(r.ug_day.route.length,10);
  assert(r.ug_day.route.every(x=>x.team.length===3&&x.floor>0));
  assert.equal(r.ug_joint.plan.length,3);
  assert.equal(r.ug_joint.over,false);
  assert.equal(r.tower_plan.samples,11);
  assert.equal(r.tower_plan.floors.length,11);
  assert.equal(r.cf_best.team.length,6);
  assert.equal(r.cf_best.orders,720);
  assert.equal(r.cf_best.floors.length,12);
  assert(r.cf_best.payout.mean>0);
  assert(r.grad_bloc.rows.length>=10&&r.grad_bloc.now.team.length===10);
  for(const boss of [r.boss_150,r.raid_73831])assert(boss.team.length===6&&boss.trial.n>0&&!boss.quick);
}
if(live){
  for(const visit of [0,1,10,11]){
    const {results}=measure(a,visit);
    check(results);
    const ids=results.ug_day.route.flatMap(r=>r.team);
    assert.equal(new Set(ids).size,30,'do not plan the same member twice');
  }
  console.log('PASS current build: twelve themes, 480 members, 10 trips, cold, repeat and changed roster');
  return;
}
for(let round=0;round<9;round++){
  const first=round*2;
  const a1=measure(a,first),b1=measure(b,first),b2=measure(b,first+1),a2=measure(a,first+1);
  assert.equal(b1.results.grad_bloc.chosen,null);
  assert.deepEqual(b2.results.grad_bloc.chosen.keys,['639:0']);
  for(const [old,cur] of [[a1,b1],[a2,b2]]){
    check(cur.results);
    for(const k of labels)assert.deepStrictEqual(cur.results[k],old.results[k],k+' round '+(round+1));
    // Keep only the timings after comparing every field, including trials.
    delete old.results;delete cur.results;
    timings.A.push(old);timings.B.push(cur);
  }
}
const report=(label,x,y)=> {
  const reduction=(1-y/x)*100;
  console.log(label+' '+x.toFixed(2)+' -> '+y.toFixed(2)+' ms, reduction '+reduction.toFixed(2)+'%');
  return reduction;
};
console.log('PASS 702fcea exact parity: 480 mons, 721 caught, 9 ABBA rounds, 18 full result comparisons per job');
for(const k of labels)report(k+' wall total',...Object.values(timings).map(xs=>total(xs.map(x=>x.times[k]))));
for(const [label,i] of [['first',0],['roster change',10]])report(label+' wall',timings.A[i].wall,timings.B[i].wall);
for(const metric of ['wall','cpu']){
  const rounds=Object.values(timings).map(xs=>Array.from({length:9},(_,i)=>xs[i*2][metric]+xs[i*2+1][metric]));
  report('median round '+metric,...rounds.map(median));
}
const wall=report('combined wall',...Object.values(timings).map(xs=>total(xs.map(x=>x.wall))));
const cpu=report('combined CPU',...Object.values(timings).map(xs=>total(xs.map(x=>x.cpu))));
assert(wall>=20||cpu>=20,'combined wall or CPU reduction must reach 20%');

// Untimed invalidation checks. Change one fighter, the game day, remaining
// attempts and player context. No timing or simulation fields are discarded.
const altered=fixture();
altered.mons[22].taste={h:'atk',up:{spa:25},n:25};
altered.mons[22].b=['tackle'];
altered.under.next=['ancient',null,'galleries','crystal'];
altered.under.slots=[{bay:1,theme:'flooded',mons:['u3','u5','u7']}];
altered.autoSwitch=false;
function parity(s,opts,names){
  const old=a(structuredClone(s),opts),cur=b(structuredClone(s),opts);
  for(const k of names)assert.deepStrictEqual(cur[k](),old[k](),k+' invalidation');
}
parity(altered,{},labels);
const fixed=fixture();
fixed.under.next=['flooded','crystal','volcanic','dark'];
fixed.under.sent=6;
const fixedPlan=b(fixed,{fixed:true}).ug_day();
assert.equal(fixedPlan.fixedPlan252.count,4);
assert.deepStrictEqual(fixedPlan,a(fixed,{fixed:true}).ug_day());
console.log('PASS four known underground bays, fixed order and exact rewards');
parity(altered,{date:'2026-12-27'},['grad_bloc','cf_best']);
parity(altered,{date:'2026-12-27',used:1},['grad_bloc']);
altered.seed.id='second';
parity(altered,{},['grad_bloc','tower_plan']);
altered.bossNight=true;
altered.bossWeather={150:'rain',73831:'sun'};
parity(altered,{},['grad_bloc','boss_150','raid_73831']);
parity(altered,{ver:'6.0.0'},['grad_bloc','boss_150','raid_73831']);
console.log('PASS changed roster, active bay, switch off, account, day, attempts, weather, night and version');
