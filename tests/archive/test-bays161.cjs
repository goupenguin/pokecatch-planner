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
 document.body.innerHTML='<div id="screen-underground" class="active"><div id="ug-root"><div data-ug-bays>'+[0,1].map(b=>'<div class="ug-bay idle" data-bay="'+b+'"><div class="ug-theme">'+(b?'水淹':'幽暗')+'</div><button data-ug-slot="'+b+'.0">空位</button><select data-ug-from="'+b+'"><option>1</option><option>150</option></select></div>').join('')+'</div></div></div>';
 const ids=[182,308,149,644,65,103,598,64602,485,460,260,384,405,244,646,3,6,383,609,249,487,484,493,59,145,445,150,376,448,381];
 const state=window.mock={trainer:{id:45,since:123},adv:{chapter:0,unlocked:101,nodes:[{name:'Route 1',type:'wild'}],node:0},mons:ids.map((id,j)=>({uid:j+1,id,level:j===1?96:100,rank:j%4,shiny:j===0})),team:[1,2,3,4,5,6],stats:{battles:9},mega:{},wildN:100,elite:{},eventTeams:{},under:{day,extra:1,best:150,used:{4:1},sent:7,next:['dark','flooded'],slots:[]}};
 window.store161=()=>localStorage.setItem('gachamon-save-v1',JSON.stringify(state));store161();
 window.runs161=0;window.Worker=class extends Worker{postMessage(d,...args){if(d?.kind==='under'&&d.invest)runs161++;return super.postMessage(d,...args)}};
 });
 for(const f of require('../chrome/manifest.json').content_scripts[0].js)await page.addScriptTag({path:'chrome/'+f});
 page.setDefaultTimeout(32000);
 const host=page.locator('[data-pcp=training140]');
 try{
 await page.locator('[data-pcp-ug-toggle]').click();
 async function verify(n){
   await host.getByText(/每趟预计|重试/).first().waitFor();
   const msg=await host.innerText();
   assert(msg.includes('第 '+n+' 队 · '+(n===2?'水淹':'幽暗')),msg);
   assert(msg.includes('每趟预计传说宝石'),msg);
   assert(await host.evaluate(x=>x.scrollWidth<=x.clientWidth+1));
   console.log(msg.slice(0,144));
 }
 await verify(1);await host.getByText('队伍 2',{exact:true}).click();await verify(2);
 await host.getByText('队伍 1',{exact:true}).click();await verify(1);
 assert.equal(await page.evaluate(()=>runs161),2);
 await page.locator('[data-pcp-ug-toggle]').click();assert.equal(await host.count(),0);
 assert.deepEqual(errors,[]);
 console.log('PASS 320px in-place underground training per bay, rewards, reuse and teardown');
 }catch(e){console.log(errors.slice(0,2),await page.evaluate(()=>document.body.innerText.slice(0,550)));throw e}
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
