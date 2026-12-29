'use strict';
// The fixture is generated here. No private save or live service is needed.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const play=require(process.env.PCP_PLAYWRIGHT||'playwright');
const read=f=>fs.readFileSync(path.join(process.env.PCP_OFFICIAL440||'dist/official',f),'utf8');
const width=+process.argv[2]||390,height=width===390?844:width===820?1180:800;
const {selected:client,expose}=require('./client673.cjs');
const fixture=name=>fs.readFileSync(path.join(process.env.PCP_DIST633||'dist','public-'+client.id+name),'utf8');
const q='[data-pcp="candy-green"]',boot=(client?fixture('-boot.js'):read('fetch440-boot.js')).replaceAll('\r\n','\n'),start=boot.indexOf('d='+String.fromCharCode(96)+'\n  <div id="app"')+3;
assert(start>2);
const html=boot.slice(start,boot.indexOf(String.fromCharCode(96),start));
const game=client?expose(fixture('-app.js'),'real440'):(fs.readFileSync(process.env.PCP_PUBLIC_APP||'dist/public509-app.js','utf8')).replace(/,(?:Gt|Nt|qt)\(\)\}\(\)\}\)\(\);\s*$/,',window.real440=a}()})();');
const native615=game.replace(/,(?:Ia\(\)\.catch\(Lt\)|Ua\(\)\.catch\(Aa\)|ft\(\)\.catch\(Ga\))\}\(\)\}\)\(\);\s*$/,',window.real440=t}()})();');
assert(/window\.real440=(?:a|t|Os|As|Rs)\}/.test(native615));
const engine=process.env.ENGINE407||'chromium';
const content=fs.readFileSync('chrome/game.js','utf8').replace('function doses503(input,line,rules,useRare){','$&window.plans=(window.plans||0)+1;');
async function run(kind,extra={}){
 const fixtureURL=engine==='firefox'?(await require('./static454.cjs')())+'/':'https://pokecatch-online.app/';
 const browser=await play[engine].launch({headless:true});
 const page=await browser.newPage({viewport:{width,height},hasTouch:true,serviceWorkers:'block'});
 const errors=[];
 page.on('pageerror',e=>{console.warn('pageerror',e.stack?.slice(0,390));errors.push(e.message)});
 page.on('console',m=>{if(m.type()==='warning')console.log('warn',m.text().slice(0,200))});
 page.setDefaultTimeout(4300);
 try{
  await page.route('**/*',r=>{
   const p=new URL(r.request().url()).pathname;
   if(r.request().url()===fixtureURL)return r.fulfill({contentType:'text/html',body:'<!doctype html><html lang="zh-Hans" class="px"><head><meta charset="utf-8"></head><body>'+html+'</body></html>'});
   if(/^\/(?:data\/)?[\w.-]+\.(js|css|json)$/.test(p)&&fs.existsSync('chrome'+p))return r.fulfill({path:'chrome'+p});
   if(/\.(?:png|gif|webp)$/.test(p))return r.fulfill({contentType:'image/png',body:Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+ip1sAAAAASUVORK5CYII=','base64')});
   return r.abort();
  });
  await page.goto(fixtureURL,{waitUntil:'domcontentloaded'});
  await page.evaluate(build=>{
   const sub=[],store={};
   window.browser={runtime:{id:'simulation',getURL:x=>location.origin+'/'+x,getManifest:()=>({version:'4.0.39'}),sendMessage:async()=>({}),onMessage:{addListener(){}}},storage:{onChanged:{addListener(f){sub.push(f)}},local:{get:async k=>Object.fromEntries([].concat(k).map(key=>[key,store[key]])),set:async values=>{Object.assign(store,values);for(const f of sub)f(Object.fromEntries(Object.entries(values).map(([k,v])=>[k,{newValue:v}])),'local')},remove:async()=>{}}}};
   const day=new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/Paris'}).format(Date.now());
   localStorage.setItem('pokecatch.dayfile',JSON.stringify({v:1,day,candy:{day,type:'rock'},bloc:{day,boss:71,taste:'atk'}}));
   window.ONLINE=1;window.BUILD=build;window.LANG_PICK={pref:'zh-Hans',lang:'zh-Hans',LANGS:['zh-Hans','fr']};
   window.Theme={on(){},get(){return 'dark'},pref:'dark',apply(){}};
   localStorage.setItem('pcpHudMini','1');sessionStorage.setItem('pcp.afk','active');
  },client?.build||'9e78ef7b17');
  await page.addStyleTag({content:client?fixture('.css'):read('game440.css')});
  await page.addScriptTag({content:client&&client.id!=='06351'?fixture('-zh.js'):read('zh440.js')});
  await page.addScriptTag({content:native615});
  await page.evaluate(kind=>{
   const a=real440,E=a.Game,s=E.load();
   Object.assign(s,{trainer:{id:103,since:123,name:'示例'},adv:{layout:6,chapter:0,unlocked:101,gifts:{},badges:['Maître Hoenn','Maître Kalos'],nodes:[{name:'Route 1',type:'wild'}],node:0},
     team:[1,2,3],mons:[6,384,150].map((id,i)=>({...E.makeMon(id,i===1?99:100,{shiny:false}),rank:3,uid:i+1})),
     items:{'exp-candy-s':650},travelTo:['johto','hoenn','sinnoh','unova','kalos']});
   E.getMon(2).xp=E.xpForNext(99,E.getMon(2))-50000;
   s.under??={};s.under.gems={[a.Underground.rankOf(E.getMon(2)).key]:4};
   const m=E.getMon(2);m.level=53;m.shiny=true;m.rank=4;m.xp=969460;m.hp=0;s.adv.chapter=81;s.travel={to:['johto','hoenn','sinnoh','unova','kalos']};s.candyBig=true;s.candyRare=true;
   s.items={'exp-candy-s':241,'exp-candy-m':101,'exp-candy-xl':122,'exp-candy-big':143,'rare-candy':232};
   if(kind!=='long'){
    s.adv.chapter=0;m.rank=3;m.level=78;m.xp=E.xpForNext(78,m)-(kind==='hold'?50000:1500);
    s.candyBig=false;s.candyRare=kind==='unset'?undefined:kind!=='noRare';s.items={'exp-candy-s':650,'rare-candy':kind==='reserve'?15:25};
   }
   s.under.gems={[a.Underground.rankOf(m).key]:kind==='long'?5:4};E.save(); E.load();
   // Initialize the native badge migration before the first timed click.
   if(a.Adventure.state.unlocked!==101)throw Error('Unexpected synthetic unlock after load');
   E.save();
   if(kind!=='long'){const cur=E.getMon(2);cur.xp=E.xpForNext(78,cur)-(kind==='hold'?50000:1500);E.save()}
   document.querySelectorAll('.screen.active').forEach(el=>el.classList.remove('active'));
   document.getElementById('screen-team').classList.add('active');
   a.App.refresh=()=>a.Screens.team.render();a.Screens.team.init();a.Screens.team.enter();a.Screens.team.render();
   const orig=E.useItem;
   window.at440=[];E.useItem=(...args)=>{const result=orig(...args);if(result)at440.push([performance.now(),...args]);return result};
   window.initial440=E.getMon(2).xp;
  },kind);
  if(extra.prepare)await page.evaluate(extra.prepare,extra.prepareArg??kind);
  for(const f of require('../chrome/manifest.json').content_scripts[0].js){
   if(f==='game.js'){
     await page.addScriptTag({content:extra.content||content});
   }else await page.addScriptTag({path:'chrome/'+f});
  }
  await page.waitForFunction(()=>window.__pcpFastSave?.(['stats'])?.stats);
  await page.evaluate(()=>{
   window.work440={calls:0,count:0};
   const plan=PCC.candyPlan;
   PCC.candyPlan=(snap,...args)=>{work440.calls++;work440.count+=snap.mons.length;return plan(snap,...args)};
  });
  const open=async()=>{await page.locator('#team-slots>.slot').nth(1).tap();await page.waitForSelector(q);await page.waitForTimeout(370)};
  if(kind==='reserve')await page.evaluate(()=>browser.storage.local.set({['pcpReserve429-'+PCP.ugOwner(PCP.slim(real440.Game.S,{}))]:10}));
  await open();
  await page.waitForSelector(q);
  await page.waitForTimeout(500);
  const button=page.locator('.dc-candy:has(> img[src*="exp-candy-s"])');
  await button.scrollIntoViewIfNeeded();
  await (extra.probe||probe)(page,button,kind);
  assert.deepEqual(errors,[]);
 }finally{await browser.close()}
}
async function probe(page,button,kind){
 const a=page.locator('[data-pcp=feed503]'),row=page.locator('[data-pcp=feed514]');
 const state=()=>page.evaluate(()=>({n:at440.length,lv:real440.Game.getMon(2).level,rare:real440.Game.S.items['rare-candy'],plans:window.plans||0,calls:work440.calls,msg:document.querySelector('[data-pcp=feed514]')?.innerText}));
 const rect=await a.boundingBox(),grid=await page.locator('.dc-candies').boundingBox();
 assert.ok(rect.height>=44&&rect.y+rect.height<=grid.y&&rect.x+rect.width<=page.viewportSize().width);
 assert.equal(await page.locator('.dc-candies').evaluate(g=>getComputedStyle(g).gridTemplateColumns.split(' ').length),6);
 assert.match(await row.innerText(),kind==='long'?/黄线 73/:/黄线 79/);
 if(kind==='optout')await row.locator('input').uncheck();
 if(kind==='hold'){
  const cdp=await page.context().newCDPSession(page),b=await button.boundingBox();
  await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:b.x+b.width/2,y:b.y+b.height/2}]});
  await page.waitForFunction(()=>at440.length>=5);
  await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
  const n=(await state()).n;await page.waitForTimeout(550);
  const r=await state();assert.equal(r.n,n);assert.equal(r.plans+r.calls,0);console.log(kind,n);return;
 }
 await page.evaluate(kind=>{
  window.clicks=0;
  document.querySelector('.dc-candies').addEventListener('click',()=>clicks++,true);
  if(kind==='missing')document.querySelector('.dc-candy:has(>img[src*="exp-candy-s"])').onclick=()=>{};
  if(['delay','owner','config'].includes(kind)){
   const orig=Storage.prototype.setItem;
   Storage.prototype.setItem=function(k,v){
    if(k==='gachamon-save-v1'&&at440.length===0){window.delayed=true;setTimeout(()=>orig.call(this,k,v),350);return}
    return orig.call(this,k,v);
   };
  }
 },kind);
 await a.tap();

 if(['cancel','owner','config'].includes(kind)){
  await page.waitForFunction(()=>at440.length>=1);
  if(kind==='cancel')await a.tap();
  else await page.evaluate(async k=>{
   const s=real440.Game.S;
   if(k==='owner'){s.trainer.id++;real440.Game.save()}
   else await browser.storage.local.set({['pcpReserve429-'+PCP.ugOwner(PCP.slim(s,{}))]:14});
  },kind);
  const n=(await state()).n;if(kind!=='cancel')assert.equal(n,1);await page.waitForTimeout(850);assert.equal((await state()).n,n);assert.ok(n<13);
 }else{
  await page.waitForFunction(()=>window.plans&&document.querySelector('[data-pcp=feed503]').textContent!=='取消喂糖',null,{timeout:kind==="long"?22000:5500});
  const r=await state();assert.equal(r.plans,1);assert.equal(r.calls,0);
  assert.equal(r.n,{long:104,full:23,delay:23,reserve:7,noRare:2,optout:2,missing:0,unset:23}[kind],JSON.stringify(r));
  if(kind==='delay')assert.ok(await page.evaluate(()=>window.delayed));
  if(kind==='missing'){assert.equal(await page.evaluate(()=>clicks),1);assert.match(r.msg,/未确认/)}
  else if(kind==='reserve')assert.equal(r.rare,10);
  else if(['noRare','optout'].includes(kind))assert.equal(r.rare,25);
  else assert.equal(r.lv,100);
  if(kind==='full'||kind==='long'){
   await page.waitForFunction(()=>document.querySelector('[data-pcp=feed503]:enabled')?.textContent==='升阶');
   await a.tap();await page.waitForSelector('.rk-modal');
   assert.equal(await page.evaluate(()=>real440.Game.getMon(2).rank),kind==='long'?4:3);
  }
 }
 console.log(kind,await state());
}
module.exports=run;
if(require.main===module)(async()=>{
 const kinds=process.argv.slice(3);
 if(!kinds.length)kinds.push('long','full','delay','reserve','missing','owner','config','noRare','unset','cancel','hold','optout');
 if(engine!=='chromium'&&kinds.includes('hold'))kinds.splice(kinds.indexOf('hold'),1);
 while(kinds.length)await Promise.all(kinds.splice(0,engine==='chromium'?3:2).map(run));
})().catch(e=>{console.error(e);process.exitCode=1});
