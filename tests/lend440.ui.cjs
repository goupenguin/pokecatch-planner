
// Optional local reproduction with untracked official assets and a fresh
// synthetic account. All requests are intercepted before opening the page.
'use strict';
const fs=require('node:fs'),path=require('node:path'),play=require(process.env.PCP_PLAYWRIGHT||'playwright'),assert=require('node:assert/strict');
const {selected:client,expose}=require('./client673.cjs');
const names={'game440.js':'-app.js','zh440.js':'-zh.js','fetch440-boot.js':'-boot.js','game440.css':'.css'};
const read=f=>fs.readFileSync(client?path.join(process.env.PCP_DIST633||'dist','public-'+client.id+names[f]):
  path.join(process.env.PCP_OFFICIAL440||'dist/official',f),'utf8');
(async()=>{
 const width=+process.argv[2]||390,errors=[];
 fs.mkdirSync('dist/ux440lend',{recursive:true});
 const browser=await play[process.env.ENGINE407||"chromium"].launch({headless:true});
 try{
 const page=await browser.newPage({viewport:{width,height:width<460?844:width<1000?1180:800},hasTouch:true});
 page.setDefaultTimeout(7000);
 const boot=read('fetch440-boot.js'),a=boot.indexOf('d='+String.fromCharCode(96)+'\n  <div id="app">')+3,html=boot.slice(a,boot.indexOf(String.fromCharCode(96),a));
 page.on('pageerror',e=>errors.push(e.message));
 await page.route('**/*',r=>{let p=new URL(r.request().url()).pathname;
 if(r.request().url()==='https://pokecatch-online.app/')return r.fulfill({contentType:'text/html',body:'<!doctype html><html lang="zh-Hans" class="px"><head><meta charset="utf-8"></head><body>'+html+'</body></html>'});
 if(/^blob:|^data:/.test(r.request().url()))return r.continue();if(/^\/(?:data\/)?[\w.-]+\.(js|css|json)$/.test(p)&&fs.existsSync('chrome'+p))return r.fulfill({path:'chrome'+p});
 if(/\.(png|gif|webp)$/.test(p))return r.fulfill({status:200,body:Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+ip1sAAAAASUVORK5CYII=','base64'),contentType:'image/png'});
 return r.abort();
 });
 await page.addInitScript(({day,build})=>{
 localStorage.setItem('pokecatch.dayfile',day);
 window.ONLINE=1;window.BUILD=build;window.LANG_PICK={pref:'zh-Hans',lang:'zh-Hans',LANGS:['zh-Hans','fr']};window.Theme={on(){},get(){return 'dark'},pref:'dark',resolved:()=> 'dark',apply(){}};
 const sub=[],store={};window.browser={runtime:{id:'simulation',getURL:x=>location.origin+'/'+x,getManifest:()=>({version:'4.0.40'}),sendMessage:async()=>({}),onMessage:{addListener(){}}},storage:{onChanged:{addListener(f){sub.push(f)}},local:{get:async k=>Object.fromEntries([].concat(k).map(key=>[key,store[key]])),set:async values=>{Object.assign(store,values);for(const f of sub)f(Object.fromEntries(Object.entries(values).map(([k,v])=>[k,{newValue:v}])),'local')},remove:async()=>{}}}};
 window.started=0;window.comparisons=0;
 window.Worker=class extends Worker{postMessage(d,...rest){if(d?.jobs?.[0]?.job?.lend440)comparisons++;return super.postMessage(d,...rest)}};
 document.addEventListener('click',e=>{if(e.target.closest('[data-ug-go],[data-batch8=send],[data-batch8=quick],[data-evt-go]')){started++;e.preventDefault();e.stopImmediatePropagation()}},true);
 },{build:client?.build||'9e78ef7b17',day:JSON.stringify({day:new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/Paris'}).format(Date.now())})});
 await page.goto('https://pokecatch-online.app/');
 await page.addStyleTag({content:read('game440.css')});
 await page.addScriptTag({content:read('zh440.js')});
 const app=read('game440.js');
 await page.addScriptTag({content:client?expose(app,'real440'):app.replace(/,(?:Gt|Nt)\(\)\}\(\)\}\)\(\);\s*$/,',window.real440=a}()})();')});
 const init=await page.evaluate(()=>{
 const a=window.real440,E=a.Game;E.load(); const S=E.S;
 const day=new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/Paris'}).format(E.time());
 Object.assign(S,{trainer:{id:498,since:651,name:'样本'},team:[],mons:[1,4,7,11,12,13].map((id,i)=>({id,uid:'u'+i,level:70,rank:1,shiny:false,xp:0})),eventTeams:{'under:0':['u0','u1','u2']},under:{day,extra:1,best:150,used:{},sent:1,next:['flooded','ancient'],slots:[]},fl:{day,under:{},used:{'f:demo:z':1},copies:{}}});
 S.adv={chapter:0,unlocked:101,badges:['Maître Sinnoh',a.CONFIG.UNDERGROUND.OPEN_BADGE],nodes:[{name:'Route 1',type:'wild'}],node:0,gifts:{}};
 a.App.refresh=()=>a.Screens[a.App.current]?.render?.();
 const list=[{name:'样本',uid:'demo',since:123,pts:80,status:'accepted',lend:[{u:'a',id:149,level:100,rank:5,shiny:true},{u:'x',id:3,level:98,rank:4},{u:'z',id:6,level:78,rank:3}]}];
 if(a.Cloud?.friends?.test)a.Cloud.friends.test(list);
 else a.Cloud={...a.Cloud,friends:{...a.Cloud.friends,list,loaded:true,isTest:true}};
 E.save();
 return [E.regionDone('sinnoh'),a.FriendLend.offers().length,a.Cloud.friends.list.length];
 });
 assert.deepEqual(init,[true,3,1]);
 for(const f of require('../chrome/manifest.json').content_scripts[0].js)await page.addScriptTag({path:'chrome/'+f});
 await page.waitForTimeout(400);
 await page.evaluate(()=>{
 const a=window.real440,E=a.Game;
 a.EventTeam.open('under:0',{key:'under:0',size:3,cap:100,noBoss:true,head:()=>'<span class="evt-leg ug-leg"></span><h2>队伍 1 · 地下通道</h2><span class="evt-meta"><span class="ug-theme">水淹</span></span>',allow:m=>!E.can(m,'region','sinnoh'),lock:m=>E.S.under.used[m.uid]?'已用':null,go:{label:'出发',why:()=>a.Underground?.canSend?.(E.S.eventTeams['under:0'])||null,run:()=>{throw Error('no start')}},borrow:a.FriendLend.lootBorrow()});
 });
 await page.locator('#evt-seg [data-tab="lend"]').click();
 assert.equal(await page.locator('#evt-lend .pc-cell').count(),3);
 assert.equal(await page.locator('#evt-lend .evt-lock').count(),1);
 const chip=page.locator('.pm-chip');
 const saved=['u0','u1','u2'],names=['妙蛙种子','小火龙','杰尼龟'];
 let slot;
 const check=async text=>{
   await page.waitForFunction(text=>document.querySelector('.pm-chip')?.innerText.includes(text),text);
   const hint=await chip.innerText();
   if(slot==null){
     const match=hint.match(/拖到第 (\d) 位/);assert(match,hint);slot=Number(match[1])-1;
     assert(slot>=0&&slot<3);
   }
   assert.match(hint,new RegExp('换下'+names[slot]+'[\\s\\S]*→'));
   const clear=await page.evaluate(()=>{
     const box=x=>document.querySelector(x).getBoundingClientRect();
     const c=box('.pm-chip'),d=box('#evt-pick .evt-pick'),g=box('#evt-go button'),w=box('[data-pcp="wake-status"]');
     return [c.top>=w.bottom,c.bottom<=d.top+1,g.bottom<=d.bottom+1,c.width<=innerWidth,started];
   });
   if(clear.includes(false)){
     await page.screenshot({path:'dist/ux440lend/problem'+width+'.png'});
     console.log(await page.evaluate(()=>['.pm-chip','#evt-pick .evt-pick','#evt-lend','#evt-go button','#evt-go'].map(sel=>{
       const e=document.querySelector(sel),b=e.getBoundingClientRect();
       return [sel,b.top,b.bottom,b.height,e.scrollHeight,getComputedStyle(e).minHeight];
     })));
   }
   assert.deepEqual(clear,[true,true,true,true,0]);
 };
 await check('可借 异色快龙');
 assert.match(await chip.innerText(),/\+15%.*口味未计/);
 assert.deepEqual(await page.evaluate(()=>real440.Game.S.eventTeams['under:0']),['u0','u1','u2']);
 await page.locator('#evt-seg [data-tab="pc"]').click();
 await page.waitForFunction(()=>!document.querySelector('.pm-chip')?.innerText.includes('可借'));
 await page.locator('#evt-seg [data-tab="lend"]').click();
 await check('可借 异色快龙');
 assert.equal(await page.evaluate(()=>comparisons),1);
 await page.screenshot({path:'dist/ux440lend/pick'+width+'.png'});
 const src=await page.locator('#evt-lend [data-uid="f:demo:a"]').boundingBox(),dest=await page.locator('#evt-team .slot').nth(slot).boundingBox();
 await page.mouse.move(src.x+src.width/2,src.y+src.height/2);
 await page.mouse.down();
 await page.mouse.move(dest.x+dest.width/2,dest.y+dest.height/2,{steps:12});
 await page.mouse.up();
 await check('已选借宠 异色快龙');
 saved[slot]='f:demo:a';assert.deepEqual(await page.evaluate(()=>real440.Game.S.eventTeams['under:0']),saved);
 await page.screenshot({path:'dist/ux440lend/selected'+width+'.png'});
 await page.evaluate(()=>{document.querySelector('#evt-go button').disabled=true});
 await page.waitForFunction(()=>document.querySelector('.pm-chip')?.innerText.includes('借位待游戏确认'));
 assert.equal(await page.evaluate(()=>started),0);
 assert.deepEqual(errors,[]);
 console.log('PASS native UG borrow, cached re-open, drag, selected receipt, invalidation, no send',width);
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
