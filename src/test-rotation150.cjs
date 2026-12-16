'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs');
global.self=global.window=global;
for(const name of ['core','calc','tower-engine','tower','cf','bloc','giant','training140','view140','farm150'])require('./'+name+'.js');
const D=Object.fromEntries(['species','moves','evo','bloc','ug','live','mega'].map(k=>[k,require('./data/'+k+'.json')]));
PCC.setData(D);PCB.set(D.bloc);PCB.setMoves(D.moves);PCF.set(D.bloc,D.moves,D.species,D.evo);
const engine=createTowerEngine(Math,Date),{Game,CONFIG}=engine;
assert.deepEqual([CONFIG.CANDY_RUN.TEAM,CONFIG.BLOC_BOSS.TEAM,CONFIG.UNDERGROUND.TEAM,CONFIG.RAID.MINE,CONFIG.WORLDBOSS.TEAM],[6,10,3,2,6]);
const week='2026-12-14',mons=Array.from({length:24},(_,j)=>({u:j+1,i:j+1,l:100,r:4,w:'box'}));
const snap={seed:{id:22,since:123},mons,lastTick:Date.parse('2026-12-16T09:00Z'),story:{unlocked:101,badges:['Maître Hoenn','Maître Kalos']}};
const a=PCT.run(snap,week,1),part=PCT.run({...snap,mons:mons.filter(x=>a.team.includes(x.u))},week,1);
assert.equal(a.entered.length,24);assert.equal(a.team.length,6);assert(a.floor>part.floor);
const source=fs.readFileSync(__dirname+'/tower.js','utf8'),ref=source.replace('    indexTeam(engine);','');
assert.notEqual(source,ref);Function(ref)();assert.deepEqual(PCT.run(snap,week,1),a);Function(source)();
assert.equal(PCT.trainingOrder(snap,a).length,24);
const specific=[{u:25,i:25,l:100,w:'pension'},{u:26,i:26,l:100,w:'under0'},{u:27,i:27,l:100,w:'candy'},{u:28,i:28,l:100,link89:true},{u:26,i:26,l:100,w:'under0'}];
assert.deepEqual(PCT.pool({mons:specific}).map(x=>x.u),[27,26]);
assert.deepEqual(PCB.pool(specific).map(x=>x.u),[27]);
assert.deepEqual(specific.filter(PCF.available141),[]);
for(const [obj,k] of [[PCB,10],[PCF,6]]){
  assert(obj.legal(mons.slice(0,k)));assert(!obj.legal(mons.slice(0,k+1)));
  assert(!obj.legal([mons[0],{...mons[1],u:1}]));
}
for(const [count,expected] of [[0,0],[80,.1],[151,.2]]){
  const st=Game.freshState();st.mons=[{uid:1,id:3,level:100,shiny:true}];
  for(let j=1;j<=count;j++)st.dex[j]={caught:1,shiny:true};
  Game.sandbox(st,()=>assert.equal(Game.shinyStat({...st.mons[0],uid:'t:1',src:1}),expected));
}
assert.notEqual(PCT.signature(snap),PCT.signature({...snap,dexShiny:[1]}));
const ids=[1,2,3,4,5,6],row={at:Date.now(),res:{team:ids,stamp150:PCP.candyStamp150(snap,ids)}};
const tweak=(u,k)=>({...snap,mons:mons.map(m=>m.u===u?{...m,...k}:m)});
assert(PCP.candyRecent150(tweak(7,{l:88}),row));assert(!PCP.candyRecent150(tweak(1,{w:'under1'}),row));
assert(!PCP.candyRecent150(tweak(1,{link89:true}),row));assert(!PCP.candyRecent150(snap,{...row,at:Date.now()-3600000}));
const day=PCP.ugDate(),job={snap,kind:'candy',day,arg:'rock',left:2,used:0,stones:D.mega.stones};
const start=performance.now(),res=PCInvest.calculate(job,Date.now()+18000);
assert(res.checked<=12);assert(res.rows[0].rating);assert(res.extra);
const team=mons.slice(0,6).map(x=>({...x,l:88}));
const pair=PCInvest.calculate({...job,snap:{...snap,mons:team}},Date.now()+18000);
if(pair.extra.joint){
 const r=pair.extra.joint,up=new Set(r.steps.map(v=>v.u));
 const t=r.team.map(u=>team.find(x=>x.u===u)).map(x=>up.has(x.u)?{...x,l:100,r:5}:x);
 assert.equal(up.size,2);assert(PCF.legal(t));
 assert.deepEqual(r.values,PCF.evalTeam(t,job.arg,()=>0,{days:Array(12).fill(day),today:day,maxDex:721}).floors);
}
const under=PCInvest.calculate({...job,kind:'under',b:'dark',start:1,team:[1,2,3]},Date.now()+16000);
assert(Number.isFinite(under.base));assert(under.rows.every(x=>x.mean>under.base));
const board=PCGIANT_GLOBAL.rows.map((x,i)=>({u:i+1,i:x.id,l:99,r:4}));
const shortlist=PCInvest.screen(board,PCC.shinyCtx({mons:board}),[899]);
assert(shortlist.short.some(x=>x.u===899));assert(shortlist.short.length<100);
assert.deepEqual([93,95,98,100,110,129,130].map(f=>PCF.predictRewards(f)['rare-candy']),[30,30,30,30,35,35,40]);
assert.equal(PCF.predictRewards(100)['exp-candy-big']-PCF.predictRewards(93)['exp-candy-big'],57);
const {rank,maps,odds}=PCFarm150;
let sum=0;for(let n=0;n<8000;n++)sum+=PCP._csSlotEval((t,k,i)=>(Math.floor(n/20**i)%20+.5)/20,1,1).coins;
assert.equal(odds,sum/8000/2500);assert.equal(rank().list[0].ch,29);assert.equal(rank().list[0].full,null);
assert(rank({spent:5,back:6}).err);assert(rank({spent:5,sale:6000}).err);
assert(maps.every(x=>x.wins>=x.trials*.995&&x.down<=x.trials*.005&&!x.rare));
const x=rank({spent:1000,back:200,s:3,m:2,xl:5,big:3,rare:7,sale:3000,level:77}).list.find(x=>x.ch===100);
assert.equal(x.cycles,x.coins/(800-7500*odds));
assert.equal(x.full,Math.min(x.ready,x.hourly/55));
console.log('PASS 150:',a.floor,part.floor,'entered',a.entered.length,'screen',board.length,shortlist.short.length,'checks ms',Math.round(performance.now()-start));
const budget={...snap,travelTo:['kanto','johto','hoenn','sinnoh','unova','kalos'],items:{'exp-candy-xl':9,'exp-candy-big':150,'rare-candy':25},under:{gems:{'grass:2':5}}};
const pairCost=PCInvest.pairPrice(mons.slice(0,2),budget);
assert.equal(pairCost.rare,25);assert.equal(pairCost.missing,5);assert(pairCost.short>0);
assert.equal(budget.under.gems['grass:2'],5);
