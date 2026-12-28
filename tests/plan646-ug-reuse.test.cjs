'use strict';
const assert=require('node:assert/strict');
global.self=global.window=global;
for(const f of ['combat-core569','engine-data570','turn-order','core','calc','compute'])require('../chrome/'+f+'.js');
// Same 480-member workload as vx600, with the current 12-theme engine.
const gameData = Object.fromEntries(
  'dex species moves bloc wbstats evo boss xp live ug wild wx taste meta story route rewards whole403 shortlist403 endgame565 special'
    .split(' ').map(k => [k, require('../chrome/data/'+k+'.json')]));
const now=Date.parse('2026-12-27T02:00:00Z'),day=PCP.ugDate(now);
let clock=now;
Date.now=()=>clock;
// Synthetic late-game roster, deliberately spread across all six regions.
function fixture() {
  const mons = Array.from({length:480}, (_,j) => ({
    u:'u'+j, i:1+(j*317)%721, s:+(j%3===0), l:j<90?100:45+j%55, r:j<60?5:j%5, w:'box',
    taste:j<90?{n:3,h:'spe',up:{atk:20},sw:{}}:null
  }));
  return {
    seed:{id:'vx600d',since:1700000000000}, lastTick:now,
    dexCaught:Array.from({length:721},(_,i)=>i+1), dexShiny:mons.filter(m=>m.s).map(m=>m.i),
    mons, team:mons.slice(0,6).map(m=>m.u), autoSwitch:true,
    story:{unlocked:101,chapter:100,badges:['Maître Hoenn','Maître Kalos']},
    under:{day,sent:0,seq:123,extra:3,used:[],regionBlocked:[],slots:[],plates:8,gems:{}},
    elite:{150:{t:5,cx:{won:0,caught:0}}}, tower:{top:60,bp:500,paid:{}}, eventTeams:{}, items:{}
  };
}

const C=PCC,J=PCJ;
gameData.live.routes105=gameData.route;
C.setData(gameData); J.setData(gameData);
let count=0;
const pool=C.ugPool;
C.ugPool=function(...args){count++;return pool.apply(this,args)};
const job={k:'ugday',goal:'legend'};
function run(s,opts={},ver='test'){
  const t=performance.now(),n=count,r=J.run({...job,...opts},s,ver);
  const ms=performance.now()-t,calls=count-n;
  assert(r&&!r.err&&!r.over&&!r.budgetLimited&&r.route?.length===10);
  assert(PCP.ugRoster(s).matches({tag:'ugday',res:r},'ugday'));
  return {r,ms,calls};
}
const s=fixture(),base=run(s);
assert(base.calls>0);
console.log('cold',base.ms.toFixed(2),'ms',base.calls,'shortlists');
let extra=0;
for(const kind of ['same','money','xp','sugar']){
  const times=[];
  let calls=0;
  for(let i=0;i<6;i++){
    const a=structuredClone(s);
    if(kind==='money')a.money=i+1;
    if(kind==='xp')a.mons[90].x=i+1;
    if(kind==='sugar')a.items['exp-candy-s']=i+1;
    const out=run(a);
    times.push(out.ms);calls+=out.calls;
    assert.deepEqual(out.r,base.r,'same daily plan for '+kind);
  }
  extra+=calls;
  console.log(kind,times.sort((a,b)=>a-b)[3].toFixed(2),'ms median',calls,'shortlists');
}
assert.equal(extra,0,'irrelevant changes must not rerun dispatch or training');
