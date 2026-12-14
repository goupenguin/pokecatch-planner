const assert=require('node:assert/strict');
global.self=global;require('./core.js');require('./reminders.js');
const dt=s=>Date.parse('2026-12-14T'+s+':00+08:00');
const data={mega:{stones:[{k:'a',zh:'昼',when:'day'},{k:'b',zh:'夜',when:'night'},{k:'c',zh:'雨'}],
 windows:[{s:'2026-12-14 08:30',e:'2026-12-14 09:30',st:['雨']},{s:'2026-12-14 08:30',e:'2026-12-14 09:30',st:['雨']}]}};
const complete={mega:{g:{a:1,b:1,c:1},s:{a:1,b:1,c:1}}},empty={mega:{g:{c:1},s:{}}};
const ends=(t,s=empty)=>PCR.deadlines(s,data,dt(t)).filter(x=>x.kind==='mega').map(x=>x.at);
assert.deepEqual(ends('07:59'),[dt('08:00')]);
assert.deepEqual(ends('08:00'),[dt('20:00')]);
assert.deepEqual(ends('08:30'),[dt('09:30'),dt('20:00')]);
assert.deepEqual(ends('09:00',complete),[]);
assert.deepEqual(ends('09:30'),[dt('20:00')]);
assert.deepEqual(ends('20:00'),[dt('08:00')+86400000]);
assert.deepEqual(ends('09:00'),[dt('09:30'),dt('20:00')]);
const off={on:Object.fromEntries(PCR.KINDS.map(k=>[k[0],false]))};
assert.deepEqual(PCR.events(empty,off,{get mega(){throw Error('disabled')}},dt('08:31')),[]);
assert(PCR.events(empty,{on:{mega:true}},data,dt('08:31')).some(x=>x.kind==='mega'));
const date=new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/Paris',day:'2-digit',month:'2-digit',year:'numeric'});
for(const day of ['2026-03-29','2026-10-25']){
  for(let i=-240;i<1500;i+=7){
    const t=Date.parse(day)+i*60000;
    const {year,month,day:d}=Object.fromEntries(date.formatToParts(t).map(p=>[p.type,p.value]));
    assert.equal(PCP.ugDate(t),[year,month,d].join('-'));
  }
}
console.log('PASS disabled reminders, inventory, rollback, duplicates, weather and Paris DST');
