'use strict';
// Synthetic snapshots only. Compare actual 4.0.41 functions against the merged path.
const assert=require('node:assert/strict');
const {execFileSync}=require('node:child_process');
global.self=global;
require('../chrome/core.js');
const app=require('node:fs').readFileSync('chrome/app.js','utf8');
const old=execFileSync('git',['show','acbf4b1:chrome/app.js'],{encoding:'utf8',maxBuffer:8<<20});
function fixture(legacy=false,store=new Map()){
  const text=legacy?old:app;
  const start=text.indexOf(legacy?'function daily(s){':'let summaryDate442;');
  const end=text.indexOf('// ---------- 树果续期提醒',start);
  assert(start>=0&&end>start);
  const notices=[],writes=[];
  const db={getItem:k=>store.get(k)??null,setItem(k,v){writes.push(k);store.set(k,v)}};
  class Notification{static permission='granted';constructor(title,{body}){notices.push([title,body])}}
  const result=legacy?'s=>{daily(s);return diffNotify(s)}':'summary442';
  const run=Function('localStorage','window','Notification','nm','D',text.slice(start,end)+';return '+result)(
    db,{Notification},Notification,i=>'精灵'+i,{mega:{stones:[{k:'a',zh:'甲'}]}});
  return {run,store,notices,writes};
}
const mon=i=>({u:'u'+i,i,r:i%6,s:i%2,l:i%101,x:10});
const snapshot=(n=3)=>({seed:{id:12,since:20},readAt:Date.parse('2026-12-24T15:59:59Z'),
  mons:Array.from({length:n},(_,i)=>mon(i)),mega:{g:{},s:{}},dexShiny:[],dexCaught:[]});
const a=fixture(true),b=fixture(),s=snapshot();
function compare(){
  const expected=a.run(s),actual=b.run(s);
  assert.deepEqual(actual,expected);
  assert.deepEqual(a.notices,b.notices);
  assert.equal(a.store.get('pcp-daily'),b.store.get('pcp-daily'));
  const {owner,...legacy}=JSON.parse(b.store.get('pcp-prev'));
  assert.equal(owner,PCP.ugOwner(s));
  assert.equal(JSON.stringify(legacy),a.store.get('pcp-prev'));
  return actual;
}
assert.deepEqual(compare(),[]);
s.readAt+=1000;compare();
assert.deepEqual(Object.keys(JSON.parse(b.store.get('pcp-daily'))),['2026-12-24','2026-12-25']);
s.mons[1]=mon(13);
assert.deepEqual(compare(),['新捉到：精灵13✨']);
s.mons.reverse();compare();s.mons.pop();compare();
s.mons[0].s=1;s.mons[0].r=5;s.mons[0].l=100;s.dexCaught.push(10);s.dexShiny.push(10);
assert.deepEqual(compare(),[]);
for(let i=20;i<30;i++)s.mons.push(mon(i));
s.mega={g:{a:1,z:1},s:{a:1}};
const msg=compare();
assert.match(msg[0],/等10只$/);
assert.deepEqual(msg.slice(1),['新超级石：甲、z','新异色超级石：甲']);
assert.deepEqual(compare(),[]);
for(let i=0;i<35;i++){s.readAt+=86400000;compare()}
assert.equal(Object.keys(JSON.parse(b.store.get('pcp-daily'))).length,30);
s.readAt-=40*86400000;compare();
const base=snapshot(),next=structuredClone(base);
next.mons.push(mon(99));
const legacy=fixture(true);legacy.run(base);
for(const status of ['same','different','missing','damaged','mismatched']){
  const db=new Map(legacy.store),saved=structuredClone(base);
  if(status==='different')saved.seed.id++;
  if(status==='mismatched')saved.mons.pop();
  if(status!=='missing')db.set('pcp-snap',status==='damaged'?'?':JSON.stringify(saved));
  const f=fixture(false,db);
  assert.deepEqual(f.run(next),status==='same'?['新捉到：精灵99✨']:[]);
  const back=structuredClone(next);back.seed.since++;back.mons=[mon(50)];
  assert.deepEqual(f.run(back),[]);
  back.mons.push(mon(51));
  assert.deepEqual(f.run(back),['新捉到：精灵51✨']);
  assert.deepEqual(f.run(next),[]);
  const second=fixture(false,db);
  const shared=structuredClone(next);shared.mons.push(mon(200));
  assert.deepEqual(second.run(shared),['新捉到：精灵200']);
  assert.deepEqual(f.run(shared),[]);
}
for(const raw of ['?', '{}', 'null']){
  const f=fixture(false,new Map([['pcp-prev',raw]]));
  assert.deepEqual(f.run(base),[]);
  assert.deepEqual(f.run(next),['新捉到：精灵99✨']);
}
{
  const f=fixture(),s=snapshot(2);
  f.run(s);
  s.mons.push({...mon(13),u:'new1'},{...mon(13),u:'new2'},
    {...mon(13),u:'new3',s:0},{...mon(14),u:'new4'});
  const expected='新捉到：精灵13✨ ×2、精灵13、精灵14';
  assert.deepEqual(f.run(s),[expected]);
  assert.equal(f.notices.at(-1)[1],expected);
  assert.deepEqual(f.run(s),[]);
}
{
  const f=fixture(),s=snapshot(2);
  f.run(s);
  for(let i=2;i<1499;i++)s.mons.push(mon(i));
  s.mons.push({...mon(3),u:'again'});
  const msg=f.run(s);
  assert.match(msg[0],/^新捉到：精灵2、精灵3✨ ×2、.*精灵9✨ 等1498只$/);
  assert.equal(msg[0].split('、').length,8);
  assert.deepEqual(f.run(s),[]);
}
function measure(legacy,change){
  const f=fixture(legacy),x=snapshot(900);
  x.readAt-=3600000;
  f.run(x);f.writes.length=0;
  const t=performance.now();
  for(let i=0;i<300;i++){
    x.readAt+=100;x.mons[3].x++;
    if(change&&i%10===0)x.mons[5]={...mon(1000+i),s:(i/10)%2};
    f.run(x);
  }
  return {ms:performance.now()-t,writes:f.writes.length,notices:f.notices};
}
for(const change of [false,true]){
  const series=[[],[]];
  for(let round=0;round<6;round++){
    const runs=[];
    for(const i of round%2?[1,0]:[0,1]){
      runs[i]=measure(!i,change);
      if(round)series[i].push(runs[i].ms);
    }
    assert.deepEqual(runs[0].notices,runs[1].notices);
    assert.equal(runs[0].writes,600);
    assert.equal(runs[1].writes,change?60:0);
  }
  console.log('PASS 900 x 300',change?'30 replacements':'XP only','median ms',series.map(v=>v.sort((a,b)=>a-b)[2].toFixed(2)));
}
