'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs');
const get=p=>fs.readFileSync(p,'utf8');
global.self=global;
for(const k of ['core','calc','compute'])require('../chrome/'+k+'.js');
const fixture=get('tests/archive/test-ug226.cjs');
const setup=fixture.slice(fixture.indexOf('const D='),fixture.indexOf('function run')).replace("require('./data/'+k+'.json')","JSON.parse(get('chrome/data/'+k+'.json'))");
eval(setup+'\n('+check.toString()+')()');
function check(){
  clock=Date.parse('2026-12-18T22:59:00Z');
  snap.under.seq=2;snap.ugGoal='depth';snap.under.slots.forEach(s=>s.end=clock+600000);
  const run=fixed252=>PCJ.run({...job,fixed252},structuredClone(snap),'probe'+fixed252);
  for(const fixed of [false,true]){
    const r=run(fixed),z=r.search.reset;
    console.log('three',fixed,r.income,z.scheduled,z.occupied);
    const report=PCP.ugRoster(snap).itinerary(r,{},m=>String(m.i));
    assert.ok(report.startsWith('换日前约 1/3 场'));
    assert.ok(report.split('\n')[0].endsWith(PCP.ugAmount(r.goal,z.scheduled)));
    assert.equal((report.match(/预计来不及 · 第/g)||[]).length,2);
    for(const k of ['direct','legend','mega'])assert.equal(z.totals[k],r.route[0][k]);
    assert.equal(z.count,1);assert.equal(z.miss,2);
    assert.equal(z.scheduled,r.route[0].value);
    if(fixed)assert.equal(z.scheduled,Object.keys(D.ug.biomes).length===12?289:280);
    else{
      // The old 273.53125 snapshot came from a 32-run screening estimate
      // displacing a 48-run report. Check the actual final lineup independently.
      const row=r.route[0],members=row.team.map(uid=>snap.mons.find(m=>String(m.u)===String(uid)));
      const samples=[],meta={};
      PCC.ugDepth(row.b,members,PCC.shinyCtx(snap),row.start,48,7,samples,meta);
      assert.equal(samples.length,48);
      assert.equal(z.scheduled,samples.reduce((a,b)=>a+b,0)/48);
      assert.equal(row.seconds,meta.seconds);
      assert(z.scheduled+1e-8>=r.search.beforeScheduled);
    }
    assert.deepEqual(z.occupied,[0,1,2,3]);
    assert.equal(z.at,clock+60000);assert.equal(z.estimated,!fixed);
    assert.equal(z.freeAt,r.route[0].seconds+(fixed?5:0)-60);
    assert.equal(r.income,r.route.reduce((v,x)=>v+x.value,0));
  }
  snap.under.sent=0;snap.under.slots=[];snap.under.next=['flooded','ancient','crystal','dark'];
  for(const fixed of [false,true]){
    const r=run(fixed),z=r.search.reset;
    console.log('ten',fixed,r.route.map(x=>[x.bay,x.wave]),z.count,z.scheduled,r.income);
    assert.equal(r.route.length,10);assert.equal(r.plan.length,4);
    assert.equal(new Set(r.route.flatMap(x=>x.team)).size,30);
    assert.equal(z.count,4);assert.equal(z.miss,6);
    assert.equal(z.scheduled,r.plan.reduce((v,x)=>v+x.value,0));
    assert.deepEqual(z.occupied,[0,1,2,3]);
    if(!fixed)assert.deepEqual([0,1,2].map(w=>r.route.filter(x=>x.wave===w).length),[4,4,2]);
    const early=PCJ.ugReset479(r,snap.under,clock-18*3600000);
    assert.equal(early.count,10);assert.equal(early.scheduled,r.income);
    assert.deepEqual(early.occupied,[]);
  }
  const row=(bay,seconds,value=10)=>({bay,seconds,value,team:[1,2,3]});
  const route=[row(0,60),row(0,10),row(1,1,7)];
  const summary=(now,slots=[],fixed=false)=>PCJ.ugReset479({route,fixedPlan252:fixed?{}:null},{day:PCP.ugDate(now),slots},now);
  for(const [iso,hours] of [['2026-03-28T23:00Z',23],['2026-10-24T22:00Z',25],['2026-07-02T22:00Z',24]]){
    const start=Date.parse(iso),at=start+hours*3600000;
    assert.equal(summary(start).at,at);
    assert.equal(summary(at-60001).count,3);
    assert.equal(summary(at-60001).nextAt,at-60000);
    assert.equal(PCP.ugReset479({route},{day:PCP.ugDate(start)},at-60001,1).count,2);
    const invalid=[{bay:0,end:null}];
    assert.equal(summary(at-60000,invalid).count,1);
    assert.equal(summary(at-60000,invalid,true).count,0);
    assert.equal(summary(at-60000,[{bay:0,rc:1,end:at+20000}]).count,2);
    assert.equal(PCP.ugReset479({route,search:{reset:{at}}},{day:PCP.ugDate(at)},at),null);
    const z=summary(at-60000);
    assert.equal(z.count,2);assert.equal(z.scheduled,17);
    assert.deepEqual(z.occupied,[0]);assert.equal(z.freeAt,0);
    assert.equal(summary(at-5000,[],true).count,0);
    assert.equal(summary(at-5001,[],true).count,1);
    assert.equal(summary(at).count,3);
    assert.equal(PCJ.ugReset479({route},{day:PCP.ugDate(at-1)},at),null);
    const slots=[0,1,2,3].map(bay=>({bay,end:at+bay*1000}));
    const busy=summary(at-1,slots);
    assert.equal(busy.count,0);assert.equal(busy.freeAt,3);
    assert.deepEqual(busy.occupied,[0,1,2,3]);
    slots[0].end=at-1000;
    assert.deepEqual(summary(at-1000,slots).pending,[0]);
    assert.deepEqual(summary(at-1000,slots.slice(1)).pending,[]);
  }
  clock=Date.parse('2026-12-18T22:59:54Z');
  snap.under.sent=9;
  const before=run(true);
  assert.equal(before.search.reset.count,1);
  clock+=1000;
  const after=run(true);
  assert.equal(after.search.reset.count,0);
  assert.equal(after.fixedPlan252.day226.miss,1);
  assert.equal(before.search.reset.count,1);
  console.log('PASS Paris reset, DST, busy, pending, claimed, fixed reserve and cache');
}
// The twelve-theme rule change moved both the waiting and immediate-start
// fixtures. Keep the archive intact, and exercise all its safety properties.
function twelveThemes(){
  const hold=run(16);
  assert(hold.wait>0&&hold.skipped.includes(0)&&!hold.exec.length);
  assert(new Set(hold.path).size<3&&hold.after>hold.before);
  assert.deepEqual(hold.path,[2,2,0]);
  assert.equal(hold.wait,1200);
  assert.equal(hold.before,0);assert.equal(hold.scheduled,1);
  // Sequence 2 ties at one geode. Sequence 17 has a better expected
  // payout after refitting the delayed route, despite clearing fewer floors.
  const tie=run(2),refit=run(17);
  assert.equal(tie.scheduled,1);assert.equal(tie.beforeScheduled,tie.scheduled);
  assert.deepEqual(tie.exec,[0]);assert.equal(tie.wait,0);
  assert.deepEqual(refit.exec,[]);assert.equal(refit.wait,600);
  assert.ok(Math.abs(refit.beforeScheduled-7/6)<1e-8);
  assert.ok(Math.abs(refit.scheduled-9/7)<1e-8);
  clock=Date.parse('2026-12-18T22:55:00Z');
  snap.under.slots.forEach((s,i)=>s.end=clock+(i+1)*600000);
  const urgent=run(1);
  assert.deepEqual(urgent.exec,[0]);assert.equal(urgent.miss,2);
  console.log('PASS twelve themes: deliberate wait, reuse, immediate dispatch, reset, disjoint and legal teams');
}
const scenarios=Object.keys(require('../chrome/data/ug.json').biomes).length===12?
  fixture.slice(fixture.indexOf('function run'),fixture.indexOf('const hold='))+'\n('+twelveThemes.toString()+')()':
  fixture.slice(fixture.indexOf('function run'));
eval(setup+'\n'+scenarios);
