'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
global.self=global;
for(const file of ['core','tower-engine','bloc','graduation403'])require('../chrome/'+file+'.js');
const ref=process.argv[2];
const read=name=>ref?require('node:child_process').execFileSync('git',['show',ref+':chrome/'+name+'.js'],{encoding:'utf8'}):fs.readFileSync('chrome/'+name+'.js','utf8');
let hashes=0,clears=0,entries=0;
class CountSet extends Set {clear(){clears++;super.clear()}}
class CountMap extends Map {set(k,v){if(!this.has(k))entries++;return super.set(k,v)}}
const scope={PCP,PCB,PCGraduate,createTowerEngine,Map:CountMap,Set:CountSet,AbortController,record:()=>hashes++};
vm.runInNewContext(read('tower').replace('const signature = snap => {','const signature = snap => {record();'),scope);
vm.runInNewContext(read('idle416'),scope);
const {PCPIdle416:I,PCT:T}=scope;
const snap={seed:{id:7,since:123},lastTick:Date.now(),tower:{top:90},towerInput:{chapter:1,unlocked:100},autoSwitch:false,
 mons:[1,4,7,25,10,64,94,3].map((i,j)=>({i,u:j+1,l:90,r:1,w:'box',s:j===1,b:[],taste:{h:'spa',n:4,up:{spe:3,atk:1},sw:{atk:4}}}))};
const week=T.weekKey(),version='441';
(async()=>{
 const actual=T.plan(snap,week,2.5,11),planning=hashes;
 assert.equal(actual.samples,11);assert.equal(actual.signature,T.signature(snap));assert.equal(actual.actualAutoSwitch,false);
 const item=I.tower418(snap,version),report={key:item.key,res:actual};
 const opts={valid:()=>true,signal:new AbortController().signal,idle:report};
 hashes=0;
 assert.equal(await I.prepareTower418(I.tower418(snap,version),opts),'hit');
 const warm=hashes;
 const changed=structuredClone(snap);changed.mons[0].l++;
 assert.notEqual(item.key,I.tower418(changed,version).key);
 const mutable=structuredClone(snap),pending=I.tower418(mutable,version);
 let accepted=false;
 await assert.rejects(I.prepareTower418(pending,{...opts,idle:null,accept(){accepted=true},makeWorker:()=>({
   terminate(){},postMessage(){mutable.mons[0].l++;this.onmessage({data:{res:actual}})}
 })}),/塔的战报未算完/);
 assert(!accepted);
 let time=0,next,arms=0;
 const q=I.create({now:()=>time,schedule:(f,d)=>{next={f,d};return ++arms},clear:()=>{},allow:()=>true,snapshot:()=>({cycle:'a',snap}),jobs:[]});
 clears=0;
 for(let i=0;i<1000;i++){time++;q.input()}
 const redundant=clears;
 assert.equal(arms,1);time=I.AFTER;next.f();assert.equal(next.d,1000);q.stop();
 const mons=Array.from({length:2000},(_,j)=>({...snap.mons[j%8],u:j+1}));
 const target={picked:mons.slice(0,2).map(m=>({u:String(m.u),key:PCGraduate.key(m),plus:'atk'}))};
 entries=0;const picks=I.blocPicks441({snap:{mons}},target),indexed=entries;
 assert.deepEqual(Array.from(picks),target.picked.map(x=>x.key));
 mons[1].link89=true;assert.equal(I.blocPicks441({snap:{mons}},target).length,0);
 console.log(ref||'current',{planning,warm,redundant,indexed,floors:actual.floors});
 if(!ref)assert.deepEqual([planning,warm,redundant,indexed],[1,1,0,2]);
})().catch(e=>{console.error(e);process.exitCode=1});
