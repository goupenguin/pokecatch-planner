// Run node ../src/replay307.cjs from chrome/. Synthetic trainer only.
const assert=require('node:assert/strict');
process.env.TZ='Asia/Shanghai';
const fs=require('fs'),vm=require('vm');
const source=fs.readFileSync('game.js','utf8');
let code=fs.readFileSync('giant-engine.js','utf8');
eval(source.slice(source.indexOf("      const marker='Rs.type"),source.indexOf("    }\n    source=source.replace(\"importScripts('giant-engine.js')")));
const setup=()=>new Function('self',fs.readFileSync('away306.js','utf8').replace("importScripts('giant-engine.js');",()=>code)+';return {replay307,compare307,speed308}')(global);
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
if(process.argv[2]==="quick"){console.log(test.speed308(raw));process.exit(0)}
for(const [off,ms] of [[15000,120000],[0,3600000]]){
 let first;
 for(let i=0;i<100;i++){
  const s=JSON.parse(raw);s.lastTick+=off;
  const r=test.replay307(s,ms);first??=r;assert.deepEqual(r,first);
 }
 console.log('repeat',off,100,first);
}
