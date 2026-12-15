const assert=require('node:assert/strict'),fs=require('node:fs'),{chromium}=require('playwright');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']});
 try{
 const page=await browser.newPage({viewport:{width:390,height:844}});
 const errors=[];
 page.on('pageerror',e=>errors.push(e.stack.slice(0,290)));
 await page.route('**/*',r=>{
  let p=new URL(r.request().url()).pathname;
  if(p==='/')return r.fulfill({contentType:'text/html',body:'<!doctype html><html><body><div id="screen-adventure" class="active"></div><div id="modal-root"></div></body></html>'});
  if(/^\/(?:data\/)?[\w.-]+\.(js|css|json)$/.test(p)&&fs.existsSync('chrome'+p))return r.fulfill({path:'chrome'+p});
  r.abort();
 });
 await page.goto('http://localhost/');
 await page.evaluate(()=>{
 const sub=[],store={};
 window.browser={runtime:{id:'simulation',getURL:x=>location.origin+'/'+x,getManifest:()=>({version:'1.2.2'}),sendMessage:async()=>({}),onMessage:{addListener(){}}},storage:{onChanged:{addListener(f){sub.push(f)}},local:{get:async k=>Object.fromEntries([].concat(k).map(key=>[key,store[key]])),set:async values=>{Object.assign(store,values);for(const f of sub)f(Object.fromEntries(Object.entries(values).map(([k,v])=>[k,{newValue:v}])),'local')},remove:async()=>{}}}};
 localStorage.setItem('gachamon-save-v1',JSON.stringify({trainer:{id:45,since:123},adv:{chapter:0,unlocked:101,nodes:[{name:'Route 1',type:'wild'}],node:0},mons:[1,4,7,12,15,25].map(id=>({uid:id,id,level:88,rank:4})),team:[1,4,7,12,15,25],stats:{battles:9},mega:{},wildN:100,elite:{}}));
 });
 for(const f of require('../chrome/manifest.json').content_scripts[0].js)await page.addScriptTag({path:'chrome/'+f});
 await page.waitForTimeout(1000);
 console.log('game errors',errors,'state',await page.evaluate(()=>[!!window.__pcpAutoResetState,!!window.__pcpFastSave?.(),document.querySelector('[data-pcp=afk]')?.title]));
 const res=await page.evaluate(async()=>{
 const b=document.querySelector('[data-pcp=afk]');let ar=true;
 window.__pcpAutoResetState=()=>({on:ar});
 window.__pcpPauseARForWildLock=()=>ar=false;
 b.click();await new Promise(r=>setTimeout(r,60));
 const row=[b.textContent,window.__pcpEconomy110(),window.__pcpAFK(),ar,sessionStorage.getItem('pcp.afk')];
 b.click();return [...row,window.__pcpEconomy110()];
 });
 assert.deepEqual(res,['省电挂机',true,false,true,'active',false]);assert.equal(errors.length,0);
 await page.goto('http://localhost/');
 const app=fs.readFileSync('chrome/app.js','utf8');
 await page.addStyleTag({path:'chrome/style.css'});await page.addScriptTag({path:'chrome/decisions.js'});
 await page.addScriptTag({content:`const compare108={now:1,end:3600001,raid:{stage:6,main:Array(7).fill(.9),routes:[{kind:'held',ready:0,legend:2},{kind:'released',ready:1200,legend:2.66,backup:Array(7).fill(.5),members:[1,2,3,4,5,6]}],training:[{rates:Array(7).fill(1),u:1,kind:'rank',rank:5,cost:'5 颗宝石'}]}},g={ids:[1,2,3,4,5,6],active:true,id:77191,stage:'异色捕获'},TAB='ug',BJ=t=>t===1?'06:00':'07:00',esc=String,nm=i=>i===77191?'超级蒂安希':'巨金怪',monBy=u=>({i:376});
 ${app.slice(app.indexOf('function raidComparison110('),app.indexOf('function comparison108('))}
 function render(){document.body.innerHTML='<main><div class="strat108">'+raidComparison110(compare108,g,compare108.end)+'</div></main>'}render();`});
 for(const width of [320,390,850]){
 await page.setViewportSize({width,height:800});
 for(const cycle of [30,60,120]){
 await page.click('[data-cycle110="'+cycle+'"]',{timeout:2000});
 const data=await page.evaluate(()=>[document.body.scrollWidth,document.querySelector('.grid110').children[5].textContent,document.querySelector('.raid110').scrollWidth,document.querySelector('.raid110').clientWidth]);
 assert.equal(+data[1],3600/cycle);assert(data[0]<=width&&data[2]<=data[3],data.join(','));
 }
 }
 console.log('PASS simulated mode toggle + 9 layout/interaction cases',errors);assert.equal(errors.length,0)
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
