const assert=require('node:assert/strict'),fs=require('node:fs'),{chromium}=require('playwright');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']});
 try{
 const page=await browser.newPage({viewport:{width:390,height:844}});
 const errors=[];
 page.on('pageerror',e=>errors.push(e.stack.slice(0,290)));
 await page.route('**/*',r=>{
  let p=new URL(r.request().url()).pathname;
  if(p==='/')return r.fulfill({contentType:'text/html',body:'<!doctype html><html><body><div id="screen-adventure" class="active"></div><button id="chapter-btn">进度</button><button data-screen="adventure">冒险</button><div id="screen-map"><button class="mp-restart" data-restart="38">重开</button></div><div id="modal-root"></div></body></html>'});
  if(/^\/(?:data\/)?[\w.-]+\.(js|css|json)$/.test(p)&&fs.existsSync('chrome'+p))return r.fulfill({path:'chrome'+p});
  r.abort();
 });
 await page.goto('http://localhost/');
 await page.evaluate(()=>{
 const sub=[],store={};
 window.browser={runtime:{id:'simulation',getURL:x=>location.origin+'/'+x,getManifest:()=>({version:'1.2.2'}),sendMessage:async()=>({}),onMessage:{addListener(){}}},storage:{onChanged:{addListener(f){sub.push(f)}},local:{get:async k=>Object.fromEntries([].concat(k).map(key=>[key,store[key]])),set:async values=>{Object.assign(store,values);for(const f of sub)f(Object.fromEntries(Object.entries(values).map(([k,v])=>[k,{newValue:v}])),'local')},remove:async()=>{}}}};
 const team=[308,4,7,12,15,25];
 const s=window.state={trainer:{id:45,since:123},adv:{chapter:38,unlocked:101,nodes:[{name:'Sommet du Mont Mémoria',type:'wild'}],node:0},mons:team.map(id=>({uid:id,id,level:88,rank:4})),team,stats:{battles:100},mega:{q:{medichamite:1},qb:{medichamite:100}},wildN:100,elite:{}};
 window.save=b=>{s.stats.battles=b;localStorage.setItem('gachamon-save-v1',JSON.stringify(s))};
 window.clicks=0;save(100);
 const show=map=>{document.querySelector('#screen-map').classList.toggle('active',map);document.querySelector('#screen-adventure').classList.toggle('active',!map)};
 document.querySelector('#chapter-btn').onclick=()=>show(true);
 document.querySelector('[data-screen=adventure]').onclick=()=>show(false);
 document.querySelector('.mp-restart').onclick=()=>{
   clicks++;if(window.ignore){show(false);return} s.mega.q.medichamite++;s.mega.qb.medichamite=s.stats.battles;save(s.stats.battles);show(false);
 };
 });
 for(const f of require('../chrome/manifest.json').content_scripts[0].js)await page.addScriptTag({path:'chrome/'+f});
 await page.evaluate(()=>{PCP.stoneSky=()=>'fog'});
 await page.waitForTimeout(2500);
 await page.waitForFunction(()=>document.querySelector('[data-a=tgt] option[value="m:medichamite"]'));
 await page.evaluate(()=>{
   const e=document.querySelector('[data-a=tgt]');
   e.value='m:medichamite';e.dispatchEvent(new Event('change',{bubbles:true}));
   document.querySelector('[data-a=go]').click();document.querySelector('[data-pcp=afk]').click();
   window.hide160=value=>{Object.defineProperty(document,'hidden',{configurable:true,value});document.dispatchEvent(new Event('visibilitychange'))};
 });
 const status=()=>page.evaluate(()=>[clicks,__pcpArMetrics().why,__pcpArMetrics().on,__pcpEconomy110(),__pcpFlow108.waiting(),JSON.parse(sessionStorage.getItem('pcp-route-108')||'{}').ticket?.resume]);
 const until=async f=>{try{await page.waitForFunction(f,null,{timeout:18000})}catch(e){console.log(await status(),errors);throw e}};
 assert.deepEqual((await status()).slice(2),[true,true,false,'medichamite']);
 await page.evaluate(()=>save(114));
 await until(()=>__pcpArMetrics().why.includes('再打 1 场'));assert.equal((await status())[0],0);
 await page.evaluate(()=>save(115));await until(()=>clicks===1);
 await page.evaluate(()=>hide160(true));await page.evaluate(()=>save(130));
 await page.waitForTimeout(1500);assert.equal((await status())[0],1);
 await page.evaluate(()=>hide160(false));await until(()=>clicks===2);
 assert.equal((await status())[5],'medichamite');
 await page.evaluate(()=>{window.ignore=true;save(145)});await until(()=>clicks===3);
 await page.evaluate(()=>{window.ignore=false;save(146)});
 await page.waitForTimeout(2400);assert.equal((await status())[0],3);
 await until(()=>clicks===4);
 await page.evaluate(()=>{state.mega.wait={medichamite:true};state.adv.nodes[0].find={gem:'medichamite'};save(161)});
 await until(()=>__pcpArMetrics().why.includes('拾取'));
 await page.waitForTimeout(1500);assert.equal((await status())[0],4);
 await page.evaluate(()=>{delete state.mega.wait;delete state.adv.nodes[0].find;state.trainer.id=46;save(162)});
 await until(()=>!__pcpArMetrics().on);assert.equal((await status())[0],4);
 assert.deepEqual(errors,[]);console.log('PASS Medicham 14/15, economy, hidden, resume, missing receipt, pickup and owner guards');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
