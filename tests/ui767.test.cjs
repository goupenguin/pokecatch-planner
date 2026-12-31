'use strict';
// Synthetic trainer. Exercise the actual predictions, the headline and slot detail together.
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),cp=require('node:child_process');
global.self=global;
require('../chrome/core');
require('../chrome/pichu');
const p=PCP.pichu,key=require('../chrome/data/wild.json').key;
const parent={i:25,w:'pension',s:1};
const base={seed:{id:101,since:123},mons:[parent],eggs:[],incubators:4,belue:0,items:{'belue-berry':2},eggLaid:0,
  pen734:{mult:1.25,twin:20,aid:[{id:132,shiny:true},{id:242}]}};
const roll=PCP.mkRoll(key,base.seed.since,base.seed.id);
function find(fn){
  for(let k=0;k<40000;k++){
    if(roll('two',k,0)<.2&&roll('egg',k,2)>=.01&&fn(roll('egg',k,0),roll('egg',k+1,0)))return k;
  }
  assert.fail('missing deterministic fixture');
}
const hit=1.25/16,boost=hit*2;
const k=find((a,b)=>a>=boost&&b>=hit&&b<boost);
const snap={...base,eggLaid:k};
const eggs=[{id:172,k,sp:2,sd:1.25,bx:true,two:{k:k+1}}];
assert.equal(p.eggForecast520({...snap,eggs},key)[1].expect,false);
const actual=p.eggTable166({...snap,eggs},key).match(/第二颗[^<·]*/)?.[0];
assert.match(actual,/第二颗预计普通/,'a sibling cannot inherit a berry');
const card=s=>p.clutch767(p.eggView767(s,key));
const colors=s=>Array.from(card(s).matchAll(/data-color767="(\w+)"/g),m=>m[1]);
assert.deepEqual(colors(snap),['normal','berry']);
assert.match(card(snap),/覆盖第二颗，产蛋前喂 2 颗/);
assert.match(card({...snap,belue:1,items:{}}),/再喂 1 颗靛莓果（还缺 1 颗）/);
assert.match(card({...snap,items:undefined}),/库存待同步/);
assert.match(card({...snap,eggs,incubators:1}),/先腾出一格/);
assert.deepEqual(colors({...snap,belue:2}),['normal','shiny']);
assert.match(p.eggAdvice300(snap,key),/第二颗.*2 颗靛莓果/);
const both={...base,eggLaid:find((a,b)=>a<hit&&b<hit)};
assert.deepEqual(colors(both),['shiny','shiny']);assert.match(p.eggAdvice300(both,key),/预计双闪/);
for(const patch of [{eggServer:true},{eggEstimated165:true},{eggWait165:1},{lockOnly:true},{mons:[]},{seed:null},{eggLaid:-1}]){
  const s={...snap,...patch};
  assert.equal(card(s),'');assert.doesNotMatch(p.eggTable166(s,key,true),/data-count767/);
}
const shaymin={...snap,eggLaid:k+1,pen734:{...snap.pen734,twin:0,autoBelueFrom:1,aid:[{id:132},{id:492}]}};
assert.deepEqual(colors(shaymin),['shiny']);assert.match(card(shaymin),/谢米预计喂果/);
const stale=p.eggView767(snap,key);
const alt={...snap,seed:{id:102,since:3},mons:[parent,{...parent,i:26,s:0}]};
assert.equal(p.eggTable166(alt,key,true,false,undefined,stale),p.eggTable166(alt,key,true));
for(const s of [snap,alt,shaymin,both]){
 const rows=p.eggView767(s,key).upcoming;
 assert.equal(colors(s).length,rows[1].twin?2:1);
 assert.deepEqual(colors(s).map(x=>x==='shiny'),rows.slice(0,colors(s).length).map(x=>x.result));
}
console.log('PASS clutch, berries, mixed parents, unknown and account change');
if(process.env.PCP_BASE){
  function bench(code){
    const ctx={PCP:{...PCP},count:0};
    vm.runInNewContext(code.replace(/(function futureEggs207\([^\n]+\{)/,'$1 globalThis.count+=arguments[2]||4;'),ctx);
    const api=ctx.PCP.pichu;
    for(const s of [snap,alt,shaymin,both]){
      const view=api.eggView767?.(s,key);
      api.eggAdvice300(s,key,view);api.clutch767?.(view);api.eggTable166(s,key,false,false,undefined,view);
    }
    return ctx.count;
  }
  const before=bench(cp.execFileSync('git',['show',process.env.PCP_BASE+':chrome/pichu.js'],{encoding:'utf8',windowsHide:true}));
  const after=bench(fs.readFileSync('chrome/pichu.js','utf8'));
  console.log({before,after});assert.ok(before>0&&after>0&&after<=before*.8);
}
