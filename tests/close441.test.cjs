'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const {execFileSync}=require('node:child_process');
global.self=global;
require('../chrome/core.js');
require('../chrome/reminders.js');
const M=60000,now=Date.parse('2026-12-23T22:00:00Z'),day=PCP.ugDate(now),reset=now+60*M;
const app=fs.readFileSync('chrome/app.js','utf8');
const part=(a,b)=>app.slice(app.indexOf(a),app.indexOf(b,app.indexOf(a)));
const ctx={PCP,PCR,host7:null,hostKey7:'fixture',owner7:()=>'fixture',D:{species:{sp:{25:{n:'皮卡丘'},4:{n:'小火龙'}}}}};
vm.runInNewContext(part('function pilotUntil441(','function dailyDone441(')+part('function todoClock220(','function staticCards163('),ctx);
const make=()=>({savedAt435:now,readAt:now,story:{unlocked:101,badges:['Maître Hoenn','Maître Kalos']},
  bloc:{played:day,runs:1},candy:{played:day,runs:2,last:{day,at:now-1000}},
  program8:{day,candyReset:now-500,bosses:{kanto:25,johto:4}},
  raidDaily:{day,draw:{day,reg:'kanto'},done:[]},
  under:{day,extra:0,sent:7,slots:[{bay:0,end:now+30*M,mons:['4','5','6']}],used:{},regionBlocked:[]},
  mons:[1,2,3,4,5,6].map(u=>({u:String(u),i:u,w:'box'}))});
function read(s,t=now){
  ctx.ugView=()=>PCP.ugRoster(s,PCP.ugDate(t));
  ctx.dayAgenda123=()=>({canSend:ctx.ugView().available(0).length>=3});
  const rows=PCR.todo(s,ctx.todoData441(t),t);
  assert(rows.filter(r=>r.close441).length<=1);
  assert.equal(rows.filter(r=>r.close441||r.info).length,1);
  return rows;
}
const close=(s,t)=>read(s,t).find(r=>r.close441);
const text=(s,t)=>close(s,t)?.txt||'';
const s=make(),before=JSON.stringify(s);
let row=close(s);
assert.match(row.txt,/方块余 1 次/);assert.match(row.txt,/糖厂额外 1 次/);
assert.match(row.txt,/异色团战 · 皮卡丘/);assert.match(row.txt,/地下余 1 趟/);
assert.match(row.sub,/北京时间 07:00 重置/);assert.match(row.sub,/等到 06:30/);
assert.deepEqual(row.progress,[7,8]);
assert.equal(read(s).filter(x=>x.progress).length,1);
assert.equal(JSON.stringify(s),before);
assert(!PCR.events(s,{},null,now).some(x=>x.close441));
assert(!PCR.hud(s,null,now).some(x=>x.close441));
// Actual daily draw, reroll, accepted payout and stale dates.
const r=make();r.raidDaily.reroll={day,to:'johto'};
assert.match(text(r),/小火龙/);assert.doesNotMatch(text(r),/皮卡丘/);
r.raidDaily.done=['johto'];assert.doesNotMatch(text(r),/团战/);
r.raidDaily={day,done:[]};assert.doesNotMatch(text(r),/团战/);
r.program8.day='2026-12-22';assert.doesNotMatch(text(r),/糖厂/);
r.program8.day=day;r.program8.candyReset=now+M;
assert.doesNotMatch(text(r),/糖厂/);assert.match(text(r,now+M),/额外/);
r.candy.last.at=now+M;assert.doesNotMatch(text(r,now+M),/糖厂/);
r.bloc.runs=2;r.under.sent=8;assert(!close(r,now+M));
r.under.extra=1;assert.match(text(r),/地下余 1 趟/);
r.under.extra=3;assert.deepEqual(close(r).progress,[8,10]);
r.under.extra=4;assert(!close(r));
const u=make();
u.under.slots[0].end=reset;assert.doesNotMatch(text(u),/地下/);
u.under.slots[0].rc=now;assert.match(close(u).sub,/先领队/);
u.under.used['1']=true;assert.doesNotMatch(text(u),/地下/);
u.under.slots=[];delete u.under.used['1'];assert.match(text(u),/地下余/);
u.under.day='2026-12-22';assert.doesNotMatch(text(u),/地下/);
u.story.activity='event';assert(!close(u));
for(const k of ['candy','bloc']){
  const busy=make();busy[k].run={day};
  assert.doesNotMatch(text(busy),/方块|糖厂|团战/);
}
const malformed=make();malformed.candy.played='0';malformed.bloc.runs=null;
assert.doesNotMatch(text(malformed),/方块|糖厂/);
for(const patch of [{lockOnly:true},{savedAt435:now-864e5},{savedAt435:now+1}]){
  assert(!close({...make(),...patch}));
}
for(const t of [reset-59999,reset,reset+100,reset+23*3600e3])assert(!close(make(),t));
const fresh=make();fresh.savedAt435=reset+23*3600e3;
assert.match(text(fresh,fresh.savedAt435),/糖厂余 2 次/);
assert.doesNotMatch(text(fresh,fresh.savedAt435),/地下|团战|额外/);
const short=make();short.bloc.runs=0;
assert.match(text(short,reset-150001),/方块可排 1 场/);
assert.doesNotMatch(text(short,reset-150000),/方块/);
assert(!close({...make(),savedAt435:reset-4*3600e3},reset-3*3600e3-1));
// owner-scope, changed plan, exact deadline, rollback and arbitrary-second boundary.
ctx.host7={on:true,end:now+45*M};assert.match(close(s).sub,/挂机还剩 45 分钟/);
ctx.hostKey7='other';assert.doesNotMatch(close(s).sub,/挂机/);
ctx.hostKey7='fixture';ctx.host7.end=reset;assert(!close(s));
assert.match(read(s).at(-1).sub,/挂机还剩 1 小时，.*跨过/);
ctx.host7={on:false,end:reset};assert(close(s));
ctx.host7={on:true};assert(!close(s));ctx.host7=null;
const timers=[];
assert.notEqual(ctx.todoClock220(reset-150001,timers),ctx.todoClock220(reset-150000,timers));
assert.notEqual(ctx.todoClock220(reset-60000,timers),ctx.todoClock220(reset-59999,timers));
const old=ctx.todoClock220(now,timers);ctx.host7={on:true,end:now+30*M};
assert.notEqual(old,ctx.todoClock220(now,timers));
ctx.host7=null;
for(const [start,expected] of [
  ['2026-03-28T22:00Z','07:00'],['2026-03-29T21:00Z','06:00'],
  ['2026-10-24T21:00Z','06:00'],['2026-10-25T22:00Z','07:00']
]){
  const t=Date.parse(start),d=PCP.ugDate(t),s={...make(),savedAt435:t,bloc:{played:d,runs:1}};
  assert.equal(PCR.nextParis(null,0,0,t),t+60*M);
  assert(close(s,t).sub.includes('北京时间 '+expected));
}
console.log('PASS closing window, reset, DST, team slots, bonuses, active and finished runs, raid draw, pilot owner, read-only');
if(process.argv[2]){
  const src=execFileSync('git',['show',process.argv[2]+':chrome/reminders.js'],{encoding:'utf8'});
  const load=code=>{const ctx={PCP};ctx.self=ctx;vm.runInNewContext(code,ctx);return ctx.PCR};
  const old=load(src),latest=load(fs.readFileSync('chrome/reminders.js','utf8'));
  const mega=require('./legacy-weather.cjs')('mega'),data={mega},sample={...make(),mega:{g:{},s:{}}};
  const win=x=>Date.parse(x.replace(' ','T')+':00+08:00');
  const pick=(p,t)=>JSON.stringify(p.todo(sample,data,t).filter(r=>r.stones));
  let n=0;
  const times=mega.windows.flatMap(w=>[win(w.s)-864e5,win(w.s),win(w.e)]).flatMap(t=>[t-1,t,t+1]);
  for(const t of [...times.sort((a,b)=>a-b),...times.slice().reverse()]){
    const key=mega.stones[n++%mega.stones.length].k;
    sample.mega.g[key]=n%3;sample.mega.s[key]=n%7;
    assert.equal(pick(latest,t),pick(old,t));
  }
  console.log('PASS stone schedule boundary, tied entries, clock rollback and changing inventory',n);
  const ps=[old,latest],samples=[[],[]],count=5000;
  data.canSend441=()=>true;data.species=ctx.D.species;
  const bench=(p,t)=>{
    let seen=0;
    const a=performance.now();
    for(let i=0;i<count;i++)seen+=p.todo(sample,data,t+i*100).length;
    assert(seen>0);return performance.now()-a;
  };
  for(const [label,t] of [['day',now-4*3600e3],['close',now]]){
    sample.savedAt435=t;
    for(const a of samples)a.length=0;
    for(const p of ps)bench(p,t);
    for(let j=0;j<5;j++)for(const k of j%2?[1,0]:[0,1])samples[k].push(bench(ps[k],t));
    const [prev,next]=samples.map(a=>a.sort((a,b)=>a-b)[2]);
    console.log(label,count,prev.toFixed(2),'ms ->',next.toFixed(2),'ms',Math.round(100*next/prev)+'%');
  }
}
