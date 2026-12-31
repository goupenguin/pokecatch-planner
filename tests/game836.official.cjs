'use strict';
// Isolated VM, real public functions, disposable rosters only.
const path=require('node:path'),assert=require('node:assert/strict');
const file=path.join(process.env.PCP_DIST633||'dist','public-0640-app.js');
const info=require('./client673.cjs').client(file);
assert.equal(info.version,'0.6.41');
const A=require('../scripts/audit-official569.cjs').loadOfficialBundle(file).win,G=A.Game;
A.UI={fmt:String};G.load();
let now=Date.parse('2027-01-01T03:00:00Z');
A.Clock={now:()=>now,sure:true};Date.now=()=>now;
global.self=global;for(const f of ['core','pichu','outcomes'])require('../chrome/'+f);
const key=require('../chrome/data/wild.json').key,pred=PCP.pichu,S=G.S,meta={client640:true,client641:true};
Object.assign(S,{adv:{gifts:{},badges:['Forêt'],unlocked:102},team:[],travel:{to:['johto','kalos']},mega:{g:{},s:{}},
  trainer:{since:1701000000000,id:'fixture836'},under:{slots:[]},items:{},mons:[]});
const snap=()=>PCP.slim(S,meta),mon=(id,shiny=false,rank=0,uid='i'+id)=>({id,uid,level:84,xp:0,reg:'kanto',rank,shiny});
const row=(mon,ext={})=>({mon,candy:0,sup:1,at:now,...ext});
const set=(...aides)=>S.pension={pts:44000,supIn:1,mons:[{mon:mon(25,true),candy:0},...aides],eggs:[],tick:now,egg:0,laid:0};
const lay=(shiny=false)=>row(mon(132,shiny,5,'lay'),{lay:1,at:undefined});
let holds=0,twin=0,checked=0,auto=0;
assert.equal(PCP.auditClient558('app.'+info.hash.slice(0,10)+'.js',info.build).version,info.version);
assert.equal(PCP.auditClient558('app.95b6422fe0.js',info.build).known,false);
for(const key of Object.keys(A.CONFIG.PENSION.SUPPORTS)){
 for(const id of A.CONFIG.PENSION.SUPPORTS[key].mons){
  if(!G.DEX[id]||!G.supportKey(id))continue;
  const m=mon(id,true,4);
  for(const elapsed of [-1200,0,1,14400000-1,14400000,21599999]){
    const r=row(m,{at:now-elapsed,hold:21600000});set(r);
    assert.equal(Math.max(0,PCP.penUntil836(r,true,now)-now),G.supportLeft(m.uid),id+' lease');
    assert.equal(Math.max(0,snap().pen734.aid[0].until-now),G.supportLeft(m.uid),id+' card');
    holds++;
  }
 }
}
assert.equal(G.supportKey(385),null);
assert.equal(PCP.wildSupport753(snap(),385),'');
assert.ok(PCP.wildSupport753(PCP.slim(S,{client640:true,noMegaSupport:true}),385));
for(const shiny of [false,true]){
 const p=set(lay(shiny),row(mon(113)),row(mon(492,false,5)));
 let s=snap();
 assert.equal(s.pen734.aid.length,2);
 assert.equal(s.pen734.mult,1);
 assert.equal(s.pen734.open,G.penOpen('support'));
 assert.equal(pred.pensionParents207(s).ditto,1);
 assert.equal(pred.pensionParents207(s).pairShiny,false);
 assert.deepEqual(pred.pensionParents207(s).ids,[25]);
 assert.equal(PCP.pickPensionDitto678(s).status,'present');
 assert.equal(p.mons.filter(x=>x.lay).length,1);
}
{
 const p=set(row(mon(492,false,5)),row(mon(113,false,5)));
 S.mons=[mon(132,true,5,'special'),mon(132)];
 const before=snap(),r=PCP.pickPensionDitto678(before);
 assert.equal(r.status,'ready');assert.equal(r.mon.u,'i132');
 assert.ok(G.toPension(r.mon.u,Infinity,true).mon);
 assert.equal(G.penLay().mon.uid,r.mon.u);
 assert.equal(G.penSupports().length,2);assert.equal(p.mons.length,4);
 assert.equal(PCP.pickPensionDitto678(snap()).status,'present');
 S.mons=[];
}
for(const id of [113,440,242,241,115,517,531,36,200,226,307,322,682,132]){
 for(let rank=0;rank<=5;rank++){
  const h=mon(id,true,rank);
  const p=set(lay(),row(h),row(mon(494)));
  const x=snap().pen734;
  assert.equal(x.hatch,G.support('hatch')||270);
  assert.equal(x.born,G.support('level')||5);
  assert.equal(x.mult,G.support('eggs')||1);
  assert.equal(x.aid[0].rank,G.supportRank(h));
  assert.equal(x.twin,G.support('hatch')?G.twinRate(G.supportRank(h)):0);
 }
}
// From 0.6.41 the independent Ditto can make twins and Shaymin coexist.
// A feed exactly at birth is too late. A lone berry can miss only the twin.
for(const active of [0,1,3])for(const stock of [0,1,3,8])for(const remaining of [0,1,2,5,6,10,14]){
 for(const serial of [0,1,8,15,18,31,39,47,58,63,85]){
  const p=set(lay(),row(mon(113,false,5)),row(mon(492,false,5),{feed:4*60000}));
  Object.assign(p,{tick:now-800*60000,egg:(240-remaining)*60000,laid:serial,bx:active});
  S.items={'belue-berry':stock};
  const raw=JSON.stringify(S),s=snap(),seq=pred.getSequence166(s,key);
  const predicted=pred.futureEggs207(s,seq,12);
  assert.equal(JSON.stringify(S),raw);
  G.pensionTick();
  const result=p.eggs.flatMap(e=>e.two?[e,{...e,bx:false,...e.two,two:undefined}]:[e]);
  for(const [i,e] of result.entries()){
    const tag=[active,stock,remaining,serial,i].join('/');
    assert.equal(predicted[i].boost,!!e.bx,'fruit '+tag);
    assert.equal(predicted[i].result,G.fixedRoll('egg',e.k)<G.eggRate(e),'colour '+tag);
    assert.equal(!!predicted[i].twin,!!result[i-1]?.two,'slot '+tag);
    if(predicted[i].twin)twin++;
    if(predicted[i].autoFruit)auto++;
    checked++;
  }
 }
}
assert(twin>0&&auto>0);
{
 set();S.mons=[mon(385,false,3,'box')];
 S.under.slots=[{mons:[mon(385,true,3,'own'),{...mon(385,true,5,'borrowed'),lent:1}]}];
 const check=()=>{
   const raw=JSON.stringify(S),s=snap(),w=PCP.wish836(s,now);
   assert.equal(JSON.stringify(S),raw);
   const m=G.wishMon();
   assert.deepEqual(w,m?{rank:G.wishRank(m),shiny:!!m.shiny,ready:G.wishLeft()===0}:null);
 };
 S.wish={at:now-1000};check();
 S.wish={at:now-86400000};check();
 S.pension.prep={wishAt:now-500};check();
 for(const day of ['2027-01-01T23:00:00Z','2027-07-01T22:00:00Z']){
   now=Date.parse(day)-1;S.wish={at:now};check();now++;check();
 }
 S.mons=[];S.under.slots=[];check();
 const p=set(row(mon(385)),row(mon(132)));delete S.wish;
 const before=snap();assert.equal(before.pen734.returning,1);assert.ok(before.pen734.lay);
 assert.equal(before.pen734.aid.length,0);
 G.pensionTick();assert.equal(G.penSupports().length,0);
 assert.equal(snap().pen734.returning,undefined);assert.ok(G.penLay());
 assert.ok(S.mons.some(m=>m.id===385));check();
}
console.log('PASS GAME836',JSON.stringify({holds,twin,auto,checked}));
