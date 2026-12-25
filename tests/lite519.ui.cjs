'use strict';
// Same controlled native page as heat515. Count DOM writes, full animation
// enumerations and budget solves. Never spin the reels or use remote pages.
const assert=require('node:assert/strict');
const setup=require('./heat515.ui.cjs'),play=require(process.env.PCP_PLAYWRIGHT||'playwright');
async function measure(page){
 await page.evaluate(()=>{visit515('casino');document.querySelector('[data-cs-tab=slots]').click()});
 const strip=page.locator('[data-strip166]');
 await strip.waitFor({state:'visible'});
 await page.waitForTimeout(900);
 const r=await page.evaluate(async()=>{
  const game=real440.Game,root=document.querySelector('[data-strip166]');
  const button=root.querySelector('[data-fast166]'),icon=button.querySelector('img'),initial=root.innerText;
  let changes=0,sweeps=0,solves=0,signals=0,receipts=0;
  const observer=new MutationObserver(records=>changes+=records.length);
  observer.observe(root,{childList:true,attributes:true,characterData:true,subtree:true});
  const old=document.getAnimations.bind(document),analyze=PCP.casinoAnalyze;
  document.getAnimations=(...args)=>{sweeps++;return old(...args)};
  PCP.casinoAnalyze=(s,p)=>{if(p?.tab==='slots'){solves++;if(s.casino?.slotN?.spins===0)receipts++}return analyze(s,p)};
  const notify=()=>signals++;
  window.addEventListener('pcp-save-ready',notify);
  const save=async amount=>{
    const received=new Promise((resolve,reject)=>{
      const finish=()=>{clearTimeout(timer);resolve()};
      const timer=setTimeout(()=>{window.removeEventListener('pcp-save-ready',finish);reject(Error('missing save event'))},3500);
      window.addEventListener('pcp-save-ready',finish,{once:true});
    });
    game.S.money=amount;game.S.stats.battles=(game.S.stats.battles||0)+1;game.save();
    await received;await new Promise(r=>setTimeout(r,85));
  };
  const base=game.S.money;
  // The first native save fills absent spin counters. Count that invalidation
  // separately, then hold the now-present receipt constant across five saves.
  await save(base+1);
  const initialChanges=changes,initialSolves=solves;
  changes=sweeps=solves=signals=0;
  for(let i=2;i<=6;i++)await save(base+i);
  observer.disconnect();
  const res={initialChanges,initialSolves,receipts,signals,changes,sweeps,solves,sameText:initial===root.innerText,sameIcon:button.querySelector('img')===icon};
  await save(1);
  res.disabled=button.disabled;res.noBudget=/当前预算内暂无/.test(root.innerText);
  await save(base);
  res.restored=!button.disabled&&initial===root.innerText;
  root.querySelector('[data-pct166]').textContent='';
  window.dispatchEvent(new Event('pcp-save-ready'));
  res.repaired=/预算 100%/.test(root.innerText);
  const el=document.createElement('i');document.body.append(el);
  const wave=el.animate([{opacity:0},{opacity:1}],{duration:1000,iterations:Infinity});
  const finite=el.animate([{opacity:0},{opacity:1}],{duration:4000});
  el.click();await new Promise(r=>setTimeout(r,200));
  res.infinite=wave.playState;res.finite=finite.playState;
  el.remove();window.removeEventListener('pcp-save-ready',notify);
  return res;
 });
 console.log(JSON.stringify(r));
 assert.ok(r.signals>=5);assert.ok(r.initialSolves>0&&r.receipts>=r.initialSolves,'new receipt invalidates previews');
 for(const k of ['sameText','disabled','noBudget','restored','repaired'])assert.equal(r[k],true,k);
 assert.equal(r.infinite,'paused');assert.equal(r.finite,'running');
 if(!process.env.CHROME515){
  assert.equal(r.initialChanges,0);assert.equal(r.changes,0,'No repeated writes to the same visible strip');
  assert.equal(r.sameIcon,true);assert.equal(r.sweeps,0);assert.equal(r.solves,0);
 }
}
(async()=>{
 const engine=process.argv[2]||'chromium';
 const browser=await play[engine].launch();
 try{await setup(browser,390,measure)}finally{await browser.close()}
 console.log('PASS',engine,'stable controls, budget transitions, remount and animations');
})().catch(e=>{console.error(e);process.exitCode=1});
