'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),play=require(process.env.PCP_PLAYWRIGHT||'playwright');
const {execFileSync}=require('node:child_process');
async function run(b,width,old){
 const p=await b.newPage({viewport:{width,height:width===390?844:width===820?1180:800}});
 try{
 const file=name=>old?execFileSync('git',['show','20a2792:chrome/'+name],{encoding:'utf8',maxBuffer:8e6}):fs.readFileSync('chrome/'+name,'utf8');
 const g=file('game.js'),section=(from,to)=>g.slice(g.indexOf(from),g.indexOf(to,g.indexOf(from)));
 await p.setContent('<main id="screen-casino" class="active" data-tab="pachi"><div id="cs-root"><div class="cs-tabs"></div></div></main>');
 await p.addScriptTag({content:file('core.js')});
 if(!old&&process.env.PCP_SHOTS)await p.exposeFunction('shot446',()=>p.screenshot({fullPage:true,path:process.env.PCP_SHOTS+'/pachi-'+b.browserType().name()+width+'.png'}).then(()=>true));
 const r=await p.evaluate(async src=>{
  const dead=()=>false,paused=false,pureAFK=false,shop438=null,push425=null,manual166=null,pending169=null,
   casinoBatch164=()=>null,candyOwns166=()=>false,NativeObserver=MutationObserver,saveApplied=1,saveSequence=1;
  const c={stage:0,gauge:5,got:[],shotN:600,n:{mys:6},sess:{pachi:{balls:20,mid:1,items:{'rare-candy':2}}}};
  const update=()=>PCP.slim({trainer:{id:1,since:2},adv:{unlocked:84},casino:c});
  let saveSnapshot=update(),calls=0;
  const analyze=PCP.casinoAnalyze;
  PCP.casinoAnalyze=(...a)=>{calls++;return analyze(...a)};
  const render=eval('(()=>{'+src+';return render})()');
  render();
  const box=document.querySelector('[data-game425=pachi]');
  for(let i=1;i<=100;i++){saveSnapshot.casino.coins=i;render()}
  const count=calls;
  box.querySelector('button').click();
  box.querySelector('button:last-of-type:not([data-pcp-cs-toggle])').click();
  const detail=box.textContent,overflow=box.scrollWidth-box.clientWidth;
  if(window.shot446)await window.shot446();
  c.got=[0,1,2,3,4];saveSnapshot=update();render();
  const done=box.textContent;
  c.shotN++;saveSnapshot=update();render();
  const free=box.textContent;
  c.n.mys++;saveSnapshot=update();render();
  return {count,detail,overflow,done,free,hit:box.textContent};
 },section('  function sugar225','  function batch166')+section('  let preview105=0;',"  watchScreen('screen-casino'"));
 assert.equal(r.count,old?101:1);
 if(!old){
  assert.match(r.detail,/601 球.*第 7 次.*升级糖 2 颗.*中槽 1 次.*7\. .*补结算/s);
  assert.match(r.detail,/601\. /);assert(r.overflow<=1);
  assert.match(r.done,/已全部领取/);assert.doesNotMatch(r.done,/还差|补结算/);
  assert.match(r.free,/602 球.*第 7 次/);assert.match(r.hit,/602 球.*第 8 次/);
 }
 return r.count;
 }finally{await p.close()}
}
(async()=>{
 for(const engine of ['chromium','firefox']){
  const b=await play[engine].launch({headless:true});
  try{for(const w of [390,820,1280])console.log(engine,w,await run(b,w,true),await run(b,w,false))}
  finally{await b.close()}
 }
})().catch(e=>{console.error(e);process.exitCode=1});
