'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const pw=require(process.env.PCP_PLAYWRIGHT||'playwright'),open=require('./wild690.ui.cjs');
const engine=process.env.ENGINE407||'chromium',out=process.env.PCP_SHOTS;
const sizes=[[390,844],[320,680],[820,1180],[1280,800]];
function setup(){
 const mon=(id,k=0)=>({uid:'test'+id+'-'+k,id,level:31,xp:0,rank:1,reg:'kanto',shiny:k===1});
 const raw={trainer:{id:'offline860',since:88},stats:{battles:4},adv:{chapter:1,unlocked:3,badges:[],nodes:[{type:'wild',name:'Route 1'}]},
   mons:[16,1,256,87,74,81,280,633,292,25,335,336,380,381,245,383].map(n=>mon(n)),team:[],money:18,
   pension:{pts:44000,lvSeen:8,laid:0,eggs:[],mons:[{mon:mon(52),sup:1},{mon:mon(39)},{mon:mon(243)},{mon:mon(244)},{mon:mon(7)}],
     fun:['normal','flying','poison',225,425,446,100,707,631]}};
 let revision=0;
 window.setPark860=(change,live=true)=>{
   const s=PCP.slim(raw,{client640:true,client641:true});
   if(change==='swap')s.pen734.found860[3]=39;
   if(change==='complete'){
     s.pen734.found860=PCP.penFun860.list(s,PCP_APP.data().species.sp).map(r=>r.key);
     s.pen734.fun=50;
   }
   if(change==='legacy')delete s.pen734.found860;
   if(change==='unknown')delete s.pen734;
   if(change==='other'){s.seed={id:'other',since:55};s.pen734.fun=0;s.pen734.found860=[]}
   if(change==='new'){s.pen734.found860.push(243);s.pen734.fun++}
   Object.assign(s,{_sig:'s'+(++revision),_calcSig:'same',readAt:Date.now()+revision});
   PCP_APP.setSnap(s,live?'live572':'manual');
 };
 setPark860('',false);
}
async function run(browser,w,h){
 const {page:p,errors,tap}=await open(browser,w,h);
 p.setDefaultTimeout(8000);
 const card=k=>p.locator('[data-park-key="'+k+'"]');
 const waitCount=n=>p.waitForFunction(n=>document.querySelector('[data-park-count]')?.textContent===n,n);
 const flag=k=>tap('[data-park-filter="'+k+'"]');
 const group=k=>tap('[data-park-group="'+k+'"]');
 const total=()=>p.locator('[data-park-key]').count();
 const check=async label=>{
   const issues=await p.evaluate(()=>{
     const root=document.querySelector('#park-guide860'),bad=[];
     if(document.documentElement.scrollWidth>innerWidth+1)bad.push('page');
     for(const e of root.querySelectorAll('li,button,input,summary,.park-copy860,.park-title860,.park-motion860')){
       const r=e.getBoundingClientRect();
       if(!r.width||!r.height)continue;
       if(r.left<-.6||r.right>innerWidth+.6||e.scrollWidth>e.clientWidth+2)bad.push('overflow '+e.textContent.slice(0,14));
       if(e.matches('input,button,summary')&&r.height<43.5)bad.push('size '+e.textContent.slice(0,14));
     }
     return bad;
   });
   if(out)await p.screenshot({path:path.join(out,'park860-'+engine+'-'+w+'-'+label+'.png'),scale:'css'});
   assert.deepEqual(issues,[],label);
 };
 try{
  await p.evaluate(setup);
  await tap('#tabs .main-tabs [data-t="lv"]');
  await tap('#tabs .subtabs [data-t="breed"]');
  await tap('.park-entry860');
  await waitCount('9 / 50');
  assert.deepEqual(await p.locator('.park-now860 [data-park-key]').evaluateAll(els=>els.map(e=>e.dataset.parkKey)),['water','39','243']);
  assert.equal(await p.locator('[data-park-key]').evaluateAll(els=>new Set(els.map(e=>e.dataset.parkKey)).size),41);
  assert.equal(await total(),41);await check('overview');
  await flag('here');assert.equal(await total(),3);
  assert.equal(await card(243).getAttribute('data-state'),'here');
  assert.equal(await card('water').getAttribute('data-state'),'here');
  assert.equal(await card(39).getAttribute('data-state'),'here');
  await flag('all');assert.equal(await total(),50);
  await group('pair');assert.equal(await total(),6);
  assert.match(await card(52).textContent(),/辅助/);
  await check('pair');
  await p.locator('#park-guide860 input').fill('水君');
  assert.equal(await total(),1);
  await p.evaluate(()=>setPark860('new'));
  await waitCount('10 / 50');assert.equal(await total(),1);
  assert.equal(await card(243).getAttribute('data-state'),'done');
  await group('all');await p.locator('#park-guide860 input').fill('#039');
  await p.evaluate(()=>setPark860(''));
  await waitCount('9 / 50');assert.equal(await total(),1);
  assert.equal(await card(39).getAttribute('data-state'),'here');
  await p.evaluate(()=>setPark860('swap'));
  await p.waitForSelector('[data-park-key="39"][data-state=done]');
  await p.evaluate(()=>setPark860('other'));
  await waitCount('0 / 50');assert.equal(await total(),50);
  assert.equal(await p.locator('#park-guide860 input').inputValue(),'');
  await p.evaluate(()=>setPark860('legacy'));
  await waitCount('9 / 50');assert.equal(await p.locator('[data-state=unknown]').count(),50);
  await p.evaluate(()=>setPark860('unknown'));
  await waitCount('待同步');assert.equal(await total(),50);
  await p.evaluate(()=>setPark860('complete'));
  await waitCount('50 / 50');assert.match(await p.locator('[data-park-reward]').textContent(),/已解锁/);
  await flag('todo');assert.equal(await total(),0);
  await tap('[data-park-reset]');assert.equal(await p.locator('[data-park-key][data-state=done]').count(),50);
  await p.emulateMedia({reducedMotion:'reduce'});
  await tap('[data-park-check]');await p.waitForSelector('.park-off860');
  await tap('[data-park-help]');
  assert.match(await p.locator('#park-how860:visible').textContent(),/等它醒来/);
  assert.match(await p.locator('[data-park-motion]').textContent(),/系统/);
  await check('motion');
  await tap('#park-guide860 [data-action302="breed"]');
  await p.waitForSelector('.pen-now767');
  assert.match(await p.locator('.park-entry860').textContent(),/已集齐/);
  await p.evaluate(()=>parent.postMessage({pcp:'jump',to:'breed:fun'},'*'));
  await waitCount('50 / 50');
  await p.evaluate(()=>parent.postMessage({pcp:'jump',to:'breed:eggs'},'*'));
  await p.waitForSelector('[data-breed-lazy=eggs][data-filled]');
  assert.equal(await p.evaluate(()=>window.saveWrites),0);
  assert.deepEqual(errors,[]);
  console.log('PASS PENFUN860',engine,w,h,'filters, live updates, account, reduced motion, return, 0 writes');
 }catch(e){
  console.error(errors,await p.locator('#main').innerText().then(t=>t.slice(0,250)));
  if(out)await p.screenshot({path:path.join(out,'park860-'+engine+'-'+w+'-failure.png'),scale:'css'}).catch(()=>{});
  throw e;
 }finally{await p.close()}
}
let complete=false;
process.once('beforeExit',()=>{if(!complete&&!process.exitCode){console.error('Incomplete park UI test');process.exitCode=1}});
(async()=>{
 if(out)fs.mkdirSync(out,{recursive:true});
 const browser=await pw[engine].launch({headless:true});
 try{for(const [w,h] of sizes)await run(browser,w,h)}finally{await browser.close()}
 complete=true;
})().catch(e=>{console.error(e);process.exitCode=1});
