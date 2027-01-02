'use strict';
// Compare unmodified 6.5.101 with the candidate using identical 32-run inputs.
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..');
const base=process.env.GIANT884_BASE||'7f2b221a';
const read=f=>fs.readFileSync(path.join(root,'chrome',f),'utf8');
function worker(old){
  const c=vm.createContext(vm.constants.DONT_CONTEXTIFY);
  let last;
  Object.assign(c,{self:c,CustomEvent,performance,structuredClone,onmessage:null,postMessage:x=>last=structuredClone(x),
    importScripts:(...files)=>files.forEach(f=>vm.runInContext(read(f),c,{filename:f}))});
  const src=old?require('node:child_process').execFileSync('git',['show',base+':chrome/giant-worker.js'],{cwd:root,encoding:'utf8',windowsHide:true}):read('giant-worker.js');
  vm.runInContext(src,c);
  return input=>{
    const start=performance.now();
    c.onmessage({data:structuredClone(input)});
    if(last.partial||last.pending)throw Error('incomplete run');
    return {result:last,ms:performance.now()-start};
  };
}
const ids=Object.keys(JSON.parse(read('data/species.json')).sp).map(Number);
const mon=(i,n)=>({i,u:'m'+n,s:1,l:93+(n%3),r:5,b:[],fav:true,x:120});
const experiments=[
  {mons:[643,644,64602],wildN:70,client640:false,dexCaught:[],dexShiny:[]},
  {mons:[493,49301,49312],wildN:137,client640:true,god736:.11,dexCaught:ids,dexShiny:ids.slice(0,350)},
  {mons:[73821,64602,73841],wildN:2856,client640:true,dexCaught:ids,dexShiny:ids,items:{'ultra-ball':21,'poke-ball':48},
    story:{paid:['83:test']},roam:{at:{},caught:[]}}
].map(e=>({team:[],seed:{since:8,id:4},signature:'comparison',autoSwitch:true,buffs:{},items:{},badges:[],unlocked:101,
  giantContext:{gifts:{},stones:{}},...e,mons:e.mons.map(mon)}));
const before=worker(true),after=worker(false);
let trials=0,removed=0;
for(const fixture of experiments){
  const a=before(fixture),b=after(fixture);
  assert.deepEqual(b.result,a.result);
  assert.equal(b.result.completed,fixture.mons.length);assert.equal(b.result.trials,32);
  const count=b.result.trials*b.result.completed;
  trials+=count;removed+=count*fixture.dexCaught.length;
  console.log('PASS',count,'trials, dex',fixture.dexCaught.length,'baseline',a.ms.toFixed(1),'candidate',b.ms.toFixed(1),'ms');
}
console.log('PASS',trials,'identical trial outcomes in aggregate, avoided',removed,'temporary dex pairs');
