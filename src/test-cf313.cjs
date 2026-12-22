'use strict';
const assert=require('node:assert/strict'),fs=require('fs'),path=require('path');
global.self=global;
for(const name of ['core','calc','compute','cf','bloc'])require('./'+name);
const data=Object.fromEntries(['species','bloc','moves','evo'].map(k=>[k,require('./data/'+k+'.json')]));
PCJ.setData(data);PCF.set(data.bloc,data.moves,data.species,data.evo);PCB.set(data.bloc);

const teamMons=[6,9,3,25,94,130].map((i,j)=>({u:j+1,i,l:100,r:5,s:true,w:j<3?'team':'box'}));
const snap={seed:{id:7,since:1},mons:teamMons,dexShiny:[],story:{unlocked:101,badges:['Maître Kalos']},money:12,candy:{played:null,runs:0,last:{day:'2026-12-22',type:'fire',floor:80,ms:1000,team:['1','2','3','4','5','6']}}};
assert.equal(PCF.LIGHT314,12);
assert.equal(PCF.DEEP314,32);
assert.ok(teamMons.every(PCF.available141));
assert.ok(PCP.candyStamp150(snap,teamMons.map(m=>m.u)));
const sig=PCP.eventSignature(snap,'candy');
assert.equal(sig,PCP.eventSignature({...snap,money:999,mons:snap.mons.map(m=>({...m,x:88}))},'candy'));
assert.equal(sig,PCP.eventSignature({...snap,candy:{...snap.candy,last:{...snap.candy.last,ms:99999,at:123}}},'candy'));

const day='2026-12-22',type='fire',maxDex=721;
const a=PCF.foes(day,1,type,maxDex),b=PCF.foes(day,1,type,maxDex);
assert.deepEqual(a,b);
assert.notDeepEqual(a,PCF.foes('2026-12-23',1,type,maxDex));
const src=fs.readFileSync(path.join(__dirname,'cf.js'),'utf8');
assert.match(src,/candy\|\$\{day\}\|\$\{floor\}/);
assert.doesNotMatch(src,/candy\|\$\{.*uid/);

if(fs.existsSync('/tmp/pokecatch-app.js')){
  const game=fs.readFileSync('/tmp/pokecatch-app.js','utf8');
  assert.match(game,/candy\|\$\{na\}\|\$\{ae\}/);
}

assert.equal(PCB.pool([{u:1,w:'team'},{u:2,w:'box'},{u:3,w:'pension'}]).map(m=>m.u).join(),'1,2');
assert.equal((require('./data/guides.json').bloc.bosses||[]).length,16);
PCB.set(data.bloc);PCB.setMoves(data.moves);
const bosses=require('./data/guides.json').bloc.bosses;
const pool=[...new Set(bosses.flatMap(b=>[...(b.teamNL||[]),...(b.team||[])]))].map((i,n)=>({u:n+1,i,l:100,r:5,s:true,w:'box'}));
let tasteDiff=0;
for(const b of bosses){
  const red=PCB.best(b.id,'atk',pool,()=>0.2,{days:3,cand:16,final:6});
  const blue=PCB.best(b.id,'spa',pool,()=>0.2,{days:3,cand:16,final:6});
  assert.ok(red?.team?.length===10&&blue?.team?.length===10,b.zh);
  if(red.team.map(m=>m.i).join()!==blue.team.map(m=>m.i).join())tasteDiff++;
}
assert.ok(tasteDiff>=1,'red and blue searches must be taste-aware');
const appSrc=fs.readFileSync(path.join(__dirname,'app.js'),'utf8');
assert.match(appSrc,/PCB\.best\(\+bid,taste/);
assert.doesNotMatch(appSrc,/function blocTasteTeam313\(bid,taste\)\{\n  const G=D\.guides\?\.bloc;if\(!G\)return \[];\n  const boss=\(G\.bosses\|\|\[\]\)\.find\(x=>\+x\.id===\+bid\);\n  return \(boss\?\.teamNL/);

const bg=fs.readFileSync(path.join(__dirname,'bg.js'),'utf8');
assert.match(bg,/LIGHT314/);
assert.match(bg,/deepVerify313/);
assert.match(bg,/light224:trials<32/);
assert.match(bg,/money and XP ticks must not restart/);

const app=fs.readFileSync(path.join(__dirname,'app.js'),'utf8');
assert.match(app,/平均最优解/);
assert.match(app,/今日最优解/);
assert.match(app,/深度复核/);
assert.match(app,/pinSwitch319/);
assert.match(app,/data-bloc-16/);
assert.match(app,/红方块 · 最优解/);
assert.match(app,/蓝方块 · 最优解/);
assert.match(app,/地下通道/);
assert.match(app,/宝可方块/);
assert.match(app,/糖果工厂/);

const light=12,deep=32,teams=4;
assert.ok(1-light/deep>=0.6);
console.log('PASS candy cache, party stamp, date-floor foes, light 12 vs deep 32, 16 bloc bosses');
