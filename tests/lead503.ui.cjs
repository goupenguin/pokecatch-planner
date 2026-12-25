'use strict';
// The fixture is generated here. No private save or live service is needed.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const play=require(process.env.PCP_PLAYWRIGHT||'playwright');
const read=f=>fs.readFileSync(path.join(process.env.PCP_OFFICIAL440||'dist/official',f),'utf8');
const width=+process.argv[2]||390,height=width===390?844:width===820?1180:800;
const q='[data-pcp="candy-green"]',boot=read('fetch440-boot.js'),start=boot.indexOf('d='+String.fromCharCode(96)+'\n  <div id="app">')+3;
assert(start>2);
const html=boot.slice(start,boot.indexOf(String.fromCharCode(96),start));
const game=read('game453.js').replace(/,(?:Gt|Nt)\(\)\}\(\)\}\)\(\);\s*$/,',window.real440=a}()})();');
assert(game.includes('window.real440=a'));
(async()=>{
 const browser=await play[process.env.ENGINE407||"chromium"].launch({headless:true});
 const page=await browser.newPage({viewport:{width,height},hasTouch:true,serviceWorkers:'block'});
 const errors=[];
 page.on('pageerror',e=>{console.warn('pageerror',e.stack?.slice(0,390));errors.push(e.message)});
 page.on('console',m=>{if(m.type()==='warning')console.log('warn',m.text().slice(0,200))});
 page.setDefaultTimeout(4300);
 try{
  await page.route('**/*',r=>{
   const p=new URL(r.request().url()).pathname;
   if(r.request().url()==='https://pokecatch-online.app/')return r.fulfill({contentType:'text/html',body:'<!doctype html><html lang="zh-Hans" class="px"><head><meta charset="utf-8"></head><body>'+html+'</body></html>'});
   if(/^\/(?:data\/)?[\w.-]+\.(js|css|json)$/.test(p)&&fs.existsSync('chrome'+p))return r.fulfill({path:'chrome'+p});
   if(/\.(?:png|gif|webp)$/.test(p))return r.fulfill({contentType:'image/png',body:Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+ip1sAAAAASUVORK5CYII=','base64')});
   return r.abort();
  });
  await page.goto('https://pokecatch-online.app/',{waitUntil:'domcontentloaded'});
  await page.evaluate(()=>{
   const sub=[],store={};
   window.browser={runtime:{id:'simulation',getURL:x=>location.origin+'/'+x,getManifest:()=>({version:'4.0.39'}),sendMessage:async()=>({}),onMessage:{addListener(){}}},storage:{onChanged:{addListener(f){sub.push(f)}},local:{get:async k=>Object.fromEntries([].concat(k).map(key=>[key,store[key]])),set:async values=>{Object.assign(store,values);for(const f of sub)f(Object.fromEntries(Object.entries(values).map(([k,v])=>[k,{newValue:v}])),'local')},remove:async()=>{}}}};
   const day=new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/Paris'}).format(Date.now());
   localStorage.setItem('pokecatch.dayfile',JSON.stringify({v:1,day,candy:{day,type:'rock'},bloc:{day,boss:71,taste:'atk'}}));
   window.ONLINE=1;window.BUILD='9e78ef7b17';window.LANG_PICK={pref:'zh-Hans',lang:'zh-Hans',LANGS:['zh-Hans','fr']};
   window.Theme={on(){},get(){return 'dark'},pref:'dark',apply(){}};
   localStorage.setItem('pcpHudMini','1');sessionStorage.setItem('pcp.afk','active');
  });
  await page.addStyleTag({content:read('game440.css')});
  await page.addScriptTag({content:read('zh440.js')});
  await page.addScriptTag({content:game});
  await page.evaluate(()=>{
   const a=real440,E=a.Game,s=E.load();
   Object.assign(s,{trainer:{id:103,since:123,name:'示例'},adv:{chapter:0,unlocked:101,badges:['Maître Hoenn','Maître Kalos'],nodes:[{name:'Route 1',type:'wild'}],node:0},
     team:[1,2,3],mons:[6,94,150].map((id,i)=>({...E.makeMon(id,i===1?99:100,{shiny:false}),rank:3,uid:i+1})),
     items:{'exp-candy-s':650},travelTo:['johto','hoenn','sinnoh','unova','kalos']});
   s.mons=[1,4,7,10,13,64602,72571,643].map((id,i)=>({...E.makeMon(id,100,{shiny:i>=5}),level:100,shiny:i>=5,rank:5,uid:String(i+1)}));
   s.team=[1,2,3,4,5].map(String);
   s.under={...(s.under||{}),slots:[{mons:s.mons.splice(5,1),bay:0,theme:'flooded',start:Date.now(),end:Date.now()+300000,res:{at:[1],floors:1}}]};
   s.adv.chapter=83;
   E.save(); E.load();
   document.querySelectorAll('.screen.active').forEach(el=>el.classList.remove('active'));
   document.getElementById('screen-team').classList.add('active');
   a.App.refresh=()=>a.Screens.team.render();a.Screens.team.init();a.Screens.team.enter();a.Screens.team.render();
   const orig=E.useItem;
   window.at440=[];E.useItem=(...args)=>{const result=orig(...args);if(result)at440.push([performance.now(),...args]);return result};
   window.initial440=E.getMon("2").xp;
  });
  for(const f of require('../chrome/manifest.json').content_scripts[0].js){
   await page.addScriptTag({path:'chrome/'+f});
  }
  await page.waitForFunction(()=>window.__pcpFastSave?.(['stats'])?.stats);
  const btn=page.locator('[data-pcp=lead503]');
  await btn.waitFor();
  const inspect=()=>page.evaluate(()=>{
    const s=real440.Game.S,ms=PCP.slim(s),h=document.querySelector('#team-sum');
    const box=n=>{const r=n.getBoundingClientRect();return [r.x,r.y,r.width,r.height].map(Math.round)};
    return {team:s.team.map(Number),stars:s.mons.filter(m=>m.fav).map(m=>Number(m.uid)),note:document.querySelector('[data-pcp="lead503-note"]')?.textContent,
       rank:PCGIANT.carry503(ms)?.index,where:ms.mons.find(m=>m.u==="6")?.w,btn:box(h.querySelector('button')),avg:box(h.querySelector('.team-avg')),
       overflow:document.documentElement.scrollWidth>innerWidth,modal:!!document.querySelector('#modal-root.open'),uid:document.querySelector('.mon-card')?.dataset.uid,star:document.querySelector('.mon-card .dc-fav')?.outerHTML?.slice(0,110)};
  });
  const before=await inspect();
  assert.equal(before.rank,2);
  assert(Math.abs(before.btn[1]+before.btn[3]/2-before.avg[1]-before.avg[3]/2)<5);
  assert(!before.overflow);
  await btn.tap();await page.waitForFunction(()=>document.querySelector('[data-pcp=lead503-note]')?.textContent&&!document.querySelector('[data-pcp=lead503]')?.disabled,null,{timeout:18000});
  const result=await inspect();console.log(result.note);assert.deepEqual(result.team,[7,1,2,3,4,5]);assert.deepEqual(result.stars,[7]);
  assert(!result.modal);await btn.tap();await page.waitForTimeout(300);
  assert.deepEqual((await inspect()).stars,[7]);assert.deepEqual(errors,[]);
  console.log('PASS lead503',width);
 }finally{await browser.close()}
})().catch(e=>{console.error(e.stack?.slice(0,900));process.exitCode=1});
