const assert=require('node:assert/strict'),fs=require('node:fs'),{chromium}=require('playwright');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']});
 try{
 const page=await browser.newPage({viewport:{width:390,height:844},timezoneId:'Asia/Shanghai'});
 const errors=[];
 page.on('pageerror',e=>errors.push(e.stack.slice(0,290)));
 await page.route('**/*',r=>{
  let p=new URL(r.request().url()).pathname;
  if(p==='/')return r.fulfill({contentType:'text/html',body:'<!doctype html><html><body><div id="screen-adventure" class="active"></div><div id="tabs"><button id="chapter-btn">进度</button><button data-screen="adventure">冒险</button></div><div id="screen-map"><button class="mp-restart" data-restart="38">重开</button></div><div id="modal-root"></div></body></html>'});
  if(/^\/(?:data\/)?[\w.-]+\.(js|css|json)$/.test(p)&&fs.existsSync('chrome'+p))return r.fulfill({path:'chrome'+p});
  r.abort();
 });
 await page.clock.install({time:new Date("2026-12-16T21:59:58+08:00")});
 await page.goto('http://localhost/');
 await page.evaluate(()=>{
 const sub=[],store={};
 window.browser={runtime:{id:'simulation',getURL:x=>location.origin+'/'+x,getManifest:()=>({version:'1.2.2'}),sendMessage:async()=>({}),onMessage:{addListener(){}}},storage:{onChanged:{addListener(f){sub.push(f)}},local:{get:async k=>Object.fromEntries([].concat(k).map(key=>[key,store[key]])),set:async values=>{Object.assign(store,values);for(const f of sub)f(Object.fromEntries(Object.entries(values).map(([k,v])=>[k,{newValue:v}])),'local')},remove:async()=>{}}}};
 const team=[308,4,7,12,15,25];
 const s=window.state={trainer:{id:45,since:123},adv:{chapter:49,capture:{shiny:false},unlocked:101,nodes:[{name:'Route 204',type:'wild'}],node:0},mons:team.map(id=>({uid:id,id,level:88,rank:4})),team,stats:{battles:100},mega:{g:{venusaurite:1,lopunnite:1},s:{venusaurite:1},q:{medichamite:1},qb:{medichamite:100}},wildN:100,elite:{}};
 window.save=b=>{s.stats.battles=b;localStorage.setItem('gachamon-save-v1',JSON.stringify(s))};
 const map=document.querySelector('#screen-map');
 window.visits=[];
 map.insertAdjacentHTML('beforeend','<button class="rg open" data-rg="sinnoh">神奥</button><div id="list"></div><div id="detail"></div>');
 map.querySelector('.rg').onclick=e=>{
   e.target.classList.add('active');
   for(const ci of [49,50,52]){
     const b=document.createElement('button');b.className='mp-row';b.dataset.ch=ci;b.textContent='章'+ci;map.querySelector('#list').append(b);
     b.onclick=()=>{
       b.classList.add('sel');const go=document.createElement('button');go.className='mp-go';go.dataset.go=ci;go.textContent='前往';map.querySelector('#detail').replaceChildren(go);
       go.onclick=()=>{visits.push(ci);s.adv.chapter=ci;s.adv.nodes=(ci===52?['Route 214','Rive du Lac Courage']:ci===49?['Pré de Floraville']:['Square Paisible']).map(name=>({name,type:'wild'}));save(101);show(false)};
     };
   }
 };
 window.clicks=0;save(100);
 const show=map=>{document.querySelector('#screen-map').classList.toggle('active',map);document.querySelector('#screen-adventure').classList.toggle('active',!map)};
 document.querySelector('#chapter-btn').onclick=()=>show(true);
 document.querySelector('[data-screen=adventure]').onclick=()=>show(false);
 document.querySelector('.mp-restart').onclick=()=>{
   clicks++;if(window.ignore){show(false);return} s.mega.q.medichamite++;s.mega.qb.medichamite=s.stats.battles;save(s.stats.battles);show(false);
 };
 });
 for(const f of require('../chrome/manifest.json').content_scripts[0].js)await page.addScriptTag({path:'chrome/'+f});

 await page.waitForFunction(()=>document.querySelector('[data-a=tgt] option[value="go:50:lopunnite"]')&&document.querySelector('[data-a=tgt] option[value="go:52:houndoominite"]'),null,{timeout:12000});
 const status=()=>page.evaluate(()=>({options:[...document.querySelectorAll('[data-a=tgt] option')].filter(x=>/长耳兔|黑鲁加/.test(x.text)).map(x=>[x.value,x.text]),visits,why:__pcpArMetrics().why,on:__pcpArMetrics().on,chapter:state.adv.chapter,target:__pcpResetTicket108()?.resume,region:document.querySelector('.rg').className}));
 console.log(await status(),errors);
 {
   assert(!await page.locator('[data-a=tgt] option[value$=":venusaurite"]').count());
   assert.match((await status()).options.find(x=>x[0].endsWith(':lopunnite'))[1],/异色/);
   assert.doesNotMatch((await status()).options.find(x=>x[0].endsWith(':lopunnite'))[1],/普通/);
 }
 const mode=process.env.PCP_ARRIVAL180;
 if(mode){
   await page.evaluate(mode=>{
     const farm=window.__pcpFarmNow;
     window.__pcpFarmNow=()=>{
       const x=farm();
       return visits.length&&mode==='missing'?{...x,F:null}:x;
     };
   },mode);
 }
 // Force a new unrelated battle counter on every read, including the click.
 const stress=!!process.env.PCP_STRESS179;
 if(stress)await page.evaluate(()=>{
   const get=Storage.prototype.getItem;
   Storage.prototype.getItem=function(key){
     const v=get.call(this,key);
     if(!window.churn179||key!=='gachamon-save-v1'||!v)return v;
     const raw=JSON.parse(v);raw.stats.battles=++window.churn179;return JSON.stringify(raw);
   };
 });
 if(stress){
   for(const reason of ['owner','caught','shiny','locked']){
     const result=await page.evaluate(reason=>{
       const sel=document.querySelector('[data-a=tgt]');
       sel.value='go:52:houndoominite';sel.dispatchEvent(new Event('change',{bubbles:true}));
       const orig=localStorage.getItem('gachamon-save-v1'),s=JSON.parse(orig);
       if(reason==='owner')s.trainer.id++;
       if(reason==='caught'){s.mega.g={houndoominite:1};s.mega.s={houndoominite:1}}
       if(reason==='shiny')s.adv.battle={enemies:[{shiny:true}]};
       if(reason==='locked')s.adv.unlocked=49;
       localStorage.setItem('gachamon-save-v1',JSON.stringify(s));
       document.querySelector('[data-a=go]').click();
       const out=[__pcpArMetrics().on,!!__pcpStoneTravel105(),visits.length];
       localStorage.setItem('gachamon-save-v1',orig);
       return out;
     },reason);
     assert.deepEqual(result,[false,false,0],reason);
   }
 }
 for(const key of (process.argv[2]?[process.argv[2]]:['lopunnite','houndoominite'])){
 const feedback=await page.evaluate(([k,stress,mode])=>{
   const s=document.querySelector('[data-a=tgt]');
   s.value=[...s.options].find(x=>!x.disabled&&x.value.endsWith(':'+k)).value;s.dispatchEvent(new Event('change',{bubbles:true}));
   if(stress)window.churn179=100;
   if(mode==='here'){
     state.adv.chapter=52;state.adv.nodes=[{name:'Route 214',type:'wild'}];save(101);
   }
   document.querySelector('[data-a=go]').click();
   return __pcpArMetrics().why;
 },[key,stress,mode]);
 console.log('click',feedback);
 if(stress&&mode!=='here')assert.match(feedback,/正在前往/);
 await page.waitForFunction(()=>__pcpArMetrics().on,null,{timeout:15200}).catch(async e=>{console.log(await status(),errors);throw e});console.log(await status(),errors);
 assert.equal((await status()).on,true);
 assert.equal((await status()).target,key);
 assert.equal((await status()).chapter,key==='houndoominite'?52:50);
 assert.deepEqual((await status()).visits,mode==='here'?[]:process.argv[2]?[key==='houndoominite'?52:50]:key==='houndoominite'?[50,52]:[50]);
 await page.evaluate(()=>document.querySelector('[data-a=stop]').click());
 if(mode==='local'){
   await page.waitForFunction(()=>document.querySelector('option[value="m:houndoominite"]'));
   await page.evaluate(()=>{
     const s=document.querySelector('[data-a=tgt]');s.value='m:houndoominite';s.dispatchEvent(new Event('change',{bubbles:true}));
     document.querySelector('[data-a=go]').click();
   });
   await page.waitForFunction(()=>__pcpArMetrics().on,null,{timeout:5000});
   assert.deepEqual((await status()).visits,[52]);assert.equal((await status()).target,key);
   await page.evaluate(()=>document.querySelector('[data-a=stop]').click());
 }
 }
 console.log('PASS mobile chapter header, alternate Sinnoh route, destination and active target');
 assert.deepEqual(errors,[]);
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
