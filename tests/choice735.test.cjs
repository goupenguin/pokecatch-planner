'use strict';
// One UID, same species, same gems. Selecting Normal only clears the pending choice.
const assert=require('node:assert/strict'),path=require('node:path');
const root=path.resolve(process.env.PCP_ROOT735||'chrome');
global.self=global.window=global;
for(const f of ['combat-core569','turn-order','core','calc','tower-engine','tower','cf','view140','graduation403','grad-view403','vx570-ui','save-worker'])require(path.join(root,f+'.js'));
const data=Object.fromEntries('species live xp ug whole403'.split(' ').map(k=>[k,require(path.join(root,'data',k+'.json'))]));
PCC.setData(data);
const raw={trainer:{id:'test',since:8},adv:{chapter:100,unlocked:101,badges:['Maître Kalos']},stats:{battles:1},team:[],
  mons:[{uid:'alpha',id:493,level:100,rank:0,shiny:true,wbt:['normal','fire','fairy']},{uid:'next',id:287,level:100,rank:4}],
  under:{gems:{'normal:4':15,'normal:1':5},slots:[]}};
const plain=structuredClone(raw);
delete plain.mons[0].wbt;
const week='2026-12-28',day='2026-12-31';
function fixture(save){
  return {...PCP.slim(save,{client640:true}),items:{'exp-candy-big':99999},lastTick:Date.parse(day+'T05:00Z'),
    story:{unlocked:100,badges:['Maître Kalos']},travelTo:['kanto','johto','hoenn','sinnoh','unova','kalos']};
}
const locked=fixture(raw),normal=fixture(plain),m=locked.mons[0],n=normal.mons[0];
assert(m.pickType735&&!n.pickType735);
assert(!PCP.sameMonNoXp583(m,n));
const tests=[];
function check(label,fn){tests.push([label,fn])}
check('queue preserves stock',()=>{
  const item=x=>({m:x,i:x.i,s:x.s,plus:'spa',fill:0,rainbow:0,goal642:'t-'+x.u,total:4,candy:['water'],bloc:[71]});
  for(const s of [locked,normal,locked]){
    const ui=PCP_UI570,x=item(s.mons[0]),blocked=s===locked;
    const summary={todo:[x]},proof={plans:[{kind:'candy',targets:[x],note:'gain'}],stamp:'fixture'};
    const q=ui.trainingQueue641(summary,s,0,ui.queuePrefs641(s),proof);
    assert.equal(q.rows[0].readyNow,!blocked);
    if(blocked){
      assert.match(q.rows[0].tag,/先选属性/);
      assert.deepEqual(q.gems,s.under.gems);
      assert.deepEqual(q.left,s.items);
      assert.deepEqual(q.used,{});
    }else assert.deepEqual(q.rows[0].paid,{'normal:4':15});
  }
});
check('tower rank candidates',()=>{
  const order=s=>PCT.trainingOrder(s,{team:[],entered:[]}).map(x=>x.u);
  assert.deepEqual(order(locked),['next']);
  assert(order(normal).includes('alpha'));
});
check('tower training samples',()=>{
  const key=s=>PCInvestView.towerKey577(s,{snap:s,kind:'tower',day,arg:week,target635:42});
  assert.notEqual(key(locked),key(normal));
  assert.equal(key(normal),key({...normal,readAt:123,mons:[{...n,x:20},normal.mons[1]]}));
  assert.equal(PCT.signature(locked),PCT.signature(normal),'same active combat stats');
});
check('training rows keep the original member eligible for battle',()=>{
  const g=PCGraduate;
  for(const s of [locked,normal]){
    const owned=g.owned(s,()=>true);
    assert.equal(owned.available.length,2);
    const ref={i:493,s:1,plus:'atk',minus:'spa'},x=g.describe(ref,owned,data.whole403,s);
    const row=g.brief(x);
    assert.equal(row.can,s===normal);
    assert.equal(row.now.pickType735,s===locked?true:undefined);
    if(s===locked){
      assert.match(PCGraduateView.stock406({input:{gems:15},gemUsers:[row.now]},s,PCC,()=>'')[0],/先选属性/);
      assert.match(PCGraduateView.deficit564(row),/先选属性/);
    }
  }
});
check('confirmed copy wins while both remain legal battle candidates',()=>{
  const other={...n,u:'chosen',l:5};
  for(const mons of [[m,other],[other,m]]){
    const group=PCGraduate.owned({mons},()=>true);
    assert.equal(group.byKey.get('493:1').m,other);
    assert.equal(group.available.length,2);
  }
});
for(const kind of ['candy','bloc'])check(kind+' training cache',()=>{
  const key=snap=>PCGraduateView.signature({kind,snap,day,arg:kind==='bloc'?405:'water',left:2,used:0});
  assert.notEqual(key(locked),key(normal));
  assert.equal(key(normal),key({...normal,readAt:123,mons:[{...n,x:20},normal.mons[1]]}));
});
check('single save processor across selection and client changes',async()=>{
  let out,id=0;
  const run=self.__pcpCreateSaveProcessor({PCP,PCC,postMessage:m=>out=m});
  const read=async(save,client640=true)=>{
    await run({data:{type:'save',id:++id,client640,active:false,blocks639:true,raw:JSON.stringify(save)}});
    assert.equal(out.type,'result',out.message);
    return out;
  };
  const a=await read(raw),b=await read(plain),old=await read(raw,false),back=await read(raw);
  assert.equal(a.snapshot.mons[0].pickType735,true);
  assert.equal(b.snapshot.mons[0].pickType735,undefined);
  assert.equal(old.snapshot.mons[0].pickType735,undefined);
  assert.equal(back.snapshot.mons[0].pickType735,true);
  assert(a.calcSignature&&b.calcSignature);
  assert.notEqual(a.calcSignature,b.calcSignature);
  assert.equal(a.calcSignature,back.calcSignature);
});
check('support eligibility changes with the loaded client, even for identical save bytes',async()=>{
  const rawPen=JSON.stringify({...raw,pension:{supIn:1,pts:44000,mons:[{sup:1,mon:{
    id:71151,uid:'test-aide',level:100,rank:5}}]}});
  let out,id=0;
  const run=self.__pcpCreateSaveProcessor({PCP,PCC,postMessage:m=>out=m});
  for(const noMegaSupport of [false,true,true,false]){
    await run({data:{type:'save',id:++id,raw:rawPen,client640:true,noMegaSupport,active:false}});
    assert.equal(out.type,'result',out.message);
    assert.equal(out.snapshot.pen734.aid.length,noMegaSupport?0:1);
    assert.equal(out.snapshot.pen734.born,noMegaSupport?5:60);
    assert.equal(out.snapshot.mons.find(m=>m.u==='test-aide').w,'pension');
  }
});
let finished=false;
process.once('beforeExit',()=>{if(!finished&&!process.exitCode)process.exitCode=1});
(async()=>{
  for(const [label,fn] of tests)try{await fn();console.log('PASS',label)}
  catch(err){process.exitCode=1;console.error('FAIL',label,err.message.slice(0,195),err.stack.split('\n').find(x=>x.includes('choice735')))}
  finished=true;
})().catch(e=>{console.error(e);process.exitCode=1});
