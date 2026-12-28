'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict');
global.self=global.window=global;
for(const f of ['combat-core569','core','calc','compute'])require('../chrome/'+f+'.js');
const D=Object.fromEntries('species boss ug rewards xp live taste evo bloc moves guides mega'.split(' ').map(k=>[k,require('../chrome/data/'+k+'.json')]));
const C=PCC;PCJ.setData(D);
const ids=[376,530,385,483,6,3,9,149,248,70061,130,68,212,230,373,386];
const mons=[false,true].flatMap(side=>ids.map((i,j)=>({i,u:(side?'d':'h')+j,x:0,w:side&&j===0?'candy':'box',l:side?87:100,r:side?3:5,s:0,link89:side})));
let SNAP={seed:{id:671,since:1},mons,story:{unlocked:101},travelTo:['kanto','johto','kalos'],league89:{link:'kalos'},under:{slots:[]},candy:{run:{mons:['d0']}}};
const MEGA_RAID_L=PCP.megaIds417,TYPEZ={},GT=[],nm=String,esc=String;
const busyMap=()=>PCJ.busyOf(SNAP);
const app=fs.readFileSync('chrome/app.js','utf8');
const api=eval('(()=>{'+app.slice(app.indexOf('const pcW='),app.indexOf('const wOrD='))+
  app.slice(app.indexOf('function price108('),app.indexOf('function trialState108('))+';return {candidates103,trialKey108,results108}})()');
function report(s){
  SNAP=s;
  const sh=C.shinyCtx(SNAP); C.setTiers(SNAP);
  const prev=C.tierKey(),start=JSON.stringify(s);
  let ret;
  const gen=api.candidates103(s,sh,busyMap());
  do{ret=gen.next();assert.equal(C.tierKey(),prev,'preview leaked a different battle mode')}while(!ret.done);
  assert.equal(JSON.stringify(s),start);
  return ret.value;
}
const base=SNAP;
const check=(r,prefix)=>{
  assert.equal(r.choices.length,4);
  for(const x of r.choices)assert(x.ready&&x.m.u.startsWith(prefix),'candidate from wrong side '+x.m?.u);
  assert.equal(r.rows.length,5);
  for(const row of r.rows){
    assert.equal(row.results.length,8);
    for(const z of row.results){
      assert.equal(z.support.length,4);
      assert(z.support.every(m=>m.u.startsWith(prefix)),'wrong support');
      assert(z.now&&z.after);
    }
  }
};
check(report(base),'d');
const next={...base,league89:{link:'johto'}};
assert.notEqual(api.trialKey108(base),api.trialKey108(next));
assert.equal(api.trialKey108(base),api.trialKey108({...base,linkSide:'to'}));
check(report(next),'h');
const partial={...base,mons:mons.filter(m=>m.u!=='d1').map(m=>m.u==='d2'?{...m,w:'pension'}:m),under:{slots:[{mons:['d9']}]}};
const r=report(partial);
assert(!r.choices[1].m&&!r.choices[1].ready&&r.choices[1].otherSide);
assert.equal(r.choices[2].m.u,'d2');
assert(!r.choices[2].ready);
for(const row of r.rows)for(const z of row.results){
  assert(z.support.every(m=>m.u.startsWith('d')&&m.u!=='d9'&&m.u!=='d2'));
  if(row.pair.some(x=>!x.ready))assert.equal(z.now,null);
}
assert.match(api.results108(r,partial),/另一地区/);
console.log('PASS PLAN671 Diancie, 8 bosses, 5 legal pairs, both regions, original, missing and waiting members, cached reprice');
