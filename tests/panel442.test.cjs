'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const {execFileSync}=require('node:child_process');
const read=f=>fs.readFileSync('chrome/'+f+'.js','utf8');
const old=f=>execFileSync('git',['show','acbf4b1:chrome/'+f+'.js'],{encoding:'utf8',maxBuffer:8<<20});
const src=read('app'),before=old('app');
global.self=global;
require('../chrome/core.js');require('../chrome/reminders.js');
const part=(s,a,b)=>{let i=s.indexOf(a),j=s.indexOf(b,i+1);assert(i>=0&&j>i,a);return s.slice(i,j)};
function clock(app,legacy){
  let t=Date.parse('2026-12-24T22:58:00.000Z'),callbacks=0,seq=0,seconds=0,change;
  const times=new Map(),marks=[],doc={hidden:false,addEventListener:(event,cb)=>{if(event==='visibilitychange')change=cb}};
  const ctx={document:doc,Date:{now:()=>t},console,active:false,
    clearTimeout:id=>times.delete(id),setTimeout:(fn,d)=>{times.set(++seq,{at:t+d,fn});return seq},
    tick:()=>seconds++,mark:()=>marks.push(t),noop:()=>{}};
  vm.runInNewContext(app.slice(0,app.indexOf('(function(){'))+
    'pcpEvery(tick,1000,()=>active);pcpEvery(mark,'+(legacy?1000:60000)+');pcpEvery(noop,10000);pcpEvery(noop,30000);',ctx);
  function advance(ms){
    const end=t+ms;
    while(times.size){
      assert.equal(times.size,1);
      const [id,job]=times.entries().next().value;
      if(job.at>end)break;
      t=job.at;times.delete(id);callbacks++;job.fn();
      assert(callbacks<10000);
    }
    t=end;
  }
  advance(300000);
  assert(marks.includes(Date.parse('2026-12-24T23:00:00.000Z')));
  const wakes=callbacks;
  if(!legacy){
    assert.equal(seconds,0);ctx.active=true;ctx.pcpWakePage();advance(3000);assert.equal(seconds,3);
    doc.hidden=true;change();advance(3600000);assert.equal(times.size,0);
    doc.hidden=false;change();advance(5);assert.equal(seconds,4);assert.equal(times.size,1);
    ctx.active=false;ctx.pcpWakePage();advance(20000);assert.equal(seconds,4);
    t-=86400000;ctx.pcpWakePage();advance(5);assert.equal(times.size,1);
    assert(t-marks.at(-1)<10,'correct clock rollback');
  }
  return wakes;
}
assert.deepEqual([clock(before,true),clock(src,false)],[300,30]);
let writes=0;
const element={_html:'',get firstChild(){return !!this._html},set innerHTML(x){writes++;this._html=x},textContent:''};
const ctx={PCP,PCR,document:{querySelectorAll:()=>[element]},TAB:'ug',Date:{now:()=>20000}};
vm.runInNewContext(part(src,'const bannerHTML442','function berryBanner(')+
  part(src,'function updateStamp442','function refreshStamp435')+
  part(src,'function updateUgCountdown()', 'pcpEvery(updateUgCountdown'),ctx);
for(let i=0;i<100;i++)ctx.paintBanner442(element,'同一条消息');
assert.equal(writes,1);ctx.paintBanner442(element,'');assert.equal(writes,2);
ctx.paintBanner442(element,'另一条');assert.equal(writes,3);
let renders=0,txt='';
Object.defineProperty(element,'textContent',{get:()=>txt,set:v=>{renders++;txt=v}});
element.dataset={ugEnd:14000};
for(let i=0;i<100;i++)ctx.updateUgCountdown();
assert.equal(renders,1);assert.equal(txt,'已完成，待领取');
element.dataset.ugEnd=26000;ctx.updateUgCountdown();assert.match(txt,/6秒/);
const previous=vm.runInNewContext(part(old('core'),'function validTime435','function saveClock435')+';saveLabel435');
for(const k of ['savedAt435','lastTick','readAt']){
 for(let i=-10;i<10;i++){
   const data={[k]:Date.parse('2026-12-25T16:00Z')+i*60000};
   assert.equal(PCP.saveLabel435(data),previous(data));
 }
}
renders=0;
for(let i=0;i<100;i++)ctx.updateStamp442(element,{savedAt435:Date.parse('2026-12-25T16:00Z')+i});
assert.equal(renders,1);
let lookups=0;
const q={rock105:t=>{lookups++;return new Map([[t,true]])},PCP,SNAP:{},D:{mega:require('../chrome/data/mega.json'),route:require('../chrome/data/route.json'),wx:require('../chrome/data/wx.json')}};
vm.runInNewContext(part(src,'function ranksForView442()', '// ---------- 刷钱')+
 part(src,'function stoneSchedule(','function stoneChips(')+part(src,'function megaForecastEnd(','// 超级石刷取进度'),q);
const route=q.ranksForView442();
for(let i=0;i<42;i++)assert.equal(route(123).get(123),true);
assert.equal(lookups,1);route(124);q.ranksForView442()(123);assert.equal(lookups,3);
const now=Date.parse('2027-01-02T00:15:00+08:00');
const calendar=q.stoneSchedule(now);
assert.equal(q.megaForecastEnd(now),Date.parse('2027-01-09T00:00:00+08:00'));
assert.equal(calendar.byKey.size,42);
for(const s of q.D.mega.stones){
 const result=q.stoneForecast(s.k,now);
 assert.deepEqual(result,calendar.slots.filter(x=>x.stone===s));
 assert.equal(result,q.stoneForecast(s.k,now+60000));
 for(const x of result)assert(x.s<x.e&&x.e>now);
}
assert(q.stoneForecast('swampertite',now).length);
q.D.route={r:{}};
assert.equal(q.stoneForecast('swampertite',now).length,0);
console.log('PASS five-minute timer wakes 300 -> 30, visible seconds, day, hide/resume, rollback, notice, countdown, stamps, 42 forecasts');
