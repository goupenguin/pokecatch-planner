// Run node ../src/verify-window310.cjs from chrome/. Synthetic trainer only.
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

for(const minutes of [5,10]){
 let used=0,old=0,hits=0;
 for(let i=0;i<60;i++){
   const tick=1797130800000+i*15000;
   const run=ms=>{const s=JSON.parse(raw);s.lastTick=tick;return test.replay307(s,ms)};
   const limit=minutes*60000;
   const [a,b]=i%2?[run(28800000),run(limit)]:[run(limit),run(28800000)].reverse();
   assert.equal(b.elapsed,a.elapsed!=null&&a.elapsed<=limit?a.elapsed:null);
   if(b.elapsed)hits++;
   used+=b.balls;old+=a.balls;
 }
 console.log({minutes,hits,used,old})
}
