'use strict';
// Compare the shipped reminder calendar to a separately enumerated Paris timetable.
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const src=fs.readFileSync(path.join(process.env.CHROME515||'chrome','reminders.js'),'utf8');
const hour=3600000,day=24*hour,first=Date.parse('2024-01-01T00:00Z'),end=Date.parse('2032-01-01T00:00Z');
const format=new Intl.DateTimeFormat('en-GB',{timeZone:'Europe/Paris',weekday:'short',hourCycle:'h23',hour:'2-digit',minute:'2-digit'});
const targets=[[null,0,[]],[2,0,[]],[5,18,[]]];
for(let t=first;t<end+9*day;t+=hour){
  const parts=Object.fromEntries(format.formatToParts(new Date(t)).map(v=>[v.type,v.value]));
  if(parts.hour==='00'){
    targets[0][2].push(t);
    if(parts.weekday==='Tue')targets[1][2].push(t);
  }
  if(parts.weekday==='Fri'&&parts.hour==='18')targets[2][2].push(t);
}
const bj=ms=>new Date(ms+8*hour).toISOString().slice(11,16);
function load(){
  let count=0;
  const ctx={Intl:{DateTimeFormat:function(...args){
    const f=new Intl.DateTimeFormat(...args),read=f.formatToParts.bind(f);
    f.formatToParts=d=>{count++;return read(d)};
    return f;
  }}};
  vm.runInNewContext(src,ctx);
  count=0;return {api:ctx.PCR,calls:()=>count};
}
const check=load();let n=0;
for(const [dow,h,dates] of targets){
  for(let j=1;j<dates.length&&dates[j]<end;j++){
    const prev=dates[j-1],at=dates[j];
    // Include backward clock jumps, an exact boundary and the minute before it.
    for(const t of [at-1,prev,at-60000,prev+12345,prev+hour*3,at-1]){
      assert.equal(check.api.nextParis(dow,h,0,t),at,new Date(t).toISOString()+' day '+dow);
      n++;
    }
    assert.equal(check.api.nextParis(dow,h,0,at),dates[j+1]);n++;
  }
}
const monday=Date.parse('2026-03-23T15:15:12Z');
const cost=load();
const batch=t=>targets.map(([d,h])=>cost.api.nextParis(d,h,0,t));
const cold=batch(monday),initial=cost.calls();
for(let i=1;i<=240;i++)assert.deepEqual(batch(monday+i*1000),cold);
const repeated=cost.calls()-initial;
for(let i=1;i<=366;i++)batch(monday+i*day);
console.log('clock',JSON.stringify({n,initial,repeated,total:cost.calls()}));
assert.equal(repeated,0);
// Include the two weekends when the next weekly reset is at a different
// Beijing time from the following daily reset. Both switches stay independent.
for(const [dow,,dates] of targets.slice(0,2))for(let i=1;i<dates.length-1;i++){
  const t=dates[i]-12*hour;
  assert.equal(check.api.resetHM(t,dow),bj(dates[i]));
  assert.equal(check.api.resetHM(dates[i-1],dow),bj(dates[i]));
  if(dow==null)assert.equal(check.api.resetNote(dates[i-1]),'下次在北京时间 '+bj(dates[i]));
}
assert.ok(initial<=10,'ordinary schedules must not scan every quarter hour');
console.log('PASS WAKE693 Paris calendar and Beijing labels');
