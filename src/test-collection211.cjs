'use strict';
process.env.TZ='Asia/Shanghai';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const load=file=>{const ctx={console};ctx.self=ctx;vm.runInNewContext(fs.readFileSync(file,'utf8'),ctx);return ctx.PCP};
const ref=process.argv[2]?load(process.argv[2]):null;
const PCP=load(path.join(__dirname,'core.js'));
const hour=3600000,start=Date.parse('2026-12-18T07:15:00+08:00');
const run=(p,t,roam)=>p.rotomRoutes.map(r=>p.rotomSchedule(r,t,roam));
const json=x=>JSON.stringify(x);
const roam={at:{243:{ch:52,until:start+25*60000},244:{ch:65,until:start+42*60000}},caught:[]};
if(ref){
  for(const zone of ['Asia/Shanghai','Asia/Tokyo','America/New_York']){
    process.env.TZ=zone;
    for(const base of [start,Date.parse('2027-03-14T06:40Z')]){
      const r={at:{243:{ch:52,until:base+25*60000},244:{ch:65,until:base+42*60000}},caught:[]};
      for(const t of [base,base+1,base+24*60000,base+25*60000,base+26*60000,base+42*60000,base+hour,base-1,base+24*hour])for(const wx of [null,r,{...r,caught:[243]}])assert.equal(json(run(PCP,t,wx)),json(run(ref,t,wx)),zone+' '+t);
    }
  }
}
process.env.TZ='Asia/Shanghai';
const source=fs.readFileSync(path.join(__dirname,'app.js'),'utf8');
const species=require('./data/species.json'),story=require('./data/story.json');
const ui={PCP,D:{species,story},SNAP:{dexCaught:[479,47902],dexShiny:[47902],wildGifts:{},story:{unlocked:49},roam},esc:String,wildName:id=>species.sp[id].n,sprImg:()=>''};
vm.runInNewContext(source.slice(source.indexOf('function rotomDex('),source.indexOf('function howToGet(')),ui);
let card=ui.rotomDex(start);
assert.match(card,/1\/6 异色/);assert.match(card,/未收集 · 5/);assert.match(card,/已收集 · 1/);assert.match(card,/电 \/ 水/);assert.match(card,/需完成对应事件/);assert.match(card,/章节未解锁/);
assert(!card.includes('data-rotom-id="47902"'));assert(card.includes('下一期'));
ui.SNAP={...ui.SNAP,dexShiny:PCP.rotomRoutes.map(r=>r.id)};card=ui.rotomDex(start);assert(card.includes('六种异色形态均已登记'));assert(!card.includes('data-rotom-id='));
const dexScope={DEXF:'both',dexDone:false,dexRegion:'',dexPriority:false,dexPage:0,dexQuery:'',collection:()=>({sets:{both:new Set([25]),held:new Set([25,26]),spark:new Set([25])},exact:{},all:[{id:25,key:'kanto',region:'关都'},{id:26,key:'kanto',region:'关都'}],goals:[]}),SNAP:{},D:{species},nm:id=>species.sp[id].n,esc:String,sprImg:()=>'',howToGet:id=>'GAP:'+id,collectionChecklist:()=>'',rotomDex:()=>''};
vm.runInNewContext(source.slice(source.indexOf('function dex(){'),source.indexOf('function fillCollectionAdvanced(')),dexScope);
const missing=dexScope.dex();assert(missing.includes('未收集 · 1'));assert(missing.includes('已收集 · 1'));assert(missing.includes('GAP:26'));assert(!missing.includes('GAP:25'));assert(missing.includes('data-collection-lazy'));
dexScope.dexDone=true;const done=dexScope.dex();assert(done.includes('皮卡丘'));assert(!done.includes('GAP:'));assert(!done.includes('缺异色</span>'));assert(!done.includes('雷丘'));
console.log('PASS Rotom forecast times, weather expiry, timezone, grouped exact registration, collection filtered completed view, lazy advanced tools');
if(ref){
 const times=[[],[]],pair=[ref,PCP];
 for(let round=0;round<9;round++)for(const i of round%2?[1,0]:[0,1]){
   const p=pair[i],base=start+(round+1)*24*hour,inputs=Array.from({length:60},(_,k)=>base+k*1000),r={at:{243:{ch:52,until:base+25*60000}},caught:[]};
   const t=process.cpuUsage();let result;
   for(const n of inputs) result=run(p,n,r);
   const u=process.cpuUsage(t);if(round>=2)times[i].push((u.user+u.system)/1000);
   assert.equal(json(result),json(run(ref,inputs.at(-1),r)));
 }
 const [a,b]=times.map(t=>t.sort((a,b)=>a-b)[3]);console.log(`Same-output six forms / 60 refreshes: ${a.toFixed(3)} → ${b.toFixed(3)} ms CPU (${((1-b/a)*100).toFixed(1)}% reduction)`);
 assert(b<a*.8,'same-output local 20% target');
}
