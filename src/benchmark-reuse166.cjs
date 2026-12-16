'use strict';
const fs=require('fs'),vm=require('vm'),path=require('path'),assert=require('node:assert/strict');
function load(dir){
 const c=vm.createContext({});c.window=c.self=c;
 for(const n of ['core','calc','giant','farm150'])vm.runInContext(fs.readFileSync(path.join(dir,n+'.js'),'utf8'),c);
 c.PCC.setData(Object.fromEntries(['species','bloc','evo'].map(k=>[k,JSON.parse(fs.readFileSync(path.join(dir,'data',k+'.json')))])));
 let scans=0;const fn=c.PCC.storyRoster;c.PCC.storyRoster=(...a)=>{scans++;return fn(...a)};
 const F=c.PCFarm150,t=Date.UTC(2026,11,16,5),p=F.config162({spent:1000,big:10,rare:4},'smart');
 return {scans:()=>scans,plan:s=>{const d=F.smart163(p,s,t);return [d.a.id,d.b.id,d.minutes,d.teams.get(d.a.id)[0].u].join()},rotate:s=>c.PCC.pilotPassengers162(s,[100,100,96,89,83,77],a=>c.PCC.teamLegal(a,c.PCC.BOSSRULE.plain),true)?.team.map(m=>m.u).join()};
}
const a=load(process.argv[2]),b=load(process.argv[3]||'chrome');
for(const n of [100,721])for(const mode of ['plan','rotate']){
 const mons=Array.from({length:n},(_,j)=>({i:j+1,u:j+1,r:5,l:j===1||j>=6&&j%2?100:42,w:'box',s:true}));
 mons[7].i=64602;
 const rows=Array.from({length:12},(_,i)=>({seed:{id:1,since:2},mons:mons.map(m=>({...m,x:i})),team:[1,2,3,4,5,6],story:{unlocked:101},dexCaught:[],dexShiny:[]}));
 const start=[a.scans(),b.scans()];
 for(const s of rows)assert.equal(a[mode](s),b[mode](s));
 const measure=c=>{const start=process.cpuUsage();for(let i=0;i<5;i++)for(const s of rows)c[mode](s);const d=process.cpuUsage(start);return (d.user+d.system)/1000};
 const x=[],y=[];for(let i=0;i<9;i++){if(i%2){x.push(measure(a));y.push(measure(b))}else{y.push(measure(b));x.push(measure(a))}}
 const med=r=>r.slice(2).sort((a,b)=>a-b)[3],u=med(x),v=med(y);
 console.log(n,mode,u,v,Math.round((1-v/u)*1000)/10,'scans',a.scans()-start[0],b.scans()-start[1]);
}
function eggCase(dir){
 const c=vm.createContext({});c.self=c;vm.runInContext(fs.readFileSync(path.join(dir,'core.js'),'utf8'),c);
 const s={seed:{id:23,since:17},eggLaid:14};
 return ()=>c.PCP.eggWindows(s).join();
}
const oldEgg=eggCase(process.argv[2]),newEgg=eggCase(process.argv[3]||'chrome');
assert.equal(oldEgg(),newEgg());
function time(fn){const t=process.cpuUsage();for(let i=0;i<1000;i++)fn();const m=process.cpuUsage(t);return (m.user+m.system)/1000}
const u=[],v=[];for(let i=0;i<9;i++){if(i%2){u.push(time(oldEgg));v.push(time(newEgg))}else{v.push(time(newEgg));u.push(time(oldEgg))}}
const med=r=>r.slice(2).sort((a,b)=>a-b)[3];console.log(1000,'eggs',med(u),med(v),Math.round((1-med(v)/med(u))*1000)/10);
