'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
global.self=global;
require('../chrome/core.js');
const raw=(c,unlocked=84)=>({trainer:{id:1,since:2},adv:{unlocked,chapter:1},casino:c});
const view=(c,unlocked)=>PCP.casinoAnalyze(PCP.slim(raw(c,unlocked)),{tab:'pachi'}).pachi;

test('skip claimed tiers and reset stale gauge even across wraparound',()=>{
  const next=view({got:[0,2,3],stage:2,gauge:49000});
  assert.equal(next.target.id,707);
  assert.equal(next.gauge,0);
  assert.equal(next.needBalls,40000);
  const wrap=view({got:[0,2,3,4],stage:4,gauge:500});
  assert.equal(wrap.target.id,233);
  assert.equal(wrap.needCoins,50000);
  assert.equal(view({got:[0,2],stage:1,gauge:49995}).needBalls,1);
});

test('a completed region stops, and the next region opens a new tier',()=>{
  const c={got:[0,1],stage:1,gauge:0,n:{paid:75000}};
  for(const [chapter,maxStages] of [[0,2],[47,2],[48,3],[66,4],[84,5]]){
    const row=view(c,chapter);
    assert.equal(row.maxStages,maxStages);
    assert.equal(row.complete,maxStages===2);
    assert.equal(row.needCoins,maxStages===2?0:100000);
  }
  assert.equal(view({...c,kFrom:0},1).maxStages,5);
  const all=view({got:[0,1,2,3,4],stage:4,gauge:0});
  assert.equal(all.needBalls,0);
  assert.equal(all.complete,true);
});

test('legacy paid totals use historical unlock boundaries only without got',()=>{
  const c={stage:1,gauge:25,zFrom:75000,mFrom:250000,kFrom:575000,n:{paid:575000}};
  const before=JSON.stringify(c);
  assert.equal(view(c).target.id,707);
  assert.equal(view(c).gauge,0);
  assert.equal(view({...c,got:[]}).target.id,233);
  assert.equal(view({...c,got:[]}).gauge,25);
  assert.equal(view({...c,n:{paid:1e12}}).complete,true);
  assert.equal(JSON.stringify(c),before);
});

test('free and paid shots share shotN, only a mystery hit advances mys',()=>{
  const initial={n:{paid:70,mys:6},got:[],gauge:70,stage:0,shotN:600};
  const shot=(change,trainer={id:1,since:2})=>PCP.slim({...raw({...initial,...change}),trainer});
  const a=shot({}),free=shot({shotN:601,fly:[{n:601,f:1}]}),paid=shot({shotN:602,gauge:75,n:{paid:75,mys:6}});
  const hit=shot({shotN:602,gauge:75,n:{paid:75,mys:7}});
  const list=s=>PCP.prizePreview221(s,'pachi');
  assert.deepEqual([a,free,paid,hit].map(s=>s.casino.shotN),[600,601,602,602]);
  assert.deepEqual(list(a),list(free));
  assert.deepEqual(list(a),list(paid));
  assert.deepEqual(list(a).slice(1),list(hit).slice(0,-1));
  assert.deepEqual([a,free,paid,hit].map(s=>PCP.casinoAnalyze(s,{tab:'pachi'}).pachi.needBalls),[4986,4986,4985,4985]);
  assert.notDeepEqual(list(a),list(shot({},{id:2,since:2})));
  assert.deepEqual(list({...a,linkSide:'from'}),[]);
});
