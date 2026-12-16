const assert=require('node:assert/strict');
global.self=global;require('./core');
const D=Object.fromEntries(['species','wild','capture','wx','xp'].map(k=>[k,require('./data/'+k+'.json')]));
const t=Date.UTC(2026,11,15,12);
const s=PCP.slim({trainer:{id:'test',since:1},adv:{chapter:0,unlocked:101},team:['u'],mons:[{uid:'u',id:1,level:10,rank:0}]});
s.wildPace={ms:4000};s.wildN=0;s.money=0;
assert.equal(PCP.rarity8(0,.5,2000),null);
assert.deepEqual([.5,1,3,10,30,100].map(h=>PCP.rarity8(1,1,h*3600000).grade),['C','B','A','S','SS','SSS']);
const a=PCP.atlas8(s,D,t);
assert.equal(a.regions.length,6);assert(a.maps.length>20);
assert(a.maps.every(m=>m.expected<=m.count&&m.expected>0));
assert([...a.best.values()].every(x=>x.p>0&&x.p<=1.000001&&x.shiny.hours>x.normal.hours));
let r={days:[]};
for(let i=0;i<24;i++){
 s.story.chapter=i<12?0:1;
 s.mons[0].x=i*100;s.money+=i<12?10:20;s.wildN+=4;
 r=PCP.record8(r.days,r.b,s,D.xp,t+i*60000);
}
assert.equal(r.days.length,2);
assert.equal(r.days[0].xp,1100);assert.equal(r.days[1].gold,220);
s.story.chapter=0;
assert.equal(PCP.choice8(r.days,s,'gold'),1);assert.equal(PCP.choice8(r.days,s,'xp'),null);
s.story.unlocked=0;assert.equal(PCP.choice8(r.days,s,'gold'),null);
assert(!PCP.record8(r.days,r.b,s,D.xp,t+8*86400000).days.length);
console.log('PASS',a.maps.length,'chapters',a.best.size,'wild targets, daily samples and route thresholds');
require('./calc');
for(const [record,expected] of [[{},'initial'],[{mc:{caught:1}},'1'],[{got:{1:'capture'}},'1'],[{t:3},'4'],[{t:5,cx:{caught:1}},'done']]){
 const snap=PCP.slim({elite:{71501:record},mons:[],adv:{}});
 assert.equal(PCC.bossStage('boss|71501|6',snap),'71501:'+expected);
}
const fs=require('fs'),vm=require('vm'),src=fs.readFileSync(__dirname+'/game.js','utf8');
const ideal=['a','b','c','d','e','f'],alt=['g','b','c','d','e','f'];
const ctx={local36:null,ASKED:{},legend91:new Set(),SNAP:{mons:[...ideal,'g'].map(u=>({u,w:'box'}))},byTag:k=>k.startsWith('bossAlt')?{res:{team:alt}}:ctx.entry,entry:{res:{team:ideal,alt:{team:alt}}}};
vm.createContext(ctx);
vm.runInContext(src.slice(src.indexOf('  function recOf(f,'),src.indexOf('  // 描边层',src.indexOf('  function recOf(f,'))),ctx);
const pick=()=>ctx.recOf({k:'boss',bid:123});
assert.equal(pick().team,ideal);
ctx.SNAP.mons[0].w='under0';assert.equal(pick().team,alt);
delete ctx.entry.res.alt;assert.equal(pick().team,alt);
ctx.SNAP.mons[6].w='pension';assert.equal(pick(),null);
console.log('PASS Mega capture phases, boss availability, split alternative and stale candidates');
{
 const day=PCP.ugDate(),bosses={kanto:41,johto:177,hoenn:276,sinnoh:425,unova:561,kalos:661};
 const f=PCP.day8({v:1,day,raids:{days:{[day]:bosses},drawFrom:day,seed:'abc'}});
 const dex={...D,evo:require('./data/evo.json')};
 const report=(draw,more={})=>PCP.raids8({...s,program8:f,raidDaily:{draw},dexShiny:[41,42,169],...more},dex);
 assert.deepEqual(report().rows[0].family,[41,42,169]);
 assert.equal(report().rows[0].missing.length,0);
 const draw={day,reg:'kanto',regs:['kanto','johto']};
 assert.equal(report(draw).next,'johto');
 assert.match(report(draw).action,/建议重抽/);
 assert.equal(report({...draw,reg:'johto',rerolled:'kanto'}).next,null);
 assert.equal(report(null,{program8:{...f,seed:null}}).current,null);
 assert.equal(report(null,{program8:{...f,day:'2000-01-01'}}),null);
 const rank=(keys,again)=>keys.map(k=>{
   let h=2166136261n;
   for(const c of f.seed+'|'+s.seed.id+'|'+k+(again?'|reroll':''))h=((h^BigInt(c.charCodeAt(0)))*16777619n)&4294967295n;
   return [Number(h),k];
 }).sort(([x],[y])=>x-y)[0]?.[1]||null;
 for(let mask=1;mask<64;mask++){
   const keys=Object.keys(bosses).filter((k,i)=>mask&(1<<i));
   const first=rank(keys,false);
   assert.equal(PCP.order8(keys,f.seed,s.seed.id),first);
   assert.equal(report({day,reg:first,regs:keys}).next,rank(keys.filter(k=>k!==first),true));
 }
 console.log('PASS 63 raid pools / 57 rerolls, family, stale and locked state');
}
