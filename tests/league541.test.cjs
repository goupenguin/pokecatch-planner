'use strict';
// No network, player file or random outcome. Stub only the round simulator.
const fs=require('node:fs'),assert=require('node:assert/strict'),vm=require('node:vm'),path=require('node:path');
const root=path.resolve(process.env.CHROME541||'chrome');
global.self=global;require(path.join(root,'core.js'));
const data=Object.fromEntries(['species','boss','xp','taste','evo','live','bloc','moves','ug','rewards','story'].map(k=>[k,require(path.join(root,'data',k+'.json'))]));
const gyms=data.story.chapters.filter(c=>c.league&&c.reg==='kanto').flatMap(c=>c.gyms);
const marker='const z=storyWinUnits(units,r.enemies,n,-1,r.cache,r.opt)';
const src=fs.readFileSync(path.join(root,'calc.js'),'utf8');assert(src.includes(marker));
vm.runInThisContext(src.replace(marker,'const z=globalThis.trial541(units,rounds.indexOf(r),n)'),{filename:'calc.js'});
require(path.join(root,'compute.js'));PCJ.setData(data);
const mon=(i,j)=>({u:'m'+j,i,l:100,r:5,s:0,w:'box'});
const own=[3,6,9,65,130,149,143,68,94,59,34,18].map(mon);
const offers=[{...mon(25,15),u:'guest',borrowed:true,w:undefined}];
const ids=own.slice(0,6).map(m=>m.u);
const s={mons:own,seed:{id:541,since:1},team:[],eventTeams:{'league:kanto':ids},bossNight:true,autoSwitch:true,story:{unlocked:100},dexShiny:[],dexCaught:[]};
const before=JSON.stringify([s,offers]);
function example(name,win,turns,expected){
 const full=new Map();
 global.trial541=(units,i,n)=>{
  const team=units.map(x=>x.u),borrow=team.includes('guest'),k=JSON.stringify(team);
  assert.equal(units.length,6);
  if(n===1000)full.set(k,(full.get(k)||0)+1);
  return {win:borrow?(typeof win==='function'?win(i,n):win):1,hpMargin:borrow?.02:.95,
    turns:borrow?typeof turns==='function'?turns(i,n):turns:10,n};
 };
 const r=PCC.league89(s,gyms,2,'kanto',offers);
 assert.equal(r.team.includes('guest'),expected,name);
 assert.equal(r.rows.length,gyms.length);
 assert.equal(r.win,1);
 assert.equal(r.prev,1);
 assert.equal(full.get(JSON.stringify(ids)),gyms.length);
 assert.equal(Math.max(...full.values()),gyms.length);
 assert.equal(JSON.stringify([s,offers]),before);
 assert.equal(r.prevTurns,10*gyms.length);
 assert.equal(r.turns,r.rows.reduce((v,x)=>v+x.turns,0));
 console.log('PASS league541',name,r.turns,r.prevTurns,full.size);
}
example('faster guest',1,6,true);
example('one slow round',1,i=>i===0?11:5,true);
example('slower series',1,i=>i===0?3:20,false);
example('equal saves quota',1,10,false);
example('one loss costs the series',(i,n)=>i===0&&n===1000?.999:1,1,false);
example('screen gain lost on verification',1,(i,n)=>n===64?1:15,false);
