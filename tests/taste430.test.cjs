'use strict';
const assert=require('node:assert/strict');
global.self=global;require('../chrome/core');require('../chrome/calc');
const D=Object.fromEntries(['live','taste','species','bloc'].map(k=>[k,require('../chrome/data/'+k+'.json')]));
PCC.setData(D);
const seed={id:22,since:11},s={seed,items:{'mystery-candy':2,'taste-spicy':13}};
const goal={plus:'atk',minus:'spa'};
const m={i:1,u:123,r:3,l:88,td:0};
const advice=x=>PCP.careTaste(x,s,goal,D);
const expected={next:{up:'atk',h:'spd'},first:{n:4,up:'spe',fill:25},both:{n:12,up:'atk',fill:16}};
assert.deepEqual(PCC.tasteRoute(m,seed,D.live.key,'atk','spa'),expected);
const doc=advice(m);
assert.equal(doc.preview.length,3);
assert.deepEqual(doc.preview[0],expected.next);
assert.equal(doc.first.n,4);assert.equal(doc.both.n,12);
assert.match(doc.tip,/彩虹.*4/);assert.match(doc.tip,/缺.*2/);
for(const h of ['def','spe','spa']){
 const full={...m,taste:{h,up:{atk:25},n:20}};
 const r=advice(full);assert(r.keep);assert.match(r.tip,/已满/);
 assert.doesNotMatch(r.short,/彩虹 ×/);
 assert(!r.lines.some(t=>t.includes('喂满')||t.includes('再用')));
 assert.equal(r.preview.length,3);
 assert(r.preview[0].h!==h);
}
const rolling={...m,taste:{h:'spa',up:{atk:9.0377},n:44}};
const yes=advice(rolling);
assert.equal(yes.first.n,0);assert.equal(yes.first.fill,16);assert.match(yes.tip,/16/);
assert.equal(yes.preview.length,3);
assert.deepEqual(advice({...rolling,td:undefined}).preview,[]);
const stats=['atk','def','spa','spd','spe'];let checks=0,hit=0;
for(let id=1;id<=60;id++){
 let current={...m,u:id},step=0;
 const roll=PCP.mkRoll(D.live.key,seed.since,seed.id);
 for(;step<20;step++){
   const r=advice(current);let h=current.taste?.h;
   for(let j=0;j<3;j++){
     const at=step+j;
     const pick=(skip,k)=>{const choices=stats.filter(y=>y!==skip);return choices[Math.floor(roll('taste',id+':'+at,k)*choices.length)]};
     h=pick(h,0);const up=pick(h,1);
     assert.deepEqual(r.preview[j],{up,h});checks++;
   }
   const next=r.preview[0];
   if(r.first?.n===1||r.first?.n===2)hit++;
   current={...current,td:step+1,taste:{h:next.h,up:{[next.up]:9.0377},n:0}};
 }
}
assert(hit>100);
console.log('PASS taste forecast',checks,'successive draws,',hit,'within two, full attack protected, missing counter, same routes and stock');
