const assert=require('node:assert/strict'),fs=require('node:fs'),{chromium}=require('playwright');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']});
 try{
 const page=await browser.newPage({viewport:{width:390,height:844}});
 const errors=[];
 page.on('pageerror',e=>errors.push(e.stack.slice(0,290)));
 await page.route('**/*',r=>{
  let p=new URL(r.request().url()).pathname;
  if(p==='/')return r.fulfill({contentType:'text/html',body:'<!doctype html><html><body><div id="screen-adventure"></div><div id="screen-trade"><div id="trade-root"><button class="on" data-ot-tab="1"></button></div></div><div id="screen-raid" class="active"><div id="raid-root"><div class="cr"><div class="cr-hero"><span class="type" data-type="rock"></span></div><button data-cr-team>队伍</button><div id="pay">奖励</div></div></div></div><div id="modal-root"></div></body></html>'});
  if(/^\/(?:data\/)?[\w.-]+\.(js|css|json)$/.test(p)&&fs.existsSync('chrome'+p))return r.fulfill({path:'chrome'+p});
  r.abort();
 });
 await page.goto('http://localhost/');
 await page.evaluate(lag=>{
 const sub=[],store={};
 window.browser={runtime:{id:'simulation',getURL:x=>location.origin+'/'+x,getManifest:()=>({version:'1.6.1'}),sendMessage:async()=>({}),onMessage:{addListener(){}}},storage:{onChanged:{addListener(f){sub.push(f)}},local:{get:async k=>Object.fromEntries([].concat(k).map(key=>[key,store[key]])),set:async values=>{Object.assign(store,values);for(const f of sub)f(Object.fromEntries(Object.entries(values).map(([k,v])=>[k,{newValue:v}])),'local')},remove:async()=>{}}}};
 const day=new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/Paris'}).format(Date.now());
 localStorage.setItem('pokecatch.dayfile',JSON.stringify({v:1,day,candy:{day,type:'rock'},bloc:{day,boss:71,taste:'atk'}}));
 document.body.innerHTML='<style>#evt-pick:not(.open){display:none} #evt-pick{margin-top:110px} .slot,.pc-cell{display:inline-block;width:38px;height:32px;border:1px solid} .slot{width:80px}</style>'+
 '<div id="screen-adventure"></div><div id="ug-root"><div class="ug-bay idle" data-bay="1"><button data-ug-slot="1.0">队伍2</button><select data-ug-from="1"><option>150</option></select></div></div>'+
 '<div id="evt-pick"><div class="evt-pick"><div id="evt-pick-head"><h2>队伍2 · 地下通道</h2><span class="ug-theme">水淹</span></div><div id="evt-team"><div class="slot"></div><div class="slot"></div><div class="slot"></div></div><input id="evt-search"><div id="evt-pc"></div></div></div>';
 const ids=[182,308,149,644,65,103,598,64602,485,460,260,384,405,244,646,3,6,383,609,249,487,484,493,59,145,445,150,376,448,381];
 const state=window.mock={trainer:{id:45,since:123},adv:{chapter:0,unlocked:101,nodes:[{name:'Route 1',type:'wild'}],node:0},mons:ids.map((id,j)=>({uid:j+1,id,level:j===1?96:100,rank:j%4,shiny:j===0})),team:[1,2,3,4,5,6],stats:{battles:9},mega:{},wildN:100,elite:{},eventTeams:{'under:0':[1,2,3]},under:{day,extra:1,best:150,used:{4:1},sent:1,next:['flooded','flooded'],slots:[]}};
 window.store161=()=>localStorage.setItem('gachamon-save-v1',JSON.stringify(state));store161();
 document.querySelector('#evt-pc').innerHTML=ids.map((_,i)=>'<div class="pc-cell" data-uid="'+(i+1)+'">'+(i+1)+'</div>').join('');
 window.picker=document.querySelector('#evt-pick');
 document.querySelector('[data-ug-slot]').onclick=()=>picker.classList.add('open');
 let from=null;
 document.addEventListener('pointerdown',e=>{from=e.target.closest('.pc-cell')?.dataset.uid});
 document.addEventListener('pointerup',e=>{
   if(!from)return;
   const slot=document.elementFromPoint(e.clientX,e.clientY)?.closest('.slot');
   if(slot){slot.dataset.uid=from;state.eventTeams['under:1']=[...document.querySelectorAll('#evt-team .slot')].map(s=>s.dataset.uid).filter(Boolean).map(Number);store161();if(lag)window.syncTest214()}
   from=null;
 });
 window.n161=0;window.Worker=class extends Worker{postMessage(d,...args){if(lag&&d?.type==='save'&&mock.eventTeams['under:1']?.length)return setTimeout(()=>super.postMessage(d,...args),280);if(d?.jobs?.[0]?.job?.k==='ugPicker')window.n161++;return super.postMessage(d,...args)}};
 },!!process.env.PICKER_LAG214);
 for(const f of require('../chrome/manifest.json').content_scripts[0].js)if(process.env.PICKER_LAG214&&f==='game.js'){
   const js=fs.readFileSync('chrome/game.js','utf8').replace('window.__pcpFastSave=fastSave;',`window.__pcpFastSave=fastSave;window.syncTest214=()=>offerSave('set-team',true);`);
   await page.addScriptTag({content:js});
 }else await page.addScriptTag({path:'chrome/'+f});
 page.setDefaultTimeout(17000);
 const read=()=>page.evaluate(()=>[document.querySelector('.pm-chip')?.innerText,n161,mock.eventTeams['under:1'],__pcpFastSave(['stats'])]);
 try{
 await page.waitForFunction(()=>window.__pcpFastSave?.(['stats'])?.stats);
 await page.evaluate(()=>picker.classList.add('open'));
 const ready=()=>page.waitForFunction(()=>document.querySelector('.pm-chip')?.innerText.includes('150 层起'));
 await ready();
 console.log((await read()).slice(0,2));
 const marks=()=>page.evaluate(()=>[...document.querySelectorAll('.pm-box')].filter(x=>x.style.display!=='none').map(x=>{
 const r=x.getBoundingClientRect();return document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)?.dataset.uid}));
 const ids=await marks();assert.equal(ids.length,3);assert(ids.every(u=>+u>4));
 await page.evaluate(()=>picker.classList.remove('open'));await page.waitForTimeout(150);
 await page.evaluate(()=>picker.classList.add('open'));await ready();assert.equal((await read())[1],1);
 await page.evaluate(uid=>document.querySelector('#evt-pc [data-uid="'+uid+'"]').classList.add('evt-lock'),ids[0]);
 await page.waitForFunction(()=>n161===2);await ready();
 assert(!(await marks()).includes(ids[0]));
 await page.evaluate(()=>{for(const e of document.querySelectorAll('.pc-cell'))e.classList.toggle('evt-lock',+e.dataset.uid>6)});
 await page.waitForFunction(()=>document.querySelector('.pm-chip')?.innerText.includes('可用 2/3'));
 await page.evaluate(()=>{picker.classList.remove('open');for(const e of document.querySelectorAll('.pc-cell'))e.classList.remove('evt-lock')});
 await page.waitForTimeout(250);
 await page.locator('[data-ug-slot]').click();
 await page.waitForFunction(()=>mock.eventTeams['under:1']?.length===3);
 await page.waitForTimeout(1000);
 const team=(await read())[2];assert.equal(new Set(team).size,3);assert(team.every(u=>u>4));
 await page.evaluate(()=>{mock.under.sent=9;store161()});
 await page.waitForFunction(()=>document.querySelector('.pm-chip')?.innerText.includes('次数已用完'));
 assert.deepEqual(errors,[]);console.log('PASS unexpanded second flooded bay, cache, live locks, 2/3, autofill and quota',team);
 }catch(e){console.log('errors',errors.slice(0,2),await read());throw e}
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
