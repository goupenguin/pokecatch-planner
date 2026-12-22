'use strict';
const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
if(!process.argv[2])throw Error('Usage: node src/benchmark-ug252.cjs path/to/baseline/core.js');
const files=[process.argv[2],'chrome/core.js'];
function create(file){const c={console,atob,btoa,Date,Intl,Math,localStorage:{getItem:()=>null,setItem:()=>{}},setTimeout:()=>0,clearTimeout:()=>{}};c.globalThis=c;c.self=c;vm.createContext(c);vm.runInContext(fs.readFileSync(file,'utf8'),c);return c.PCP}
const states=Array.from({length:16},(_,i)=>({seed:{id:9,since:123},story:{unlocked:101},under:{seq:i,plateOpen:!!(i%2)}}));
const cases=states.map((s,i)=>[s,[1,75,100,150][i%4],500+i,0]);
const old=create(files[0]),cur=create(files[1]);for(const c of cases)assert.deepEqual(JSON.stringify(old.ugPreview(...c)),JSON.stringify(cur.ugPreview(...c)));
const times=[[],[]];for(let n=0;n<12;n++)for(const j of [n%2,1-n%2]){
 const P=[old,cur][j],t=process.hrtime.bigint();for(let k=0;k<100;k++)for(const c of cases)P.ugPreview(...c);
 if(n>1)times[j].push(Number(process.hrtime.bigint()-t)/1e6)
}
const med=a=>a.sort((x,y)=>x-y)[a.length>>1],ms=times.map(med);
console.log(JSON.stringify({samples:1600,medianMs:ms,reduction:1-ms[1]/ms[0],sameOutputs:true}));
