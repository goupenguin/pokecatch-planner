'use strict';
// Exercise both real worker requests. The same battle must have the same
// result after a different client, a boss comparison or a cached preview.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const src=path.resolve(process.env.EXT517||'chrome');
global.self=global.window=global;
global.importScripts=(...files)=>files.forEach(f=>require(path.join(src,f)));
global.fetch=async file=>({ok:true,json:async()=>JSON.parse(fs.readFileSync(path.join(src,file),'utf8'))});
require(path.join(src,'worker.js'));
const story=require(path.join(src,'data/story.json'));
const cases=[
  ['kanto',2,[3,6,9,65,130,149,143,68,94,59,34,18]],
  ['johto',1,[154,157,160,169,181,196,197,212,214,229,230,248]],
  ['hoenn',3,[254,257,260,282,306,330,350,373,376,286,289,310]],
  ['sinnoh',1,[389,392,395,398,405,407,445,448,460,461,462,464]],
  ['unova',4,[497,500,503,530,534,553,609,612,635,637,598,621]]
];
let reply;
global.postMessage=m=>{if('result' in m||'error' in m)reply=m};
async function request(data){
  reply=null;
  await global.onmessage({data:{base:'data/',...data}});
  assert.ok(reply?.result,reply?.error||'missing worker reply');
  return reply.result;
}
async function daily(){
  const ids=[6,9,134,130,149,376,445,248,373,384,637,635,65,94,184,272];
  const mons=ids.map(i=>({u:'daily-'+i,i,l:100,r:5,s:0,w:'box'}));
  const team=mons.slice(0,6).map(m=>m.u);
  const snap={seed:{id:'daily-test',since:17},autoSwitch:true,team,mons,dexShiny:[],dexCaught:[],
    story:{chapter:101,unlocked:101,badges:[]},elite:{},under:{slots:[]},eventTeams:{}};
  const modern={...snap,client640:true,client641:true};
  const prime=s=>request({t:'compare91',snap:s,bid:73831,current:team,plan:team});
  for(const bid of [6,179,445,248,376]){
    const run=s=>request({t:'friends472',kind:'daily',snap:s,bid,locked:[],npcs:mons.slice(4,8),
      offers:[{...mons[3],u:'guest',borrowed:true,statMult:1.1,group:'group',quota:2}]});
    await prime(modern);
    const current=await run(modern);
    assert.equal(current.checked,1,'must include the anonymous guest');
    await prime(snap);
    const legacy=await run(snap);
    assert.deepEqual(await run(modern),current,'daily raid after legacy boss '+bid);
    assert.equal(PCC.is640(),true);
    assert.deepEqual(await run(snap),legacy,'daily raid after modern rules '+bid);
    assert.equal(PCC.is640(),false);
  }
  console.log('PASS daily raid pair and ally comparisons, five bosses, both rule orders');
}
async function check([region,tier,ids]){
  const gyms=story.chapters.filter(c=>c.league&&c.reg===region).flatMap(c=>c.gyms);
  const mons=ids.map((i,j)=>({u:'unit-'+j,i,l:100,r:5,s:['hoenn','sinnoh'].includes(region)?j%2:0,w:'box',x:0}));
  const team=mons.slice(0,6).map(m=>m.u);
  const base={mons,team,dexShiny:[],dexCaught:[],elite:{},league89:{link:null},
    story:{chapter:101,unlocked:101,badges:[]},under:{slots:[]},
    seed:{id:'league-test',since:1},eventTeams:{},autoSwitch:true};
  const old={...base,client640:false},modern={...base,client640:true,client641:true};
  const original=JSON.stringify([old,modern]);
  const league=async(snap,direct)=>{
    const result=await request({t:direct?'league89':'friends472',kind:'league',snap,gyms,
      region,tier,offers:[],locked:[]});
    assert.equal(PCC.is640(),snap.client640,region+' wrong client after '+(direct?'panel':'friend picker'));
    assert.equal(result.rows.length,gyms.length);
    return result;
  };
  const compare=snap=>request({t:'compare91',snap,bid:73831,current:team,plan:team});
  await compare(old);
  const legacy=await league(old,true);
  await compare(modern);
  assert.deepEqual(await league(old,false),legacy,region+' legacy result after modern boss');
  const current=await league(modern,true);
  await compare(old);
  assert.deepEqual(await league(modern,false),current,region+' modern result after legacy boss');
  assert.deepEqual(await league(old,true),legacy,region+' switching back must discard cached rounds');
  assert.equal(JSON.stringify([old,modern]),original,'worker changed the input');
  console.log('PASS league rules',region,'legacy',legacy.win,'modern',current.win);
}
(async()=>{
  await daily();
  for(const row of (process.argv.includes('--all')?cases:[cases[3]]))await check(row);
})().catch(err=>{console.error(err.stack||err);process.exitCode=1});
