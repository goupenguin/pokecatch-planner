const fs=require('fs'),path=require('path'),vm=require('vm'),assert=require('assert');
const root=path.resolve(__dirname,'..'),raw=fs.readFileSync(path.join(root,'save/save-real.json'),'utf8'),fixture=JSON.parse(raw);
function load(file){let clock=0,calls=0,msg;const DateMock=class extends Date{constructor(...a){super(...(a.length?a:[clock]))}static now(){return clock}};const c={console,Date:DateMock,Intl,Math,Map,Set,JSON,Array,Object,String,Number,Promise};c.self=c;c.globalThis=c;vm.createContext(c);vm.runInContext(fs.readFileSync(path.join(__dirname,'core.js'),'utf8'),c);vm.runInContext(fs.readFileSync(path.join(__dirname,'calc.js'),'utf8'),c);c.importScripts=()=>{};c.fetch=url=>Promise.resolve({json:()=>Promise.resolve(JSON.parse(fs.readFileSync(path.join(__dirname,'data',path.basename(url)),'utf8')))});c.countWild=()=>calls++;c.postMessage=x=>msg=JSON.parse(JSON.stringify(x));const src=fs.readFileSync(file,'utf8').replace('function wildPredict(S0,done){','function wildPredict(S0,done){countWild();');vm.runInContext(src,c);return {c,get:()=>msg,calls:()=>calls,setClock:x=>clock=x}}
async function run(file,inputs){const w=load(file),out=[],cpu=process.cpuUsage(),start=performance.now();for(let i=0;i<inputs.length;i++){const x=inputs[i];w.setClock(x.clock);await w.c.onmessage({data:{type:'save',id:i,raw:x.raw,active:x.active,device:'bench',why:'bench'}});const result=w.get();assert.equal(result.type,'result',result.message);out.push(result)}const usage=process.cpuUsage(cpu);return {out,wildCalls:w.calls(),wallMs:+(performance.now()-start).toFixed(1),cpuMs:+((usage.user+usage.system)/1000).toFixed(1)}}
(async()=>{const start=1796940000000, inputs=[];for(let i=0;i<120;i++){const a=structuredClone(fixture);a.updatedAt=start+i;
 // Keep the independent pension clock fixed across the cache refresh.
 a.pension={...a.pension,tick:a.pension?.tick||start};a.buffs={...(a.buffs||{}),wave10:{key:'starf-berry',until:start+45000}};if(i>=100)a.wildN=(+a.wildN||0)+1;inputs.push({raw:JSON.stringify(a),clock:start+i*1000+(i>=80?3600000:0),active:i%13!==0})}
// 2.0.26 reuses stale bossNight/bossWeather across the hour if only updatedAt
// changes. Invalidate its root-JSON cache at the transition using insignificant
// whitespace. The candidate must handle the unchanged input without this hint.
const reference=inputs.map((x,i)=>i>=80?{...x,raw:x.raw+' '}:x);
const before=await run(path.join(root,'baseline-2.0.26/save-worker.js'),reference),after=await run(path.join(__dirname,'save-worker.js'),inputs);for(const i of [79,80,99]){
  const hour=new Date(inputs[i].clock).getHours();
  if(fixture.adv?.chapter!==0||fixture.adv?.unlocked)
    assert.equal(after.out[i].snapshot.bossNight,hour>=20||hour<8,'fresh page clock '+i);
}
assert.deepStrictEqual(after.out,before.out,'complete worker outputs');assert(before.wildCalls>0&&after.wildCalls>0,'instrument both prediction streams');delete before.out;delete after.out;console.log(JSON.stringify({fixtureBytes:Buffer.byteLength(raw),variants:inputs.length,before,after}))})().catch(e=>{console.error(e.stack);process.exitCode=1});
