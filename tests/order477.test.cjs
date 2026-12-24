'use strict';
// Verify the official transaction and the shipped receipt reader.
const fs=require('node:fs'),assert=require('node:assert/strict'),vm=require('node:vm');
const read=p=>fs.readFileSync(__dirname+'/'+p,'utf8').replace(/\r\n/g,'\n');
const official=fs.readFileSync(process.env.PCP_PUBLIC_APP||require('node:path').join(process.env.PCP_OFFICIAL||'dist/official453','game440.js'),'utf8');
for(const text of official.includes('v0.6.32 ·')?[
  '_=()=>t().teamMons(t().eventTeam(Q)).filter(H).slice(0,r().TEAM)',
  'const L=U(),ge=_(),F=w(ge,L),q=Le()', 'q.runs=q.played===L.day?(q.runs??1)+1:1,q.played=L.day',
  'q.last={day:L.day,boss:L.boss,taste:L.taste,step:F.step','team:ge.map(me=>me.uid),at:t().time()},t().save()'
]:['X=()=>t().teamMons(t().eventTeam(te)).filter(H).slice(0,r().TEAM)',
  'const A=U(),fe=X(),j=P(fe,A),R=qe()', 'R.runs=R.played===A.day?(R.runs??1)+1:1,R.played=A.day',
  'R.last={day:A.day,boss:A.boss,taste:A.taste,step:j.step','team:fe.map(Z=>Z.uid),at:t().time()},t().save()'])
  assert(official.includes(text),text);
global.self=global;
for(const name of ['core.js','grad-view403.js']){
  const code=read('../chrome/'+name).replace('G.PCGraduateView={','G.PCGraduateView={scopeKey,blocTarget477,');
  vm.runInThisContext(code,{filename:name});
}
global.PCGraduate={key:m=>m.i,qualified:()=>true};
const V=PCGraduateView,at=Date.parse('2026-12-24T12:00:00Z'),day=PCP.ugDate(at);
const mons=Array.from({length:10},(_,i)=>({u:'m'+i,i:i+1})),ids=mons.map(m=>m.u);
const swapped=ids.slice();[swapped[1],swapped[2]]=[swapped[2],swapped[1]];
const last={at,day,boss:150,taste:'atk',step:2,team:swapped};
function job(runs,edit={},extra={}){
  const bloc={played:runs?day:null,runs,last:runs?{...last,...edit}:null,...extra};
  const snap=PCP.slim({trainer:{id:9,since:1},bloc,eventTeams:{bloc:ids}},{});snap.mons=mons;
  return {kind:'bloc',arg:150,taste:'atk',day,snap,used:runs,left:2-runs};
}
Date.now=()=>at-100;
const prior=job(0),target={key:V.scopeKey(prior),picked:[],team:mons,bloc477:V.blocTarget477(prior)};
Date.now=()=>at+100;
const audit=(j,t=target)=>V.audit441(j,t,m=>m.u);
const pending=(j,t)=>assert.deepEqual(audit(j,t),['方块上阵顺序待核']);
const diff=audit(job(1));
assert.equal(diff.length,3);assert.match(diff[0],/第 1 场实战/);
assert.match(diff[1],/第 2 位.*在第 3 位/);assert.match(diff[2],/第 3 位.*在第 2 位/);
assert.match(audit(job(1,{team:ids}))[1],/顺序都一致/);
pending(prior);pending(job(2));pending(job(1),{...target,bloc477:undefined});
pending(job(1),{...target,team:mons.slice(1)});
for(const change of [{at:null},{at:at-100},{at:at+200},{day:'2026-12-23'},{boss:6},{taste:'def'},
  {team:undefined},{team:ids.slice(1)},{team:[...ids,'x']},{team:Array(10).fill('m1')},
  {team:ids.with(1,null)},{team:ids.with(2,{})},{team:ids.with(4,' ')}])pending(job(1,change));
for(const change of [{runs:null},{played:null},{last:null}])pending(job(1,{},change));
for(const seed of [null,{id:8,since:1}]){const j=job(1);j.snap.seed=seed;pending(j)}
const second={...target,bloc477:V.blocTarget477(job(1))};
pending(job(1),second);Date.now=()=>at+300;
assert.match(audit(job(2,{at:at+200}),second)[0],/第 2 场实战/);
Date.now=()=>at+86400000;pending(job(1));
console.log('order477 OK: official fields, slim, attempts 1/2, swaps, stale/missing/foreign receipts');