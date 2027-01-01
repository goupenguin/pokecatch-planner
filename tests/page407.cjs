const fs=require('node:fs'),play=require(process.env.PCP_PLAYWRIGHT||'playwright');
module.exports=async function page407(run,{width=390,height=844,mini=false,economy=true,prepare407,ready407}={}){
 const browser=await play[process.env.ENGINE407||'chromium'].launch({headless:true});
 const server=require('node:http').createServer((req,res)=>{
 const p=new URL(req.url,'http://localhost').pathname;
 if(!/^\/(?:data\/)?[\w.-]+\.(js|css|json)$/.test(p)||!fs.existsSync('chrome'+p)){res.writeHead(404);return res.end()}
 res.setHeader('Content-Type',p.endsWith('.js')?'application/javascript':'application/json');res.end(fs.readFileSync('chrome'+p));
 });
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 try{
 const page=await browser.newPage({viewport:{width,height},hasTouch:mini});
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
 const sub=[],store={};window.setup407=store;sessionStorage.setItem('pcp.afk','active');
 window.browser={runtime:{id:'simulation',getURL:x=>location.origin+'/'+x,getManifest:()=>({version:'1.6.1'}),sendMessage:async()=>({}),onMessage:{addListener(){}}},storage:{onChanged:{addListener(f){sub.push(f)}},local:{get:async k=>Object.fromEntries([].concat(k).map(key=>[key,store[key]])),set:async values=>{Object.assign(store,values);for(const f of sub)f(Object.fromEntries(Object.entries(values).map(([k,v])=>[k,{newValue:v}])),'local')},remove:async()=>{}}}};
 const day=new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/Paris'}).format(Date.now());
 localStorage.setItem('pokecatch.dayfile',JSON.stringify({v:1,day,candy:{day,type:'rock'},bloc:{day,boss:71,taste:'atk'}}));
 document.body.innerHTML='<style>#evt-pick:not(.open){display:none} #evt-pick{margin-top:110px} .slot,.pc-cell{display:inline-block;width:38px;height:32px;border:1px solid} .slot{width:50px}</style>'+
 '<div id="screen-adventure"></div><div id="ug-root"><div class="ug-bay idle" data-bay="1"><button data-ug-slot="1.0">队伍2</button><select data-ug-from="1"><option>150</option></select></div></div>'+
 '<div id="evt-pick"><div class="evt-pick"><div id="evt-pick-head"><h2>队伍2 · 地下通道</h2><span class="ug-theme">水淹</span></div><div id="evt-team"><div class="slot"></div><div class="slot"></div><div class="slot"></div></div><input id="evt-search"><div id="evt-pc"></div></div></div>';
 const ids=[483,716,64601,486,74601,382,647,639,500,250,260,384,405,244,646,3,6,383,609,249,487,484,493,59,145,445,150,376,448,381];
 const state=window.mock={trainer:{id:45,since:123},adv:{chapter:0,unlocked:101,badges:{'Maître Hoenn':1,'Maître Kalos':1},nodes:[{name:'Route 1',type:'wild'}],node:0},mons:ids.map((id,j)=>({uid:j+1,id,level:j===1?96:100,rank:j%4,shiny:j===0})),team:[1,2,3,4,5,6],stats:{battles:9},mega:{},wildN:100,elite:{},eventTeams:{'under:0':[1,2,3]},under:{day,extra:1,best:150,used:{4:1},sent:1,next:['flooded','flooded'],slots:[]}};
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
 // Use the real 12-run settlement and roster signature for picker fixtures.
 window.candyResult654=(snap,team)=>{
   const floors=Array(12).fill(50),receipts=floors.map(f=>PCF.predictRewards(f));
   const row=PCF.settle314(team,{floors,receipts},floors.length);
   const res=PCF.final314({type:'rock',eventSignature:PCP.eventSignature(snap,'candy'),before495:snap.eventTeams?.candy??null},[row],{team});
   res.stamp150=PCP.candyStamp150(snap,team);
   return res;
 };
 window.n161=0;window.Worker=class extends Worker{postMessage(d,...args){if(d?.jobs?.[0]?.job?.k==='ugPicker')window.n161++;return super.postMessage(d,...args)}};
 });
 if(!economy)await page.evaluate(()=>sessionStorage.removeItem("pcp.afk"));
 if(mini)await page.evaluate(()=>{localStorage.setItem('pcpHudMini','1');setup407.pcpToastPos={x:innerWidth-100,y:innerHeight-38,right:true,bottom:true}});
 if(prepare407)await prepare407(page);
 for(const f of require(process.cwd()+'/chrome/manifest.json').content_scripts[0].js)await page.addScriptTag({path:'chrome/'+f});
 page.setDefaultTimeout(17000);
 await page.waitForFunction(ready407||(()=>window.__pcpFastSave?.(['stats'])?.stats));
 await run(page,errors);
 }finally{server.close();await browser.close()}
}
