'use strict';
// Exact forms, registered national numbers, and free capture slots are independent.
const assert=require('node:assert/strict'),path=require('node:path');
const root=path.resolve(process.env.PCP_EXT729||'chrome');
global.self=global;
require(path.join(root,'core.js'));
const P=global.PCP;
const D=Object.fromEntries(['species','wild','evo','obtainable'].map(n=>[n,require(path.join(root,'data',n+'.json'))]));
const {sp,regions}=D.species,open=Object.keys(regions);
const snap=(stock,registered=[],opts={})=>({seed:{id:'offline',since:73},mons:stock.map((m,j)=>({u:String(j+1),l:10,w:'box',s:1,...(typeof m==='object'?m:{i:m})})),
  dexShiny:registered,capture505:{open},...opts});
const living=(s,d=D)=>P.livingShiny679(s,d);
const failures=[];let n=0;
function check(name,test){
  n++;
  try{test()}catch(e){failures.push(name);console.error('FAIL',name,e.message.slice(0,155)) }
}
for(const [id,qty,cap,add,need] of [
  [1,1,2,true,true],[1,2,2,true,false],[1,3,2,true,false],[2,1,1,true,false],
  [6,1,1,true,false],[25,1,1,true,false],[132,1,2,true,true],[132,2,2,false,false],
  [489,1,1,false,false],[17201,1,1,false,false],[150,2,2,true,false],
  [70031,1,1,false,false],[73831,1,1,true,false],[71501,1,1,true,false],
  [47901,1,2,true,true],[71001,1,2,true,true],[71101,1,1,false,false]
])check('quota '+id+' x'+qty,()=>{
  const l=living(snap(Array(qty).fill(id),[id])),ev=l.evalId(id);
  assert.deepEqual([ev.slotCap,ev.canAdd,ev.needLive2],[cap,add,need]);
  assert.equal(l.missing(id,'live2'),need);
  assert.equal(l.missing(id,'live1'),false);
  assert.equal(l.missing(id,'fam1'),false);
});
check('regions and forms',()=>{
  const s=snap([47901,47901,47902,{i:479,s:0},{i:20101,w:'pension'},{i:20102,w:'under'},73831],[47901,47902,20101,20103,73831]);
  const l=living(s),z=l.summary;
  assert.deepEqual([z.dexCount,z.dexTotal,z.exactDexCount,z.live1Have,z.live2Have,z.goneCount],[3,721,5,5,6,1]);
  assert.deepEqual(z.goneSample,[20103]);
  assert.equal(z.live1Total,907);
  assert.equal(z.formTotal,186);
  assert.equal(z.formHave,5);
  assert.equal(l.evalId(479).inDex,false);
  assert.equal(l.evalId(47901).inDex,true);
  assert.equal(l.evalId(20102).inDex,false,'having a specimen must not add a registration');
  assert.equal(l.missing(20102,'fam1'),false,'holding it is not a prompt to catch again');
  assert.equal(l.missing(20103,'live1'),true);
  assert.equal(l.missing(20103,'fam1'),false);
  for(const [k,counts] of [['sinnoh',[1,2,2,3]],['johto',[1,2,2,2]],['hoenn',[1,1,1,1]]]){
    const a=z.byRegion[k];assert.deepEqual([a.dexCount,a.live1Have,a.formHave,a.live2Have],counts,k);
  }
  for(const k of ['dexTotal','dexCount','live1Have','live1Total','live2Have','live2Total','formHave','formTotal','goneCount','exactDexCount'])
    assert.equal(Object.values(z.byRegion).reduce((v,r)=>v+r[k],0),z[k],k);
});
check('only opened regions, no hidden promotion',()=>{
  const l=living(snap([1,47901],[1,47901],{capture505:{open:['kanto']}}));
  assert.deepEqual(Object.keys(l.summary.byRegion),['kanto']);
  assert.equal(l.summary.dexTotal,151);assert.equal(l.summary.dexCount,1);
  assert.equal(l.summary.formTotal,0);
  assert.equal(l.summary.live1Have,1);
  assert.equal(l.evalId(47901).own,1);
  assert.equal(l.missing(47901,'live2'),false);
  assert.equal(l.missing(70031,'live1'),false);
  assert.equal(l.evalId(25).slotCap,2,'Kanto-only head');
});
check('not shiny or unlisted',()=>{
  const l=living(snap([1,90125,90225],[90125,90225]));
  assert.equal(l.summary.live1Have,1);
  assert.equal(l.summary.dexCount,0);
  for(const id of [90025,90125,90225,199999])for(const goal of ['fam1','live1','live2'])assert.equal(l.missing(id,goal),false);
  assert.equal(l.missing(49317,'live1'),true);
  assert.equal(l.missing(73831,'live1'),true);
});
check('held, borrowed and seen',()=>{
  const s=snap([{i:1,s:0},{i:1,lent:true},{i:1,borrowed:true},{i:1,u:'f:loan'},{i:2,w:'under'},{i:3,w:'pension'}],[],{seenShiny:[1],dex:{1:{seenShiny:true}}});
  const l=living(s);
  assert.equal(l.summary.dexCount,0);assert.equal(l.summary.live1Have,2);
  assert.equal(l.evalId(1).own,0);assert.equal(l.evalId(1).keep.ownCopies,0);
  assert.equal(P.wildShinyState(1,s),'miss');
  assert.equal(l.missing(1,'fam1'),true);
});
check('targets are independent of physical room',()=>{
  const l=living(snap([1,2,3,70031],[1,2,3,70031]));
  assert.equal(l.evalId(1).canAdd,true);assert.equal(l.evalId(2).candyTrap,true);
  assert.equal(l.summary.spareReady,1);
  const unknown=living(snap([],[1]));
  assert.equal(unknown.evalId(1).keep.canKeep,null);
  assert.equal(unknown.evalId(1).canAdd,false);
});
check('new snapshot, owner, changed tables and late data',()=>{
  const s=snap([1],[1]),d={species:D.species,evo:D.evo};
  const a=living(s,d);assert.equal(living(s,d),a);
  const before=a.summary.live1Total;
  d.obtainable=D.obtainable;d.wild=D.wild;
  const b=living(s,d);assert.notEqual(b,a);assert.ok(b.summary.live1Total>before);
  assert.equal(b.summary.live1Total,907);
  d.obtainable={ids:[47901],megas:[]};
  const c=living(s,d);assert.notEqual(c,b);assert.equal(c.missing(47902,'live1'),false);
  d.obtainable.ids.push(47902);assert.equal(living(s,d).missing(47902,'live1'),true);
  s.mons=snap([1,1]).mons;assert.equal(living(s,d).missing(1,'live2'),false);
  s.dexShiny=[1,2];assert.equal(living(s,d).summary.goneCount,1);
  s.capture505.open=['kanto'];assert.equal(living(s,d).summary.dexTotal,151);
  const second=snap([2],[2],{seed:{id:'next',since:73}});
  assert.equal(living(second).missing(1,'live1'),true);
});
check('offered surplus and desired targets',()=>{
  const stock=[10,10,10,13,13,13,16,16,16,19,19,19];
  const s=snap(stock,[10,13,16,19]);
  const get=onlyMissing=>P.surplusShinyTrade679(s,D,{goalMode:'live2',now:Date.UTC(2026,11,29,10),selectedUid:'3',onlyMissing});
  const ids=res=>[...res.band3,...res.band2].map(t=>t.id);
  const any=get(false),need=get(true);
  assert.equal(any.selected.id,10);
  assert.ok(ids(any).includes(13)&&ids(any).includes(16),'manual trade permits an extra');
  assert.ok(!ids(need).some(id=>stock.includes(id)),'no more copies in goal view');
  assert.ok(ids(need).length>0);
  assert.equal(need.surplusMons.length,4);
});
check('all listed slots have the same cap in progress and evaluation',()=>{
  const available=new Set([...D.obtainable.ids,...D.obtainable.megas,...P.megaIds417,49317].map(Number));
  const ids=Object.keys(sp).map(Number).filter(id=>available.has(id)&&![90125,90225].includes(id));
  const l=living(snap(ids,ids));
  let total=0;for(const id of ids)total+=l.evalId(id).slotCap;
  assert.equal(l.summary.live2Total,total);
  assert.equal(l.summary.live1Have,ids.length);assert.equal(l.summary.live1Total,ids.length);
  assert.equal(l.summary.live2Have,ids.length);
  const full=living(snap(ids.flatMap(i=>Array(l.evalId(i).slotCap).fill(i)),ids));
  assert.equal(full.summary.live2Have,total);
  for(const id of ids)for(const mode of ['fam1','live1','live2'])assert.equal(full.missing(id,mode),false,id+' '+mode);
});
console.log('DEX729',n,'checks,',failures.length,'failed');
if(failures.length)process.exitCode=1;
