'use strict';
// Reproduce the actual offer filters, with a separately loaded earlier build
// when available. Never read a live box, trainer, friend list or game save.
const assert=require('node:assert/strict'),path=require('node:path');
const {sp}=require('../chrome/data/species.json');
global.self=global;
function load(root){
  require(path.resolve(root,'chrome/core.js'));
  return {...PCP};
}
const before=process.env.PCP_BASE689&&load(process.env.PCP_BASE689);
const now=load(path.resolve(__dirname,'..'));
const day='2026-12-30',slot=['a','b','c'];
const own=Array.from({length:1544},(_,i)=>({u:slot[i]||'m'+i,i:1+i%650,l:80,s:i%2,r:i%4,w:'box'}));
function snapshot(target,saved,mons=own){
  return {seed:{id:42,since:1},mons,story:{unlocked:101},eventTeams:{[target]:saved},
    under:{day,next:['flooded'],slots:[],extra:3,sent:0,used:{},regionBlocked:[]}};
}
const modes=['legacy','under:0','zone:386','zone:9071301','league:kanto','raid:johto'];
const cards=Array.from({length:8},(_,i)=>({uid:'f:demo'+(i>>1)+':x'+i,i:[149,248,445,130][i%4],l:95,r:4,s:i%2,bonus:15,tier:4}));
function verify(api,mode,s,selected,rows=cards,fl=null){
  return mode==='legacy'?api.ugLendOffers440(s,0,fl,rows,selected,sp,day):
    api.lendOffers472(s,mode,fl,rows,selected,sp,day);
}
let compared=0,matchedReads=0,baselineReads=0;
for(const mode of modes){
  const target=mode==='legacy'?'under:0':mode;
  let visits=0;
  const watched=own.map(m=>({get u(){visits++;return m.u}}));
  const s=snapshot(target,slot,watched);
  for(const api of [before,now].filter(Boolean)){
    visits=0;
    assert.equal(verify(api,mode,s,slot).length,cards.length,mode);
    if(api===now)matchedReads+=visits;
    else baselineReads+=visits;
    visits=0;
    assert.deepEqual(verify(api,mode,s,['a','c']),[],mode+' cannot skip an owned member');
    assert.equal(visits,own.length,'look up a mismatch only once per check');
    const released=snapshot(target,['a','gone1','gone2'],watched);
    visits=0;
    assert.equal(verify(api,mode,released,['a']).length,cards.length);
    assert.equal(visits,own.length);
    assert.deepEqual(verify(api,mode,s,['b','a','c']),[]);
    assert.deepEqual(verify(api,mode,s,['a','a','c']),[]);
    assert.deepEqual(verify(api,mode,s,slot,cards,{day:'2026-12-29'}),[]);
    const changing=snapshot(target,['a','b','c'],[{u:'a'},{u:'c'}]);
    assert.equal(verify(api,mode,changing,['a','c']).length,cards.length);
    changing.mons.push({u:'b'});
    assert.deepEqual(verify(api,mode,changing,['a','c']),[],'a later check must see returned members');
  }
  // Test numeric UIDs, removed guests, stale occupancy, order, quotas and
  // progression. Compare the complete result, including stats and loan identity.
  if(before)for(const saved of [[],slot,['a','f:demo:lost','c'],['a','missing','c'],[1,2,3],['a','b']]){
    for(const selected of [[],slot,['a'],['a','c'],['a','b'],['a','a'],['c','b','a'],['1','2','3'],['a','f:demo:lost','c']]){
      for(let k=0;k<7;k++){
        const v=snapshot(target,saved,[...own.slice(0,6),{u:1},{u:2},{u:3}]);
        const fl={day,counts:{},used:{}};
        const rows=cards.map(c=>({...c}));
        if(k===1)v.story.unlocked=10;
        if(k===2)fl.counts[now.inputHash('demo1')]=3;
        if(k===3)v.eventTeams['under:1']=[cards[1].uid];
        if(k===4)fl.used[now.inputHash(cards[2].uid)]=1;
        if(k===5)rows[0].locked=true;
        if(k===6)v.under.used[cards[3].uid]=1;
        assert.deepEqual(verify(now,mode,v,selected,rows,fl),verify(before,mode,v,selected,rows,fl));
        compared++;
      }
    }
  }
}
console.log('RESULT',JSON.stringify({modes:modes.length,compared,baselineReads,matchedReads}));
assert.equal(matchedReads,0,'identical slots must not enumerate the box');
if(process.argv.includes('--perf')){
  assert(before,'set PCP_BASE689 to the earlier build');
  const median=a=>a.sort((x,y)=>x-y)[a.length>>1];
  for(const mode of modes){
    const s=snapshot(mode==='legacy'?'under:0':mode,slot),samples=[[],[]];
    for(let i=0;i<8;i++)for(const k of [i%2,1-i%2]){
      const api=k?now:before,t=performance.now();
      let n=0;
      for(let j=0;j<800;j++)n+=verify(api,mode,s,slot).length;
      const ms=performance.now()-t;
      assert.equal(n,800*cards.length);
      if(i)samples[k].push(ms);
    }
    const [a,b]=samples.map(median);
    console.log('TIMING',mode,a.toFixed(2),b.toFixed(2),(100*b/a).toFixed(1)+'%');
  }
}
console.log('PASS unchanged slots, stale team and loan availability');
