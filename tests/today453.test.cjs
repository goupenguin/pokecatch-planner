'use strict';
const assert=require('node:assert/strict');
global.self=global;
for(const path of ['core','calc','cf','bloc','graduation403','grad-view403'])require('../chrome/'+path+'.js');
const {PCF:F,PCGraduateView:V,PCC:C}=global;
const D={};
for(const k of ['species','bloc','evo','moves','live','taste','xp'])D[k]=require('../chrome/data/'+k+'.json');
C.setData(D);F.set(D.bloc,D.moves,D.species,D.evo);
const team=[74481,64601,464,639,48701,485,638,471,68,716].map(i=>({i,u:'m'+i,l:90,r:4,w:'box',s:0}));
const uids=t=>t.map(m=>m.u),own=team.slice(0,6);
const trial=F.shortlist314({mons:team,seed:{id:1,since:2},under:{gems:{}}},{team:uids(own),top314:uids(team),type:'dragon',maxDex:721},{},PCP.ugDate());
for(const challenger of team.slice(6,8)){
  for(const {team:t} of F.swaps450(own,challenger))assert(trial.some(x=>x.join()===uids(t).join()));
}
assert.equal(new Set(trial.map(t=>t.join())).size,trial.length);
for(const candy of [true,false]){
  const job={kind:candy?'candy':'bloc',taste:'atk',left:2};
  const gate=candy?90:10,n=candy?12:2;
  const before={n,gate,team:candy?own:team,score:gate-0.7,got:10,rb:1,pay:{'rare-candy':10,'exp-candy-big':3},reward:30,hits:0};
  const keys=team.map(m=>m.i+':0');
  const row=(which,gain,inc,hits=0,missing=false)=>{
    const m=team[which[0]],a={...before,score:before.score+gain,hits,got:10+inc,
      reward:candy?30+inc:inc,rainbow:0,improves:inc>0,modeled:missing,
      pay:{'rare-candy':10+inc,'exp-candy-big':3}};
    return {key:keys[which[0]],keys:which.map(i=>keys[i]),can:!missing,now:missing?null:m,
      baseline:before,after:a,modeled:missing};
  };
  const one=row([0],.4,0),two=row([0,1],1.2,2,2),three=row([0,1,2],1.5,2,2);
  const singles=[one,row([1],.2,0),row([2],.1,0),row([3],3,3,2,true),{...row([4],6,4,2,true),future:true}];
  const select=(joint,rows=singles)=>V.today453(job,before,n,gate,rows,joint,keys.slice(0,3));
  const a=select([two,three]);
  assert.equal(a.tier.x,two);assert.equal(a.best.x,two);
  assert.equal(a.best.total[candy?'rare-candy':'红·辣'],4);
  assert.deepEqual(a.steps.map(x=>x.keys.length),[1,2,3]);
  assert.equal(a.acquire.x,singles[3]);
  assert.equal(select([]).best,undefined);
  const mismatch=structuredClone(two);mismatch.after.team[1].u='borrowed';
  assert.equal(select([mismatch]).best,undefined);
  const loss=structuredClone(two);loss.after.rb=0;loss.after.pay['exp-candy-big']=2;
  assert.equal(select([loss]).best,undefined);
  for(const patch of [{n:n-1},{gate:gate+1},{score:NaN},{screen:true}]){
    assert.equal(select([{...two,after:{...two.after,...patch}}]).best,undefined);
  }
}
console.log('PASS current team, both reserves, combined upgrades, remaining payouts, same reward, lost rewards, stale and future builds');
