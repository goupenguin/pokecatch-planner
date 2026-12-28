'use strict';
// Use the isolated public client. Only the game writes its synthetic state.
process.env.TZ='Asia/Shanghai';
process.env.PCP_CLIENT??='06351';
process.env.BOX515='1544';
process.env.REF515='working';
const path=require('node:path'),fs=require('node:fs'),assert=require('node:assert/strict');
const setup=require('./heat515.ui.cjs'),pw=require(process.env.PCP_PLAYWRIGHT||'playwright');
const dst=process.env.PCP_QA_672;
const select='[data-pcp=foot] select[data-a=tgt]';
async function instrument(page){
 await page.evaluate(()=>{
  window.count672={};window.actions672=[];
  for(const k of ['stoneCheck','itemResetRows555','rotomSchedule','stoneRanks105','nextMegaHour']){
   const fn=PCP[k];PCP[k]=(...args)=>{count672[k]=(count672[k]||0)+1;return fn(...args)};
  }
  document.addEventListener('click',e=>{
   const button=e.target.closest('.mp-go,.mp-restart,[data-screen=map],#chapter-btn');
   if(button)actions672.push(button.className||button.id);
  },true);
 });
}
async function testPage(page,engine,width){
 await page.waitForFunction(sel=>document.querySelector(sel)?.options.length>25&&!!window.__pcpFarmNow?.()?.LIVE,select);
 await page.evaluate(()=>{window.__pcpSetMini?.(false);window.__pcpBarRefresh?.()});
 await page.waitForTimeout(350);
 const update=async (f,expected)=>{
  await page.evaluate(f);
  await page.waitForFunction(expected,undefined,{timeout:8000});
 };
 const cost=await page.evaluate(sel=>{
  const b=document.querySelector('[data-pcp=minbar]');
  const read=()=>[...document.querySelector(sel).options].map(o=>[o.value,o.textContent,o.selected]);
  const old=Date.now,t=old();Date.now=()=>t;
  try{
   window.__pcpEnsureFoot(b);
   const before=read();window.count672={};const start=performance.now();
   for(let i=0;i<50;i++)window.__pcpEnsureFoot(b);
   return {ms:+(performance.now()-start).toFixed(1),calls:{...count672},same:JSON.stringify(before)===JSON.stringify(read()),n:before.length};
  }finally{Date.now=old}
 },select);
 assert(cost.same);
 console.log(engine,width,'50 repeated draws',JSON.stringify(cost));
 if(process.env.BENCH672)return;
 assert.equal(cost.calls.itemResetRows555||0,0);
 assert.equal(cost.calls.nextMegaHour||0,0);
 assert.equal(cost.calls.rotomSchedule||0,0);
 await page.selectOption(select,'look:item:zygarde-cell');
 assert.equal(await page.locator('[data-pcp=foot] button[data-a=go]').count(),0);
 await update(()=>{
  const E=real440.Game,s=E.S;
  for(const [index,id] of [[14,716],[15,717]])s.mons[index]={...E.makeMon(id,80,{}),uid:index+1};
  s.items['zygarde-cell']=99;s.stats.hatched=18;s.adv.questFrom={'egg:490':0};
  E.save();
 },()=>document.querySelector('[data-pcp=foot] select[data-a=tgt]')?.value==='item:zygarde-cell');
 assert.equal(await page.evaluate(()=>real440.Game.owns(716)&&real440.Game.owns(717)),true);
 assert.match(await page.locator(select+' option:checked').textContent(),/99\/100/);
 await page.locator('[data-pcp=foot]').evaluate(el=>el.scrollIntoView({block:'nearest'}));
 if(dst){fs.mkdirSync(dst,{recursive:true});await page.screenshot({path:path.join(dst,engine+'-'+width+'.png')})}
 const box=await page.locator(select).boundingBox();
 assert(box&&box.x>=0&&box.x+box.width<=width+1&&box.y>=0&&box.y+box.height<=page.viewportSize().height+1);
 const before=await page.evaluate(()=>{
  const e=real440.Game,s=e.S;
  const b=document.querySelector('[data-pcp=foot] button[data-a=go]');
  s.items['zygarde-cell']=100;e.save();
  // Old menu and new inventory coexist for the rest of this JS task.
  b.click();
  return [s.adv.chapter,!!document.querySelector('[data-pcp=foot] button[data-a=stop]'),actions672.length];
 });
 assert.deepEqual(before,[0,false,0]);
 await page.waitForFunction(()=>!document.querySelector('option[value="item:zygarde-cell"]'));
 await page.waitForFunction(()=>document.querySelector('option[value="look:item:egg:490"]')?.textContent.includes('18/20'));
 await page.selectOption(select,'look:item:egg:490');
 await update(()=>{const E=real440.Game;E.S.stats.hatched=20;E.save()},()=>document.querySelector('[data-pcp=foot] select[data-a=tgt]')?.value==='item:egg:490');
 // Re-mount the HUD foot, then change irrelevant counters and six XP values.
 await page.evaluate(()=>{
  const b=document.querySelector('[data-pcp=minbar]');b.querySelector('[data-pcp=foot]').remove();window.__pcpEnsureFoot(b);
  const E=real440.Game,s=E.S;s.money++;s.stats.battles++;for(const m of s.mons.slice(0,6))m.xp++;
  window.newSave672=false;window.addEventListener('pcp-save-ready',()=>{window.newSave672=true},{once:true});E.save();
 });
 await page.waitForFunction(()=>newSave672);
 assert.equal(await page.inputValue(select),'item:egg:490');
 await update(()=>{const E=real440.Game;E.S.adv.gifts['egg:490']=true;E.save()},()=>!document.querySelector('option[value="item:egg:490"]'));
 assert.deepEqual(await page.evaluate(()=>actions672),[]);
 console.log('PASS',engine,width,'current bag before receipt, no stray navigation, egg 18/20 → eligible → collected, remount and XP');
}
(async()=>{
 for(const engine of ['chromium','firefox']){
  const b=await pw[engine].launch({headless:true});
  try{for(const w of process.env.BENCH672?[390]:[390,820,1280])await setup(b,w,p=>testPage(p,engine,w),instrument)}
  finally{await b.close()}
 }
})().catch(e=>{console.error(e);process.exitCode=1});
