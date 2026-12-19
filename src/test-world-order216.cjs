'use strict';
// Independent reference from the original full stable sort, including
// rejected candidates. No generated team enters the game.
const assert=require('node:assert/strict'),fs=require('node:fs');
global.self=global;require('./core.js');require('./calc.js');
const game=fs.readFileSync(__dirname+'/game.js','utf8');
const a=game.indexOf('  function recOf(f,'),b=game.indexOf('  // 描边层',a);
assert(a>0&&b>a);
const stats=require('./data/wbstats.json'),species=require('./data/species.json');
const sp=species.sp;PCC.setData({species});
const snap={mons:[],wbUsed:[]};
const pick=Function('PCC','SNAP','worldStats','SP',game.slice(a,b)+'; return recOf')(PCC,snap,stats,sp);
function reference(f,eligible=snap.mons){
 const used=new Set(f.capture?[]:snap.wbUsed.map(String)),team=[],pool=[];
 for(const m of eligible){
   if(m.w&&m.w!=='box'||used.has(String(m.u))||f.locked.has(String(m.u)))continue;
   const st=stats[m.i]||stats[sp[m.i]?.b];if(!st)continue;
   const types=sp[m.i]?.t||[],power=Math.floor((Math.floor(2*Math.max(...st)*m.l/100)+5)*(m.s?1.1:1)*1.15**(m.r||0));
   const score=f.capture?power*(types.includes('Fighting')?2:1)*(types.includes('Ghost')?0.6:1):power;
   pool.push({m,score});
 }
 pool.sort((a,b)=>b.score-a.score);
 for(const {m} of pool){if(PCC.canAdd(team,m,PCC.BOSSRULE.plain))team.push(m);if(team.length===6)break}
 return team.length===6?{team:team.map(m=>m.u)}:null;
}
const ids=Object.keys(sp).map(Number);
let seed=216,count=0;
const random=n=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)%n);
for(const n of [0,5,6,20,150,721,1800]){
 for(let round=0;round<20;round++){
   const tied=round%4===0;
   snap.mons=Array.from({length:n},(_,i)=>({u:i+1,i:round===1?25:ids[random(ids.length)],s:!tied&&random(2)===0,l:tied?100:1+random(100),r:tied?3:random(6),w:i%17?'box':'under0'}));
   snap.wbUsed=snap.mons.filter(()=>random(5)===0).map(x=>x.u);
   const locked=new Set(snap.mons.filter(()=>random(8)===0).map(x=>String(x.u)));
   for(const capture of [false,true])for(const eligible of [undefined,snap.mons.filter(m=>m.u%2)]){
     const f={k:'world',capture,locked};
     assert.deepEqual(pick(f,eligible),reference(f,eligible));count++;
   }
 }
}
console.log('PASS world order, shield, capture, equal-score forms and missing seats',count);
