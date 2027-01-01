'use strict';
const assert=require('node:assert/strict');
const {execFileSync}=require('node:child_process');
if(!process.env.CHILD779){
  for(const TZ of ['UTC','Europe/Paris','Asia/Shanghai','America/Los_Angeles'])
    execFileSync(process.execPath,[__filename],{env:{...process.env,CHILD779:'1',TZ},stdio:'inherit',windowsHide:true});
  return;
}
global.self=global.window=global;
require('../chrome/core.js');
require('../chrome/reminders.js');
const store=require('../chrome/planner-store569.js');
const rules=require('../chrome/data/event-rules569.json'),D={eventRules569:rules};
const first=Date.parse('2027-01-01T17:00:00Z'),day=864e5;
const snap={client640:true,mons:[],seed:{id:4,since:17},readAt:first-1,updatedAt:first-1,under:{sent:0}};
const plan=now=>store.project(snap,D,{now});
const event=now=>plan(now).global.upcoming[0];
const expected=structuredClone(rules);
const pre=plan(first-1);
assert.equal(pre,plan(first-2000));
assert.equal(event(first-1).status,'scheduled');
assert.match(event(first-1).effectiveFrom,/2027-01-02 01:00/);
assert.equal(event(first).status,'active');
assert.match(event(first).statusLabel,/第 9 期.*待同步/);
assert.equal(pre.global.actions,plan(first).global.actions,'clock update must not re-rank the box');
assert.equal(plan(first).global.chapterMegaRowap.minGapHours,1);
assert.equal(rules.chapterMegaRowap.extendHours,1);
assert.ok(rules.chapterMegaNatural.every(r=>r.rowapHours===2));
const dateNow=Date.now;
try{
  Date.now=()=>first+23;
  assert.equal(store.project(snap,D,{}).global.upcoming[0].status,'active','stale readAt must not freeze the event');
}finally{Date.now=dateNow}
const w=snap.world736={first,n:1,day:0,left:3,stage:'shield',stale:false};
assert.match(event(first).detail,/3 次/);
w.left=1;
assert.match(event(first).detail,/1 次/);
assert.match(event(first+day).statusLabel,/待同步/);
assert.doesNotMatch(event(first+day).detail,/1 次/);
w.day=3;
assert.match(event(first+3*day).statusLabel,/待同步/);
Object.assign(w,{stage:'capture',two:true,day:0,types:['water',null,'fire'],captureEnd:first+day});
assert.match(event(first+1).detail,/水 \/ 未知 \/ 火/);
assert.match(event(w.captureEnd).statusLabel,/待同步/);
assert.equal(event(w.captureEnd).detail,'');
Object.assign(w,{second:true,two:false,captureEnd:first+2*day});
assert.match(event(first+day).statusLabel,/精英/);
assert.match(event(first+7*day).statusLabel,/第 2 期.*待同步/);
assert.equal(event(first+7*day).detail,'');
for(const [iso,edition,date] of [
  ['2027-03-26T17:00:00Z',13,'2027-03-27 01:00'],
  ['2027-04-02T16:00:00Z',14,'2027-04-03 00:00'],
  ['2027-07-02T16:00:00Z',27,'2027-07-03 00:00'],
  ['2027-10-29T16:00:00Z',44,'2027-10-30 00:00'],
  ['2027-11-05T17:00:00Z',45,'2027-11-06 01:00']
]){
  const ms=Date.parse(iso);
  assert.ok(event(ms-1).statusLabel.startsWith('第 '+(edition-1)+' 期'));
  assert.ok(event(ms).statusLabel.startsWith('第 '+edition+' 期'));
  assert.equal(event(ms).effectiveFrom,date+'（北京时间）');
}
w.stale=true;
assert.match(event(first).statusLabel,/待同步/);
snap.client640=false;
assert.equal(event(first).status,'announced_unreleased');
assert.equal(plan(first).global.chapterMegaRowap.minGapHours,0);
assert.equal(store.renderGlobalCard(snap,D).includes('异色每球'),false);
assert.deepEqual(rules,expected);
console.log('PASS ARC779',process.env.TZ,'first opening, both DST changes, same-snapshot transitions, partial types, quotas and legacy');
