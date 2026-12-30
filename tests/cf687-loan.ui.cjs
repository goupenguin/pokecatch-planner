'use strict';
// Native loan replacement, with and without a complete live roster. Both
// withdrawal cases must stop before the first save changes the original team.
const assert=require('node:assert/strict'),pw=require(process.env.PCP_PLAYWRIGHT||'playwright');
const {open}=require('./vx633-all-teamswitch-matrix.test.cjs');
const {setup}=require('./audit677-primal.ui.cjs');
async function test(browser,mode){
 const page=await open(browser,390,844);
 try{
  await setup(page);
  const before=['f:guest5:p0','m21','m22','m23','m24','m26'];
  const after=['m20',...before.slice(1,-1),'f:guest7:p1'];
  const r=await page.evaluate(async({mode,before,after})=>{
   let tabs=0,checks=0;
   const snapshots=[],game=client633.Game,save=game.save;
   game.save=function(...args){
    const result=save.apply(this,args);
    snapshots.push(saved633().eventTeams['zone:73831'].slice());return result;
   };
   document.addEventListener('click',e=>{if(e.target.closest('#evt-seg [data-tab]'))tabs++},true);
   document.addEventListener('pointerdown',e=>{
    const cell=e.target.closest('#evt-lend .pc-cell,#evt-pc .pc-cell');
    if(!cell)return;
    if(mode==='during'&&!checks++)Cloud.friends.list.find(f=>f.uid==='guest7').lend=[];
   },true);
   if(mode==='no-list')Cloud.friends.loaded=false;
   const result=await run677({before,after,tag:mode,removeGuest:mode==='before'?'guest7':null});
   return {...result,tabs,snapshots};
  },{mode,before,after});
  const stopped=mode==='before'||mode==='during';
  assert.equal(!!r.err,stopped,JSON.stringify(r));
  for(const row of [r.saved,r.active,r.actual])assert.deepEqual(row,stopped?before:after);
  for(const row of r.snapshots)assert(before.slice(1,-1).every(u=>row.includes(u)));
  if(stopped)assert(r.snapshots.every(row=>row.join()===before.join()));
  else{
   assert.deepEqual(r.taps,[after[0],after.at(-1)]);
   if(mode==='live')assert.equal(r.tabs,2);
  }
  assert.deepEqual(page.errors,[]);
  console.log('PASS',browser.browserType().name(),mode,'gestures',r.taps.length,'tab changes',r.tabs,'stopped',stopped);
 }finally{await page.close()}
}
(async()=>{
 for(const engine of ['chromium','firefox']){
  const browser=await pw[engine].launch({headless:true});
  try{for(const mode of ['live','before','during','no-list'])await test(browser,mode)}
  finally{await browser.close()}
 }
})().catch(e=>{console.error(e);process.exitCode=1});
