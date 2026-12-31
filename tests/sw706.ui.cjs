'use strict';
const {chromium,firefox}=require(process.env.PW706||'playwright'),fs=require('fs'),assert=require('assert/strict');
const {app,host,gameFile,document677}=require('./boss677.browser-fixture.cjs');
const {selected}=require('./client673.cjs');
const client640=selected?.id==='0640';
const src=fs.readFileSync('chrome/game.js','utf8');
const helper=src.slice(src.indexOf('  function gain706'),src.indexOf('  function showTower()'));
(async()=>{
 for(const engine of [chromium,firefox]){
 const browser=await engine.launch({headless:true});
 try{
 const page=await browser.newPage();
 const html=document677({live:true,plain:true}).split('<script>('+ 'async function battle')[0];
 await page.route('**/*',r=>r.request().url()===host?r.fulfill({body:html,contentType:'text/html'}):r.request().url()===gameFile?r.fulfill({body:app,contentType:'text/javascript'}):/^https:\/\/pokecatch-online\.app\/sim\/[a-z0-9-]+\.js$/.test(r.request().url())?
 r.fulfill({path:'chrome/'+r.request().url().split('/').pop(),contentType:'text/javascript'}):r.abort());
 page.on('console',m=>{if(m.text().startsWith('[')||m.text().includes('706'))console.log(m.text().slice(0,250))});
 page.on('pageerror',e=>console.error(e.message.slice(0,130)));
 await page.clock.setFixedTime(new Date('2026-12-30T12:00:00Z'));
 await page.goto(host);
 await page.evaluate(()=>{const a=client677;a.Game.load();document.querySelector('#options-btn').onclick=()=>a.Options.open()});
 for(const f of ['core','cf','tower-engine','tower'])await page.addScriptTag({path:'chrome/'+f+'.js'});
 await page.addScriptTag({content:`
 const NativeObserver=MutationObserver,cleanup588=()=>{},onGlobal588=(el,...args)=>{el.addEventListener(...args);return ()=>el.removeEventListener(...args)};
 const paused=false,dead=()=>false,tabOwner={},conflict103=()=>false,saving110=()=>false;
 const B={runtime:{getURL:p=>'/sim/'+p}},snapshot20=()=>window.snap706,swallow588=console.error;
 const rawSave=()=>localStorage.getItem('gachamon-save-v1');
 let saveRaw=rawSave();
 const offerSave=()=>{
   const saved=JSON.parse(saveRaw=rawSave());
   window.snap706={...window.snap706,autoSwitch:saved?.autoSwitch===true};
   window.dispatchEvent(new Event('pcp-save-ready'));
 };
 // Playwright's fixed page time does not change worker clocks.
 const createPCPWorker=async f=>{
   const w=new Worker('/sim/'+f),post=w.postMessage.bind(w);
   w.postMessage=m=>post(m.deadline?{...m,deadline:performance.timeOrigin+performance.now()+(m.deadline-Date.now())}:m);
   return w;
 };
 `+helper});
 for(const [width,height] of [[390,844],[820,1180],[1280,800]]){
 await page.setViewportSize({width,height});
 const out=await page.evaluate(async()=>{
   const s=client677.Game.S;s.autoSwitch=false;
   const skip=await enable706(()=>false);
   const ok=await enable706(()=>true);
   const m=document.querySelector("#modal-root");const first=[m.className,m.childElementCount];const again=await enable706(()=>true);
   return [first,skip,ok,again,s.autoSwitch,!!document.querySelector('#modal-root.open')];
 });
 console.log(engine.name(),width,out);assert.deepEqual(out,[['modal-root',0],false,true,false,true,false]);
 }
 const result=await page.evaluate(async client640=>{
   const g=client677.Game.S;g.autoSwitch=false;client677.Game.save();saveRaw=rawSave();
   const week=PCT.weekKey(Date.now()),s=window.snap706={client640,autoSwitch:false,seed:{id:7,since:1},lastTick:Date.now(),
     tower:{bestFloor:0,bestWeek:week,paid:{}},dexShiny:[],story:{unlocked:101,badges:[]},
     mons:[150,384,382,383,249,250,445,376,248,149,94,6].map((i,j)=>({u:j+1,i,l:100,r:5,s:j%2,w:'box',x:0,taste:{up:{spa:12},h:'atk'}}))};
   const root=document.querySelector('#screen-raid');root.classList.add('active');
   const box=document.createElement('div');root.appendChild(box);
   box.innerHTML='<button data-tw-go></button><div data-switch635></div>';
   const wait=async()=>{for(let i=0;pending706&&i<500;i++)await new Promise(r=>setTimeout(r,40))};
   tower706(box,s,week);await wait();
   const tower=g.autoSwitch&&window.snap706.autoSwitch&&box.querySelector('[data-switch635]').textContent.includes('已开启');
   box.querySelector('[data-switch635]').textContent='';
   g.autoSwitch=false;client677.Game.save();saveRaw=rawSave();
   const mons=[384,382,383,150,249,250].map((i,j)=>({...s.mons[j],i,l:85}));
   const experiment=PCF.experiment414(s,mons,'2026-12-30','water');
   const on=await new Promise((resolve,reject)=>{
     const w=new Worker('/sim/candy-worker.js');w.onmessage=({data})=>{if(!data.partial){w.terminate();resolve(data)}};w.onerror=reject;w.postMessage({experiment});
   });
   const run=key=>check706('candy',box,s,key,{experiment:{...experiment,autoSwitch:false}},()=>true,
     off=>(window.off706=off,PCF.settle314(mons,off,12)&&gain706('candy',on.floors,off.floors,s)));
   await run('stale');window.snap706={...s,seed:{id:8,since:2}};await wait();
   const stale=g.autoSwitch;window.snap706=s;
   await run('current');await wait();
   const candy=g.autoSwitch&&window.snap706.autoSwitch&&box.querySelector('[data-switch635]').textContent.includes('已开启');
   console.log(JSON.stringify([on.floors,window.off706?.floors,handled706,box.textContent]));return [tower,stale,candy,!!document.querySelector('#modal-root.open')];
 },client640);
 console.log(engine.name(),'worker + options',result);
 assert.deepEqual(result,[true,false,true,false]);
 }finally{await browser.close()}
 }
})().catch(e=>{console.error(e);process.exitCode=1});
