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
 const base=Date.now();window.time300=1797757200000;Date.now=()=>window.time300+performance.now();const day=new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/Paris'}).format(Date.now());
 localStorage.setItem('pokecatch.dayfile',JSON.stringify({v:1,day,candy:{day,type:'rock'},bloc:{day,boss:71,taste:'atk'}}));
 document.body.innerHTML='<div id="screen-underground" class="active"><div id="ug-root"><div data-ug-bays>'+[0,1,2,3].map(b=>'<div class="ug-bay idle" data-bay="'+b+'"><div class="ug-theme">'+['水淹','远古','幽暗','坑道'][b]+'</div><button data-ug-slot="'+b+'.0">空位</button><select data-ug-from="'+b+'"><option>1</option><option>25</option><option>50</option><option>75</option><option>100</option><option selected>150</option></select><button data-ug-go="'+b+'">出发</button></div>').join('')+'</div></div></div>';
 const ids=[182,308,149,644,65,103,598,64602,485,460,260,384,405,244,646,3,6,383,609,249,487,484,493,59,145,445,150,376,448,381];
 const state=window.mock={dex:{479:{caught:1}},trainer:{id:45,since:123},adv:{capture:{shiny:false},chapter:0,unlocked:101,nodes:[{name:'Route 1',type:'wild'}],node:0},mons:ids.map((id,j)=>({uid:j+1,id,level:j===1?96:100,rank:j%4,shiny:j===0})),team:[1,2,3,4,5,6],stats:{battles:9},mega:{},wildN:100,elite:{},eventTeams:Object.fromEntries([0,1,2,3].map(b=>['under:'+b,[1,2,3].map(x=>x+b*3)])),under:{day,extra:3,best:150,used:{29:1,30:1},sent:8,next:['flooded','ancient','dark','galleries'],slots:[]}};
 document.body.innerHTML='<div id="screen-adventure" class="active"></div>';window.store161=()=>localStorage.setItem('gachamon-save-v1',JSON.stringify(state));store161();
 window.runs161=0;window.goCount=0;document.addEventListener('click',e=>{if(e.target.matches('[data-ug-go]'))goCount++});window.Worker=class extends Worker{postMessage(d,...args){if(d?.jobs?.[0]?.job?.k==='ugday'){
   runs161++;this.addEventListener('message',({data})=>{if(data.t==='done'){window.plan164=data.res.plan;window.sig164=data.res.ugSig}});
 }return super.postMessage(d,...args)}};
 });
 for(const f of require('../chrome/manifest.json').content_scripts[0].js)await page.addScriptTag({path:'chrome/'+f});
 page.setDefaultTimeout(32000);

 const win=page.locator('[data-window300]');
 await win.waitFor({timeout:12000}).catch(async e=>{console.log(errors,await page.locator('[data-pcp=minbar]').innerText());throw e});
 console.log(await win.innerText(),await win.textContent());
 await win.locator('summary').click({timeout:4000});
 assert(await win.evaluate(x=>x.open));assert.equal(await page.locator('iframe').count(),0);
 assert.match(await win.innerText(),/喷火驼 Mega/);assert.match(await win.innerText(),/洛托姆/);
 assert(await win.evaluate(x=>x.scrollWidth<=x.clientWidth+1));
 await page.evaluate(()=>{mock.mega.g={cameruptite:1};mock.mega.s={cameruptite:1};mock.stats.battles++;store161();window.dispatchEvent(new Event('storage'))});
 await page.waitForFunction(()=>!document.querySelector('[data-window300]')?.textContent.includes('喷火驼 Mega'),null,{timeout:10000});
 assert.deepEqual(errors,[]);console.log('PASS HUD at 320px, local expand, collected stone removed');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
