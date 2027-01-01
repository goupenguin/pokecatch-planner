'use strict';
// Public tables, synthetic rosters. Compare every result to the pre-change
// implementation and count actual roster reads, unit builds and full searches.
const assert=require('node:assert/strict'),fs=require('node:fs'),cp=require('node:child_process');
const path=require('node:path'),root=path.resolve(__dirname,'..');
const D=Object.fromEntries(['bloc','moves','species','evo'].map(f=>[f,require('../chrome/data/'+f+'.json')]));
const day='2026-12-31';
function load(old){
  const g={},work={units:0,searches:0,reads:0};
  for(const f of ['combat-core569','core','cf','bloc']){
    const file='chrome/'+f+'.js';
    let src=old?cp.execFileSync('git',['show','46b2b6bb:'+file],{cwd:root,encoding:'utf8',windowsHide:true,maxBuffer:32<<20}):fs.readFileSync(path.join(root,file),'utf8');
    const insert={bloc:'function unit(m,shb,btypes){',cf:'function search176(mons,type,shb,o){'}[f];
    if(insert){
      assert.equal(src.split(insert).length,2);
      src=src.replace(insert,insert+(f==='bloc'?'work739.units++;':'if(!o.reuse)work739.searches++;'));
    }
    new Function('self','globalThis','window','work739','module',src)(g,g,g,work,undefined);
  }
  const {PCF:F,PCB:B,PCP:P}=g;
  const {bloc,moves}=structuredClone(D);
  F.set(bloc,moves,D.species,D.evo);B.set(bloc);B.setMoves(moves);
  for(const engine of [F,B])engine.useClient736({client640:true});
  return {F,B,P,work};
}
const old=load(true),now=load(false);
const roster=Object.keys(D.bloc.sp).map(Number).filter(i=>D.moves.learn[i]);
const mons=Array.from({length:1536},(_,j)=>({i:roster[j%roster.length],u:'test'+j,l:65+j%36,r:j%6,s:j%2,w:'box',x:j,b:[],
  taste:{h:'spe',up:{atk:10,spa:12},n:2,sw:{}}}));
const change=(x,f)=>{const y=structuredClone(x);f(y);return y};
function event({P,work}){
  const proxy=a=>new Proxy(a,{get(t,k){if(typeof k==='string'&&/^\d+$/.test(k))work.reads++;return t[k]}});
  let s={seed:{id:7,since:1},client640:true,mons:proxy(mons),dexShiny:[1,2],dexCaught:[1,2,3],eventTeams:{candy:['test4']},
    candy:{runs:0},bloc:{runs:0},story:{unlocked:88,badges:[]}};
  const both=x=>[P.eventSignature(x,'bloc',undefined,day),P.eventSignature(x,'candy',undefined,day)];
  const first=both(s),cold=work.reads;
  let patchReads=0;
  for(let j=0;j<100;j++){
    const list=Array.from(mons);
    list[0]={...mons[0],x:j+1};
    const next=proxy(list);
    const prior=work.reads;
    P.resetBox672(next,s.mons,[[0,list[0]]]);
    patchReads+=work.reads-prior;
    s={...s,mons:next,wildN:j,gold:10*j,battles:500+j,readAt:j};
    assert.deepEqual(both(s),first);
  }
  const warm=work.reads-cold-patchReads;
  const c=both({...s,candy:{runs:1}}),b=both({...s,bloc:{runs:1}});
  assert.equal(c[0],first[0]);assert.notEqual(c[1],first[1]);
  assert.equal(b[1],first[1]);assert.notEqual(b[0],first[0]);
  const variants=[{seed:{id:8,since:1}},{seed:{id:7,since:2}},{dexShiny:[1,2,3]},{dexCaught:[]},{god736:{bonus:.2}},{client640:false}];
  for(const update of [{l:99},{r:5},{w:'pension'},{link89:true},{b:['tackle']},{taste:{h:'atk',up:{spa:25}}},{s:1},{u:'new'}]){
    const next=mons.slice();
    next[0]={...mons[0],...update};
    P.resetBox672(next,s.mons,[[0,next[0]]]);
    variants.push({mons:next});
  }
  const changed=variants.map(v=>both({...s,...v}));
  for(const pair of changed)for(let j=0;j<2;j++)assert.notEqual(pair[j],first[j]);
  return {cold,warm,patchReads,result:[first,c,b,...changed]};
}
const a=event(old),b=event(now);
// Only the decision versions change. Check every byte of every input.
for(const [bloc,candy] of b.result){
  assert(bloc.includes('|bloc846|')&&candy.includes('|replay412.cf846|'));
}
assert.deepEqual(b.result.map(([bloc,candy])=>[bloc.replace('|bloc846|','|'),candy.replace('|replay412.cf846|','|replay412.cf681|')]),a.result);
assert.equal(a.cold,mons.length);assert.equal(b.cold,a.cold);
assert.equal(a.warm,100*mons.length);assert.equal(b.warm,0);
console.log('PASS event signatures, reads cold / 100 XP-only patches',a.cold,b.cold,a.warm,b.warm,'plus delta validation',a.patchReads,b.patchReads);
assert(a.warm+a.patchReads>0);assert(b.warm+b.patchReads<.8*(a.warm+a.patchReads));

const opts={owner:[7,1],today:day,cand:14,attempt:1};
const bonus=m=>m.s?.08:0;
const bloc=(e,list,o=opts)=>e.B.best(71,'atk',e.B.pool(list),bonus,o);
const first=bloc(now,mons);
assert.deepEqual(first,bloc(old,mons));
const units=[old.work.units,now.work.units];
assert.equal(units[0],mons.length);assert.equal(units[1],mons.length);
first.res.dmg=-1;first.team.reverse();
for(let j=0;j<12;j++){
  const list=mons.map(m=>({...m,x:m.x+j,taste:{...m.taste,n:j,sw:{atk:j}}}));
  const result=bloc(now,list);
  assert.deepEqual(result,bloc(old,list));
  assert(result.team.every(m=>list.includes(m)));
}
assert.equal(now.work.units,units[1]);assert.equal(old.work.units-units[0],mons.length*12);
console.log('PASS bloc unit builds cold / 12 repeat requests',...units,old.work.units-units[0],now.work.units-units[1]);
for(const fn of [x=>x[0].l++,x=>x[0].b.push('tackle'),x=>x[0].taste.up.atk++,x=>x[0].w='pension',x=>x.reverse()]){
  const list=change(mons,fn),before=now.work.units;
  assert.deepEqual(bloc(now,list),bloc(old,list));assert(now.work.units>before);
}
assert.throws(()=>bloc(now,mons.slice().reverse(),{...opts,deadline:Date.now()}),/timeout/);

const team=[493,382,383,384,150,248,445,483,716,64602,49302,643,131,461,9,68].map((i,j)=>({...mons[j],i,l:85+j,r:5,...(i===493?{god736:.1}:{})}));
const last={day,type:'steel',team:team.slice(0,6).map(m=>m.u),floor:69,ms:5000};
const candy=(e,list,o={},sh=bonus)=>e.F.best(list,'steel',sh,{...opts,last,maxDex:721,...o});
const base=candy(now,team);
assert.deepEqual(base,candy(old,team));
base.team.reverse();base.floors[0]=-1;
for(let i=1;i<=4;i++){
  const list=team.map(m=>({...m,x:i,taste:{n:i,h:'spe',sw:{atk:i},up:{spa:12,atk:10}}}));
  const opt={last:{...last,ms:5000+i,at:i,got:{rare:i}}};
  assert.deepEqual(candy(now,list,opt),candy(old,list,opt));
}
assert.equal(old.work.searches,5);assert.equal(now.work.searches,1);
console.log('PASS candy searches cold plus 4 time/feed-counter updates',old.work.searches,now.work.searches);
for(const [list,o,sh] of [
  [team,{owner:[8,1]}],[team,{last:{...last,floor:75}}],[team,{last:{...last,team:last.team.slice().reverse()}}],
  [team,{},()=>.2],...[
    x=>x[0].l++,x=>x[0].r--,x=>x[0].god736=.2,x=>x[0].w='under0',x=>x[0].b.push('ice-beam'),
    x=>x[0].taste.h='atk',x=>x[0].taste.up.spa++,x=>x[1].link89=true
  ].map(fn=>[change(team,fn)])
]){
  const count=now.work.searches;
  assert.deepEqual(candy(now,list,o,sh),candy(old,list,o,sh));
  assert.equal(now.work.searches,count+1);
}
console.log('PASS fresh owner, attempt, taste, skill, availability, Arceus bonus, cost-independent battle outputs');
