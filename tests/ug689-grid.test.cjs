'use strict';
// A forced full grid is the reference for lazy interpolation and subsequent
// exact battle lookups. Reusing a workspace is legal only inside one plan.
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
global.window=global.self=global;
for(const name of ['core','combat-core569','engine-data570'])require('../chrome/'+name+'.js');
const D=Object.fromEntries('ug bloc moves species rewards live taste xp evo'.split(' ').map(k=>[k,require('../chrome/data/'+k+'.json')]));
const src=fs.readFileSync(path.join(__dirname,'../chrome/calc.js'),'utf8');
const sig='function grid(b,id,mask=-1){';
assert(src.includes(sig));
const build=code=>{
  vm.runInThisContext(code,{filename:'calc.js'});
  PCC.setData(D);return PCC;
};
const lazy=build(src),full=build(src.replace(sig,sig+'mask=-1;'));
const sh={ugLimit:721,bonus:m=>m.s ? .08 : 0};
const mons=Array.from({length:150},(_,i)=>({i:1+i%75*9,u:'x'+i,w:'box',s:+(i>=75),l:1+(17*i)%100,r:i%6,b:[]}));
const score=(c,b,list,group,top,ws)=>{
  const all=group?{}:null;
  const team=c.ugPool(b,list,sh,top,all,ws);
  return {team:team.map(x=>x.u),all};
};
let cases=0;
for(const d of [{},{ug:{...D.ug,Q:D.ug.Q.map(q=>q*1.05)}},{ug:D.ug,moves:structuredClone(D.moves)},{moves:D.moves}]){
  for(const c of [lazy,full])c.setData(d);
  const ws=new WeakMap();
  for(const [group,top,list] of [[false,54,mons],[true,18,mons],[false,3,mons.slice(2,36)],[true,9,mons.map(m=>({...m,l:100,r:5}))]]){
    for(const b of Object.keys(D.ug.biomes)){
      assert.deepEqual(score(lazy,b,list,group,top,ws),score(full,b,list,group,top),b+' '+top);
      cases++;
    }
  }
  for(const b of ['galleries','ancient','frozen','ossuary']){
    const depth=c=>c.ugDepthFast(b,mons.slice(3,6),sh,75,32,17);
    assert.equal(depth(lazy),depth(full));
  }
}
// A worker may stay alive when switching between the two public clients.
// Compare the modern costs to a cold load with no legacy grids, including
// unchanged allies that encounter a changed opponent.
if(lazy.is640){
  const fresh=build(src),ug=structuredClone(D.ug);
  for(const row of Object.values(ug.biomes))row.cand={};
  fresh.setData({ug});fresh.setTiers({client640:true});
  const sample=[184,289,308,660,147,384,27,493,132,130].map((i,j)=>({...mons[j],i,l:100,r:5}));
  const costs=c=>Object.keys(ug.biomes).map(b=>[score(c,b,sample,true,8),c.ugDepthFast(b,sample.slice(0,3),sh,75,32,7)]);
  const old=costs(lazy),modern=costs(fresh);
  assert.notDeepEqual(old,modern);
  for(const active of [true,false,true,false]){
    lazy.setTiers({client640:active});
    assert.deepEqual(costs(lazy),active?modern:old);
  }
  console.log('PASS UG689 old → 0.6.40 → old, cold costs and shortlisted teams');
}
console.log('PASS UG689',cases,'full-grid rankings, scores, interpolation, modified rules and rebuilt data');
