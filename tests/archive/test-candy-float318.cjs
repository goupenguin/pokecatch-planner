'use strict';
const assert=require('node:assert/strict');
global.self=global;
require('./core.js');
require('./calc.js');
const D=Object.fromEntries(['live','bloc','species'].map(n=>[n,require('./data/'+n+'.json')]));
PCC.setData(D);

const base={
  story:{unlocked:101,chapter:101,badges:['Maître Kalos']},
  travelTo:['johto','hoenn','sinnoh','unova','kalos'],
  team:[1],
  mons:[{u:1,i:6,l:70,x:0,r:3,w:'box',s:1,fav:1}]
};
const items=stock=>({
  'rare-candy':stock.rare,'exp-candy-big':stock.big,'exp-candy-xl':stock.xl,
  'exp-candy-m':stock.m||0,'exp-candy-s':stock.s||0
});
const plan=stock=>PCC.candyPlan({...base,items:items(stock)},D,'smart');
const yellow=PCC.YELLOW, red=rank=>rank<2?100:PCC.RED[rank];

function checkLines(lines,label){
  assert.equal(lines.length,6,label+' has 6 ranks');
  for(let r=0;r<6;r++){
    assert.equal(Number.isInteger(lines[r]),true,label+' rank '+r+' integer');
    assert(lines[r]>=5&&lines[r]<=100,label+' rank '+r+' in 5..100');
  }
}

const abundant=plan({rare:92,big:27,xl:20,m:2,s:0});
const balanced=plan({rare:6,big:30,xl:30,m:0,s:0});
const scarce=plan({rare:3,big:80,xl:80,m:40,s:40});
const zeroRare=plan({rare:0,big:80,xl:80,m:40,s:40});
const zeroRarePoor=plan({rare:0,big:2,xl:2,m:0,s:0});
const zeroXp=plan({rare:40,big:0,xl:0,m:0,s:0});
const zeroXpFew=plan({rare:8,big:0,xl:0,m:0,s:0});
const zeroBoth=plan({rare:0,big:0,xl:0,m:0,s:0});
const manyPending=PCC.candyPlan({
  ...base,
  items:items({rare:92,big:27,xl:20,m:2,s:0}),
  mons:Array.from({length:12},(_,i)=>({u:i+1,i:6,l:70,x:0,r:3,w:'box',s:1,fav:1}))
},D,'smart');

for(const [label,p] of Object.entries({abundant,balanced,scarce,zeroRare,zeroRarePoor,zeroXp,zeroXpFew,zeroBoth,manyPending})){
  checkLines(p.lines,label);
}

for(let r=0;r<6;r++){
  assert(abundant.lines[r]<=yellow[r]-3,'abundant rare floats rank '+r+' down from yellow');
  assert(scarce.lines[r]>=yellow[r],'scarce rare floats rank '+r+' up to or above yellow');
  assert(zeroRare.lines[r]>=red(r),'zero rare stays at or above red for rank '+r);
  assert(zeroXp.lines[r]>=60,'zero XP with 40 rare never starts below remaining rare coverage');
  assert(zeroXpFew.lines[r]>=92,'zero XP with 8 rare never starts below 92');
}
assert.deepEqual(zeroBoth.lines,yellow,'zero stock keeps the yellow reference');
assert(abundant.lines[5]<scarce.lines[5],'rank 5 abundant line sits below scarce line');
assert(abundant.lines[0]<zeroRare.lines[0],'rank 0 abundant line sits below zero-rare line');
for(let r=0;r<6;r++){
  assert(Math.abs(balanced.lines[r]-yellow[r])<=7,'balanced rank '+r+' stays near yellow');
  assert(manyPending.lines[r]>=abundant.lines[r],'pending demand does not float rank '+r+' further down');
}

const rules=abundant.rules;
for(let r=0;r<6;r++){
  const line=zeroRare.lines[r];
  const need=PCC.candyXpTo({l:line,x:0,r},100,rules);
  const xp=80*rules.amount.big+80*rules.amount.xl+40*rules.amount.m+40*rules.amount.s;
  assert(need<=xp,'zero rare rank '+r+' start Lv.'+line+' is covered by XP candies');
  const rec=PCC.candyRecipeFor({l:line,x:0,r},line,zeroRare.stock,rules,true);
  assert(rec,'zero rare rank '+r+' recipe exists at the floating line');
}

assert.deepEqual(PCC.candyPlan({...base,items:items({rare:92,big:27,xl:20,m:2})},D,'yellow').lines,yellow);
assert.deepEqual(PCC.candyPlan({...base,items:items({rare:92,big:27,xl:20,m:2})},D,'red').lines,[null,null,96,89,83,77]);

const cache=PCC.smartCandyCache();
const snap={...base,items:items({rare:92,big:27,xl:20,m:2})};
assert.deepEqual(cache(snap,D).lines,abundant.lines);
snap.items['rare-candy']=3;
snap.items['exp-candy-big']=80;
snap.items['exp-candy-xl']=80;
assert.deepEqual(cache(snap,D).lines,scarce.lines,'cache follows inventory changes');

console.log('PASS smart floating candy lines',{
  abundant:abundant.lines,balanced:balanced.lines,scarce:scarce.lines,
  zeroRare:zeroRare.lines,zeroXp:zeroXp.lines,zeroBoth:zeroBoth.lines
});
