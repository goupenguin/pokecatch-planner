'use strict';
const assert=require('node:assert/strict');
global.self=global;
for(const f of ['core','pichu'])require('../chrome/'+f);
const key=require('../chrome/data/wild.json').key,p=PCP.pichu;
const base={seed:{id:1,since:456},eggLaid:829,johtoEgg183:true,eggs:[],dexCaught:[17201],mons:[],belue:0};
const mon=(s,link89)=>({u:'u'+s+link89,i:17201,w:'box',s,link89});
const one={...base,mons:[mon(0,false)]},both={...base,mons:[mon(0,false),mon(1,false)]};
assert.equal(p.owned(one),true);
assert.equal(p.owned(base),false,'dex history alone is not physical ownership');
assert.ok(p.plan(one,key).target>=829,'one regular must not stop forecasting');
assert.ok(p.plan(both,key).target>=829,'later eggs still visible');
assert.match(p.spikyStatus527(one),/普通 1.*闪光 0.*缺闪光/);
assert.match(p.spikyStatus527({...one,mons:[mon(1,false)]}),/普通 0.*闪光 1.*缺普通/);
assert.match(p.spikyStatus527(both),/同侧同色判重/);
assert.match(p.spikyStatus527(base),/曾登记/);
const split={...both,linkSide:'to',mons:[...both.mons,mon(1,true)]};
assert.match(p.spikyStatus527(split),/本侧.*普通 0.*闪光 1.*缺普通.*另侧.*普通 1.*闪光 1/);
assert.match(p.spikyStatus527({...split,linkSide:'from'}),/本侧.*普通 1.*闪光 1.*另侧.*普通 0.*闪光 1/);
assert.match(p.spikyStatus527({...split,mons:[mon(1,undefined)]}),/归属待核/);
assert.match(p.spikyStatus527({...one,eggs:[{id:17201}]}),/在槽 1/);
assert.match(p.plan({...one,eggs:[{id:17201,k:828}]},key).headline,/已有蛋/);
assert.match(p.eggTable166(one,key,true),/刺刺耳.*普通 1.*闪光 0/);
assert.match(p.eggTable166({...one,eggServer:true},key,true),/普通 1.*闪光 0/);
console.log('PASS spiky actual counts, color, split, pending and tracking');
let calls=0;
const real=PCP.mkRoll,egg=PCP.eggRoll105;
PCP.mkRoll=()=>((type,k,slot)=>{if(slot===0)calls++;return slot===0&&k===855?.1:slot===0&&k===858?.05:.52});
PCP.eggRoll105=(key,seed,k)=>k+33;
try{
 const s={...one,seed:{id:2,since:2}};
 const html=p.eggTable166(s,'demo',true);
 assert.match(html,/#830.+#853/);
 assert.match(html,/四档都不闪/);
 assert.match(html,/#856.*闪亲.*靛莓果/);
 assert.match(html,/#859.*闪亲/);
 assert.match(html,/假设/);assert.equal((html.match(/data-current446="unknown"/g)||[]).length,8);
 const repeat=calls; for(let i=0;i<80;i++)p.eggTable166({...s},'demo',true);
 assert.equal(calls,repeat,'identical serials should reuse the extended search');
 for(const extra of [{eggServer:true},{eggWait165:1},{eggEstimated165:true},{lockOnly:true}]){
  const out=p.eggTable166({...s,...extra},'demo',true);
  assert.doesNotMatch(out,/四档都不闪|#856|#859/);
 }
 assert.doesNotMatch(p.eggTable166({...s,eggLaid:854},'demo',true),/四档都不闪/);
 console.log('PASS 24 dry eggs, next fruit and natural windows, cache and uncertainty');
}finally{PCP.mkRoll=real;PCP.eggRoll105=egg}
