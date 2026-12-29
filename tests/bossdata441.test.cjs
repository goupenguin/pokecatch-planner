'use strict';
// Synthetic only. For a local static audit, pass the path to an official JS build.
// The optional input is read as text only. It is never run or copied to disk.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
global.self=global;
require('../chrome/core.js');
const read=f=>fs.readFileSync(path.resolve(__dirname,'../chrome',f),'utf8');
const data=Object.fromEntries(['species','boss','xp','taste','evo','live','bloc','moves'].map(k=>[k,JSON.parse(read('data/'+k+'.json'))]));
const source=read('calc.js'),zones=JSON.parse(source.match(/const LZT=(.+?);/)[1]);
const pidgeot=70181,chapter=zones[pidgeot];
assert.equal(chapter.mc,1);
assert.equal(chapter.mg,undefined);
assert.deepEqual(chapter.n,[7.4,0.82]);
assert.equal(chapter.p353,0.896);
assert.equal(chapter.w,'gale');
assert.equal(data.live.raids.length,10);
assert.equal(new Set(data.live.raids.map(r=>r.mega)).size,10);

function chapters(text){
  const rows=text.match(/MegaChapters=function\(\).{0,200}?\[(\{key:.*?\})\]/)?.[1];
  assert.ok(rows,'missing chapter table');
  return rows.split('},{').map(row=>{
    const get=k=>row.match(new RegExp('\\b'+k+':("[^"]*"|\\d*\\.?\\d+|!0|!1)'))?.[1];
    return [JSON.parse(get('key')),+get('mega'),+get('hp'),+get('power'),get('when')?JSON.parse(get('when')):null,get('shiny')==='!0'];
  });
}
const expected=data.live.raids.map(r=>{
  const z=zones[r.mega];
  assert.equal(z.mc,1);
  assert.deepEqual(z.n,[r.hp,r.power]);
  assert.equal(z.w||null,r.when);
  assert.equal(!!z.sh,r.shiny);
  return [r.key,r.mega,r.hp,r.power,r.when,r.shiny];
});
assert.equal(expected.find(r=>r[1]===pidgeot)[0],'pidgeotite');
for(const f of ['giant-engine.js','candy-engine.js']){
  const env={console,performance};
  env.self=env.window=env;
  const api=vm.runInNewContext(read('engine-data570.js')+'\n'+read(f)+';giantEngine.MegaChapters;',env);
  assert.equal(api.RAIDS.length,10);
  for(const r of data.live.raids){
    const pair=api.knobs(r.key);
    assert.deepEqual([pair.hp,pair.power],zones[r.mega].n,f+' '+r.key);
  }
}

if(process.argv[2]){
  const official=fs.readFileSync(process.argv[2],'utf8');
  const rows=chapters(official);
  const client=require('./client673.cjs').byHash(require('node:crypto').createHash('sha256').update(official).digest('hex'));
  const previous=client?!client.liveRage:rows.find(r=>r[1]===pidgeot)?.[3]===chapter.p353;
  const reference=previous?structuredClone(zones):zones;
  if(previous){
    for(const z of Object.values(reference)){
      if(z.mc&&typeof z.p353==='number')z.n[1]=z.p353;
      else if(Array.isArray(z.p353)){
        const [e,c]=z.p353;
        const pairs=Array.from({length:5},(_,i)=>[Array.isArray(z.e[0])?z.e[i][0]:z.e[0],Array.isArray(e)?e[i]:e]);
        z.e=pairs;
        z.c[1]=c;
      }
    }
  }
  assert.deepEqual(rows,expected.map(row=>row.map((v,i)=>i===3?reference[row[1]].n[1]:v)));
  require('./bossdata441-audit.cjs')(official,reference,source,client);
}

// Compare the same ordered party and trial stream with only the previous pair changed.
const species=[445,248,212,376,462,409],team=species.map((_,k)=>'m'+k);
const snapshot=PCP.slim({trainer:{id:'fixture441',since:1},adv:{unlocked:101},team,
  mons:species.map((id,k)=>({uid:team[k],id,shiny:k%2===0,level:100,rank:2}))});
function simulate(numbers){
  const context={PCP,performance};
  const text=numbers?source.replace(/const LZT=.+?;/,()=> 'const LZT='+JSON.stringify({...zones,[pidgeot]:{...chapter,n:numbers}})+';'):source;
  vm.runInNewContext(text,context);
  const C=context.PCC;
  C.setData(data);
  C.setTiers(snapshot);
  assert.equal(C.setBattleMode(pidgeot,5,true),false);
  const sh=C.shinyCtx(snapshot);
  const run=id=>C.bossWin(id,snapshot.mons,sh,2000,{night:false,trialSeed:20261210});
  const first=run(pidgeot);
  assert.deepEqual(run(pidgeot),first);
  assert.equal(first.trial.n,2000);
  assert.equal(first.trial.weather,'gale');
  const control=[70801,74481,73831].map(id=>{
    const q=run(id);
    assert.equal(q.trial.n,2000);
    return [q.trial.hp,q.trial.wins,q.trial.meanTurns];
  });
  return {control,hp:first.trial.hp,wins:first.trial.wins};
}
const old=simulate([7.56,1.138]),current=simulate();
assert.deepEqual(old.control,current.control);
assert.deepEqual([old.hp,current.hp],[29984,29350]);
assert.ok(current.wins>old.wins);
console.log('Chapter 70181 HP',old.hp,'->',current.hp,'wins per 2000',old.wins,'->',current.wins,'controls unchanged',current.control.length);
