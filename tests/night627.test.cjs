'use strict';
// Compare exact cave odds before individual expeditions get any team scores.
const fs=require('node:fs'),assert=require('node:assert/strict');
global.self=global;
for(const file of ['combat-core569','core','calc','compute']){
  const path=require.resolve('../chrome/'+file+'.js');
  if(file!=='calc')require(path);
  else require('node:vm').runInThisContext(fs.readFileSync(path,'utf8')
    .replace('function synthGrid562(b,id,mask,out){','C.buildGrid628=(b,id)=>{const g=synthGrid562(b,id,-1);return Float32Array.from(g.bands.flatMap(band=>Array.from(g.index,i=>band[i])))};$&')
    .replace('const ugDeepSteps=wallSteps(UG_WALL_DEEP.MS);','$& C.steps628=(start,floor,alive)=>(floor>=UG_WALL_DEEP.FROM?ugDeepSteps:ugWallSteps[start])[alive];'));
}
const ug=require('../chrome/data/ug.json');
PCJ.setData({ug,bloc:require('../chrome/data/bloc.json'),moves:require('../chrome/data/moves.json')});
const themes=PCC.UG_THEMES;
assert.deepEqual(Object.keys(ug.biomes),themes);
assert.equal(new Set(themes).size,12);
const count=new Map();
const ids=new Set(themes.slice(0,6).flatMap(key=>Object.keys(ug.biomes[key].cand)));
assert.equal(ids.size,324);
for(const [key,row] of Object.entries(ug.biomes)){
  assert(PCP_NAMES.biome[key]&&PCC.ugGuards(key).length);
  const types=new Set(row.types);
  if(key==='ancient')types.add('Fairy'); // historic grid, corrected by ugWild
  assert.equal(types.size,3);
  for(const t of types)count.set(t,(count.get(t)||0)+1);
  if(themes.indexOf(key)<6)continue;
  // Main synthesizes unquantized grids. Exercise those and the historic compact representation.
  const cand=Object.keys(row.cand).length?row.cand:Object.fromEntries(Array.from(ids,id=>{
    const table=PCC.buildGrid628(key,+id);
    assert(table instanceof Float32Array&&table.every(Number.isFinite));
    return [id,Buffer.from(Array.from(table,x=>Math.max(0,Math.min(255,Math.round(x*20+190))))).toString('base64')];
  }));
  assert.equal(Object.keys(cand).length,324);
  for(const grid of Object.values(cand))assert.equal(Buffer.from(grid,'base64').length,ug.Q.length*(row.guards.length+row.wild.length));
  for(const hi of [151,251,386,493,649,721]){
    const wild=PCC.ugWild(key,hi);
    assert(wild.length&&wild.every(id=>id>=1&&id<=hi));
    assert.equal(wild.length,new Set(wild).size);
  }
}
assert.equal(count.size,18);
for(const n of count.values())assert.equal(n,2);
for(const [start,ms] of [[1,30000],[25,28000],[50,25000],[75,22000],[100,18000],[150,10000]])
  for(const [alive,scale] of [1.8,1.8,1.2,1].entries()){
    assert.equal(PCC.steps628(start,249,alive),0.83+ms*scale/2800);
    assert.equal(PCC.steps628(start,250,alive),0.83+5000*scale/2800);
  }
const src=fs.readFileSync(require.resolve('../chrome/compute.js'),'utf8');
const fn=src.slice(src.indexOf('const dispatchThemes='),src.indexOf('function depthStats308('));
const compile=text=>Function('C',text+';return dispatchSlots')(()=>PCC);
const fast=compile(fn),slow=compile(fn.replace('if(themes.length>7','if(false&&themes.length>7'));
function compare(under,runs,bays){
  const a=fast(under,runs,bays),b=slow(under,runs,bays);
  assert.equal(a.length,runs);
  for(const [i,{odds,...row}] of a.entries()){
    const {odds:other,...reference}=b[i];
    assert.deepEqual(row,reference);
    assert.deepEqual(Object.keys(odds).sort(),Object.keys(other).sort());
    assert(Math.abs(Object.values(odds).reduce((a,b)=>a+b,0)-1)<1e-11);
    for(const k in odds)assert(Math.abs(odds[k]-other[k])<1e-11,k);
  }
}
compare({next:themes.slice(0,4)},6,[0,1,2,3]);
compare({next:['lush','lush','ossuary']},5,[2,1,0]);
compare({next:['frozen',null],slots:[{bay:1,theme:'meteor'}]},10,[1,0]);
compare({next:[]},10,[0,1]);
const all=fast({next:themes.slice(0,4)},10,[0,1,2,3]);
assert.equal(all.length,10);
for(const {odds} of all)assert(Math.abs(Object.values(odds).reduce((a,b)=>a+b,0)-1)<1e-11);
console.log('PASS twelve themes, 18 types x2, guards, 6 regional pools, wall boundary, exact reroll comparisons and 10 departures');
