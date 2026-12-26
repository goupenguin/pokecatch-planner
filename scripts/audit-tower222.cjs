'use strict';
// Local only. Input is an explicit read-only copy outside the checkout.
// Never log the raw input, filename, account identifiers or individual seeds.
// Send output to a private terminal. No network, game client or save writes.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
global.self=global;
function audit(file,engineDir,limit){
 const input=fs.realpathSync(file),root=fs.realpathSync(path.resolve(__dirname,'..'));
 assert(!input.startsWith(root+path.sep));
 const bytes=fs.readFileSync(input),raw=JSON.parse(bytes);
 assert(raw.trainer?.id!=null&&Array.isArray(raw.mons)&&Number.isSafeInteger(raw.lastTick)&&raw.lastTick>0);
 const engine=path.resolve(engineDir);
 if(require('node:fs').existsSync(path.join(engine,'combat-core569.js')))require(path.join(engine,'combat-core569.js'));
 require(path.join(engine,'core.js'));
 require(path.join(engine,'tower.js'));
 const snap={...PCP.slim(raw),lastTick:raw.lastTick};
 const week=PCT.weekKey(snap.lastTick);
 assert(snap.seed?.id===raw.trainer.id);
 const observed=raw.tower?.best?.week===week?raw.tower.best.floor:null;
 if(observed!=null)assert.equal(snap.tower?.bestFloor,observed);
 assert(Number.isSafeInteger(limit)&&limit>=11);
 const source=JSON.stringify(snap);
 const fresh={...snap,autoSwitch:true,towerSwitchAt:null};
 const session=PCT.trainingSession(fresh,week);
 const one=(s,i)=>PCT.run(s,week,i,null,Infinity,session);
 const first=one(fresh,1);
 const mons=new Map(snap.mons.map(m=>[m.u,m]));
 const incoming=PCT.pool(snap);
 const family=m=>PCT.group184(m.i);
 const groups=new Set(incoming.map(family));
 const rows=first.roster.map(u=>mons.get(u));
 assert.equal(groups.size,rows.length);
 assert.equal(new Set(rows.map(family)).size,groups.size);
 assert(rows.every(m=>groups.has(family(m))));
 assert(first.team.length<=6&&first.team.every(u=>first.roster.includes(u)));
 // Optional real-input form test. Filter two legal forms of one group
 // with 22/23 distinct peers, then compare the full pool independently.
 const other=incoming.find(m=>rows.some(x=>family(x)===family(m)&&x.i!==m.i));
 const formChecks=[];
 if(other&&rows.length>=24){
   const peer=rows.find(m=>family(m)===family(other));
   for(const count of [24,25]){
     const sample=[peer,other,...rows.filter(m=>family(m)!==family(peer)).slice(0,count-2)];
     const subset={...fresh,mons:sample};
     const result=PCT.run(subset,week,1);
     assert.equal(result.roster.length,count-1);
     assert.equal(result.roster.filter(u=>u===peer.u||u===other.u).length,1);
     assert.equal(new Set(result.team).size,result.team.length);
     assert(result.team.length<=6);
     formChecks.push([sample.length,result.roster.length,result.team.length]);
   }
 }
 const entered=new Set(first.entered.map(([u])=>u)),picked=[],seen=new Set();
 for(const m of PCT.trainingOrder(fresh,first)){
   if(!entered.has(m.u)||seen.has(family(m))||m.l<90)continue;
   seen.add(family(m));picked.push(m);
   if(picked.length===2)break;
 }
 assert.equal(picked.length,2);
 const options=[[],[picked[0]],[picked[1]],picked];
 const variants=options.map(ms=>({...fresh,mons:snap.mons.map(m=>ms.some(x=>x.u===m.u)?{...m,l:100,r:5}:m)}));
 variants.push({...fresh,autoSwitch:false},{...fresh,autoSwitch:false,towerSwitchAt:50});
 const values=variants.map(()=>[]),used=variants.map(()=>0);
 console.log(JSON.stringify({week,observed,formChecks,liveRun:!!raw.tower?.run,auto:snap.autoSwitch,
   eligiblePool:incoming.length,unique:rows.length,firstTeam:first.team.length,
   scenarios:['fresh','one','two','both','off','from50'],
   upgrades:picked.map(m=>({species:m.i,level:m.l,rank:m.r}))}));
 const summarize=(a,j)=>{
   const sorted=a.slice().sort((x,y)=>x-y),n=a.length;
   return {n,median:(sorted[(n-1)>>1]+sorted[n>>1])/2,low:sorted[0],high:sorted[n-1],
     hits:[195,200,205,210].map(k=>a.filter(x=>x>=k).length),
     pairedChange:a.reduce((s,x,i)=>s+x-values[0][i],0)/n,allEntered:used[j]};
 };
 for(let i=1;i<=limit;i++){
   for(let j=0;j<variants.length;j++){
     const res=i===1&&j===0?first:one(variants[j],i);
     assert(Number.isInteger(res.floor)&&res.floor>=0);
     assert.equal(res.roster.length,groups.size);
     if(options[j]?.length&&options[j].every(m=>res.entered.some(([u])=>u===m.u)))used[j]++;
     values[j].push(res.floor);
   }
   if(i===1||i===11||i===limit)console.log(JSON.stringify(values.map(summarize)));
 }
 assert.equal(source,JSON.stringify(snap));
 assert(fs.readFileSync(input).equals(bytes));
 console.log('PASS read-only paired replay. No live floor history inferred.');
}
try{audit(process.argv[2],process.argv[3]||path.join(__dirname,'../chrome'),Number(process.argv[4]||11))}
catch(e){console.error('Tower audit incomplete',e.name,e.stack?.match(/audit-tower222\.cjs:(\d+)/)?.[1]);process.exitCode=1}
