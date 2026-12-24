'use strict';
// Only the two drop calculations from an optional, hash-pinned local fixture.
// No game startup, browser/storage, network or real trainer data.
const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const {createHash}=require('node:crypto');
if(!process.argv[2]){console.log('SKIP #78 optional 0.6.313 fixture');process.exit(0)}
const raw=fs.readFileSync(process.argv[2]);
assert.equal(createHash('sha256').update(raw).digest('hex'),'ed54d3cde596c9e0a5de48061fb86935bd22705a10fcb1f356622d1901241d35');
global.self=global;
require('../chrome/core.js');
const L=require('../chrome/data/live.json'),src=raw.toString('utf8');
function segment(a,b){
  const i=src.indexOf(a),j=src.indexOf(b,i+1);
  assert(i>=0&&j>i);
  return src.slice(i,j);
}
const roll=PCP.mkRoll(L.key,77,88);
let state;
const api={fixedRoll:roll,save(){},regionDone:key=>key==='kalos'};
const N=Object.fromEntries([...L.drops.flatMap(d=>d.gem),...L.spots.map(r=>r.gem)].map(g=>[g,true]));
const game=vm.runInNewContext(
  'const '+segment(',H=me=>{const Xe=r().mega','const La=me=>n.filter').slice(1)+';'+
  segment('const ue=(me,Xe)=>Te',',k=(me,Xe)=>(Xe?')+';const '+
  segment(',Se=.1,D=[{gem:','const o={282:"gardevoirite"').slice(1)+
  ';({drops:D,spots:Q,wildRate:L,spotRate:R,drop:Ce,enter:m,pick:U,gap:q,base:he,shiny:Se})',
  {r:()=>state,t:()=>api,Ve:()=>true,N,a:{}},{timeout:1500});
assert.equal(JSON.stringify(game.drops),JSON.stringify(L.drops));
assert.equal(JSON.stringify(game.spots),JSON.stringify(L.spots));
assert.deepEqual([game.base,game.gap,game.shiny],[L.spotRate,L.spotGap,L.shinyFirst]);
let wild=0,spots=0,drops=0,checks=0;
const n=500;
function sample(key,has){
  return {g:{[key]:[0,has&1]},s:{[key]:[has>>1,0]}};
}
for(const d of game.drops){
  const [region,place]=(d.at?.[0]||'fixture:route').split(':'),when=new Set([d.when]);
  const keys=[].concat(d.gem),tag=d.tag||d.gem;
  for(const misses of [null,0,48,49,73,74,98,99,120,296])for(let has=0;has<4;has++){
    const mega={...sample(keys.at(-1),has),n:{[tag]:n},nd:misses==null?{}:{[tag]:misses},q:{[tag]:820},qd:{[tag]:226}};
    const initial=JSON.stringify(mega);
    state={mega:structuredClone(mega)};
    const dry=PCP.wildGemDry(mega,tag,keys,n);
    assert.equal(PCP.wildGemChance(d.rate,dry),game.wildRate(d));
    const hits=PCP.predictGem(roll,'gem:',tag,keys,d.rate,n,mega,L.shinyFirst,2,4)?.hits||[];
    const expected=2*keys.length-(has&1)-(has>>1);
    assert.equal(hits.length,expected);
    let j=0;
    for(let i=0;j<expected&&i<1300;i++){
      const h=game.drop(d.fam[0],place,region,when);
      if(!h)continue;
      assert.deepEqual(hits[j++],{left:i+1,at:n+i,g:h.key,sh:h.shiny});
      assert.equal(state.mega.nd[tag],0);
      drops++;
    }
    assert.equal(j,expected);
    const done=state.mega.n[tag];
    assert.equal(game.drop(d.fam[0],place,region,when),null);
    assert.equal(state.mega.n[tag],done);
    assert.equal(state.mega.qd[tag],226);
    assert.equal(JSON.stringify(mega),initial);
    wild++;
  }
}
for(const r of game.spots)for(const misses of [null,0,33,34,120,230,231])for(let has=0;has<4;has++){
  const key=r.gem,[reg,place]=r.at.split(':'),flags=new Set([r.when]);
  const mega={...sample(key,has),n:{[key]:303},nd:{[key]:88},q:{[key]:n},qb:{[key]:101},qd:misses==null?{}:{[key]:misses}};
  state={mega:structuredClone(mega),stats:{battles:115}};
  const enter=()=>game.enter(place,reg,flags,r.team);
  const hits=PCP.predictSpot(roll,key,L.spotRate,n,mega,L.shinyFirst)?.hits||[];
  assert.equal(enter(),null);
  assert.equal(state.mega.q[key],n);
  assert.equal(hits.length,2-(has&1)-(has>>1));
  const snap={...state,mega,story:{unlocked:101},team:r.team,mons:r.team.map(i=>({u:i,i}))};
  const check=PCP.stoneCheck(L,key,snap);
  assert.equal(check.left,1);
  assert.equal(PCP.spotForecast2111(L,key,snap,check,null,4).rate,game.spotRate(key));
  state.stats.battles++;
  assert.equal(game.enter(place,reg,flags,[]),null);
  assert.equal(state.mega.q[key],n);
  let j=0;
  for(let i=0;j<hits.length&&i<480;i++){
    const h=enter();
    assert.equal(state.mega.q[key],n+i+1);
    checks++;
    state.stats.battles+=L.spotGap;
    if(!h)continue;
    assert.deepEqual(hits[j++],{left:i+1,at:n+i,g:h.key,sh:h.shiny});
    assert.equal(state.mega.qd[key],0);
    assert.equal(enter(),null);
    assert.equal(PCP.predictSpot(roll,key,L.spotRate,n+i+1,state.mega,L.shinyFirst),null);
    assert.equal(game.pick(key).shiny,h.shiny);
  }
  assert.equal(j,hits.length);
  assert.equal(enter(),null);
  assert.equal(state.mega.nd[key],88);
  spots++;
}
console.log('PASS #78 0.6.313 synthetic comparison',{wild,drops,spots,checks});
