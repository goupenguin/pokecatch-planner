const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
global.self=global;require('../chrome/core');require('../chrome/cf');require('../chrome/graduation403');
const read=f=>fs.readFileSync(path.join('chrome',f),'utf8');
const assert=require('node:assert/strict');
const s={seed:{id:1,since:2},story:{chapter:100,unlocked:101,badges:[]},autoSwitch:true};
const ids=[74481,64601,464,639,48701,485,638];
const builds=ids.map(i=>{const k=[485,48701].includes(i)?'spa':'atk';
 return {i,s:1,u:'synthetic-'+i,l:100,r:5,w:'box',taste:{h:k==='atk'?'spa':'atk',up:{[k]:25},sw:{},n:25}}});
function run(src,q,ref){
const e=vm.createContext(vm.constants.DONT_CONTEXTIFY);
Object.assign(e,{self:e,onmessage:null,postMessage(){},CustomEvent,structuredClone,performance,console,
 importScripts:(...files)=>files.forEach(f=>vm.runInContext(ref?fromGit(ref,f):read(f),e,{filename:f}))});

const full=src.replace(/,n=candy\?[^;]+;/,',n=1000;');
assert.notEqual(full,src);vm.runInContext(full,e);
const expected=e.source450?.(q,e.batchKey415?.(q));
const t=performance.now(),r=e.replayTeam(q);
if(expected){
  assert.equal(r.source450,expected);
  const altered={...q,team:q.team.slice().reverse()};
  assert.notEqual(e.source450(altered,e.batchKey415(altered)),expected);
  if(!ref){
    const modern={...q,client640:true,god736:.2};
    assert.notEqual(e.source450(modern,e.batchKey415(modern)),expected);
  }
}
assert.equal(r.floors.length,1000);
return [JSON.parse(JSON.stringify(r)),Math.round(performance.now()-t)];
}
const fromGit=(ref,f)=>require('child_process').execFileSync('git',['show',ref+':chrome/'+f],{encoding:'utf8',maxBuffer:8<<20,windowsHide:true});
// Use the released 6.5.77 simulator for the last legacy rules. The 4.0.48
// simulator predates both CF654's tied-speed ordering and the current move tables.
const base=process.env.CANDY_BASE450||'199fceea',old=fromGit(base,'candy-worker.js');
const slots=process.argv.slice(2).map(Number);
for(const j of slots.length?slots:[-1,0,1,2,3,4,5]){
 assert(Number.isInteger(j)&&j>=-1&&j<6);
 const team=builds.slice(0,6);if(j>=0)team[j]=builds[6];assert(PCF.legal(team));
 const q=PCF.experiment414(s,team,'2026-12-24','normal',256);
 const a=j%2?[old,read('candy-worker.js')]:[read('candy-worker.js'),old];
 const [first,second]=a.map(src=>run(src,q,src===old?base:null));
 const [[r,ms],[check,ms2]]=j%2?[first,second]:[second,first];
 assert.match(check.source450,/^[a-z0-9]+-[a-z0-9]+$/);
 // Compare every outcome, including all 1,000 receipts. Check resume labels
 // separately above because they now include the version and form multiplier.
 if('source450' in r)assert.match(r.source450,/^[a-z0-9]+-[a-z0-9]+$/);
 const {source450:oldLabel,...previous}=r,{source450:label,...actual}=check;
 assert.deepEqual(actual,previous);
 console.log({slot:j+1,old:ms,new:ms2,floor:r.sum/r.n,reward:PCF.rewardScore(r.floors).mean,pass95:r.floors.filter(f=>f>=95).length,pay:PCGraduate.candyPay(PCF,r.floors)});
}
