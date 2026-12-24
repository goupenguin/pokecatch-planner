'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs');
global.self=global;
require('../chrome/core.js');
require('../chrome/calc.js');
require('../chrome/reminders.js');
require('../chrome/save-worker.js');
const L=require('../chrome/data/live.json');
const src=fs.readFileSync('chrome/game.js','utf8'),app=fs.readFileSync('chrome/app.js','utf8');
const part=(s,a,b)=>{const i=s.indexOf(a),j=s.indexOf(b,i+1);assert(i>=0&&j>i,a);return s.slice(i,j)};
const now=Date.parse('2026-12-24T13:27:48+08:00'), day=PCP.ugDate(now);
const reg='kanto',key='pidgeotite';
const state=()=>({trainer:{id:0,since:1},mons:[],stats:{battles:1},team:[],adv:{chapter:0,node:0,nodes:[],event:{raid:true,reg,date:day},battle:{raid:true,enemies:[{id:25,shiny:true}]}},raids:{pity:{[reg]:{date:day,n:148},johto:{date:day,n:24}}},buffs:{},mega:{}});
async function sample(s,lockOnly){
 let result;
 const processor=global.__pcpCreateSaveProcessor({PCP,PCC,postMessage:r=>{result=r}});
 await processor({data:{type:'save',id:1,raw:JSON.stringify(s),lockOnly,active:false}});
 assert.equal(result?.type,'result',result?.message);
 return result.save;
}
(async()=>{
 const s=state();
 for(const lock of [false,true]){
  const view=await sample(s,lock);
  assert.equal(view.raids?.pity?.[reg]?.n,148,'daily pity must reach the HUD in both modes');
  assert.equal(view.raids.pity.johto,undefined);
 }
 const fx=new Function('PCP','PCR',part(src,'  function legBuff(','  function legCnt(')+part(src,'  function catchOdds305(','  function legLines(')+'return {pity305,raidCapture441,roamCapture441,clockText441,catchOdds305}')(PCP,PCR);
 assert.match(fx.raidCapture441(s,L.k),/第 149 球 1%.*最多再投 2 球保底/);
 s.buffs.capture={key:'golden-razz-berry',until:Date.now()+3600000};
 assert.match(fx.raidCapture441(s,L.k),/第 149 球 1\.5%/);
 s.raids.pity.kanto.n=149;
 assert.match(fx.raidCapture441(s,L.k),/第 150 球 100%.*下一球保底/);
 s.raids.pity.kanto.n=150;
 assert.match(fx.raidCapture441(s,L.k),/待同步/);
 s.adv.event.date='2026-12-25';
 assert.equal(fx.pity305(s,150),'最多再投 150 球保底');
 s.adv.event.date='special'; assert.equal(fx.pity305(s,150),'');
 s.adv.event.date='fete15';s.fete15={pity:{kanto:149}};
 assert.match(fx.raidCapture441(s,L.k),/第 150 球 100%/);
 for(const lock of [true,false])assert.equal((await sample(s,lock)).fete15.pity.kanto,149);
 s.adv={chapter:1,nodes:[],battle:{roam:true,enemies:[{id:243}]}};
 s.items={'master-ball':1};
 for(const lock of [true,false])assert.match(fx.roamCapture441(await sample(s,lock),L.k),/大师球.*100%/);
 s.items['master-ball']=0;assert.match(fx.roamCapture441(await sample(s,true),L.k),/6%/);
 const raid=L.raids.find(r=>r.key===key);
 const m=s.mega={g:{},s:{},r:{[key]:43,other:700},dry:{[key]:{n:29,s:9},other:{n:666,s:777}}};
 s.adv={chapter:0,nodes:[],zone:{id:9070181,mch:key},battle:{megaRaid:key,enemies:[{id:70181}]}};
 const base=JSON.stringify(m);
 const calc=()=>PCP.chapterOdds441(raid,m,L);
 assert.equal(calc().attempts,43);assert.equal(calc().shiny,.1);
 assert(Math.abs(calc().n.rate-.035)<1e-12);assert.equal(calc().s.rate,.04);
 assert.equal(JSON.stringify(m),base,'must not mutate save');
 m.r[key]++; // a loss advances battles, not either stone counter
 assert.equal(calc().n.dry,29);assert.equal(calc().s.dry,9);
 m.dry[key].n++;assert.equal(calc().n.rate,.04);assert.equal(calc().s.rate,.04);
 m.g[key]=[0,1];assert.equal(calc().shiny,1);assert.equal(calc().n,null);
 for(const lock of [true,false]){
  const view=await sample(s,lock);
  const c=PCP.chapterOdds441(raid,view.mega,L);
  assert.deepEqual(c,calc());
  if(lock)assert.equal(view.mega.dry.other,undefined);
 }
 m.s[key]=1;assert.equal(calc().s,null);
 const forced=PCP.chapterOdds441(L.raids.find(r=>r.key==='lucarionite'),{},L);
 assert.equal(forced.shiny,1);assert.equal(forced.n,null);assert.equal(forced.s.rate,1);
 const old=PCP.chapterOdds441(raid,{r:{[key]:95}},L);
 assert.equal(old.s.dry,9);assert.equal(old.n.dry,95);
 assert.equal(PCP.chapterOdds441(raid,{r:{[key]:-1}},L),null);
 const readBars=new Function('PCP','itemUrl','esc','raidPlaceOf',part(app,'function megaRaidBars(','function megaFarmLine(')+';return megaRaidBars')(PCP,()=>'',String,()=> '关都');
 const html=readBars({k:key,zh:'大比鸟石'},raid,null,{r:{[key]:48},dry:{[key]:{n:29,s:9}}},L).replace(/<[^>]*>/g,'');
 assert.match(html,/已打 48 场.*首领异色率 10%/);assert.match(html,/普通首领.*3\.5%.*异色首领.*4%/);
 assert.doesNotMatch(html,/已打赢|已赢/);
 for(const [date,expected] of [['2026-12-24T06:59:30+08:00','07:00'],['2026-07-20T05:59:30+08:00','06:00']]){
   const t=Date.parse(date),end=PCR.nextParis(null,0,0,t);
   assert.equal(PCR.HM(end),expected);
   assert.match(fx.clockText441(end,t,'换日'),/余 00时01分/);
   assert.match(fx.clockText441(end,end,'换日'),/已换日/);
 }
 assert.match(fx.clockText441(Math.floor(now/36e5)*36e5+36e5,now,'换时段'),/14:00.*余 00时33分/);
 assert.match(fx.catchOdds305(.01),/50% 约 69 把 · 90% 约 230 把/);
 console.log('PASS #59 #77 daily and event pity, two save modes, master ball, weather slot, summer and winter reset, losses, color-specific and fixed drops');
})().catch(e=>{console.error(e.stack);process.exitCode=1});
