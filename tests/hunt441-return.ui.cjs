'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict'),path=require('node:path'),play=require(process.env.PCP_PLAYWRIGHT||'playwright');
const engine=process.env.ENGINE407||'chromium';
// Reuse the archived, browser-only Frost fixture with a local runtime. No game site.
const text=fs.readFileSync('tests/archive/test-frost-rotom312.cjs','utf8');
// 0.6.35 MegaChapters.calm downgrades natural Route 217 blizzard to snow once Kalos is cleared;
// use a real 0.6.35 nocturnal abomasite raid blizzard window for unlocked=101.
const body=text.slice(text.indexOf('function html()'),text.indexOf('(async()=>{'))
  .replace('2026-12-20T23:15:00+08:00','2026-12-30T22:15:00+08:00');
// Firefox blob workers can bypass the page route when they import scripts.
const boot=new Function('fs','path','ROOT','serve',body.replace("'http://localhost/'","(await serve())+'/'")+
  ';return boot')(fs,path,process.cwd(),require('./static454.cjs'));
async function exercise(browser,from,manual=false,caught=false){
 const {page,errors}=await boot(browser);
 try{
  page.setDefaultTimeout(12500);
  if(from!==55)await page.evaluate(from=>{
   state.adv.chapter=from;state.adv.nodes=[{type:'wild',name:'Road'}];save(110);
   if(from===72){
     const unova=document.querySelector('[data-rg=unova]'),old=unova.onclick;
     unova.onclick=e=>{
       old(e);const row=document.querySelector('[data-ch="83"]');row.dataset.ch='72';row.textContent='章72';
       row.onclick=()=>{
         row.classList.add('sel');
         const b=document.createElement('button');b.className='mp-go';b.dataset.go=72;b.textContent='前往';document.querySelector('#detail').replaceChildren(b);
         b.onclick=()=>{visits.push(72);state.adv.chapter=72;state.adv.nodes=[{type:'wild',name:'Road'}];save(130);show(false)};
       };
     };
   }
  },from);
  await page.waitForSelector('option[value="rotom:47903"]',{state:'attached'});
  if(from===55){
    assert.equal(await page.locator('[data-a=tgt]').inputValue(),'rotom:47903');
    await page.selectOption('[data-a=tgt]','loop');await page.evaluate(()=>save(111));
    await page.waitForTimeout(600);assert.equal(await page.locator('[data-a=tgt]').inputValue(),'loop');
  }
  await page.selectOption('[data-a=tgt]','rotom:47903');
  await page.evaluate(()=>{save(112);document.querySelector('[data-a=go]').click()});
  await page.waitForFunction(()=>window.__pcpArMetrics().on&&state.adv.chapter===55);
  await page.waitForTimeout(400);
  if(from===55)await page.evaluate(()=>show(true));
  if(caught)await page.evaluate(()=>{state.dex[47903]={caught:1};save(119)});
  else await page.clock.setSystemTime(new Date('2026-12-30T23:00:01+08:00'));
  await page.evaluate(()=>{state.adv.node=1;save(120)});
  await page.waitForFunction(()=>!__pcpArMetrics().on&&!!__pcpIdle105());
  if(manual){
    await page.locator('[data-screen=friends]').click();
    await page.locator('[data-screen=adventure]').click();
    await page.waitForTimeout(5800);
    assert.deepEqual(await page.evaluate(()=>visits),[55]);
    assert.equal(await page.evaluate(()=>__pcpIdle105()),'');
  }else{
    await page.waitForFunction(want=>state.adv.chapter===want,from===55?83:from);
    assert.deepEqual(await page.evaluate(()=>visits),from===55?[83]:[55,from]);
  }
  assert.deepEqual(errors,[]);console.log('PASS',engine,{from,manual,caught});
 }catch(err){
   console.error({from,manual,caught,errors},await page.evaluate(()=>[__pcpArMetrics?.(),__pcpIdle105?.(),visits,document.querySelector('.screen.active')?.id]));
   throw err;
 }finally{await page.close()}
}
(async()=>{
 const browser=await play[engine].launch({headless:true});
 try{
  const res=await Promise.allSettled([[55],[83],[72,false,true],[83,true]].map(args=>exercise(browser,...args)));
  for(const r of res)if(r.status==='rejected')throw r.reason;
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
