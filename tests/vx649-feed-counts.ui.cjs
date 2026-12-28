'use strict';
// Exercise a native save that has settled while the visible candy count still lags.
// Only the offline synthetic card's displayed count is delayed; the game owns every save.
const fs=require('node:fs'),cp=require('node:child_process'),assert=require('node:assert/strict');
const run=require('./candy514.ui.cjs');
const old=cp.execFileSync('git',['show',(process.env.REF649||'c0ded9e7')+':chrome/game.js'],
  {encoding:'utf8',maxBuffer:16e6,windowsHide:true});
const current=fs.readFileSync('chrome/game.js','utf8');
function prepare(mode){
 const a=real440,E=a.Game,s=E.S,extra={...E.makeMon(1,60,{shiny:false}),rank:3,reg:'kanto'};
 for(let j=s.mons.length;j<1544;j++)s.mons.push({...extra,uid:1000+j});
 s.candyRare=false;E.save();a.Screens.team.render();
 const parser=JSON.parse,click=HTMLButtonElement.prototype.click;
 const counts=window.counts649={large:0,clicks:0,seen:0,early:0,times:[],fast:0};
 JSON.parse=function(text,...args){
  if(counts.start&&!counts.end&&typeof text==='string'&&text.length>50000)counts.large++;
  return parser.call(this,text,...args);
 };
 HTMLButtonElement.prototype.click=function(...args){
  if(!this.matches('.dc-candy:not(.dc-candy-max)'))return click.apply(this,args);
  if(counts.clicks!==counts.seen)counts.early++;
  counts.times.push(performance.now());
  const label=this.querySelector('i'),before=label.textContent;
  const ret=click.apply(this,args),after=label.textContent;
  counts.clicks++;
  if(mode==='sync'||mode==='missing'&&counts.clicks!==5){counts.seen++;return ret}
  // Level animations can refresh this same label again before the timer
  // fires. Hold every update to this one node, then show the latest value.
  let pending=after;
  label.textContent=before;
  Object.defineProperty(label,'textContent',{configurable:true,get:()=>before,set:value=>{pending=value}});
  const show=()=>{delete label.textContent;label.textContent=pending;counts.seen++};
  if(mode==='micro')queueMicrotask(show);
  if(mode==='task')setTimeout(show,0);
  if(mode==='late')setTimeout(show,30);
  return ret;
 };
}
async function check(mode,source){
 let r;
 const content=source.replace('async function run503(view){','$&counts649.start=performance.now();')
  .replace("function finish503(view,message=''){","$&if(view?.job){counts649.end=performance.now();counts649.message=message;counts649.fast=view.job.fastHits||0;}");
 await run('long',{prepare,prepareArg:mode,content,probe:async page=>{
  await page.locator('[data-pcp=feed503]').tap();
  await page.waitForFunction(()=>counts649.end,null,{timeout:20000});
  r=await page.evaluate(()=>{
   const c=counts649,m=real440.Game.getMon(2),diff=c.times.slice(1).map((t,i)=>t-c.times[i]).sort((a,b)=>a-b);
   return {early:c.early,seen:c.seen,clicks:c.clicks,large:c.large,fast:c.fast,ms:Math.round(c.end-c.start),
    p95:+diff[Math.floor(diff.length*.95)].toFixed(1),
    state:[m.level,m.xp,real440.Game.S.items,at440.map(x=>x[2]),c.message]};
  });
  assert.equal(r.early,0,'no new click before the previous count appears');
  assert.equal(r.state[3].length,r.clicks);
  assert.equal(r.state[2]['rare-candy'],232);
  if(mode==='missing'){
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
 for(const mode of args.length?args:['micro','task','sync','late','missing']){
  assert.ok(['micro','task','sync','late','missing'].includes(mode));
  const pairs=[];
  for(let i=0;i<rounds;i++){
   const rows=[];
   for(const src of i%2?[current,old]:[old,current])rows.push(await check(mode,src));
   if(i%2)rows.reverse();
   assert.deepEqual(rows[0].state,rows[1].state,'same XP, stock, level, order and message');
   pairs.push(rows);
  }
  const stats=Object.fromEntries(['large','fast','ms','p95'].map(k=>[k,[0,1].map(i=>pairs.map(p=>p[i][k]).sort((a,b)=>a-b)[rounds>>1])]));
  console.log(process.env.ENGINE407||'chromium',mode,JSON.stringify(stats));
  if(mode==='micro'||mode==='task'||mode==='late')assert.ok(stats.large[0]>=77,'baseline must expose re-reading');
  for(const [,next] of pairs){
   assert.equal(next.large,1,'one complete save read, including a delayed native count');
   assert.equal(next.fast,next.seen);
  }
 }
})().catch(e=>{console.error(e);process.exitCode=1});
