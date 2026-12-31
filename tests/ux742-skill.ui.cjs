'use strict';
// No live account or browser profile. Exercise the actual skill button + worker.
const {prepare699}=require('./slim699.ui.cjs');
const assert=require('node:assert/strict'),path=require('node:path');
const play=require(process.env.PCP_PLAYWRIGHT||'playwright');
const engine=process.env.ENGINE407||'chromium';
async function run(browser,width,height){
 const {page,load,errors}=await prepare699(browser,width,height);
 try{
  await load();
  await page.evaluate(end=>{
   const mons=[383,74451,473,248,359,212].map((id,i)=>({uid:i+1,id,level:100,rank:5,shiny:true,ban:[]}));
   const snap=PCP.slim({mons,team:[1,2,3,4,5,6],trainer:{since:1,id:736},
    adv:{unlocked:101,chapter:1,node:0,nodes:[{type:'wild',name:'Route 1'}]},mega:{},elite:{},wildN:100},{client640:true});
   snap.world736={n:3,stage:'capture',captureEnd:end,second:true,caught:true,ready:true,
    types:['ghost','electric','fire'],hpx:[1.28,1.64,1.18,1.27]};
   snap.elite={493:{ed:3,t:4}};
   window.sample736=snap;PCP_APP.setSnap(snap,'manual');
  },Math.max(Date.now(),Date.UTC(2026,11,31))+864e5);
  const tap=locator=>locator[width<1000?'tap':'click']();

  const jump=async to=>{await page.evaluate(to=>window.postMessage({pcp:'jump',to},location.origin),to);
  await page.waitForFunction(t=>document.querySelector('main')?.dataset.page===t,to.split(':')[0]);await page.waitForTimeout(560)};

  await page.evaluate(()=>{
    const post=Worker.prototype.postMessage;
    window.sent742=[];window.taps742=[];
    Worker.prototype.postMessage=function(m,...args){
      if(m?.t==='skillAudit')sent742.push(structuredClone(m.spec));
      return post.call(this,m,...args);
    };
    document.addEventListener('click',e=>{
      if(e.isTrusted)taps742.push(e.target.closest('[data-skill]')?.textContent||e.target.tagName);
    },true);
  });
  const check=async (root,source,stage,number,tag)=>{
   const holder=page.locator(root),btn=holder.locator('[data-skill]');
   await btn.waitFor();
   assert((await btn.innerText()).includes(source));
   const before=await page.evaluate(()=>[sent742.length,taps742.length]);
   assert.deepEqual(before,[number-1,number-1]);
   await tap(btn);
   const result=holder.locator('[data-tip93]');
   await result.waitFor({state:'visible',timeout:20000});
   const text=await result.innerText();
   assert(text.includes('第 3 期 · '+stage)&&text.includes(source),text);
   assert.deepEqual(await page.evaluate(()=>[sent742.length,taps742.length]),[number,number]);
   await result.scrollIntoViewIfNeeded();
   const dims=await result.evaluate(el=>{
     const r=el.getBoundingClientRect();
     const next=el.querySelector('[data-redo94]')?.getBoundingClientRect();
     return [el.scrollWidth-el.clientWidth,r.left,r.right-innerWidth,r.height,document.documentElement.scrollWidth-innerWidth,next?.bottom-r.bottom];
   });
   assert(dims[0]<=1&&dims[1]>=-1&&dims[2]<=1&&dims[3]>30&&dims[4]<=1&&dims[5]<=1,JSON.stringify(dims));
   if(process.env.SHOTS715)await page.screenshot({path:path.join(process.env.SHOTS715,engine+'-'+width+'-'+tag+'742.png')});
  };
  await jump('bosses:target-493');
  const arc=page.locator('#arcdiag');
  assert.equal(await arc.locator('[data-open-bosscalc584="493"]').count(),1);
  assert.equal(await page.locator('#skills94 #foe94').count(),0);
  await check('#arcdiag','当前主队','精英 5 档',1,'detail');
  const route=(ids,chroma)=>'raids:skills-'+encodeURIComponent(JSON.stringify([493,ids,{n:3,tier:5,chroma}]));
  await jump(route([1,2,3,4,5,6],false));
  const shelf=page.locator('#skills94');
  await shelf.locator('[data-fold=compare99][open] [data-tip93]').waitFor();
  assert.equal(await shelf.locator('#foe94').inputValue(),'493');
  assert.equal(await page.evaluate(()=>sent742.length),1,'same team/mode must reuse audit');
  await page.evaluate(()=>{
   const next={...sample736,elite:{493:{ed:3,t:5}},cur:{foe:493,elite:5,chroma:true},
    world736:{...sample736.world736,live:['electric','fire','ghost'],phase:1}};
   window.sample736=next;PCP_APP.setSnap(next,'manual');
  });
  // Reopen the selector link with the comparison closed. No calculation
  // starts before the single explicit click on the transferred roster.
  await jump('bosses:target-493');
  await page.evaluate(()=>{for(const el of document.querySelectorAll('#skills94,[data-fold=compare99]'))el.open=false});
  await jump(route([6,5,4,3,2,1],true));
  await shelf.locator('[data-fold=compare99][open] [data-skill]').waitFor();
  assert.equal(await shelf.locator('#foe94').inputValue(),'493');
  await check('#skills94','选队窗口','异色捕获',2,'picked');
  const last=await page.evaluate(()=>sent742.at(-1));
  assert.equal(last.active93,true);
  assert.deepEqual(last.mode,{tier:5,chroma:true});
  assert.deepEqual(last.world736.live,['electric','fire','ghost']);
  assert.equal(last.world736.phase,1);
  assert.deepEqual(last.team.map(m=>m.i),[212,359,248,473,74451,383]);
  await page.evaluate(()=>PCP_APP.setSnap({...sample736,world736:{...sample736.world736,n:4}},'manual'));
  await shelf.getByText('本期已变化，请重新选队。').waitFor();
  assert.equal(await shelf.locator('[data-skill],[data-tip93]').count(),0);
  assert.deepEqual(await page.evaluate(()=>[sent742.length,saveWrites,localStorage.getItem('gachamon-save-v1')]),[2,0,null]);
  assert.deepEqual(errors,[]);
  console.log('PASS UX742',engine,width,height,'detail 1, picker 1, cache 0, stale blocked');
 }catch(err){console.error(errors,await page.locator('#skills94').innerText().catch(()=>''));throw err}
 finally{await page.close()}
}
(async()=>{
 const browser=await play[engine].launch({headless:true});
 try{for(const size of [[390,844],[820,1180],[1280,800]])await run(browser,...size)}
 finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
