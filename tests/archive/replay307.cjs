// Run node ../src/replay307.cjs from chrome/. Synthetic trainer only.
const assert=require('node:assert/strict');
process.env.TZ='Asia/Shanghai';
const fs=require('fs'),vm=require('vm');
const source=fs.readFileSync('game.js','utf8');
let code=fs.readFileSync('giant-engine.js','utf8');
eval(source.slice(source.indexOf("      const marker='Rs.type"),source.indexOf("    }\n    source=source.replace(\"importScripts('giant-engine.js')")));
const setup=()=>new Function('self',fs.readFileSync('away306.js','utf8').replace("importScripts('giant-engine.js');",()=>code)+';return {replay307,compare307}')(global);
Object.assign(global,{window:global,self:global,importScripts:f=>vm.runInThisContext(fs.readFileSync(f,'utf8'),{filename:f}),onmessage:null});
importScripts('giant-worker.js');
const ids=[250,589,376,72081,49316,31],team=ids.map((i,j)=>({u:'p'+j,i,l:100,r:5,s:1,b:[]}));
const base=prepare({mons:team,team:team.map(m=>m.u),seed:{since:1,id:'test'},wildN:0,autoSwitch:true,buffs:{},items:{},roam:{at:{},caught:[]},chapter:83,unlocked:101,badges:[],dexCaught:ids,dexShiny:ids});
const b=base.adv;
b.zone={id:716,foe:716,level:100,back:83};
b.nodes=[{type:'static',name:'boss',id:716,level:100,zone:716,hp:6.05,power:.63,legend:true}];
base.lastTick=Date.now()-3600000;
const test=setup();
const raw=JSON.stringify(base);
console.log(test.compare307(raw,[0,1,250,1000,5000,15000],300000));
function run(ms,offset=0,mode=0){
 const s=JSON.parse(raw);s.lastTick+=offset;
 if(mode===1)s.autoSwitch=false;
 if(mode===2)s.mons[0].level=90;
 if(mode===3)s.team=s.road=s.team.slice().reverse();
 const d=test.replay307(s,ms);console.log([ms,offset,mode,d.balls,d.loss,d.elapsed,d.p].join(' '));return d
}
const c=run(3600000);
if(c.elapsed){
  assert.equal(run(c.elapsed-2000).elapsed,null);
  assert.equal(run(c.elapsed+2000).elapsed,c.elapsed);
}
for(let off of [-1,1,250,1000,5000,15000,60000])run(3600000,off);
for(let off of [14750,14990,14999,15000,15001,15010,15250])run(120000,off);
for(let m of [1,2,3])run(3600000,0,m);
assert.deepEqual(run(3600000),c);
