'use strict';
// From repository root, with the same local game files as heat515.ui.cjs:
// node tests/vx647-load.ui.cjs dist/baseline dist/candidate
// Each path is an unpacked Chrome release, or the repository's chrome directory.
// REPEAT647=5 WARMUP647=12000 MODES647=idle,save. Set WARMUP647=0 for early startup.
// Optional xp mode also changes the six visible members before each save.
// SETTLE647=1 separates first native save / page-entry normalization from steady state.
// HOST_CLOCK647=1 schedules only the test's pulses from Node. The game, extension,
// CPU throttling, measured page clock and interval validity checks stay unchanged.
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const pw=require(process.env.PCP_PLAYWRIGHT||'playwright');
const setup=require('./heat515.ui.cjs');
const pages=['team','underground','casino'];
const fields=['TaskDuration','ScriptDuration','LayoutDuration','RecalcStyleDuration','LayoutCount','RecalcStyleCount'];
const rounds=Number(process.env.REPEAT647||5);
// Repeat a discarded round with the same group order and all three controls.
const firstRound=Number(process.env.FIRST647||1);
const warmup=Number(process.env.WARMUP647??12000);
const settle=process.env.SETTLE647==='1',hostClock=process.env.HOST_CLOCK647==='1';
const modes=(process.env.MODES647||'idle,save').split(',');
const box=Number(process.env.BOX515||1544);
const cpu=Number(process.env.CPU515||4);
const [base,candidate]=process.argv.slice(2);
const version=dir=>JSON.parse(fs.readFileSync(path.join(dir,'manifest.json'),'utf8')).version;
const median=xs=>{
 const s=[...xs].sort((a,b)=>a-b);
 return (s[Math.floor((s.length-1)/2)]+s[Math.floor(s.length/2)])/2;
};
async function init(page){
  if(hostClock)await page.exposeFunction('waitHost647',ms=>new Promise(resolve=>setTimeout(resolve,ms)));
 await page.addInitScript(()=>{
   // The native game reads these flags before extension scripts run.
   // Match the five decorative settings across ALL groups, including the control.
   window.timer647=window.setTimeout;
   localStorage.setItem('pokecatch-perf',JSON.stringify({atk:true,capture:true,evo:true,intro:true,
     reward:true,weather:false,glint:false,alive:true,banner:false,bg:false,glass:false,sleep:300000}));
 });
}
// Use an identical native save and delay in the control and both releases.
// Reject a run if the game is still changing progression, or an active planner
// has yet to read the save. Do not count setup work inside a timed interval.
async function stabilize(page,id,active){
 const start=await page.evaluate(()=>{
  const E=real440.Game,s=E.S;
  window.progress647=()=>JSON.stringify([s.under.day,s.under.next,s.adv.chapter,s.adv.unlocked,
    s.adv.badges,s.adv.questFrom,s.stats.hatched]);
  s.stats.battles=(s.stats.battles||0)+1;
  E.save();
  return {serial:s.stats.battles,state:progress647()};
 });
 await page.waitForTimeout(3200);
 const end=await page.evaluate(active=>{
  const s=real440.Game.S;
  return {serial:active?window.__pcpFastSave(['stats'])?.stats?.battles:s.stats.battles,
    state:progress647(),day:s.under.day};
 },active);
 assert.equal(end.serial,start.serial,'first save was not applied');
 assert.equal(end.state,start.state,'progress not stable after entry');
 if(id==='underground')assert.ok(end.day,'underground calendar not ready');
 return start.state;
}
async function measure(page,metrics,mode,active){
 const first=await metrics();
 const result=await page.evaluate(async mode=>{
  const E=real440.Game,s=E.S,start=performance.now(),writes=writes515;
  const waitUntil=t=>{
    const delay=Math.max(0,start+t-performance.now());
    return window.waitHost647?window.waitHost647(delay):new Promise(r=>window.timer647(r,delay));
  };
  let n=0,saveMs=0;
  if(mode==='save'||mode==='xp'){
   for(let i=0;i<7;i++){
    if(i)await waitUntil(i*550);
    const t=performance.now();
    s.money++;s.stats.battles=(s.stats.battles||0)+1;
    if(mode==='xp')for(let j=0;j<6;j++)s.mons[j].xp=(s.mons[j].xp||0)+1;
    E.save();
    saveMs+=performance.now()-t;n++;
   }
  }
  await waitUntil(3600);
  return {n,saveMs:Math.round(saveMs),ms:Math.round(performance.now()-start),
   writes:writes515-writes,weather:real440.Perf?.on('weather'),lite:document.documentElement.hasAttribute('data-pcp-lite'),
   box:s.mons.length,screen:window.current515};
 },mode);
 const last=await metrics();
 assert.equal(result.n,mode==='idle'?0:7);
 if(mode==='xp')assert.ok(await page.evaluate(()=>{
   const m=JSON.parse(localStorage.getItem('gachamon-save-v1')).mons;
   return Array.isArray(m)&&m.length===real440.Game.S.mons.length&&
     m.slice(0,6).every((member,j)=>member.xp>=7&&member.xp===real440.Game.S.mons[j].xp);
 }),'native game saved the entire plain party');
 assert.equal(result.weather,false,'game started with different native effects');
 assert.equal(result.lite,active,'unexpected planner render mode');
 assert.equal(result.box,box);
 assert.ok(result.ms>=3590&&result.ms<4000,'invalid measurement interval '+result.ms);
 for(const field of fields){
  const value=last[field]-first[field];
  assert.ok(Number.isFinite(value)&&value>=0,field);
  result[field]=Math.round(value*(field.endsWith('Count')?1:1000));
 }
 return result;
}
async function run(browser,group,round){
 const {dir,name}=group;
 process.env.CHROME515=dir;
 process.env.REF515=name==='off'?'off':'working';
 const results={};
 await setup(browser,390,async page=>{
  const cdp=await page.context().newCDPSession(page);
  await cdp.send('Performance.enable');
  await cdp.send('Emulation.setCPUThrottlingRate',{rate:cpu});
  const metrics=async()=>Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map(m=>[m.name,m.value]));
  // Game 0.6.351 precomputes encounter locations 8 s after loading. Keep this
  // one-time native cost separate from repeated saves and idle page measurements.
  if(warmup)await page.waitForTimeout(warmup);
  for(const id of pages){
   if(id!=='team')await page.evaluate(id=>visit515(id),id);
   if(id==='casino')await page.locator('[data-cs-tab=slots]').evaluate(el=>el.click());
   await page.waitForTimeout(1300);
   const initial=settle&&await stabilize(page,id,name!=='off');
   for(const mode of modes){
    const r=await measure(page,metrics,mode,name!=='off');
    assert.equal(r.screen,id);
    if(settle)assert.equal(await page.evaluate(()=>progress647()),initial,'progress changed during measurement');
    (results[mode]??={})[id]=r;
    console.log('page',round,name,mode,JSON.stringify(r));
   }
  }
 },null,init);
 return {name,round,results};
}
(async()=>{
 assert.ok(base&&candidate,'provide baseline and candidate directories');
 assert.ok(Number.isInteger(rounds)&&rounds>0&&Number.isInteger(warmup)&&warmup>=0);
 assert.ok(Number.isInteger(firstRound)&&firstRound>=1);
 assert.ok(new Set(modes).size===modes.length&&modes.every(m=>['idle','save','xp'].includes(m)));
 assert.ok(Number.isInteger(box)&&box>=6&&Number.isFinite(cpu)&&cpu>=1);
 process.env.BOX515=String(box);process.env.MODE515='auto';
 const groups=[{name:'base',dir:base},{name:'candidate',dir:candidate},{name:'off',dir:candidate}];
 const orders=[[0,1,2],[1,2,0],[2,0,1],[1,0,2],[2,1,0],[0,2,1]];
 const all=[],browser=await pw.chromium.launch({headless:true});
 try{
  console.log('input',JSON.stringify({versions:[version(base),version(candidate)],client:process.env.PCP_CLIENT,
   browser:browser.version(),warmup,settle,hostClock,modes,rounds,box,cpu}));
  for(let round=firstRound-1;round<firstRound-1+rounds;round++){
   for(const i of orders[round%orders.length])all.push(await run(browser,groups[i],round+1));
  }
 }finally{await browser.close()}
 for(const mode of modes)for(const {name} of groups){
  const rows=all.filter(r=>r.name===name).map(r=>r.results[mode]);
  assert.equal(rows.length,rounds);
  const summary={};
  for(const field of [...fields,'saveMs','writes']){
   const totals=rows.map(row=>pages.reduce((acc,id)=>acc+row[id][field],0));
   summary[field]={median:median(totals),totals};
  }
  console.log('summary',mode,name,JSON.stringify(summary));
 }
})().catch(e=>{console.error(e);process.exitCode=1});
