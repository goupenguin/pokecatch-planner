'use strict';
// Synthetic offline saves. Use the public client's own egg, XP and slot rules as the oracle.
const assert=require('node:assert/strict'),path=require('node:path');
const {loadOfficialBundle}=require('../scripts/audit-official569.cjs');
const file=path.join(process.env.PCP_DIST633||'dist','public-0640-app.js');
const build=require('./client673.cjs').client(file);
assert.equal(build.id,'0640');
const A=loadOfficialBundle(file).win,G=A.Game;
A.UI={fmt:String};G.load();
global.self=global;
require('../chrome/core.js');
require('../chrome/pichu.js');
const S=G.S,D=Object.fromEntries(['species','xp','evo','nursery'].map(k=>[k,require('../chrome/data/'+k+'.json')]));
const key=require('../chrome/data/wild.json').key;
Object.assign(S,{adv:{gifts:{},badges:[],unlocked:80},mega:{g:{},s:{}},mons:[],team:[],travel:{to:['johto']},trainer:{since:1701000000000,id:'fixture734'}});
const mon=(id,shiny=false,rank=0,uid='m'+id)=>({id,uid,level:80,xp:0,reg:'kanto',shiny,rank});
const row=(m,sup=false)=>({mon:m,candy:0,...(sup?{sup:1}:{})});
const set=(guests=[],aides=[],pts=44000)=>S.pension={pts,mons:[...guests.map(m=>row(m)),...aides.map(m=>row(m,true))],supIn:1,eggs:[],laid:0,tick:G.time(),egg:0};
const client641=build.version==='0.6.41',noMegaSupport=client641||build.version==='0.6.401';
const snap=()=>PCP.slim(S,{noMegaSupport,client641});
let slots=0,checks=0,twins=0,forms=0;
for(const pts of [0,59,60,799,800,2499,2500,5999,6000,12999,13000,24999,25000,43999,44000]){
  set([],[],pts);
  const s=snap(),p=s.pen734;
  assert.ok(p,'0.6.40 pension state missing');
  assert.deepEqual([p.lv,p.next,p.pts,p.open,s.penSlots107,s.incubators],[G.penLevel().lv,G.penLevel().next,pts,G.penOpen('support'),G.penOpen('slots'),G.penOpen('eggs')]);
  slots++;
}
for(const open of [{slots:3,eggs:3},{slots:4,eggs:4},{support:2},{}]){
  S.pension={mons:[],eggs:[],open,supIn:1};S.stats.hatched=3;
  const p=snap().pen734,w=G.penLevel();
  assert.deepEqual([p.pts,p.lv,p.next],[w.pts,w.lv,w.next]);slots++;
}
set([mon(132),mon(25)],[]);
assert.equal(PCP.pichu.pensionParents207(snap()).ditto,0);
assert.equal(G.pensionHasDitto(),false);
for(const id of Object.keys(D.species.sp).map(Number)){
  set([mon(id,true,0,'guest')],[mon(132,true)]);
  const p=PCP.pichu.pensionParents207(snap());
  assert.equal(p.ids.join(),G.pensionLayers().map(r=>r.mon.id).join(),'id '+id);forms++;
}
for(const shiny of [true,false])for(const rank of [0,1,2,3,4,5])for(const other of [null,113,242,241,494]){
  if(!shiny&&other===494)continue;
  const pen=set([mon(25,true),mon(26),mon(132,false,0,'guest')],[mon(132,shiny,rank),...(other?[mon(other,false,rank)]:[])]);
  for(let k=0;k<48;k++){
    pen.egg=14400000;pen.tick=G.time()-10;pen.laid=k;pen.bx=k%5;pen.eggs=[];
    const s=snap(),p=s.pen734;
    assert.equal(p.mult,shiny?G.support('eggs'):1);
    assert.equal(p.twin,other===113||other===242?G.twinRate(rank):0);
    const predicted=PCP.pichu.futureEggs207(s,PCP.pichu.getSequence166(s,key),2);
    G.pensionTick();
    const egg=pen.eggs[0];assert.ok(egg,'native deposit');
    assert.equal((egg.hatchAt-egg.laidAt)/60000,p.hatch);
    assert.equal(egg.hl||5,p.born);
    const b=snap().eggs[0];assert.equal(b.sd||1,egg.sd||1);
    const samples=egg.two?[egg,{...egg,bx:false,...egg.two}]:[egg];
    if(egg.two){twins++;assert.equal(b.two.k,egg.two.k)}
    for(const [i,e] of samples.entries()){
      assert.equal(predicted[i].result,G.fixedRoll('egg',e.k)<G.eggRate(e),'roll '+k+' '+other+' '+rank);
      assert.equal(!!predicted[i].boost,!!e.bx);checks++;
    }
  }
}
assert.ok(twins>0);
for(const id of [531,36,226,682,307,322,200])for(const other of [null,151,494])for(const rank of [0,3,5]){
  const pen=set([mon(25,true),mon(1)],[mon(id,false,rank),...(other?[mon(other)]:[])]);
  const s=snap(),rows=PCP.pensionEstimates(s,D);
  assert.equal(rows.length,2);
  for(const [i,r] of rows.entries())assert.equal(r.family.units,(i?1:5)*(1+G.supportXp(pen.mons[i].mon)));
}
if(noMegaSupport){
  const candidates=Object.keys(G.DEX).map(Number).filter(id=>G.DEX[id].mega&&
    Object.values(A.CONFIG.PENSION.SUPPORTS).some(x=>x.mons.includes(A.FORMS.baseOf(id))));
  assert.deepEqual(candidates,[71151,73021,75311,77191]);
  for(const id of candidates){
    assert.equal(G.supportKey(id),null);
    const m=mon(id,false,3);
    S.under={gems:{}};S.mons=[];
    const p=set([mon(25)],[m,mon(132,true,2)]);
    const before=JSON.stringify(S),view=snap();
    assert.equal(JSON.stringify(S),before);
    assert.equal(view.pen734.returning,1);
    assert.deepEqual(view.pen734.aid.map(a=>a.id),[132]);
    assert.equal(view.pen734.xp.length,0);
    assert.equal(view.pen734.born,5);
    assert.equal(view.mons.find(x=>x.u===m.uid).w,'pension');
    G.pensionTick();
    assert.equal(S.mons.find(x=>x.uid===m.uid).rank,3);
    assert.equal(p.megaBack,1);
    const gems=JSON.stringify(S.under.gems);
    const after=snap();
    assert.equal(after.pen734.returning,undefined);
    assert.equal(after.mons.find(x=>x.u===m.uid).w,'box');
    assert.equal(after.pen734.mult,view.pen734.mult);
    assert.equal(after.pen734.mult,G.support('eggs'));
    assert.equal(Object.values(S.under.gems).reduce((a,b)=>a+b,0),id===77191?0:6);
    G.pensionTick();
    assert.equal(JSON.stringify(S.under.gems),gems);
  }
  console.log('PASS four Mega returns, rank, game refunds, no double count or early box use');
}
console.log('PEN734',build.version,JSON.stringify({slots,forms,checks,twins}));
