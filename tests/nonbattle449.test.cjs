'use strict';
// Run from a checkout with b85c40c in its history. Only synthetic roaming states.
const assert=require('node:assert/strict');
const {execFileSync}=require('node:child_process');
const baseline=execFileSync('git',['show','b85c40c:chrome/core.js'],{encoding:'utf8',maxBuffer:8e6});
const current=require('node:fs').readFileSync(require.resolve('../chrome/core.js'),'utf8');
function load(source,stats){
  if(stats){
    const marker='function wildRoamWeather(roam,ch,t){';
    assert.ok(source.includes(marker));
    source=source.replace(marker,marker+'if(roam?.at)stats.scans++;');
  }
  return Function('globalThis','stats','const self=globalThis;'+source+'\nreturn self.PCP;')({},stats);
}
const hour=3600000;
const dates=['2026-03-29T00:59:59.999Z','2026-10-25T00:30Z','2026-12-31T22:59Z','2026-07-01T21:55Z'];
const rules=load(baseline).huntRoutes;
const samples=Array.from({length:1000},(_,i)=>{
  const rule=rules[i%rules.length],ch=rule.chapter;
  const now=Date.parse(dates[(i>>2)%4])+(i%7)*hour;
  const at={243:{ch,until:now+1},244:{ch,until:now+300000},245:{ch,until:now+hour},
    380:{ch:ch+1,until:now+48*hour},641:{ch,until:now},642:{ch,until:now+13*hour}};
  const roam=[null,{}, {at:{}},{at,caught:[243,245]}, {at,caught:[]},{at,caught:[244,642]},
    {at:{1:{ch,until:now+20000},...at}}, {at,caught:[243,244,245,642]}][i%8];
  return [rule,now,roam,...(i%3===0?[2160,false,4]:[i%3===1?336:24,true])];
});
const before={scans:0},after={scans:0};
const old=load(baseline,before),next=load(current,after);
for(const [i,args] of samples.entries()){
  const expected=old.rotomSlots(...args);
  assert.deepStrictEqual(next.rotomSlots(...args),expected,'sample '+i);
}
console.log('1000 equal',before,after);
// Same route and clock, alternate accounts, then mutate the original snapshot.
const wash=rules.find(r=>r.id===47902),time=Date.parse(dates[0]);
const a={at:{243:{ch:52,until:time+1},244:{ch:52,until:time+60000}},caught:[]};
const b={at:a.at,caught:[243]};
function check(roam){
  const args=[wash,time,roam,24,true];
  const result=next.rotomSlots(...args);
  assert.deepStrictEqual(result,old.rotomSlots(...args));
  return result;
}
const first=check(a);
assert.equal(first[0].end,time+1);
assert.notDeepEqual(first,check(b));
assert.deepStrictEqual(check(a),first);
a.caught.push(243);
assert.deepStrictEqual(check(a),check(b));
a.at[243].until=time+5000;
a.caught.length=0;
assert.equal(check(a)[0].end,time+5000);
const pair=[load(baseline),load(current)],times=[[],[]];
for(let round=0;round<6;round++)for(const k of [round%2,1-round%2]){
  const start=performance.now();
  for(const args of samples)pair[k].rotomSlots(...args);
  if(round)times[k].push(Math.round(performance.now()-start));
}
console.log('ms',times,'median',times.map(a=>a.slice().sort((a,b)=>a-b)[2]));
assert.ok(after.scans<before.scans*0.8);
