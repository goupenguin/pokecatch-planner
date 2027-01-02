'use strict';
// Exercise a native save that has settled before the visible count or XP.
// Only the offline synthetic card's labels are delayed. The game owns every save.
const fs=require('node:fs'),cp=require('node:child_process'),assert=require('node:assert/strict');
const run=require('./candy514.ui.cjs');
// Published 6.5.9 and 6.5.17 before the count and XP receipt changes.
const old=cp.execFileSync('git',['show',(process.env.REF649||'19e44b31')+':chrome/game.js'],
  {encoding:'utf8',maxBuffer:16e6,windowsHide:true});
const prevXP=cp.execFileSync('git',['show','a499d7e6:chrome/game.js'],
  {encoding:'utf8',maxBuffer:16e6,windowsHide:true});
const current=fs.readFileSync('chrome/game.js','utf8');
function prepare(mode){
 const a=real440,E=a.Game,s=E.S,extra={...E.makeMon(1,60,{shiny:false}),rank:3,reg:'kanto'};
 for(let j=s.mons.length;j<1544;j++)s.mons.push({...extra,uid:1000+j});
 s.candyRare=false;E.save();a.Screens.team.render();
 const parser=JSON.parse,click=HTMLButtonElement.prototype.click;
 const counts=window.counts649={large:0,clicks:0,seen:0,early:0,times:[],fast:0,watched:0,observing:new Set()};
 window.MutationObserver=class extends window.MutationObserver{
  observe(node,options){
   if(node.matches?.('.dc-candy > i,.xpbar > span')){counts.observing.add(this);counts.watched++}
   return super.observe(node,options);
  }
  disconnect(){counts.observing.delete(this);return super.disconnect()}
 };
 JSON.parse=function(text,...args){
  if(counts.start&&!counts.end&&typeof text==='string'&&text.length>50000)counts.large++;
  return parser.call(this,text,...args);
 };
 let sourceXP;
 HTMLButtonElement.prototype.click=function(...args){
  if(!this.matches('.dc-candy:not(.dc-candy-max)'))return click.apply(this,args);
  if(counts.clicks!==counts.seen)counts.early++;
  counts.times.push(performance.now());
  const label=this.querySelector('i');
  const before=label.textContent;
  const xp=mode.startsWith('xp')&&this.closest('.mon-card').querySelector('.xpbar > span');
  const prior=xp?.textContent;
  if(xp&&!sourceXP)sourceXP=xp;
  const ret=click.apply(this,args),after=label.textContent;
  counts.clicks++;
  if(mode.startsWith('xp')){
   // The fixture's original writer retains the first span. Mirror its output
   // into a replacement as a re-render would, or remove the visible bar only.
   if(mode==='xpGone'&&counts.clicks===5){xp.remove();return ret}
   if(['xpCancel','xpMax','xpLate','xpStock'].includes(mode)&&counts.clicks===5){
    const current=xp.textContent;
    // Keep the correct remainder but show a different XP requirement.
    xp.textContent=mode==='xpMax'?current.split('/')[0]+'/ 1':prior;
    if(mode==='xpLate'||mode==='xpStock')setTimeout(()=>{
     if(mode==='xpStock'){
      E.addItem('rare-candy',1);E.save();
      document.querySelector('.dc-candy:has(> img[src*="rare-candy"]) i').textContent='233';
     }
     xp.textContent=current;counts.seen++;
    },55);
    return ret;
   }
   if(mode==='xpSwap'){
    const next=sourceXP.cloneNode(true);
    xp.replaceWith(next);sourceXP.textContent='';
   }else if(mode==='xpMicro'||mode==='xpTask'){
    const text=xp.textContent;
    xp.textContent=prior;
    const show=()=>{xp.textContent=text;counts.seen++};
    if(mode==='xpMicro')queueMicrotask(show);else setTimeout(show,0);
    return ret;
   }
   counts.seen++;return ret;
  }
  if(mode==='replace'){
   label.replaceWith(label.cloneNode(true));
   counts.seen++;return ret;
  }
  if(mode==='sync'||['missing','cancel','stock'].includes(mode)&&counts.clicks!==5){counts.seen++;return ret}
  // Level animations can refresh this same label again before the timer
  // fires. Hold every update to this one node, then show the latest value.
  let pending=after;
  label.textContent=before;
  Object.defineProperty(label,'textContent',{configurable:true,get:()=>before,set:value=>{pending=value}});
  const show=()=>{delete label.textContent;label.textContent=pending;counts.seen++};
  if(mode==='micro')queueMicrotask(show);
  if(mode==='task')setTimeout(show,0);
  if(mode==='late')setTimeout(show,30);
  if(mode==='stock')setTimeout(()=>{
   E.addItem('rare-candy',1);E.save();show();
   document.querySelector('.dc-candy:has(> img[src*="rare-candy"]) i').textContent='233';
  },45);
  return ret;
 };
}
async function check(mode,source,isRef=false){
 let r;
 const content=source.replace('async function run503(view){','$&counts649.start=performance.now();')
  .replace("function finish503(view,message=''){","$&if(view?.job){counts649.end=performance.now();counts649.message=message;counts649.fast=view.job.fastHits||0;}");
 await run('long',{prepare,prepareArg:mode,content,probe:async page=>{
  await page.locator('[data-pcp=feed503]').tap();
  if(mode==='cancel'||mode==='xpCancel'){
   await page.waitForFunction(()=>counts649.clicks===5);
   await page.waitForTimeout(80);
   await page.locator('[data-pcp=feed503]').tap();
   await page.waitForTimeout(100);
  }
  await page.waitForFunction(()=>counts649.end,null,{timeout:20000});
  r=await page.evaluate(()=>{
   const c=counts649,m=real440.Game.getMon(2),diff=c.times.slice(1).map((t,i)=>t-c.times[i]).sort((a,b)=>a-b);
   return {early:c.early,seen:c.seen,clicks:c.clicks,large:c.large,fast:c.fast,ms:Math.round(c.end-c.start),
    watched:c.watched,live:c.observing.size,
    p95:+diff[Math.floor(diff.length*.95)].toFixed(1),
    state:[m.level,m.xp,real440.Game.S.items,at440.map(x=>x[2]),c.message]};
  });
  if(!isRef||!mode.startsWith('xp'))assert.equal(r.early,0,'no new click before the previous count appears');
  assert.equal(r.state[3].length,r.clicks);
  assert.equal(r.live,0,'no counter observer remains after the job');
  assert.equal(r.state[2]['rare-candy'],mode==='stock'||mode==='xpStock'?233:232);
  if(mode==='xpGone'||mode==='xpMax'){
   assert.equal(r.clicks,5,'missing or inconsistent XP cannot acknowledge the fifth dose');
   assert.equal(r.seen,4);assert.match(r.state.at(-1),/未确认扣糖/);
  }else if(mode==='stock'||mode==='xpStock'){
   assert.equal(r.clicks,5);assert.equal(r.seen,5);
   assert.match(r.state.at(-1),/实际库存或经验与预计不符/);
  }else if(mode==='cancel'||mode==='xpCancel'){
   assert.equal(r.clicks,5);assert.equal(r.seen,4);
   assert.match(r.state.at(-1),/已取消/);
  }else if(mode==='missing'){
   assert.equal(r.clicks,5);assert.equal(r.seen,4);
   assert.match(r.state.at(-1),/未确认扣糖/);
   assert.ok(r.ms>=950,'keep the timeout and never resend');
  }else{
   assert.equal(r.seen,77);assert.equal(r.clicks,77);
   assert.equal(r.state[0],73);
  }
 }});
 return r;
}
(async()=>{
 const rounds=Number(process.env.REPEAT649)||1;
 const args=process.argv.slice(3);
 const guarded=['xpGone','xpMax','xpCancel','xpLate','xpStock'];
 const modes=['micro','task','sync','late','missing','cancel','replace','stock','xpSwap','xpMicro','xpTask',...guarded];
 for(const mode of args.length?args:modes){
  assert.ok(modes.includes(mode));
  const pairs=[];
  for(let i=0;i<rounds;i++){
   const rows=[];
   const ref=mode.startsWith('xp')?prevXP:old;
   if(guarded.includes(mode)){
    const result=await check(mode,current);
    assert.equal(result.fast,mode==='xpLate'?77:4);
    if(mode==='xpGone'||mode==='xpMax')assert.ok(result.ms>=950);
    if(mode!=='xpGone')assert.ok(result.watched>0);
    if(mode==='xpLate')assert.equal(result.large,1);
    continue;
   }
   for(const isRef of i%2?[false,true]:[true,false])rows.push(await check(mode,isRef?ref:current,isRef));
   if(i%2)rows.reverse();
   assert.deepEqual(rows[0].state,rows[1].state,'same XP, stock, level, order and message');
   pairs.push(rows);
  }
  if(guarded.includes(mode)){console.log('PASS',mode,'no unconfirmed next click or resend');continue}
  const stats=Object.fromEntries(['large','fast','ms','p95','early'].map(k=>[k,[0,1].map(i=>pairs.map(p=>p[i][k]).sort((a,b)=>a-b)[rounds>>1])]));
  console.log(process.env.ENGINE407||'chromium',mode,JSON.stringify(stats));
  if(['micro','task','late','replace'].includes(mode))assert.ok(stats.large[0]>=77,'baseline must expose re-reading');
  if(mode==='xpSwap')assert.ok(stats.large[0]>=70,'baseline re-reads when the XP element changes');
  for(const [,next] of pairs){
   if(['late','missing','cancel','stock'].includes(mode))assert.ok(next.watched>0);
   if(mode==='sync'||mode==='replace'||mode==='micro')assert.equal(next.watched,0);
   if(mode==='stock'){assert.equal(next.fast,4);assert.ok(next.large>=2);continue}
   assert.equal(next.large,1,'one complete save read, including a delayed native count');
   assert.equal(next.fast,next.seen);
  }
 }
})().catch(e=>{console.error(e);process.exitCode=1});
