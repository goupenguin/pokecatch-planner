'use strict';
// Optional pinned, public 0.6.32 comparison. Supply a local bundle, never a game save.
const fs=require('node:fs'),assert=require('node:assert/strict'),vm=require('node:vm');
const src=fs.readFileSync(process.argv[2]||'dist/public478-app.js','utf8');
assert.equal(require('node:crypto').createHash('sha256').update(src).digest('hex'),'a209244c0ee7265284ae49e44d7bfd1a301a923fc2432ec23890ff89291ccbf5');
global.self=global;require('../chrome/core.js');
const i=src.indexOf('function Kn(l){return{mon:l,level:l.level}}'),j=src.indexOf('function Aa(l)',i);
assert(i>0&&j>i&&j-i<4900);assert(src.includes('CAPTURE_BONUS:.6,CAPTURE_MAX:.6,LEGENDARY_CAPTURE_RATE:3'));
const capture=require('../chrome/data/capture.json');
const W={ch:[{i:0,label:'A',reg:'kanto',routes:[{nm:'field',wild:4}]}]},now=1893456000000;
let n=0;
for(const [id,rate,legend] of [[25,190,false],[211,45,false],[151,45,true],[10,255,false]])for(const mult of [1,1.25,1.5])for(const override of [undefined,17,0]){
 const raw={trainer:{id:'A'},wildN:8,mons:[],buffs:mult===1?{}:{capture:{key:mult===1.25?'razz-berry':'golden-razz-berry',until:now+2000}},
  adv:{chapter:0,node:0,unlocked:1,nodes:[{name:'field',type:'wild'}],capture:{on:true,shiny:true},
   battle:{wk:7,kind:'wild',rate:override,enemies:[{uid:'test',id,shiny:true,wk:7,level:10}]}}};
 const item={id,at:7,ci:0,nm:'field',part:1},P=PCP,s=P.lockSnapshot(raw);
 assert.deepEqual(capture[id],[rate,+legend]);
 const seen=P.wildLockQueueReconcile([item],s,W,null,{now,capture});
 let duplicate=false,roll=0;
 const o={S:{team:[],stats:{caught:0,throws:0}},DEX:{[id]:{legendary:legend,captureRate:rate}},tierOf:()=>({ball:'test'}),
   isDup:()=>duplicate,overRoom:()=>false,hasRoom:()=>true,buffMult:()=>mult,receive:()=>({mon:{},dup:{}}),tally(){}};
 const ctx={o,t:{CAPTURE_BONUS:.6,CAPTURE_MAX:.6,LEGENDARY_CAPTURE_RATE:3},G:()=>raw.adv,a:{},ue:()=>()=>roll};
 const shoot=vm.runInNewContext(src.slice(i,j)+';Ra',ctx),target=raw.adv.battle.enemies[0];
 const success=shoot(target),estimate=seen.queue.items[0].seenOdds;
 assert.equal(success.prob,estimate);assert.equal(success.success,estimate>0);if(estimate>0)assert(success.candy);
 roll=.999999;assert.equal(shoot(target).success,false);
 duplicate=true;const direct=shoot(target);
 assert.equal(direct.ball,null);assert.equal(direct.success,true);assert(direct.candy);
 raw.adv.battle=null;
 assert.equal(P.wildLockQueueReconcile(seen.queue,P.lockSnapshot(raw),W,null,{now:now+5000}).settled[0].rec.outcome,'pending');
 n++;
}
console.log('PASS public 0.6.32',n,'chance checks, successful duplicate or zero chance, failed and direct conversion.');
