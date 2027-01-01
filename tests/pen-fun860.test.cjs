'use strict';
// Local game saves are never needed. Verify keys, placement and the incremental save path.
const assert=require('node:assert/strict'),path=require('node:path');
const base=path.resolve(process.env.PCP_PANEL690||'chrome');
global.self=global.window=global;
for(const f of ['combat-core569','engine-data570','turn-order','core','calc','compute','save-worker','pen-fun'])require(path.join(base,f+'.js'));
const {status,changed,list,entry,motionText}=PCP.penFun860,sp=require(path.join(base,'data/species.json')).sp;
const meta={client640:true,client641:true},mon=(id,k=0)=>({id,uid:'p'+id+'-'+k,level:28,rank:0,shiny:!!k});
function fixture(fun,guests=[],support=[],box=[]){
 const p={pts:44000,mons:[...guests.map(id=>({mon:mon(id)})),...support.map(id=>({mon:mon(id,1),sup:1}))],eggs:[],laid:5};
 if(fun!==undefined)p.fun=fun;
 return {trainer:{id:'test',since:60},team:[],stats:{battles:2},adv:{chapter:1,unlocked:1},mons:box.map(id=>mon(id)),pension:p};
}
const snap=(...args)=>PCP.slim(fixture(...args),meta),rows=(...args)=>list(snap(...args),sp);
const keys=rows().map(r=>r.key);
assert.equal(keys.length,50);assert.equal(new Set(keys).size,50);
assert.deepEqual(['type','solo','pair'].map(k=>rows().filter(r=>r.group===k).length),[18,26,6]);
const raw=fixture(['fire',39,243,39]);const before=JSON.stringify(raw);
assert.equal(status(PCP.slim(raw,meta)).n,3);assert.equal(JSON.stringify(raw),before);
assert.equal(status({}).n,null);assert.equal(status(snap()).n,0);
assert.equal(status({pen734:{fun:7}}).found,null);
assert.equal(status({pen734:{fun:7}}).n,7);
assert.equal(status(PCP.slim({pension:{mons:[],eggs:[]}},{})).n,null);
assert.equal(status(snap([null])).n,null);
for(const bad of [{},null,'not-a-list',[123456],['bad-msg'],['constructor'],[{}],Array(51).fill(39)]){
 const out=snap(bad);
 assert.equal(status(out).n,null);assert.ok(!JSON.stringify(out.pen734).includes('bad-msg'));
 assert.ok(list(out,sp).every(row=>row.done===null));
}
for(let i=0;i<=50;i++){
 const s=snap(keys.slice(0,i));
 assert.equal(status(s).n,i);
 assert.deepEqual(list(s,sp).filter(r=>r.done).map(r=>r.key),keys.slice(0,i));
 assert.match(entry(s),new RegExp(i+' / 50'));
}
assert.ok(changed(snap([39]),snap([132])));
assert.ok(changed({pen734:{fun:0}},snap([])));
assert.ok(!changed(snap([39]),snap([39])));
function ready(...a){return rows([], ...a).filter(r=>r.ready).map(r=>r.key)}
for(const ids of [[383,382],[383,382,384],[52,25],[335,336],[380,381],[631,632],[243,244],[243,245],[244,245],[243,244,245]])
 assert.deepEqual(ready(ids),[ids.includes(245)?243:ids[0]]);
assert.deepEqual(ready([39,129]),[39,129]);
assert.deepEqual(ready([25],[52]),['electric']);
assert.deepEqual(ready([35101]),[351]);assert.deepEqual(ready([35102]),[351]);assert.deepEqual(ready([35103]),[351]);
assert.deepEqual(ready([71001]).sort(),['ghost','grass']);assert.deepEqual(ready([710]),[710]);
assert.deepEqual(ready([],[707,446]),[]);assert.deepEqual(ready([],[132]),[132]);
const layer=fixture([]);layer.pension.mons=[{mon:mon(132),sup:1,lay:1}];
assert.ok(list(PCP.slim(layer,meta),sp).some(r=>r.key===132&&r.ready));
assert.deepEqual(ready([16,1,256,87,74,81,280,633,292]).sort(),keys.slice(0,18).sort());
assert.deepEqual(rows([],[],[],[7,129]).find(r=>r.key==='water').ids,[7]);
const roster=fixture([],[],[],[87,7]);
roster.team=[roster.mons[0].uid];
assert.deepEqual(list(PCP.slim(roster,meta),sp).find(r=>r.key==='water').ids,[7]);
assert.deepEqual(rows([],[52],[],[25,26]).find(r=>r.key==='electric').ids,[26]);
assert.match(rows([],[244,245]).find(r=>r.key===243).tip,/炎帝或水君/);
assert.deepEqual(rows([],[],[],[129]).find(r=>r.key==='water').ids,[87]);
assert.match(rows([],[25],[52]).find(r=>r.key===52).tip,/辅助/);
assert.equal(rows([243],[244,245]).filter(r=>r.done).length,1);
assert.equal(motionText({alive:true,reduced:true})[1],true);
assert.match(motionText({alive:false,reduced:false})[0],/生动的宝可梦/);
assert.match(motionText({alive:true})[0],/已开启/);assert.doesNotMatch(motionText(null)[0],/已开启/);
(async()=>{
 let out,id=0;
 const run=self.__pcpCreateSaveProcessor({PCP,PCC,postMessage:m=>out=m});
 async function read(fun,owner='test'){
   const save=fixture(fun,[52,25],[],[16,1]);save.trainer.id=owner;
   await run({data:{type:'save',...meta,id:++id,active:false,blocks639:true,raw:JSON.stringify(save)}});
   assert.equal(out.type,'result',out.message);return out;
 }
 const a=await read([39]),b=await read([243]),c=await read(keys),d=await read([],'other');
 assert.notEqual(a.signature,b.signature);
 assert.equal(a.calcSignature,b.calcSignature);
 assert.equal(b.calcSignature,c.calcSignature);
 assert.equal(status(c.snapshot).n,50);assert.equal(status(d.snapshot).n,0);
 assert.ok(!list(d.snapshot,sp).some(r=>r.done));
 console.log('PASS PENFUN860 · 0…50, malformed/legacy, 6 groups, forms, Ditto, owner and worker signatures');
})().catch(e=>{console.error(e);process.exitCode=1});
