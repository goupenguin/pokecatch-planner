'use strict';
// #80. Synthetic snapshots only. An optional public build is inspected as text.
const assert=require('node:assert/strict'),fs=require('node:fs');
global.self=global;
require('../chrome/core.js');require('../chrome/tower.js');
const data=require('../chrome/data/rewards.json');
const floors=[80,150,200],regions=Object.keys(data.by);
const all=regions.flatMap(k=>data.by[k].eggs).sort((a,b)=>a-b);
const source=process.argv[2];
assert.deepEqual(data.floors,floors);
assert.equal(all.length,307);
assert.equal(new Set(all).size,307);
if(source){
 const js=fs.readFileSync(source,'utf8');
 assert(/0\.6\.(313|32)\b/.test(js)&&js.includes('SOLO:!0'));
 assert(js.includes('EGGS:[80,150,200]')&&js.includes('eggs||[])[0]'));
 assert(js.includes('eggServer&&')&&js.includes('.towerEgg({w:'));
 assert(js.includes('.fixedRoll("tower",')&&js.includes('137:[233],233:[474]'));
 const dex=js.slice(js.indexOf('a.POKEDEX=['),js.indexOf('a.EVOLUTIONS={'));
 const evo=js.slice(js.indexOf('a.EVOLUTIONS={'),js.indexOf('a.MOVES={'));
 const evolved=new Set(Array.from(evo.matchAll(/\bto:(\d+)/g),m=>+m[1]));
 // Two item-only links are removed from the ordinary evolutions table at load.
 evolved.delete(233);evolved.delete(474);
 const banned=new Set([...JSON.parse(js.match(/\bNO_EGG:(\[[^\]]+\])/)[1]),
   ...JSON.parse(js.match(/\bQUEST:(\[[^\]]+\])/)[1])]);
 const pool=dex.split('{id:').slice(1).filter(x=>/^\d+,name:/.test(x)&&parseInt(x)<=721&&
   !/\b(?:legendary|mythical):!0/.test(x)).map(x=>parseInt(x))
   .filter(id=>!evolved.has(id)&&!banned.has(id)).sort((a,b)=>a-b);
 assert.deepEqual(pool,all);
 console.log('PASS public',js.match(/0\.6\.(313|32)\b/)[0],'solo tower floors and 307 eligible base candidates');
}
const monday=Date.parse('2026-12-28T00:00:00Z');
const past=PCT.weekKey(monday-1),week=PCT.weekKey(monday);
assert.deepEqual([past,week],['2026-12-21','2026-12-28']);
const state=()=>({seed:{id:'synthetic',since:1},story:{unlocked:101,chapter:91},travelTo:regions,mons:[]});
const record=(w,f)=>({w,f});
const draw=(s,p,w=week)=>PCP.rewards174(s,p,data,w);
const labels=rows=>rows.map(x=>[x.w,x.f,x.waiting]);
const s=state(),p={eggs:[],paid:{[past]:200},best:{week:past,floor:200}};
assert.deepEqual(draw(s,p,past),[]);
assert.deepEqual(labels(draw(s,p)),floors.map(f=>[week,f,false]));
assert.equal(PCP.rewards174(s,p,{...data,solo:false},week),null);
for(const w of [week,null])assert.equal(PCP.rewards174({...s,eggServer:true},p,data,w),null);
const completed=draw(s,p);
p.eggs=[record(past,150),record(past,200),record(week,80)];
p.paid[week]=80;
const pending=draw(s,p);
assert.deepEqual(labels(pending),[[past,150,true],[past,200,true],[week,80,true],[week,150,false],[week,200,false]]);
assert.deepEqual(pending.slice(2).map(r=>r.id),completed.map(r=>r.id));
const before=structuredClone([s,p]),n=PCP.rewardStats174.draws;
for(let i=0;i<50;i++)assert.deepEqual(draw(s,p),pending);
assert.deepEqual([s,p],before);
assert.equal(PCP.rewardStats174.draws,n);
// A pending egg only carries its week and floor. Refresh the actual owned
// family pool after a receipt, never assume the next egg has already hatched.
const root=id=>data.roots[id]||id;
const shiny=i=>({i,reg:data.home[i],s:true});
for(let i=0;i<3;i++){
 const rows=draw(s,p),first=rows[0],held=s.mons.map(m=>root(m.i));
 assert.deepEqual(p.eggs[0],record(first.w,first.f));
 const eligible=all.filter(id=>!held.includes(root(id)));
 for(const row of rows){
  assert.equal(row.size,eligible.length);assert(eligible.includes(row.id));
 }
 assert.deepEqual(draw(s,p),rows,'no receipt must not consume any pending egg');
 p.eggs.shift();s.mons.push(shiny(first.id));
 const next=draw(s,p);
 assert(next.every(x=>x.id!==first.id&&x.size<first.size));
}
assert.deepEqual(labels(draw(s,p)),[[week,150,false],[week,200,false]]);
assert.equal(PCP.rewardStats174.draws,n,'week/floor rolls are reused, species pools are not');
p.paid[week]=200;assert.deepEqual(draw(s,p),[]);
assert.deepEqual(labels(draw(s,{eggs:[record(week,150)],paid:{[week]:80}})),[[week,150,true],[week,200,false]]);
const x=state();
x.mons=[{i:1,s:false},{i:2,s:true}];
const held=draw(x,{trades:[[4,'kanto']]});
assert(held.every(row=>row.size===305&&row.id!==1&&row.id!==4));
x.mons=[shiny(233)];assert(draw(x,{}).every(row=>row.size===305));
x.mons=[];x.story.unlocked=1;assert(draw(x,{}).every(row=>row.size===data.by.kanto.eggs.length));
x.mons=[...data.by.kanto.eggs.filter(i=>i!==1).map(shiny),shiny(2)];
assert(draw(x,{}).every(row=>row.id===1&&row.size===1),'prefer a missing species when every family is represented');
x.seed.id='another';const prior=PCP.rewardStats174.draws;draw(x,{});
assert.equal(PCP.rewardStats174.draws,prior+3);
console.log('PASS tower queue, receipts, changing family pool, week rollover, trades, account switch and 50 repeats without new draws');
