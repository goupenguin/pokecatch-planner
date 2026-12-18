'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs');
global.self=global;
require('./core');require('./calc');
const snap={team:[1,2,3,4,5,6],seed:{id:10,since:4},mons:Array.from({length:8},(_,j)=>({i:j+1,u:j+1,w:'box',l:j===1?100:10,r:j===6?4:1}))};
const lines=[100,100,96,89,83,77],choose=s=>PCC.pilotPassengers162(s,lines,()=>true)?.changes[0]?.to;
assert.equal(choose(snap),7);
for(const edit of [{fav:true},{l:100},{l:5,w:'pension'},{w:'box',protected:true},{protected:false,fav:false,r:5},{r:4,l:60},{noEgg:true}]){
 Object.assign(snap.mons[7],edit);
 assert.equal(choose(snap),choose(structuredClone(snap)),JSON.stringify(edit));
}
console.log('PASS mutable passenger eligibility');
