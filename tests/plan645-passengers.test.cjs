'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict'),vm=require('node:vm');
global.self=global.window=global;
for(const f of ['core','calc','giant','endgame-view565','vx570-ui'])require('../chrome/'+f+'.js');
const D=Object.fromEntries('live endgame565 ug species xp taste whole403 dex story evo bloc moves boss'.split(' ').map(k=>[k,require('../chrome/data/'+k+'.json')]));
PCC.setData(D);
const C=PCC,ui=PCP_UI570,P=PCP,lines=C.YELLOW,legal=t=>C.teamLegal(t,C.BOSSRULE.plain);
const sample=(count=16)=>({seed:{id:'sample645',since:1},mons:Array.from({length:count},(_,i)=>({u:'sample-'+i,i:1+i%707,l:i===1||i===2?100:40,r:3,w:'box',s:0,reg:'kanto',fav:i===6})),
  team:Array.from({length:6},(_,i)=>'sample-'+i),under:{slots:[]},dexCaught:[],dexShiny:[],story:{chapter:90,unlocked:100},candy:{}});
function order(s,ids=[12,10]){
  return ui.passengerPlan645(s,{day:P.ugDate(),follow:true,rows:ids.map(i=>({x:{m:s.mons[i]}}))});
}
function run(s,o=order(s),rules=legal){
  const before=JSON.stringify(s);
  const res=C.pilotPassengers162(s,lines,rules,true,o);
  assert.equal(JSON.stringify(s),before,'no save or roster writes');
  if(res?.team){
    assert.equal(res.team[0].u,s.team[0]);
    assert.equal(new Set(res.team.map(m=>m.u)).size,6);
    assert(legal(res.team));
  }
  return res;
}
const s=sample(),o=order(s);
assert(o&&!JSON.stringify(o).includes('sample'));
assert.equal(run(s,null).team[1].u,s.mons[6].u,'default keeps favourite');
const pick=run(s);
assert.deepEqual(pick.team.slice(1,3).map(m=>m.u),[s.mons[12].u,s.mons[10].u]);
assert(pick.changes.every(m=>m.queued));
assert(C.validPassengerSwap645(s,s.team,pick.team,lines,o));
for(const change of [{day:'1900-01-01'},{owner:'another'},{targets:[...o.targets,o.targets[0]]},{targets:[o.targets[0],o.targets[0]]},{targets:[{...o.targets[0],i:-1}]}]){
  const q={...o,...change};assert.equal(C.passengerOrder645(s,q),null);
  assert.deepEqual(run(s,q),run(s,null));assert(!C.validPassengerSwap645(s,s.team,pick.team,lines,q));
}
for(const patch of [{protected:true},{noEgg:true},{l:100},{w:'under'},{w:'pension'},{w:'candy'}]){
  const a=sample(),q=order(a);Object.assign(a.mons[12],patch);
  const r=run(a,q);
  assert(!r.team.includes(a.mons[12]));assert.equal(r.team[1].u,a.mons[10].u);
}
for(const key of ['under','candy']){
  const a=sample(),q=order(a);a[key]=key==='under'?{slots:[{mons:[a.mons[12].u]}]}:{run:{mons:[a.mons[12].u]}};
  assert(!run(a,q).team.includes(a.mons[12]));
  assert(!C.validPassengerSwap645(a,a.team,pick.team,lines,q));
}
const avoid=ui.queueId641({m:s.mons[6]}),skipOne={...order(s,[12]),skip:[avoid]};
const noBackfill=run(s,skipOne);
assert(!noBackfill.team.includes(s.mons[6]),'a starred skip must not return through normal sorting');
const onlySkip=ui.passengerPlan645(s,{follow:true,day:P.ugDate(),rows:[],skip:[avoid]});
assert(onlySkip&&onlySkip.targets.length===0);
assert(!run(s,onlySkip).team.includes(s.mons[6]),'still skipped with no active queue targets');
assert(C.validPassengerSwap645(s,s.team,run(s,onlySkip).team,lines,onlySkip));
assert(!C.validPassengerSwap645(s,s.team,run(s,null).team,lines,onlySkip));
assert.deepEqual(run(s,{...onlySkip,day:'1900-01-01'}),run(s,null));
assert.equal(ui.passengerPlan645(s,{follow:false,day:P.ugDate(),rows:[],skip:[avoid]}),null);
assert.equal(C.passengerOrder645(s,{...o,skip:[o.targets[0].id]}),null);
assert.equal(C.passengerOrder645(s,{...o,skip:['bad/']}),null);
const protectedSeat=sample();protectedSeat.mons[1].protected=true;
assert.equal(run(protectedSeat).team[1],protectedSeat.mons[1]);
assert(!C.validPassengerSwap645(protectedSeat,s.team,pick.team,lines,o));
assert(!C.validPassengerSwap645({...s,team:s.team.slice().reverse()},s.team,pick.team,lines,o));
const beforeDue=sample();beforeDue.mons[1].l=beforeDue.mons[2].l=47;
assert.equal(run(beforeDue),null);
const a=sample();
a.mons[12].i=a.mons[0].i;
assert.equal(run(a).team[1],a.mons[10]);
a.mons[12].s=1;
assert.equal(run(a).team[1],a.mons[12]);
assert.equal(run(a,order(a,[0,4])).team[1],a.mons[6]);
const mixed=sample();mixed.mons[3].l=100;
assert.deepEqual(run(mixed).team.slice(1,4).map(m=>m.u),[mixed.mons[12].u,mixed.mons[10].u,mixed.mons[6].u]);
const game=fs.readFileSync('chrome/game.js','utf8'),app=fs.readFileSync('chrome/app.js','utf8');
const source=game.slice(game.indexOf('function pilotCommand7(m){'),game.indexOf('function roamOwner222('));
const writes=[],replies=[];
const active={owner:P.ugOwner(s),rotate:true,on:true,start:10,checkTeam:30,used:3};
const ctx={saveSnapshot:s,pilot7:active,PCC,PCP,pilotSave7:()=>writes.push(1),pilotSend7:x=>replies.push(x)};
vm.runInNewContext(source,ctx);
const msg={action:'queue645',start:10,owner:active.owner,order645:o};
for(const e of [{...msg,owner:'wrong'},{...msg,start:9}])ctx.pilotCommand7(e);
assert.equal(writes.length,0);
ctx.pilotCommand7(msg);assert.deepEqual(active.order645,o);
assert.equal(active.checkTeam,30);assert.equal(active.used,3);assert.deepEqual(replies,['queue645']);
ctx.pilotCommand7({...msg,order645:null});assert.equal(active.order645,null);
ctx.pilot7=null;ctx.pilotCommand7(msg);assert.equal(ctx.pilot7,null);
const posted=[];
const panel={SNAP:s,host7:active,hostKey7:active.owner,window:{parent:{postMessage:m=>posted.push(m)},PCP_TK:'test'},owner7:()=>active.owner};
vm.runInNewContext(app.slice(app.indexOf('let lastOrder645='),app.indexOf('function talk7(action)')),panel);
panel.updateOrder645(o);panel.updateOrder645(o);panel.updateOrder645(null);
assert.deepEqual(posted.map(m=>m.order645),[o,null],'fast off before the first acknowledgement');
console.log('PASS queue preference, pause/rapid clear, exact individual, slot 1, locks, busy, legal forms, day, account, active-session receipt');
if(process.argv.includes('--bench')){
  const big=sample(1500),q=order(big);
  const median=fn=>{
    const times=[];
    for(let j=0;j<11;j++){const t=performance.now();for(let i=0;i<35;i++)fn();times.push((performance.now()-t)/35)}
    return times.sort((a,b)=>a-b)[5].toFixed(3);
  };
  console.log('1500 owned, 2 seats, ms normal / queue',...[null,q].map(p=>median(()=>C.pilotPassengers162(big,lines,legal,true,p))));
}
