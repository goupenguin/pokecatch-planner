'use strict';
// Same ordered parents, seed, charges and first three visible forms / shiny
// opportunities. Compare work in the visible forecast, not the full API.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const {execFileSync}=require('node:child_process');
global.self=global;require('../chrome/core');
const key=require('../chrome/data/wild.json').key;
const base=execFileSync('git',['show','7f2b221a:chrome/pichu.js'],{encoding:'utf8',windowsHide:true});
function load(code){
  let calls=0;
  const ctx={PCP:{dittoCompare880:PCP.dittoCompare880,mkRoll(...args){const r=PCP.mkRoll(...args);return (...a)=>{calls++;return r(...a)}}}};
  vm.runInNewContext(code.replace('PCP.pichu={','PCP.pichu={spiky183,'),ctx);
  return s=>{
    const before=calls;
    const html=ctx.PCP.pichu.spiky183(s,key);
    const ids=Array.from(html.matchAll(/#(\d+) · 还差 (\d+) 颗/g),m=>m[1]+'/'+m[2]);
    const kinds=Array.from(html.matchAll(/data-spiky457="(\w+)"/g),m=>m[1]);
    return {ids,kinds,n:calls-before};
  };
}
const f=[load(base),load(fs.readFileSync('chrome/pichu.js','utf8'))];
const count={cold:[0,0],again:[0,0],change:[0,0],advance:[0,0]},wall=[0,0];
for(let id=1;id<=48;id++){
 const s={client641:true,seed:{id,since:10001},eggLaid:17,belue:1,eggProgress:.3,eggs:[],incubators:2,
   mons:[{i:26,w:'pension',s:true}],pen734:{mult:1.25,aid:[{id:132,shiny:true,rank:5}],hatch:270,twin:0}};
 if(id%3===1)s.mons.push({i:25,w:'pension',s:false});
 if(id%3===2)s.pen734.twin=20;
 for(const stage of Object.keys(count)){
   if(stage==='change'){s.belue=3;s.pen734={...s.pen734,open:2,mult:1,lay:{shiny:true},aid:[]};
     s.mons=[...s.mons,{i:132,w:'pension',s:true,u:'d',r:5,penSupport:true,penLay:true}];
   }
   if(stage==='advance')s.eggLaid+=5;
   const res=[];
   for(const j of id%2?[1,0]:[0,1]){
     const t=performance.now();res[j]=f[j](s);wall[j]+=performance.now()-t;
     count[stage][j]+=res[j].n;
   }
   assert.equal(res[0].ids.length,6);assert.deepEqual(res[0].ids,res[1].ids);
   assert.deepEqual(res[0].kinds,res[1].kinds);
 }
}
assert(count.cold[1]<count.cold[0]*.8);
assert.equal(count.again[1],0);
console.log('PASS EGG880 same visible serials, berry categories and order',JSON.stringify({count,elapsedMs:wall.map(Math.round)}));
