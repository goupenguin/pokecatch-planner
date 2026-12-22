const assert=require('node:assert/strict'),fs=require('node:fs'),{firefox}=require('playwright');
(async()=>{
 const browser=await firefox.launch();
 const server=require('node:http').createServer((req,res)=>{
 const p=new URL(req.url,'http://localhost').pathname;
 if(!/^\/(?:data\/)?[\w.-]+\.(js|css|json)$/.test(p)||!fs.existsSync('chrome'+p)){res.writeHead(404);return res.end()}
 res.setHeader('Content-Type',p.endsWith('.js')?'application/javascript':'application/json');res.end(fs.readFileSync('chrome'+p));
 });
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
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
 await page.goto('http://127.0.0.1:'+server.address().port+'/');
 await page.evaluate(()=>{
 const sub=[],store={};sessionStorage.setItem('pcp.afk','active');
 window.browser={runtime:{id:'simulation',getURL:x=>location.origin+'/'+x,getManifest:()=>({version:'1.6.1'}),sendMessage:async()=>({}),onMessage:{addListener(){}}},storage:{onChanged:{addListener(f){sub.push(f)}},local:{get:async k=>Object.fromEntries([].concat(k).map(key=>[key,store[key]])),set:async values=>{Object.assign(store,values);for(const f of sub)f(Object.fromEntries(Object.entries(values).map(([k,v])=>[k,{newValue:v}])),'local')},remove:async()=>{}}}};
 const day=new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/Paris'}).format(Date.now());
 localStorage.setItem('pokecatch.dayfile',JSON.stringify({v:1,day,candy:{day,type:'rock'},bloc:{day,boss:71,taste:'atk'}}));
 document.body.innerHTML='<style>#evt-pick:not(.open){display:none} #evt-pick{margin-top:110px} .slot,.pc-cell{display:inline-block;width:38px;height:32px;border:1px solid} .slot{width:50px}</style>'+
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
   if(slot){slot.dataset.uid=from;state.eventTeams[window.target]=[...document.querySelectorAll('#evt-team .slot')].map(s=>s.dataset.uid).filter(Boolean).map(Number);store161()}
   from=null;
 });
 window.n161=0;window.Worker=class extends Worker{postMessage(d,...args){if(d?.jobs?.[0]?.job?.k==='ugPicker')window.n161++;return super.postMessage(d,...args)}};
 });
 for(const f of require('../chrome/manifest.json').content_scripts[0].js)await page.addScriptTag({path:'chrome/'+f});
 page.setDefaultTimeout(17000);
 await page.waitForFunction(()=>window.__pcpFastSave?.(['stats'])?.stats);
 await page.evaluate(()=>{
   window.target='candy';
   document.querySelector('#evt-team').innerHTML='<div class="slot"></div>'.repeat(6);
   document.querySelector('#evt-pick-head').innerHTML='<h2>糖果工厂</h2><i class="type" data-type="rock"></i>';
   const button=document.createElement('button');button.dataset.crTeam='1';button.textContent='换队';
   button.onclick=()=>picker.classList.add('open');document.body.append(button);
   window.retries=0;window.requests=[];
   browser.runtime.sendMessage=async m=>{
     if(requests.length<12)requests.push(m.pcp);if(m.pcp==='retry315')retries++;
     if(m.pcp!=='evtPlan'||m.kind!=='candy')return {};
     const {pcpSnap:snap}=await browser.storage.local.get('pcpSnap');
     const res={kind:'candy',type:'rock',team:[1,2,3,4,5,6],pending314:true,eventSignature:PCP.eventSignature(snap,'candy')};
     await browser.storage.local.set({pcpEvtPlan:{'last|candy|rock':{key:'test'},test:{res,at:1}}});
     return {ok:1,res};
   };
 });
 await page.click('[data-cr-team]');
 try{
   await page.waitForSelector('[data-pcp-resume="use315"]',{timeout:10000});
   await page.evaluate(()=>browser.storage.local.set({pcpCandyProgress:{key:'test',at:1,done:4,total:96}}));
   await page.waitForFunction(()=>document.querySelector('[data-progress315]')?.textContent.includes('4 / 96'));
   assert.equal(await page.locator('#evt-team [data-uid]').count(),0);
   await page.click('[data-pcp-resume="retry315"]');
   assert.equal(await page.evaluate(()=>retries),1);
   if(process.env.AUTO315){
     await page.evaluate(async()=>{
       const {pcpEvtPlan:plan}=await browser.storage.local.get('pcpEvtPlan');
       Object.assign(plan.test.res,{pending314:false,trials314:32});
       await browser.storage.local.set({pcpEvtPlan:plan});
     });
   }else await page.click('[data-pcp-resume="use315"]');
   await page.waitForFunction(()=>mock.eventTeams.candy?.length===6,null,{timeout:8000});
   if(!process.env.AUTO315)await page.waitForFunction(()=>document.querySelector('.pm-chip')?.innerText.includes('初筛队已填入'),null,{timeout:5000});
   assert.deepEqual(await page.evaluate(()=>mock.eventTeams.candy),[1,2,3,4,5,6]);
 }catch(e){console.log(errors,await page.evaluate(()=>[requests,mock.eventTeams.candy,document.querySelector('.pm-chip')?.outerHTML.slice(0,350),document.querySelector('[data-pcp=mark]')?.outerHTML.slice(0,140),picker.className,document.body.innerText.slice(-200)]));throw e}
 assert.deepEqual(errors,[]);console.log('PASS pending picker, progress, trusted retry and explicit fill');
 }finally{server.close();await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
