'use strict';
// Optional, static only. Reject unfamiliar layouts instead of evaluating game code.
const assert=require('node:assert/strict');
const numbers=text=>JSON.parse(text.replace(/([{,])(\d+):/g,'$1"$2":').replace(/([[:,])\./g,(_,p)=>p+'0.'));
function field(text,re){
  const m=text.match(re);
  assert.ok(m,'missing field '+re);
  return m[1];
}
module.exports=function audit(game,zones,source,client){
  const start=game.indexOf('[{id:145,weather:"storm",hp:');
  const end=game.indexOf('.LegendZones={ZONES:',start);
  assert.ok(start>0&&end>start&&end-start<60000,'unrecognized zone list');
  const segment=game.slice(start,end);
  const book=segment.slice(0,segment.indexOf('}],',segment.indexOf('[{mega:!0,zone:'))+2);
  const checked=new Set();
  function verify(id,hp,power,zoneId=id){
    const z=zones[id];
    assert.ok(z&&!z.mc&&!checked.has(+id),'unexpected or repeated zone '+id);
    assert.equal(z.z,+zoneId);
    assert.deepEqual(z.n,[+hp,+power],'normal '+id);
    checked.add(+id);
  }
  for(const row of book.split(/(?=\{(?:id:\d+,|mega:!0,zone:|roam:!0,zone:))/).slice(1)){
    const id=field(row,/\bid:(\d+),/);
    const pair=row.match(/\bhp:([\d.]+),power:([\d.]+)/);
    assert.ok(pair,'missing pair '+id);
    verify(id,pair[1],pair[2]);
    const z=zones[id];
    assert.equal(!!z.mg,row.startsWith('{mega:!0'));
    assert.equal(!!z.rm,row.startsWith('{roam:!0'));
    assert.equal(!!z.wb,row.includes('wb:!0'));
    assert.equal(z.w,row.match(/weather:"([^"]+)"/)?.[1],'weather '+id);
    const wdRaw=row.match(/weatherDamage:(\{[^}]+\})/)?.[1];
    assert.deepEqual(z.wd,wdRaw?JSON.parse(wdRaw.replace(/([{,])(\w+):/g,'$1"$2":').replace(/([:,])\./g,'$10.')):undefined,'weatherDamage '+id);
    assert.equal(z.b,row.match(/burst:"([^"]+)"/)?.[1],'burst '+id);
    assert.doesNotMatch(row,/\belite:\{/,'check elite overrides '+id);
    for(const [,form,hp,power] of row.matchAll(/(\d{5}):\{hp:([\d.]+),power:([\d.]+)\}/g))verify(form,hp,power,id);
  }
  // Two small generated form groups are represented as arrays of literals.
  const drives=[...book.matchAll(/\["(douse|shock|burn|chill)","[^"]+",([\d.]+),([\d.]+)\]/g)];
  assert.deepEqual(drives.map(m=>m[1]),['douse','shock','burn','chill']);
  drives.forEach((m,k)=>verify(64901+k,m[2],m[3]));
  for(const [,base,hp,power] of book.matchAll(/\[(641|642|645),"[^"]+",([\d.]+),([\d.]+)\]/g))verify(+base*100+1,hp,power);
  assert.equal(checked.size,76);
  assert.equal(Object.keys(zones).length,86);
  const elite=numbers(field(segment,/=(\{144:\[\[.+?\]\]\})/));
  const chroma=numbers(field(segment,/=(\{144:\[\.[\d]+,.+?\]\})/));
  const config=field(game,/ELITE:\{ON:.+?(HURT:\{.+?)LEGENDS:/);
  const hp=numbers(field(config,/\bHP:(\{.+?\})/)),power=numbers(field(config,/POWER:(\{.+?\})/));
  const base=config.match(/BASE:\{hp:([\d.]+),power:([\d.]+)\}/);
  const round=n=>Math.round(n*1e7)/1e7;
  let count=0;
  for(const id of checked){
    const z=zones[id];
    if(z.ne||z.wb)continue;
    const scales=elite[id]||elite[z.z];
    const [ch,cp]=chroma[id]||chroma[z.z]||[1,1];
    for(let tier=1;tier<=5;tier++){
      const [h,p]=scales?.[tier-1]||[1,1];
      const a=+base[1]*h*hp[tier],b=+base[2]*p*power[tier];
      assert.deepEqual(Array.isArray(z.e[0])?z.e[tier-1]:z.e,[round(a),round(b)],id+' tier '+tier);
      if(tier===5)assert.deepEqual(z.c,[round(a*ch),round(b*cp)],id+' chroma');
    }
    count++;
  }
  assert.equal(count,71);
  assert.deepEqual(Object.values(numbers(field(config,/HURT:(\{.+?\})/))),JSON.parse(field(source,/ENG_EL_HURT=(\[.+?\])/)).slice(1));
  assert.deepEqual(Object.values(numbers(field(config,/RESIST:(\{.+?\})/))),JSON.parse(field(source,/ENG_EL_RES=(\[.+?\])/)).slice(1));
  assert.equal(Object.keys(elite).length,70);
  assert.equal(Object.keys(chroma).length,client?.liveRage?71:client?64:56);
  const daily=numbers(field(game,/BOSS:\{HP:3\.3,POWER:\.7,BST_REF:500,HP_EXP:1\.8,POWER_EXP:1,ADJ:(\{.+?\})/));
  assert.deepEqual(daily,JSON.parse(field(source,/const ENG_RADJ=(.+?);/)));
  const places=field(game,/PLACES:\{(water:.+?)\},PLACES_BY_REGION:/);
  const weather=Object.fromEntries([...places.matchAll(/(\w+):\{[^}]*?weather:"(\w+)"/g)].map(m=>[m[1],m[2]]));
  assert.deepEqual(weather,JSON.parse(field(source,/const ENG_RPL=(.+?);/)));
  console.log('Offline audit: 86 base pairs,',count,'x 6 stages,',Object.keys(daily).length,'daily modifiers,',Object.keys(weather).length,'weather assignments');
};
