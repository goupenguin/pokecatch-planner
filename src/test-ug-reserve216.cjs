'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs');
global.self=global;
require('./core.js');
const day=PCP.ugDate(),team=[1,'2',3,4,5,6],base={
 seed:{id:216,since:88},team,under:{day,used:{},extra:3,sent:0,next:['dark'],slots:[],regionBlocked:[]},
 mons:Array.from({length:12},(_,i)=>({u:i+1,w:'box',i:i+1,l:85,r:4})),
 zoneTeam218:['7']
};
const a=PCP.ugRoster(base),live={...base,nightTeam216:team},b=PCP.ugRoster(live);
assert(a.valid([1,2,3],0));
assert(!b.valid(['1',8,9],0));
assert.match(b.reason('1',0),/车头/);
assert.match(b.reason(2,0),/乘客/);
assert.match(b.reason(7,0),/首领/);
assert.deepEqual(b.pool('dark').map(m=>m.u),[8,9,10,11,12]);
assert(b.valid(['8',9,10],0));
assert.notEqual(a.stamp(),b.stamp());
const swapped=PCP.ugRoster({...live,nightTeam216:[8,2,3,4,5,6]});
assert(swapped.valid([1,9,10],0)&&!swapped.valid([8,9,10],0));
assert.notEqual(swapped.stamp(),b.stamp());
assert.equal(a.stamp(),PCP.ugRoster(base).stamp());
const src=fs.readFileSync(__dirname+'/game.js','utf8');
const from=src.indexOf('activeShift216=s=>'),to=src.indexOf('stopShift216=p=>',from);
assert(from>0&&to>from);
const pilot7={saved216:['xp'],on:true,owner:PCP.ugOwner(base),end:2000};
const active=new Function('pilot7','Date','let activeShift216;'+src.slice(from,to)+'return activeShift216')(pilot7,{now:()=>1000});
assert.equal(active(base),pilot7);
assert(!active({...base,seed:{id:217,since:88}}));
for(const fields of [{on:false},{saved216:null},{end:1000},{end:999}]){
 const old={...pilot7};Object.assign(pilot7,fields);assert(!active(base));Object.assign(pilot7,old);
}
console.log('UG reserved party, substitution, cache, deadline, account, legacy and pause OK');
