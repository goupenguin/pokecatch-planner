const assert=require('node:assert/strict'),fs=require('node:fs'),{chromium}=require('playwright');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']});
 try{
 const page=await browser.newPage({viewport:{width:320,height:844}});
 const errors=[];
 page.on('pageerror',e=>errors.push(e.stack.slice(0,290)));
 await page.route('**/*',r=>{
  let p=new URL(r.request().url()).pathname;
  if(p==='/')return r.fulfill({contentType:'text/html',body:'<!doctype html><html><body><div id="screen-adventure"></div><div id="screen-trade"><div id="trade-root"><button class="on" data-ot-tab="1"></button></div></div><div id="screen-raid" class="active"><div id="raid-root"><div class="cr"><div class="cr-hero"><span class="type" data-type="rock"></span></div><button data-cr-team>队伍</button><div id="pay">奖励</div></div></div></div><div id="modal-root"></div></body></html>'});
  if(/^\/(?:data\/)?[\w.-]+\.(js|css|json)$/.test(p)&&fs.existsSync('chrome'+p))return r.fulfill({path:'chrome'+p});
  r.abort();
 });
 await page.goto('http://localhost/');
 await page.evaluate(()=>{
 const sub=[],store={};
 window.browser={runtime:{id:'simulation',getURL:x=>location.origin+'/'+x,getManifest:()=>({version:'1.6.1'}),sendMessage:async()=>({}),onMessage:{addListener(){}}},storage:{onChanged:{addListener(f){sub.push(f)}},local:{get:async k=>Object.fromEntries([].concat(k).map(key=>[key,store[key]])),set:async values=>{Object.assign(store,values);for(const f of sub)f(Object.fromEntries(Object.entries(values).map(([k,v])=>[k,{newValue:v}])),'local')},remove:async()=>{}}}};
 const day=new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/Paris'}).format(Date.now());
 localStorage.setItem('pokecatch.dayfile',JSON.stringify({v:1,day,candy:{day,type:'rock'},bloc:{day,boss:71,taste:'atk'}}));
 document.body.innerHTML='<div id="screen-underground" class="active"><div id="ug-root"><div data-ug-bays>'+[0,1,2,3].map(b=>'<div class="ug-bay idle" data-bay="'+b+'"><div class="ug-theme">'+['水淹','远古','幽暗','坑道'][b]+'</div><button data-ug-slot="'+b+'.0">空位</button><select data-ug-from="'+b+'"><option>1</option><option>25</option><option>50</option><option>75</option><option>100</option><option selected>150</option></select><button data-ug-go="'+b+'">出发</button></div>').join('')+'</div></div></div>';
 const ids=[182,308,149,644,65,103,598,64602,485,460,260,384,405,244,646,3,6,383,609,249,487,484,493,59,145,445,150,376,448,381];
 const state=window.mock={trainer:{id:45,since:123},adv:{capture:{shiny:false},chapter:0,unlocked:101,nodes:[{name:'Route 1',type:'wild'}],node:0},mons:ids.map((id,j)=>({uid:j+1,id,level:j===1?96:100,rank:j%4,shiny:j===0})),team:[1,2,3,4,5,6],stats:{battles:9},mega:{},wildN:100,elite:{},eventTeams:Object.fromEntries([0,1,2,3].map(b=>['under:'+b,[1,2,3].map(x=>x+b*3)])),under:{day,extra:3,best:150,used:{29:1,30:1},sent:8,next:['flooded','ancient','dark','galleries'],slots:[]}};
 window.store161=()=>localStorage.setItem('gachamon-save-v1',JSON.stringify(state));store161();
 window.runs161=0;window.goCount=0;document.addEventListener('click',e=>{if(e.target.matches('[data-ug-go]'))goCount++});window.Worker=class extends Worker{postMessage(d,...args){if(d?.jobs?.[0]?.job?.k==='ugday'){
   runs161++;this.addEventListener('message',({data})=>{if(data.t==='done'){window.plan164=data.res.plan;window.sig164=data.res.ugSig}});
 }return super.postMessage(d,...args)}};
 });
 for(const f of require('../chrome/manifest.json').content_scripts[0].js)await page.addScriptTag({path:'chrome/'+f});
 page.setDefaultTimeout(32000);
 const button=page.locator('[data-batch8=prepare]');
 try{
   await button.waitFor();
   assert.match(await button.innerText(),/2 队/);
   assert.equal(await page.locator('[data-pcp-ug-toggle]').getAttribute('aria-expanded'),'false');
   assert.equal(await page.locator('[data-pcp-ug-plan]').count(),2);
   assert.equal(await page.evaluate(()=>goCount),0);
   assert.equal(await page.evaluate(()=>runs161),1);
   for(const n of [9,10]){
     await page.evaluate(n=>{
       mock.under.sent=n;
       mock.under.used[1]=1;mock.under.used[2]=1;mock.under.used[3]=1;
       store161();window.dispatchEvent(new Event('storage'));
     },n);
     if(n===9)await page.getByText('按规划配好 1 队',{exact:true}).waitFor();
     else await page.getByText(/已全部派完/).first().waitFor();
   }
   assert.equal(await button.count(),0);
   assert.equal(await page.evaluate(()=>goCount),0);
   // Reopen a later round with the previous trios as saved teams.
   await page.evaluate(()=>{
     mock.under.sent=8;mock.under.used={29:1,30:1};
     document.addEventListener('click',e=>{
       const el=e.target.closest('[data-ug-go]');
       if(!el)return;
       const bay=Number(el.dataset.ugGo),u=mock.under,ids=mock.eventTeams['under:'+bay];
       const row=el.closest('.ug-bay'),from=Number(row.querySelector('select').value);
       u.sent++;for(const uid of ids)u.used[uid]=1;
       const mons=mock.mons.filter(m=>ids.includes(m.uid));
       mock.mons=mock.mons.filter(m=>!ids.includes(m.uid));
       u.slots.push({bay,from,theme:u.next[bay],start:Date.now(),end:Date.now()+3600000,mons:ids.map(id=>mons.find(m=>m.uid===id))});
       row.classList.remove('idle');
       for(const select of document.querySelectorAll('select[data-ug-from]'))select.value='1';
       store161();window.dispatchEvent(new Event('storage'));
     });
     store161();window.dispatchEvent(new Event('storage'));
   });
   await button.waitFor();
   await page.evaluate(()=>{
     for(const r of plan164)mock.eventTeams['under:'+r.bay]=r.team.slice();
     store161();window.dispatchEvent(new Event('storage'));
   });
   const synced=async()=>page.waitForFunction(()=>window.sig164===PCP.ugRoster(PCP.slim(mock)).stamp()&&plan164.length===2&&
     plan164.every(r=>mock.eventTeams['under:'+r.bay].join()===r.team.join())&&!!document.querySelector('[data-batch8=prepare]'));
   await synced();
   await button.click();
   await page.locator('[data-batch8=send]').waitFor({timeout:6500});
   assert.equal(await page.evaluate(()=>goCount),0);
   // A changed second trio must cancel the entire unstarted batch.
   await page.evaluate(()=>{
     const second=plan164[1];
     window.busy164=second.team[0];mock.under.used[busy164]=1;store161();
   });
   await page.locator('[data-batch8=send]').click();
   await page.waitForTimeout(950);
   assert.equal(await page.evaluate(()=>goCount),0,'second trio was unavailable before confirmation');
   await page.evaluate(()=>{delete mock.under.used[busy164];store161();window.dispatchEvent(new Event('storage'))});
   await synced();
   await button.click();
   await page.locator('[data-batch8=send]').click();
   await page.getByText(/已派出 2 队/).first().waitFor({timeout:15500});
   assert.deepEqual(await page.evaluate(()=>[mock.under.sent,goCount,new Set(mock.under.slots.flatMap(s=>s.mons.map(m=>m.uid))).size]),[10,2,6]);
   assert.deepEqual(errors,[]);
   console.log('PASS four folded bays, 2 → 1 → 0, saved selections and no unconfirmed departures');
 }catch(e){console.log(errors.slice(0,2),await page.evaluate(()=>[document.body.innerText.slice(0,550),runs161]));throw e}
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
