'use strict';
const assert=require('node:assert/strict');
const file=process.argv[2]||process.env.PCP_PUBLIC_APP;
if(!file){console.log('SKIP ARC866 requires a pinned 0.6.41 client');process.exit(0)}
const client=require('./client673.cjs').client(file);
assert.equal(client.rules641,true);
const A=require('../scripts/audit-official569.cjs').loadOfficialBundle(file).win;
const W=A.WorldBoss;
A.Game.load();A.location.hostname='localhost';
global.self=global.window=global;
require('../chrome/core');
const D={species:require('../chrome/data/species.json'),eventRules569:require('../chrome/data/event-rules569.json')};
const ev=D.eventRules569.upcomingEvents.find(e=>e.id.startsWith('world-boss-arceus'));
const first=Date.parse(ev.firstEditionAt),start=Date.parse(ev.effectiveAt);
let now=start+3600000;
const s2={at:start+5000,hp:900,dealt:300},ed={n:9,fallAt:start+4000,s2},cache={first,ed,at:now};
assert(W.useSource({get:()=>cache,now:()=>now}));
assert.equal(W.editionAt(first,start),9);
let calendars=0,trios=0;
for(let n=9;n<=65;n++)for(const dt of [-1,0,1,3*864e5]){
  const t=W.startOf(first,n)+dt;
  if(t>=start){
    assert.equal(PCP.worldCalendar866(undefined,ev,t).n,W.editionAt(first,t));
    calendars++;
  }
}
const keys=Object.keys(A.TYPES);
const check=()=>{
  const ours=PCP.worldState736({},cache,now),official=W.second();
  assert.equal(ours.type,official.type);
  for(const k of ['hp','left','bars','barsLeft'])assert.equal(ours.shield[k],official[k]);
  assert.deepEqual(PCP.worldTips866(ours,D),Array.from(W.trioTips()||[]));
};
for(const a of keys)for(const b of keys)for(const c of keys){
  if(a===b||b===c||a===c)continue;
  s2.types=[a,b,c];check();trios++;
}
s2.tips=[493,49317,999999,1,2,3,4,5,6,7,8,9,10,11,12,13];check();
s2.types[2]=null;check();
for(const d of [0,299,300,301,599,600,601,900]){
  s2.dealt=d;check();
}
console.log('PASS ARC866 public',client.version,trios,'ordered trios,',calendars,'calendar checks, partial reveals, official overrides, HP boundaries');
