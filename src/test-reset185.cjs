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
 for(const f of require('../chrome/manifest.json').content_scripts[0].js)await page.addScriptTag({path:'chrome/'+f});

 await page.waitForFunction(()=>document.querySelector('[data-a=tgt] option[value="go:50:lopunnite"]')&&document.querySelector('[data-a=tgt] option[value="go:52:houndoominite"]'),null,{timeout:12000});
 const status=()=>page.evaluate(()=>({options:[...document.querySelectorAll('[data-a=tgt] option')].filter(x=>/长耳兔|黑鲁加/.test(x.text)).map(x=>[x.value,x.text]),visits,why:__pcpArMetrics().why,on:__pcpArMetrics().on,chapter:state.adv.chapter,target:__pcpResetTicket108()?.resume,region:document.querySelector('.rg').className}));

 const menu=()=>page.evaluate(()=>[...document.querySelectorAll('[data-a=tgt] option')].filter(x=>/巨沼|喷火龙|水箭/.test(x.text)).map(x=>[x.value,x.text]));
 assert((await menu()).some(x=>x[0]==='go:31:swampertite'));
 await page.evaluate(()=>{
   const get=Storage.prototype.getItem;
   let i=100;
   Storage.prototype.getItem=function(k){
     const raw=get.call(this,k);
     if(!window.churn||k!=='gachamon-save-v1'||!raw)return raw;
     const s=JSON.parse(raw);s.stats.battles=++i;return JSON.stringify(s);
   };
   window.churn=true;
 });
 await page.evaluate(()=>document.querySelector('#modal-root').innerHTML='<div class="mon-modal"><div class="mon-card"><div class="dc-hero"><div class="w"><img class="art" src="/art/308.png"></div><span class="rk-n">IV</span></div><div class="dc-facts"><span class="lvl">Lv.88</span></div><div class="dc-sec dc-xp"><div class="dc-candies"></div></div></div></div>');
 await page.waitForTimeout(450);
 const profile=()=>page.locator('[data-pcp=candy-green]').allTextContents();
 assert.match((await profile())[0],/4 阶建议喂糖等级/);
 await page.evaluate(()=>{document.querySelector('.dc-hero img').src='/art/4.png';document.querySelector('.lvl').textContent='Lv.100'});
 await page.waitForFunction(()=>document.querySelector('[data-pcp=candy-green]')?.textContent.includes('已满级'),null,{timeout:3000});
 await page.evaluate(()=>{
   document.querySelector('#modal-root').innerHTML='<div class="gt-modal"><div class="gt-pv"></div><div class="dc-sum"><span>小火龙</span></div><div class="gt-sqs"><div class="gt-mys"></div></div></div>';
 });
 await page.waitForFunction(()=>{const a=document.querySelector('[data-pcp=taste]');return a&&a.firstChild.textContent&&!/读取|同步/.test(a.firstChild.textContent)},null,{timeout:4000});
 await page.evaluate(()=>{window.churn=false;document.querySelector('#modal-root').replaceChildren()});
 const start=async(k,ci,name)=>page.evaluate(({k,ci,name})=>{
   const sel=document.querySelector('[data-a=tgt]');
   sel.value=k;
   if(!sel.value)throw Error('missing '+k);
   sel.dispatchEvent(new Event('change',{bubbles:true}));
   state.adv.chapter=ci;state.adv.nodes=[{name,type:'wild'}];save(256+ci);
   document.querySelector('[data-a=go]').click();
   const x=[__pcpArMetrics().on,__pcpResetTicket108()?.resume,visits.length,clicks];
   document.querySelector('[data-a=stop]')?.click();return x;
 },{k,ci,name});
 assert.deepEqual(await start('go:1:charizardite-x',1,'Route 3'),[true,'charizardite-x',0,0]);
 await page.evaluate(()=>{
   const now=window.__pcpFarmNow;window.__pcpFarmNow=()=>({...now(),F:null});
   state.adv.chapter=31;state.adv.nodes=[{type:'wild',name:'Route 104'}];save(280);
   document.dispatchEvent(new Event('visibilitychange'));
 });
 const sync=async ci=>{
   await page.waitForFunction(ci=>__pcpFastSave()?.adv?.chapter===ci,ci,{timeout:10000});
   await page.evaluate(()=>__pcpRouteReady());
 };
 await sync(31);
 assert((await menu()).some(x=>x[0]==='m:swampertite'&&x[1].includes('雨天')));
 if(process.env.PREVIEW185)await page.locator('[data-pcp=foot]').screenshot({path:'../foot185.png',timeout:3500});
 assert.deepEqual(await start('m:swampertite',31,'Route 104'),[true,'swampertite',0,0]);
 assert.deepEqual(await start('go:1:charizardite-x',3,'Route 9'),[true,'charizardite-x',0,0]);
 await page.evaluate(()=>{
   state.adv.chapter=31;state.adv.nodes=[{type:'trainer',name:'Route 104'}];save(300);
   document.dispatchEvent(new Event('visibilitychange'));
 });
 await page.waitForFunction(()=>__pcpFastSave()?.adv?.nodes?.[0]?.type==='trainer',null,{timeout:10000});
 await page.evaluate(()=>__pcpRouteReady());
 assert((await menu()).some(x=>x[0]==='off:swampertite'&&x[1].includes('无目标草丛')));
 await page.clock.fastForward(3600000);
 await page.evaluate(()=>__pcpRouteReady());
 assert(!(await menu()).some(x=>x[0].endsWith(':swampertite')&&!x[0].startsWith('off:')));
 assert.deepEqual(errors,[]);
 console.log('PASS Profile, taste, live save churn, chapter 49→1, ranked alternate, rain, missing grass and hour boundary');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
