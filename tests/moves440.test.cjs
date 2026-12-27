'use strict';
const assert=require('node:assert/strict');
global.self=global;
for(const f of ['core','calc','compute'])require('../chrome/'+f);
const data=Object.fromEntries(['species','boss','xp','taste','evo','live','bloc','moves'].map(n=>[n,require('../chrome/data/'+n+'.json')]));
PCC.validateCombat(data);PCJ.setData(data);
const bid=73821,sh={bonus:m=>m.bonus};
// 0.6.341/0.6.342 rebalanced Legendary Mega Chroma (73821 c=[3.12,0.6144], -20% HP / -4% power).
// At Lv.100 bonus=.14 the mixed shiny team already saturates at ~98.6% without banning stun-spore;
// use Lv.99 bonus=.12 for the chroma audit checks so both bolt-strike restore and stun-spore ban remain mid-range (36% -> 81%).
const setup=(list,ban=[],chroma=false)=>({
  team:list.map((i,u)=>({i,u:String(u),l:chroma?99:100,s:true,r:5,bonus:chroma?.12:.14,b:u?[]:ban})),
  bid,status93:true,moves440:true,mode:{tier:5,chroma}
});
const plain=[644,74601,598,470,254,389],mixed=[644,74601,71,465,598,470];
function replay(team){
  const streams=[7353323,9713291].map(trialSeed=>PCC.bossWin(bid,team,sh,2000,{trialSeed}).win);
  return {streams,win:(streams[0]+streams[1])/2,n:4000};
}
let longest=0;
function check(spec){
  const before=structuredClone(spec),at=performance.now(),r=PCC.skillAudit(spec);
  longest=Math.max(longest,performance.now()-at);
  assert.deepEqual(spec,before,'must never change the owned lineup');
  // The audit restores the caller's mode. Set the independent replay
  // difficulty explicitly instead of relying on a leaked panel setting.
  PCC.setTiers(null);
  assert(PCC.setBattleMode(bid,spec.mode.tier,spec.mode.chroma));
  const team=structuredClone(spec.team);
  for(const {i,key,enable,name} of r.changes){
    const m=team[i],moves=PCP.plan98(m).moves;
    assert(moves.some(x=>x.key===key&&x.name===name),'must actually know '+key);
    assert.equal(m.b.includes(key),enable);
    m.b=enable?m.b.filter(x=>x!==key):m.b.concat(key);
    assert(data.moves.learn[m.i].some((ix,j,a)=>j%2&&a[j-1]<=m.l&&!data.moves.mv[ix][5]&&!m.b.includes(data.moves.mv[ix][0])),'must retain damage move');
  }
  assert.deepEqual(r.current,replay(spec.team));
  assert.deepEqual(r.open,replay(spec.team.map(m=>({...m,b:[]}))));
  assert.deepEqual(r.general,replay(spec.team.map(m=>({...m,b:PCP.plan98(m).target}))));
  assert.deepEqual(r.best,replay(team));
  assert.equal(r.from,r.current.win);
  assert.equal(r.to,r.best.win);
  if(r.changes.length){
    assert(r.to-r.from>=.02-1e-12);
    assert(r.best.streams.every((v,i)=>v>r.current.streams[i]));
  }else assert.equal(r.from,r.to);
  assert(r.checked<=100);
  return r;
}
const wrong=setup(plain,['bolt-strike']);
const r=check(wrong);
const chg440=r.changes.map(x=>[x.i,x.key,x.enable]);
assert.ok(chg440.some(([i,k,e])=>i===0&&k==='bolt-strike'&&e===true),'must restore bolt-strike: '+JSON.stringify(chg440));
// 0.6.33 rebalanced Primal Kyogre 73821 ([4.5,0.71] -> [3.9,0.64], grass 0.75x): 0.525 -> 0.916 (+39.1%).
assert(r.to>r.from+.35);
assert.deepEqual(check(wrong),r);
const fixed=check(setup(mixed,['bolt-strike'],true));
assert(fixed.changes.some(x=>x.key==='bolt-strike'&&x.enable));
assert(fixed.changes.some(x=>x.key==='stun-spore'&&!x.enable));
assert(fixed.to>.6);
const clean=check(setup(mixed,[],true));
assert(clean.to>clean.from+.2);
const unknown=setup(plain,['missing','bolt-strike']);unknown.team[0].l=7;
assert(!check(unknown).changes.some(x=>x.i===0));
const duplicate=setup([644,74601,71,71,598,470],[],true);
duplicate.team[3].s=false;
assert.throws(()=>PCC.skillAudit(duplicate),'elite raids use one per species');
const invalid=structuredClone(duplicate);
invalid.team[3].s=true;
assert.throws(()=>PCC.skillAudit(invalid));
assert(clean.simulated<clean.checked,'equivalent action sequences should share a battle');
const real=PCC.bossWin;
try{
  // A lucky screen never overrides either independent check.
  for(const [a,b,accept] of [[.49,.62,false],[.51,.52,false],[.52,.52,true]]){
    PCC.bossWin=(_bid,t,_sh,n,{trialSeed})=>{
      const restored=!t[0].b.includes('bolt-strike');
      const win=!restored?.5:trialSeed===7353323?a:trialSeed===9713291?b:.95;
      return {win,trial:{n}};
    };
    assert.equal(!!PCC.skillAudit(wrong).changes.length,accept);
  }
  PCC.bossWin=()=>({win:1,trial:{n:1}});
  assert.throws(()=>PCC.skillAudit(wrong),/复核未完成/);
}finally{PCC.bossWin=real}
assert(longest<20000);
console.log('PASS moves440',r.from,r.to,fixed.from,fixed.to,'longest ms',Math.round(longest));
