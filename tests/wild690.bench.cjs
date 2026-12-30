'use strict';
// PCP_BASE690 points at the previous release's chrome directory.
// Compare in the same browser process. Only fixture setup and counters are injected.
const assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs');
const play=require(process.env.PCP_PLAYWRIGHT||'playwright');
const engine=process.env.ENGINE407||'chromium';
async function open(browser,root){
 const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,timezoneId:'Asia/Shanghai'});
 const app=fs.readFileSync(path.join(root,'app.js'),'utf8').replace('window.PCP_APP={setSnap,',
  'window.PCP_APP={fixture690(s){SNAP=s;previewMemo=undefined;defaultWild105()},draw690:wildPanel,setSnap,');
 await page.clock.setFixedTime(Date.UTC(2026,11,28,2));
 await page.route('**/*',r=>{
  const u=new URL(r.request().url()),file=path.join(root,u.pathname);
  if(u.origin!=='http://localhost'||!/^\/(?:data\/)?[\w.-]+$/.test(u.pathname)||!fs.existsSync(file))return r.abort();
  return u.pathname==='/app.js'?r.fulfill({contentType:'application/javascript',body:app}):r.fulfill({path:file});
 });
 await page.addInitScript(()=>{
  const store={};
  window.browser={runtime:{id:'offline',getManifest:()=>({version:'6.5.45'}),getURL:t=>location.origin+'/'+t,sendMessage:async()=>({}),onMessage:{addListener(){}}},
    storage:{local:{get:async()=>store,set:async m=>Object.assign(store,m),remove:async()=>{}},onChanged:{addListener(){}}}};
 });
 await page.goto('http://localhost/planner.html');
 await page.waitForFunction(()=>window.PCP_APP?.data()?.endgame565&&PCP_APP.data().capture);
 await page.evaluate(()=>{
  const sp=PCP_APP.data().species.sp,ids=Object.keys(sp).map(Number);
  const mons=Array.from({length:1500},(_,i)=>({id:i===0?123:1+i%721,uid:i+1,shiny:i===0,level:60,rank:2}));
  const s=PCP.slim({trainer:{since:42,id:'offline'},adv:{chapter:0,unlocked:101,node:0,nodes:[{type:'wild',name:'Route 1'}]},
    mons,team:[1,2,3,4,5,6],wildN:5005,mega:{},elite:{}},{});
  s.wildPace={owner:PCP.ugOwner(s),at:Date.now(),ms:2000,n:s.wildN};
  s.capture505={on:true,shiny:true,open:Object.keys(PCP_APP.data().species.regions)};
  window.sample690=({kind,n=5005})=>({...s,mons:s.mons.slice(),wildN:n,wildPace:{...s.wildPace,n},dexShiny:kind==='keep'?ids:[123]});
  PCP_APP.setSnap(sample690({kind:'new'}),'manual');
  window.counts690={};
  for(const key of ['predictWildRegions','livingShiny679','wildCatcher505','wildPicks690','wildDeadCandy561']){
   const orig=PCP[key];
   if(orig)PCP[key]=(...args)=>{counts690[key]=(counts690[key]||0)+1;return orig(...args)};
  }
 });
 await page.locator('[data-t=wild]:visible').first().click();
 await page.locator('#wild-results').waitFor();
 await page.locator('#wild-results [data-wq-add]').first().waitFor();
 await page.waitForTimeout(250);
 const live=await page.evaluate(()=>{
   const card=document.getElementById('wildcard'),book=card.querySelector('#wild-results [data-wq-add]');
   const controls=[...card.querySelectorAll('button,summary,select,input')].filter(e=>
     e.compareDocumentPosition(book)&4&&e.offsetWidth&&e.offsetHeight&&
     (!e.closest('details:not([open])')||e.matches('summary')&&!e.parentElement.parentElement.closest('details:not([open])')));
   return {controls:controls.length,firstButtonBottom:Math.round(book.getBoundingClientRect().bottom),height:innerHeight};
 });
 return {page,live};
}
async function measure(page,kind,mode,reps){
 return page.evaluate(({kind,mode,reps})=>{
  const api=PCP_APP,area=document.createElement('div');
  const sample=sample690({kind});
  api.fixture690(sample);
  if(mode==='repeat')api.draw690();
  window.counts690={};
  const start=performance.now();
  for(let i=0;i<reps;i++){
   if(mode!=='repeat')api.fixture690(sample690({kind,n:mode==='advance'?5005+i%6:5005}));
   area.innerHTML=api.draw690();
  }
  const ms=(performance.now()-start)/reps;
  const elements=area.querySelectorAll('*').length;
  const ready=area.querySelector('[data-wq-add]');
  const controls=[...area.querySelectorAll('button,select,input,summary')].filter(e=>{
    if(e.closest('[hidden],details:not([open])> :not(summary)'))return false;
    if(e.matches('summary')&&e.parentElement.parentElement.closest('details:not([open])'))return false;
    return !ready||e.compareDocumentPosition(ready)&4;
  }).length;
  return {ms,elements,controls,counts:{...counts690}};
 },{kind,mode,reps});
}
(async()=>{
 assert(process.env.PCP_BASE690,'set PCP_BASE690 to previous release chrome/');
 const browser=await play[engine].launch({headless:true});
 try{
  const entries=[await open(browser,path.resolve(process.env.PCP_BASE690)),await open(browser,path.resolve('chrome'))];
  const pages=entries.map(x=>x.page),live=entries.map(x=>x.live);
  console.log(engine,'390 × 844 live document before/after',JSON.stringify(live));
  assert(live[1].firstButtonBottom<live[1].height&&live[1].controls<live[0].controls/2);
  const names=['new','keep'];
  for(const p of pages)await measure(p,'new','repeat',3);
  const idle=await Promise.all(pages.map(p=>p.evaluate(async()=>{
   const before=JSON.stringify(counts690);await new Promise(r=>setTimeout(r,1100));return JSON.stringify(counts690)===before;
  })));
  console.log(engine,'idle 1.1 s without repeated predictions',idle);
  for(const kind of names)for(const mode of ['cold','repeat','advance']){
    const samples=[[],[]],n=mode==='repeat'?12:6;
    for(let r=-1;r<5;r++)for(const k of r%2?[1,0]:[0,1]){
      const v=await measure(pages[k],kind,mode,n);
      if(r>=0)samples[k].push(v);
    }
    const [a,b]=samples.map(list=>list.sort((x,y)=>x.ms-y.ms)[2]);
    assert(a.elements>50&&b.elements>50);
    if(mode==='cold'&&kind==='new')assert(b.controls*2<a.controls,'less than half of original controls before booking');
    assert.equal(b.counts.livingShiny679||0,0,'do not evaluate closed collection');
    console.log(JSON.stringify({engine,kind,mode,n,ms:[a.ms,b.ms].map(x=>+x.toFixed(2)),ratio:+(b.ms/a.ms).toFixed(3),
      elements:[a.elements,b.elements],controls:[a.controls,b.controls],before:a.counts,after:b.counts}));
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
