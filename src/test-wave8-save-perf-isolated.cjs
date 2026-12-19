// Offline worker-only parity and timings; not a measurement of total planner cost.
const fs=require('fs'),path=require('path'),vm=require('vm'),assert=require('assert');
const root=path.resolve(__dirname,'..'), raw=fs.readFileSync(path.join(root,'save/save-real.json'),'utf8');
const fixture=JSON.parse(raw), FixedDate=class extends Date{constructor(...a){super(...(a.length?a:[1796940000000]))}static now(){return 1796940000000}};
function load(dir){let parses=0;const J={parse(...args){parses++;return JSON.parse(...args)},stringify:JSON.stringify};const c={console,Date:FixedDate,Intl,Math,Map,Set,JSON:J,Array,Object,String,Number,Promise};c.self=c;c.globalThis=c;vm.createContext(c);vm.runInContext(fs.readFileSync(path.join(__dirname,'core.js'),'utf8'),c);vm.runInContext(fs.readFileSync(path.join(__dirname,'calc.js'),'utf8'),c);c.importScripts=()=>{};const data={};for(const n of ['live','wild','species','wx','xp'])data[n]=JSON.parse(fs.readFileSync(path.join(dir,'data',n+'.json'),'utf8'));c.fetch=url=>Promise.resolve({json:()=>Promise.resolve(data[path.basename(url,'.json')])});let msg;c.postMessage=x=>msg=x;vm.runInContext(fs.readFileSync(path.join(dir,'save-worker.js'),'utf8'),c);return {c,get:()=>msg,parses:()=>parses}}
async function run(dir,variants){const w=load(dir),out=[];const cpu=process.cpuUsage(),t=performance.now();for(let i=0;i<variants.length;i++){await w.c.onmessage({data:{type:'save',id:i,raw:variants[i],active:true,device:'bench',why:'bench'}});const x=w.get();assert.equal(x.type,'result',x.message);out.push(require('node:crypto').createHash('sha256').update(JSON.stringify(x)).digest('hex'))}const used=process.cpuUsage(cpu);return {wallMs:+(performance.now()-t).toFixed(1),cpuMs:+((used.user+used.system)/1000).toFixed(1),parses:w.parses(),out}}
(async()=>{
 const updated=[];for(let i=0;i<100;i++){const s=structuredClone(fixture);s.updatedAt=1796940000000+i;updated.push(JSON.stringify(s))}
 const mixed=[];for(let i=0;i<100;i++){const s=structuredClone(fixture);s.updatedAt=1796940000000+i;s.stats.battles+=Math.floor(i/10);s.wildN+=Math.floor(i/10);if(s.adv.battle?.enemies?.[0])s.adv.battle.enemies[0].hp=58-Math.floor(i/10);mixed.push(JSON.stringify(s))}
 for(const [name,inputs] of [['updatedAt only',updated],['mixed actual fields',mixed]]){const before=await run(require('./previous213.cjs'),inputs),after=await run(__dirname,inputs);assert.deepStrictEqual(after.out,before.out,`${name}: complete worker output differs`);delete before.out;delete after.out;console.log(JSON.stringify({scenario:name,variants:inputs.length,fixtureBytes:Buffer.byteLength(raw),before,after}));}
 // Nested names, whitespace, numeric notation, and mutations outside updatedAt.
 const cases=[
   '{"nested":{"updatedAt":1},"updatedAt":3,"adv":{"node":1}}',
   '{"nested":{"updatedAt":1},"updatedAt":-2.4e+5,"adv":{"node":1}}',
   '{"nested":{"updatedAt":2},"updatedAt":-2.4e+5,"adv":{"node":1}}',
   '{"nested":{"updatedAt":2},"updatedAt":-2.4e+5,"adv":{"node":2}}',
   '{"note":"escaped \\\"updatedAt\\\":3","updatedAt":7}',
   '{"note":"escaped \\\"updatedAt\\\":3","updatedAt":8}',
   '{"updatedAt":1,"updatedAt":2}', '{"updatedAt":3,"updatedAt":2}',
   '{"adv":{"node":4}}'
 ];
 const before=await run(require('./previous213.cjs'),cases),after=await run(__dirname,cases);assert.deepStrictEqual(after.out,before.out);console.log('Edge cases: complete worker outputs match');
})().catch(e=>{console.error(e.stack);process.exitCode=1});

