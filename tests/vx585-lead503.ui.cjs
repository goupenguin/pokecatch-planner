'use strict';
// Browser UI test for VX585: non-rank-5 (e.g. Rank-3 White Kyurem) & non-shiny lead selection via native "补车头".
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const play=require(process.env.PCP_PLAYWRIGHT||'playwright');
const read=f=>fs.readFileSync(path.join(process.env.PCP_OFFICIAL440||'dist/official',f),'utf8');
const arg2=process.argv[2],arg3=process.argv[3];
const engine=(arg2==='chromium'||arg2==='firefox')?arg2:(process.env.ENGINE407||'chromium');
const width=+(arg2==='chromium'||arg2==='firefox'?arg3:arg2)||390,height=width===390?844:width===820?1180:800;
const boot=read('fetch440-boot.js'),start=boot.indexOf('d='+String.fromCharCode(96)+'\n  <div id="app">')+3;
assert(start>2);
const html=boot.slice(start,boot.indexOf(String.fromCharCode(96),start));
const game=read('game453.js').replace(/,(?:Gt|Nt)\(\)\}\(\)\}\)\(\);\s*$/,',window.real440=a}()})();');
assert(game.includes('window.real440=a'));
(async()=>{
 const browser=await play[engine].launch({headless:true});
 const page=await browser.newPage({viewport:{width,height},hasTouch:true,serviceWorkers:'block'});
 const errors=[];
 page.on('pageerror',e=>{console.warn('pageerror',e.stack?.slice(0,390));errors.push(e.message)});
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
   window.browser={runtime:{id:'simulation',getURL:x=>location.origin+'/'+x,getManifest:()=>({version:'5.6.1'}),sendMessage:async()=>({}),onMessage:{addListener(){}}},storage:{onChanged:{addListener(f){sub.push(f)}},local:{get:async k=>Object.fromEntries([].concat(k).map(key=>[key,store[key]])),set:async values=>{Object.assign(store,values);for(const f of sub)f(Object.fromEntries(Object.entries(values).map(([k,v])=>[k,{newValue:v}])),'local')},remove:async()=>{}}}};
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
   Object.assign(s,{trainer:{id:208,since:456,name:'云烨测试'},adv:{chapter:83,unlocked:101,badges:['Maître Hoenn','Maître Kalos'],nodes:[{name:'Route 1',type:'wild'}],node:0},
     items:{'exp-candy-s':50},travelTo:['johto','hoenn','sinnoh','unova','kalos']});
   // No rank-5 mons on the 23-species list:
   // uid 1..5: five passengers
   // uid 6: Lv.100 Rank-3 shiny White Kyurem (64602) -> MUST BE PICKED
   // uid 7: Lv.100 Rank-2 shiny Mega Blaziken (72571)
   // uid 8: Lv.80  Rank-4 shiny Reshiram (643)
   // uid 9: Lv.100 Rank-5 shiny Mewtwo (150, NOT on 23-species list)
   s.mons=[
     ...[1,4,7,10,13].map((id,i)=>({...E.makeMon(id,50,{shiny:false}),level:50,shiny:false,rank:0,uid:String(i+1)})),
     {...E.makeMon(64602,100,{shiny:true}),level:100,shiny:true,rank:3,uid:'6'},
     {...E.makeMon(72571,100,{shiny:true}),level:100,shiny:true,rank:2,uid:'7'},
     {...E.makeMon(643,80,{shiny:true}),level:80,shiny:true,rank:4,uid:'8'},
     {...E.makeMon(150,100,{shiny:true}),level:100,shiny:true,rank:5,uid:'9'},
   ];
   s.team=['1','2','3','4','5'];
   s.under={...(s.under||{}),slots:[]};
   E.save(); E.load();
   document.querySelectorAll('.screen.active').forEach(el=>el.classList.remove('active'));
   document.getElementById('screen-team').classList.add('active');
   a.App.refresh=()=>a.Screens.team.render();a.Screens.team.init();a.Screens.team.enter();a.Screens.team.render();
  });
  for(const f of require('../chrome/manifest.json').content_scripts[0].js){
   await page.addScriptTag({path:'chrome/'+f});
  }
  await page.waitForFunction(()=>window.__pcpFastSave?.(['stats'])?.stats);
  const btn=page.locator('[data-pcp=lead503]');
  await btn.waitFor();
  const inspect=()=>page.evaluate(()=>{
    const s=real440.Game.S,ms=PCP.slim(s),pick=PCGIANT.carry503(ms);
    return {
      team:s.team.map(Number),
      stars:s.mons.filter(m=>m.fav).map(m=>Number(m.uid)),
      note:document.querySelector('[data-pcp="lead503-note"]')?.textContent||'',
      pickCarry:pick?.carry,pickFull:pick?.full,pickIndex:pick?.index,
      overflow:document.documentElement.scrollWidth>innerWidth,
      modal:!!document.querySelector('#modal-root.open')
    };
  });
  const before=await inspect();
  assert.equal(before.pickCarry,64602);
  assert.equal(before.pickIndex,1);
  assert.equal(before.pickFull,false);
  assert(!before.overflow);
  await btn.tap();
  await page.waitForFunction(()=>document.querySelector('[data-pcp=lead503-note]')?.textContent&&!document.querySelector('[data-pcp=lead503]')?.disabled,null,{timeout:18000});
  const after=await inspect();
  console.log(engine,width,after.note);
  assert.deepEqual(after.team,[6,1,2,3,4,5]);
  assert.deepEqual(after.stars,[6]);
  assert.match(after.note,/100级3阶/);
  assert(!after.modal);
  assert.deepEqual(errors,[]);
  console.log('PASS vx585-lead503',engine,width);
 }finally{await browser.close()}
})().catch(e=>{console.error(e.stack?.slice(0,900));process.exitCode=1});
