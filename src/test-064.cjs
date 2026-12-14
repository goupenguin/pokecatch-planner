global.self=global;
const load=n=>require(__dirname+'/'+n);
load('core.js');load('calc.js');load('compute.js');
const data=Object.fromEntries(['species','ug','boss','xp','taste','evo','live','bloc','moves'].map(name=>[name,load('data/'+name+'.json')]));
PCJ.setData(data);PCJ.setLate();
const ids=Object.keys(data.ug.biomes.flooded.cand).map(Number).filter(id=>id<=721&&data.species.sp[id]).sort((a,b)=>Math.sin(a)-Math.sin(b)).slice(0,60);
const s={trainer:{id:1,since:1},adv:{unlocked:101,badges:['Maître Kalos']},team:[],mons:ids.map((id,i)=>({uid:'u'+i,id,level:100,rank:i%3+3,shiny:true})),under:{best:300,extra:3,day:PCP.ugDate(),sent:0,slots:[],used:{u0:1},next:['flooded','volcanic','crystal','dark']}};
const snap=PCP.slim(s);console.log(ids.length,PCP.ugRoster(snap).runs,snap.under.best,snap.under.next);
const assert=require('node:assert/strict'),box=PCP.ugRoster(snap).byUid;
assert.equal(PCP.ugGoal(snap),'legend');
assert.equal(PCC.ugLootEV(99).geode3,0);
assert(PCC.ugLootEV(100).geode3>0);
assert.equal(PCC.ugLootEV(149).geode4,0);
assert(PCC.ugLootEV(150).geode4>0);

const signatures=new Set();
for(const ugGoal of Object.keys(PCP.ugGoals)){
  const state={...snap,ugGoal};
  const r=PCJ.run({k:'ugday',routeOnly:true},state,'64');
  assert.equal(r.goal,ugGoal);assert.equal(r.checks.length,2);
  signatures.add(PCP.ugRoster(state).stamp());
  const ids=r.route.flatMap(x=>x.team);
  assert.equal(ids.length,30);assert.equal(new Set(ids).size,30);
  assert(Number.isFinite(r.income)&&r.income>=0);
  for(const row of r.plan){
    const samples=[];
    PCC.ugDepth(row.b,row.team.map(id=>box.get(String(id))),PCC.shinyCtx(state),row.start,128,7,samples,{});
    const total=samples.reduce((sum,floor)=>{
      const ev=PCC.ugLootEV(floor,row.start);
      const quantity=ugGoal==='legend'?ev.geode3+.03*(ev.geode2+.06*(ev.geode1+.10*ev.geode0)):
        ugGoal==='mega'?ev.geode4:ugGoal==='direct'?ev.geode3:ugGoal==='depth'?floor:ev[ugGoal];
      return sum+quantity;
    },0);
    assert(Math.abs(total/128-row.value)<1e-6,ugGoal);
  }
  console.log(ugGoal,r.income);
}
assert.equal(signatures.size,16);
const now=Date.now(),seed={since:1234,id:'meter'},base={wildN:90,seed};
const m=PCP.wildMeter();
let pace;
for(let n=0;n<9;n++)pace=m.sample({...base,wildN:82+n},now-10000*(8-n));
const user={...base,wildPace:pace};
const item=PCP.wildLockQueueAdd({items:[]},{at:109,ci:1,nm:'test',id:23},null,{...base,wildN:70}).item;
const d=PCP.instruments(user,item,now);
assert.equal(d.rate,360);assert.equal(d.trend.length,8);
assert.equal(d.pct,50);assert.equal(d.left,20);
assert.equal(PCP.instruments(user,item,now+90001).rate,null);
assert.equal(PCP.instruments({...user,seed:{id:'other'}},item,now).pct,null);
assert.equal(PCP.instruments(user,{at:109},now).pct,null);
assert.equal(PCP.instruments({...user,wildN:110},item,now).pct,null);
console.log('PASS all 16 objectives, 128 samples per known bay, HUD progress, expiry and owner isolation');
