const assert=require('node:assert/strict'),fs=require('node:fs'),{chromium}=require('playwright');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']});
 try{
 const results=[];for(const dir of [process.argv[2]||'../release23/chrome','chrome']){
 const page=await browser.newPage({viewport:{width:390,height:844},timezoneId:'Asia/Shanghai'});
 const errors=[];
 page.on('pageerror',e=>errors.push(e.stack.slice(0,290)));
 await page.route('**/*',r=>{
  let p=new URL(r.request().url()).pathname;
  if(p==='/')return r.fulfill({contentType:'text/html',body:'<!doctype html><html><body><div id="screen-adventure" class="active"></div><div id="tabs"><button id="chapter-btn">进度</button><button data-screen="adventure">冒险</button></div><div id="screen-map"><button class="mp-restart" data-restart="38">重开</button></div><div id="modal-root"></div></body></html>'});
  if(/^\/(?:data\/)?[\w.-]+\.(js|css|json)$/.test(p)&&fs.existsSync(dir+p))return r.fulfill({path:dir+p});
  r.abort();
 });
 await page.clock.install({time:new Date("2026-12-16T22:15:00+08:00")});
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
 for(const f of JSON.parse(fs.readFileSync(dir+'/manifest.json')).content_scripts[0].js)await page.addScriptTag({path:dir+'/'+f});

 await page.waitForFunction(()=>document.querySelector('[data-a=tgt] option[value="go:50:lopunnite"]')&&document.querySelector('[data-a=tgt] option[value="go:52:houndoominite"]'),null,{timeout:12000});
 await page.evaluate(()=>{document.querySelector('#modal-root').innerHTML='<div class="mon-modal"><div class="mon-card"><div class="dc-hero"><div class="w"><img class="art" src="/art/308.png"></div><span class="rk-n">IV</span></div><div class="dc-facts"><span class="lvl">Lv.88</span></div><div class="dc-sec dc-xp"><div class="dc-candies"></div></div></div></div>'});
 await page.waitForFunction(()=>document.querySelector('[data-pcp=candy-green]')?.textContent.includes('喂糖等级'));
 const result=await page.evaluate(async()=>{
   let reads=0;
   const get=Storage.prototype.getItem;
   Storage.prototype.getItem=function(k){if(k==='gachamon-save-v1')reads++;return get.call(this,k)};
   const frames=async()=>{for(let i=0;i<30;i++){
     window.dispatchEvent(new Event('pcp-save-ready'));
     await new Promise(requestAnimationFrame);
   }};
   await frames();const profile=reads;
   const text=document.querySelector('[data-pcp=candy-green]').textContent;
   document.querySelector('#modal-root').replaceChildren();await new Promise(requestAnimationFrame);reads=0;await frames();
   const menu=()=>[...document.querySelectorAll('[data-a=tgt] option:not(:disabled)')].map(o=>o.value);
   return {reads:profile,background:reads,profileDelta:profile-reads,text,menu:menu()};
 });
 assert.deepEqual(errors,[]);console.log(dir,result.reads,result.background,result.profileDelta);
 results.push(result);await page.close();
 }
 assert.deepEqual(results[0].menu,results[1].menu);assert.equal(results[0].text,results[1].text);
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
