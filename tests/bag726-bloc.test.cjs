'use strict';
// Compare the same batches to a fresh arena with independent replay storage.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve(process.env.PCP_ROOT726||'chrome');
global.self=global;
for(const f of ['core','calc','bloc','cf'])require(path.join(root,f+'.js'));
const modules='species bloc evo moves live taste xp shortlist403 whole403 boss ug endgame565';
const D=Object.fromEntries(modules.split(' ').map(k=>[k,require(path.join(root,'data',k+'.json'))]));
PCC.setData(D);PCB.set(D.bloc);PCB.setMoves(D.moves);PCF.set(D.bloc,D.moves,D.species,D.evo);
const src=fs.readFileSync(path.join(root,'graduation403.js'),'utf8');
function engine(){
  const env={PCC,PCB,PCF,PCP};
  new Function('globalThis',src)(env);
  return env.PCGraduate;
}
const ids=[483,716,64601,486,74601,382,471,365,144,638,639,640,647,68,620,534,448,257,286,71101];
const mons=ids.map((i,j)=>({i,u:'u'+j,l:90,r:4,s:1,w:'box',td:1,taste:{n:0,h:'spe',up:{atk:2},sw:{}}}));
const snap={seed:{id:726,since:1},mons,dexCaught:[],dexShiny:[],items:{},under:{gems:{}},autoSwitch:true,
 story:{chapter:100,unlocked:101,badges:['Maître Hoenn','Maître Kalos']},travelTo:['kanto','johto','hoenn','sinnoh','unova','kalos']};
const job={kind:'bloc',day:'2026-12-30',boss:217,arg:217,taste:'atk',left:2,used:0,snap,team:mons.slice(0,10).map(m=>m.u)};
const G=engine(),native=PCB.plan;
let calls=0;
PCB.plan=(...args)=>{if(args[3]===undefined&&args[6])calls++;return native(...args)};
function measure(label,change){
  const j=structuredClone(job);
  change?.(j);
  const before=JSON.stringify(j);
  calls=0;const out=G.bloc(j,D),warm=calls;
  assert.equal(JSON.stringify(j),before);
  calls=0;const ref=engine().bloc(j,D),cold=calls;
  // The only difference allowed is the number of catalog simulations.
  const {simulations,...values}=out,{simulations:full,...want}=ref;
  assert(simulations<=full);
  assert.deepEqual(values,want,label);
  calls=0;const {simulations:again,...repeat}=G.bloc(structuredClone(j),D),reopen=calls;
  assert.deepEqual(repeat,want,label+' repeat');
  console.log(label,warm,cold,reopen);
  if(!process.argv.includes('--baseline'))assert.equal(reopen,0,label+' repeat');
  return {warm,cold,out,reopen};
}
const start=measure('first');
assert.equal(start.warm,start.cold);
assert.equal(measure('same').warm,0);
assert.equal(measure('items',j=>{j.snap.items['taste-dry']=77;j.snap.under.gems['fire:3']=8}).warm,0);
const selected=start.out.now.team[0].u;
const who=j=>j.snap.mons.find(m=>m.u===selected);
const rank=measure('rank',j=>{who(j).r=1});
const taste=measure('taste',j=>{who(j).taste.up={spa:25}});
const restored=measure('restored');
const reserve=job.snap.mons.find(m=>!start.out.now.team.some(y=>y.u===m.u)&&m.i!==71101);
const bench=j=>j.snap.mons.find(m=>m.u===reserve.u);
const benchRank=measure('bench rank',j=>{bench(j).r=2});
const benchTaste=measure('bench taste',j=>{bench(j).taste.up={atk:25}});
const benchBack=measure('bench restored');
const alternate=measure('other order',j=>{j.team.reverse()});
const missing=measure('pension',j=>{who(j).w='pension'});
for(const [label,change] of [
  ['owner',j=>j.snap.seed.id++],['day',j=>j.day='2026-12-31'],['version',j=>j.ver='new'],['attempt',j=>{j.used=1;j.left=1}],
  ['boss',j=>{j.boss=j.arg=71}],['flavour',j=>j.taste='spa']
]){
  const r=measure(label,change);assert.equal(r.warm,r.cold);assert(r.cold>0);
}
if(!process.argv.includes('--baseline')){
  assert(rank.warm>0&&rank.warm<rank.cold);
  assert(taste.warm>0&&taste.warm<taste.cold);
  // The two entirely different lead-member searches exceed 4,096 retained
  // lineups. Reusing every evicted row would require unbounded memory.
  assert(restored.warm<restored.cold);
  assert(benchRank.warm<benchRank.cold&&benchTaste.warm<benchTaste.cold);
  assert.equal(benchBack.warm,0);
  assert(alternate.warm<alternate.cold&&missing.warm<missing.cold);
}
console.log('PASS full result comparisons, inventory, order, rank, taste, busy, owner, day, version and attempt');
