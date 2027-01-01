'use strict';
// Reproduce with node tests/pen-fun860.bench.cjs [git baseline]. No player data.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {execFileSync}=require('node:child_process'),vm=require('node:vm');
const git=(...args)=>execFileSync('git',args,{encoding:'utf8',windowsHide:true,maxBuffer:16<<20});
const baseline=git('rev-parse','--verify','--end-of-options',(process.argv[2]||'098a66cd')+'^{commit}').trim();
const read=f=>fs.readFileSync(path.join('chrome',f+'.js'),'utf8');
function load(old){
 const scope=vm.createContext({console,performance,structuredClone,TextDecoder,TextEncoder,setTimeout,clearTimeout});
 vm.runInContext('globalThis.self=globalThis.window=globalThis;Date.now=()=>1800000000000',scope);
 for(const file of ['combat-core569','engine-data570','turn-order','core','calc','compute','save-worker','pen-fun']){
   const src=old&&file!=='pen-fun'?git('show',baseline+':chrome/'+file+'.js'):read(file);
   vm.runInContext(src,scope,{filename:file+'.js'});
 }
 return scope;
}
const before=load(true),after=load(false);
const keys=after.PCP.penFun860.list({},require('../chrome/data/species.json').sp).map(r=>r.key);
const fixture={trainer:{id:'offline860',since:60},adv:{chapter:1,unlocked:3,badges:[]},team:[],stats:{battles:4},
 mons:Array.from({length:1544},(_,i)=>({id:[1,16,100,132,282,39,243,711][i%8],uid:'b'+i,level:74,rank:i%6,xp:0})),
 pension:{pts:44000,mons:[],eggs:[],laid:3,fun:[]}};
const saves=Array.from({length:51},(_,i)=>JSON.stringify({...fixture,pension:{...fixture.pension,fun:keys.slice(0,i)}}));
async function measure(scope){
 let res,index=0,calcChanges=0,saveChanges=0,prev;
 const run=scope.__pcpCreateSaveProcessor({PCP:scope.PCP,PCC:scope.PCC,postMessage:m=>res=m});
 for(const raw of saves){
  await run({data:{type:'save',id:++index,active:false,blocks639:true,client640:true,client641:true,raw}});
  assert.equal(res.type,'result',res.message);
  assert.equal(res.snapshot.pen734.fun,index-1);
  if(prev){calcChanges+=Number(prev.calcSignature!==res.calcSignature);saveChanges+=Number(prev.signature!==res.signature)}
  prev=res;
 }
 return {saveChanges,calcChanges};
}
(async()=>{
 const old=await measure(before),current=await measure(after);
 console.log('PENFUN860',baseline.slice(0,8),fixture.mons.length,'members',saves.length,'snapshots',JSON.stringify({old,current}));
 assert.deepEqual(old,{saveChanges:50,calcChanges:50});
 assert.deepEqual(current,{saveChanges:50,calcChanges:0});
 console.log('PASS every discovery is visible without invalidating unrelated calculations');
})().catch(e=>{console.error(e);process.exitCode=1});
