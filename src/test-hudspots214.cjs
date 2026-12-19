const assert=require('node:assert/strict'),fs=require('node:fs'),{chromium}=require('playwright');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']});
 let page;try{
 page=await browser.newPage({viewport:{width:390,height:844},timezoneId:'Asia/Shanghai'});
 const errors=[];
 page.on('pageerror',e=>errors.push(e.stack.slice(0,290)));
 await page.route('**/*',r=>{
  let p=new URL(r.request().url()).pathname;
  if(p==='/')return r.fulfill({contentType:'text/html',body:'<!doctype html><html><body><div id="screen-adventure" class="active"></div><div id="tabs"><button id="chapter-btn">进度</button><button data-screen="adventure">冒险</button></div><div id="screen-map"><button class="mp-restart" data-restart="4">重开</button></div><div id="modal-root"></div></body></html>'});
  if(/^\/(?:data\/)?[\w.-]+\.(js|css|json)$/.test(p)&&fs.existsSync('chrome'+p))return r.fulfill({path:'chrome'+p});
  r.abort();
 });
 await page.clock.install({time:new Date("2026-12-16T23:59:00+08:00")});
 await page.goto('http://localhost/');
 await page.evaluate(()=>{
 sessionStorage.setItem('pcp.afk','active');
 const sub=[],store={};
 window.browser={runtime:{id:'simulation',getURL:x=>location.origin+'/'+x,getManifest:()=>({version:'1.2.2'}),sendMessage:async msg=>{window.messages.push(msg.pcp);return {}},onMessage:{addListener(){}}},storage:{onChanged:{addListener(f){sub.push(f)}},local:{get:async k=>Object.fromEntries([].concat(k).map(key=>[key,store[key]])),set:async values=>{Object.assign(store,values);for(const f of sub)f(Object.fromEntries(Object.entries(values).map(([k,v])=>[k,{newValue:v}])),'local')},remove:async()=>{}}}};
 const team=[94,181,7,12,15,25];
 const s=window.state={trainer:{id:45,since:123},adv:{chapter:4,capture:{shiny:false},unlocked:101,nodes:[{name:'Tour Pokémon',type:'wild'}],node:0},mons:team.map(id=>({uid:id,id,level:88,rank:4})),team,stats:{battles:100},mega:{g:{venusaurite:1,lopunnite:1},s:{venusaurite:1},q:{gengarite:23},qb:{gengarite:100}},wildN:100,elite:{}};
 window.save=b=>{s.stats.battles=b;s.stats.playMs=b*4000;localStorage.setItem('gachamon-save-v1',JSON.stringify(s))};
 const map=document.querySelector('#screen-map');
 window.messages=[];window.visits=[];
 map.insertAdjacentHTML('beforeend','<button class="rg open" data-rg="hoenn">神奥</button><div id="list"></div><div id="detail"></div>');
 map.querySelector('.rg').onclick=e=>{
   e.target.classList.add('active');
   for(const ci of [31,33,52]){
     const b=document.createElement('button');b.className='mp-row';b.dataset.ch=ci;b.textContent='章'+ci;map.querySelector('#list').append(b);
     b.onclick=()=>{
       b.classList.add('sel');const go=document.createElement('button');go.className='mp-go';go.dataset.go=ci;go.textContent='前往';map.querySelector('#detail').replaceChildren(go);
       go.onclick=()=>{visits.push(ci);s.adv.chapter=ci;s.adv.nodes=(ci===31?['Routes 102-103','Route 104']:ci===52?['Route 214','Rive du Lac Courage']:ci===49?['Pré de Floraville']:['Square Paisible']).map(name=>({name,type:'wild'}));save(101);show(false)};
     };
   }
 };
 window.clicks=0;save(100);
 const show=map=>{document.querySelector('#screen-map').classList.toggle('active',map);document.querySelector('#screen-adventure').classList.toggle('active',!map)};
 document.querySelector('#chapter-btn').onclick=()=>show(true);
 document.querySelector('[data-screen=adventure]').onclick=()=>show(false);
 document.querySelector('.mp-restart').onclick=()=>{
   clicks++;if(window.ignore){show(false);return} s.adv.node=0;s.mega.q.medichamite++;s.mega.qb.medichamite=s.stats.battles;save(s.stats.battles);show(false);
 };
 });
 for(const f of require('../chrome/manifest.json').content_scripts[0].js)await page.addScriptTag({path:'chrome/'+f});


 const meter=page.locator('[data-pcp=stone-live] [role=progressbar]');
 async function verify(name,n){
   await page.waitForFunction(([name,n])=>{
    const bar=document.querySelector('[data-pcp=stone-live] [role=progressbar]');
    if(bar?.getAttribute('aria-label')!==name||+bar.getAttribute('aria-valuenow')!==n||+bar.getAttribute('aria-valuemax')!==100)return false;
    const r=bar.getBoundingClientRect();
    return r.width>=100&&r.height>=7&&r.bottom<innerHeight&&bar.contains(document.elementFromPoint(r.left+r.width/2,r.top+4));
   },[name,n],{timeout:7000});
   assert.equal(await meter.count(),1);
 }
 assert(await page.evaluate(()=>window.__pcpEconomy110()));
 await page.waitForSelector('[data-a=tgt]');
 await verify('耿鬼石',47.3);
 await page.evaluate(()=>save(107));await verify('耿鬼石',48.2);
 assert.match(await page.innerText('[data-pcp=stone-live]'),/预计还需 24分1秒/);
 await page.evaluate(()=>{
   state.adv.chapter=19;state.adv.nodes=[{name:"Phare d'Oliville",type:'wild'}];
   state.mega.q.ampharosite=12;state.mega.qb.ampharosite=102;save(110);
 });
 await verify('电龙石',26.4);
 await page.click('[title="缩成时钟"]');
 const note=page.locator('[data-pcp=mini-stone]');
 await page.evaluate(()=>save(114));
 await page.waitForFunction(()=>document.querySelector('[data-pcp=mini-stone]')?.textContent==='电龙石 约32分');
 assert(await note.isVisible());
 await page.click('[title="显示悬浮条"]');
 await verify('电龙石',27);
 await page.evaluate(()=>{state.adv.nodes.push({find:{gem:'ampharosite'}});save(115)});
 await verify('电龙石',100);
 assert.match(await page.innerText('[data-pcp=stone-live]'),/第 2 格/);
 await page.evaluate(()=>{state.adv.nodes.pop();state.mega.g.ampharosite=1;state.mega.s.ampharosite=1;save(116)});
 await meter.waitFor({state:'detached',timeout:6000});
 assert.deepEqual(errors,[]);console.log('PASS extension HUD, manual Gengar, Ampharos, economy, mini and pickup');
 }catch(e){console.log(await page.evaluate(()=>[window.__pcpFarmNow?.()?.F?.ci,document.querySelector('[data-pcp=stone-live]')?.innerText,document.querySelector('[data-pcp=mini-stone]')?.innerText]));throw e}
 finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
