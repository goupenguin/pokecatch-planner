
// node tests/friends472.ui.cjs [width] | await setup(browser, mode, width) from repo root.
// Native EventTeam with a synthetic raid boss, league foes and underground header on a fresh
// synthetic account. All requests are intercepted before opening the page.
'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const read=f=>fs.readFileSync(path.join(process.env.PCP_OFFICIAL440||'dist/official453',f),'utf8');
const {selected,expose}=require('./client673.cjs');
async function setup(browser,mode='legend',width=390,abort='',fixture={}){
 const current=fixture.current&&selected;
 const root=fixture.root||'chrome';
 const local=name=>fs.readFileSync(path.join(process.env.PCP_DIST633||'dist','public-'+current.id+name),'utf8');
 const errors=[];
 const page=await browser.newPage({viewport:{width,height:width<460?844:width<1000?1180:800},hasTouch:true,serviceWorkers:"block",...(browser.browserType().name()==='firefox'?{proxy:{server:'http://127.0.0.1:9'}}:{offline:true})});
 page.setDefaultTimeout(7000);
 const boot=(current?local('-boot.js'):read('fetch440-boot.js')).replaceAll('\r\n','\n'),a=boot.indexOf('d='+String.fromCharCode(96)+'\n  <div id="app"')+3,html=boot.slice(a,boot.indexOf(String.fromCharCode(96),a));
 assert(a>2&&html.includes('id="screen-raid"'),'unexpected native raid shell');
 page.on('pageerror',e=>errors.push(e.message));
 await page.route('**/*',r=>{let p=new URL(r.request().url()).pathname;
 if(r.request().url()==='https://pokecatch-online.app/')return r.fulfill({contentType:'text/html',body:'<!doctype html><html lang="zh-Hans" class="px"><head><meta charset="utf-8"></head><body>'+html+'</body></html>'});
 if(/^blob:|^data:/.test(r.request().url()))return r.continue();if(/^\/(?:data\/)?[\w.-]+\.(js|css|json)$/.test(p)&&fs.existsSync(root+p))return r.fulfill({path:root+p});
 if(/\.(png|gif|webp)$/.test(p))return r.fulfill({status:200,body:Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+ip1sAAAAASUVORK5CYII=','base64'),contentType:'image/png'});
 return r.abort();
 });
 await page.addInitScript(({day,version,abort,saveDelay,build})=>{
 localStorage.setItem('pokecatch.dayfile',day);
 // All requests are intercepted offline. Simulate the native online flag.
 Object.defineProperty(navigator,'onLine',{get:()=>true});
 window.ONLINE=1;window.BUILD=build;window.LANG_PICK={pref:'zh-Hans',lang:'zh-Hans',LANGS:['zh-Hans','fr']};window.Theme={on(){},get(){return 'dark'},pref:'dark',apply(){}};
 const sub=[],store={};window.browser={runtime:{id:'simulation',getURL:x=>location.origin+'/'+x,getManifest:()=>({version}),sendMessage:async()=>({}),onMessage:{addListener(){}}},storage:{onChanged:{addListener(f){sub.push(f)}},local:{get:async k=>Object.fromEntries([].concat(k).map(key=>[key,store[key]])),set:async values=>{Object.assign(store,values);for(const f of sub)f(Object.fromEntries(Object.entries(values).map(([k,v])=>[k,{newValue:v}])),'local')},remove:async()=>{}}}};
 window.started=0;window.comparisons=0;window.debug=[];window.sentPersonal=false;window.guests=0;window.gestures=0;
 document.addEventListener('pointerdown',e=>{if(!e.isTrusted&&e.target.closest('#evt-pick'))gestures++},true);
 window.Worker=class extends Worker{postMessage(d,...rest){
      if(saveDelay&&gestures&&d?.type==='save')return setTimeout(()=>super.postMessage(d,...rest),saveDelay);
      if(d?.t==='friends472'||d?.jobs?.[0]?.job?.lend440){
      comparisons++;
      const payload=d.offers||d.jobs[0].job.lend440.offers;
      const hits=x=>/f:(demo|two):|样本|测试二/.test(JSON.stringify(x));
      if(hits(d))sentPersonal=Object.keys(d.snap).filter(k=>hits(d.snap[k]));
      guests=payload.length;
      debug.push([d.kind||'ug',d.offers?.length||d?.jobs?.[0]?.job?.lend440?.offers?.length]);
      this.addEventListener('message',({data})=>{
        if(data.t==='prog')return;
        const r=data.result;
        debug.push([data.error||'ok',r?.team||data?.res?.borrow440?.team||data?.res?.none,r?.win]);
        if(r?.currentTrial)window.lastDuel472={before:r.currentTrial,after:r.trial,retained:!!r.retained,own:r.ownedWin560};
      });
      if(abort)return setTimeout(()=>super.postMessage(d,...rest),800);
    }return super.postMessage(d,...rest)}};
 document.addEventListener('click',e=>{if(e.target.closest('[data-ug-go],[data-batch8=send],[data-batch8=quick],[data-evt-go]')){started++;e.preventDefault();e.stopImmediatePropagation()}},true);
 },{build:current?.build||'9e78ef7b17',abort,saveDelay:fixture.saveDelay,version:require("../chrome/manifest.json").version,day:JSON.stringify({day:new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/Paris'}).format(Date.now())})});
 await page.goto('https://pokecatch-online.app/');
 await page.addStyleTag({content:current?local('.css'):read('game440.css')});
 await page.addScriptTag({content:current?local('-zh.js'):read('zh440.js')});
 let client=current?expose(local('-app.js'),'real440'):fixture.current?fs.readFileSync(process.env.PCP_PUBLIC_APP||'dist/public509-app.js','utf8')
   .replace(',qt()}()})();',',window.real440=a}()})();')
   .replace('a.Screens.raid={teamLine:Y,','a.Screens.raid={bind530:J,teamLine:Y,'):
   read('game440.js').replace(',Nt()}()})();',',window.real440=a}()})();');
 if(current){
   const binds=[...client.matchAll(/function ([\w$]+)\(([\w$]+)\)\{for\(const [\w$]+ of \2\.querySelectorAll\("\[data-raid-slot\]"\)\)/g)];
   assert.equal(binds.length,1,'expected one native raid event binder');
   client=client.replace('.Screens.raid={teamLine:', '.Screens.raid={bind530:'+binds[0][1]+',teamLine:');
   assert(client.includes('.Screens.raid={bind530:'));
 }
 assert(client.includes('window.real440='),'unknown client. Choose a supported PCP_CLIENT');
 await page.addScriptTag({content:client});
 const init=await page.evaluate(({mode,solo})=>{
 const a=window.real440,E=a.Game;E.load(); const S=E.S;
 const day=new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/Paris'}).format(E.time());
 Object.assign(S,{trainer:{id:498,since:651,name:'样本'},team:[],mons:(mode==="legend"?[9,130,134,365,389,272]:(mode==="league"||mode==="mega")?[1,4,7,11,12]:mode==="short"?[1,4]:[1,4,7,11,12,13]).map((id,i)=>({id,uid:'u'+i,level:mode==="legend"?100:70,rank:1,shiny:false,xp:0})),eventTeams:{'under:0':mode==='short'?['u0','u1']:['u0','u1','u2']},under:{day,extra:1,best:150,used:{},sent:1,next:['flooded','ancient'],slots:[]},fl:{day,under:{},used:{'f:demo:z':1},copies:{}}});
 S.adv={chapter:0,unlocked:101,badges:['Maître Sinnoh',a.CONFIG.UNDERGROUND.OPEN_BADGE],nodes:[{name:'Route 1',type:'wild'}],node:0,gifts:{}};
 a.App.refresh=()=>a.Screens[a.App.current]?.render?.();
 const list=[{name:'样本',uid:'demo',since:123,pts:80,status:'accepted',lend:[{u:'a',id:mode==='legend'?248:149,level:100,rank:5,shiny:true},{u:'x',id:3,level:98,rank:4},{u:'z',id:6,level:78,rank:3}]}];
 if(mode==='raid')list.push({name:'测试二',uid:'two',since:678,pts:0,status:'accepted',lend:[{u:'d',id:9,level:100,rank:5},{u:'e',id:134,level:100,rank:5}]});
 if(solo){list.length=0;S.eventTeams['under:0']=[]}
 a.Cloud={...a.Cloud,friends:{...a.Cloud.friends,list,loaded:true,isTest:true}};
 E.save();
 return [E.regionDone('sinnoh'),a.FriendLend.offers().length,a.Cloud.friends.list.length];
 },{mode,solo:fixture.solo});
 assert.deepEqual(init,fixture.solo?[true,0,0]:mode==="raid"?[true,5,2]:[true,3,1]);
 if(fixture.bundle){
   await page.addScriptTag({path:path.resolve(fixture.bundle)});
   await page.waitForFunction(()=>window.__PCP_USERSCRIPT_3015_STABLE__&&document.querySelector('[data-pcp=btn]'));
 }else for(const f of require(path.resolve(root,'manifest.json')).content_scripts[0].js){
   if(f==='game.js'&&fixture.saveOnDrop){
     // Both taps and drags reach the same per-slot save check.
     const source=fs.readFileSync(path.join(root,f),'utf8'),point='settle:opts.settle214,';
     assert(source.includes(point));
     await page.addScriptTag({content:source.replace(point,"settle:()=>{offerSave('set-team',false);window.drop479=(window.drop479||0)+1;return opts.settle214()},")});
   }else await page.addScriptTag({path:path.join(root,f)});
 }

 if(fixture.beforeOpen)await fixture.beforeOpen(page);
 const open=()=>page.evaluate(mode=>{
   const a=real440,E=a.Game,F=a.FriendLend,C=a.CONFIG,R=C.RAID,reg='kanto',z=a.LegendZones.get(150);
   const options={
     mega:[73831,{key:'zone:73831',zone:73831,elite:1,size:C.TEAM_SIZE,label:'精英',cap:100,borrow:F.stepBorrow('elite:73831:1',reg)}],
     legend:[150,{key:'zone:150',zone:150,size:C.TEAM_SIZE,label:'队伍',cap:z.level,borrow:F.stepBorrow('zone:150',reg)}],
     raid:[6,{key:a.Raids.teamKey(reg),size:R.MINE+R.LENT,split:{own:R.MINE,lent:R.LENT},legends:R.LEGENDS,label:'团战',cap:R.LEVEL,reg,borrow:{reg,bonus:()=>'',line:()=>''}}],
     under:['under:0',{key:'under:0',size:C.UNDERGROUND.TEAM,cap:100,noBoss:true,head:()=>'<span class="evt-leg ug-leg"></span><h2>队伍 1 · 地下通道</h2><span class="evt-meta"><span class="ug-theme">水淹</span></span>',allow:m=>!E.can(m,'region','sinnoh'),lock:m=>E.S.under.used[m.uid]?'已用':null,go:{label:'出发',why:()=>a.Underground.canSend(E.S.eventTeams['under:0']),run:()=>{throw Error('no start')}},borrow:F.lootBorrow()}],
     league:[reg,{key:'league:'+reg,species:true,league:true,foes:()=>[87,91,80,124,131],size:C.TEAM_SIZE,cap:C.MAX_LEVEL,head:()=>'<h2>联盟</h2>',allow:m=>!E.can(m,'region',reg),borrow:F.stepBorrow(null,reg)}]
   };
   options.short=options.under;
   const [id,opt]=options[mode];
   E.S.eventTeams[opt.key]??=E.S.mons.slice(0,opt.split?.own??opt.size).map(m=>m.uid);
   E.save();
   const btn=document.createElement('button');
   btn.id='try472';btn.setAttribute(...({short:['data-ug-slot','0.0'],mega:['data-mr-team','73831'],legend:['data-lz-team','150'],raid:['data-raid-edit',reg],under:['data-ug-slot','0.0'],league:['data-lg-team',reg]})[mode]);
   btn.textContent='编队';btn.style.cssText='position:fixed;top:90px;left:45px;display:block;z-index:9000';
   btn.onclick=()=>a.EventTeam.open(id,opt);
   document.body.appendChild(btn);
   return {key:opt.key,size:opt.size,index:opt.split?.own??0};
 },mode);
 const info=fixture.open?await fixture.open(page):await open();
 await page.waitForTimeout(fixture.delay??600);
 await page.locator(info.selector||'#try472').first().click();
 await page.locator('#evt-pick.open').waitFor();
 const state=()=>page.evaluate(key=>{
   const E=real440.Game;
   return [E.S.eventTeams[key],JSON.parse(localStorage.getItem(real440.CONFIG.SAVE_KEY)).eventTeams[key],window.started];
 },info.key);
 return {page,state,errors,...info};
}
module.exports={setup};
if(require.main===module)(async()=>{
 const play=require(process.env.PCP_PLAYWRIGHT||require('node:os').homedir()+'/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
 const exe=process.env.PCP_CHROMIUM||path.join(process.env.LOCALAPPDATA||'.','ms-playwright/chromium-1255/chrome-win64/chrome.exe');
 const engine=process.env.ENGINE407||'chromium';
 const browser=await play[engine].launch({executablePath:engine==='chromium'&&fs.existsSync(exe)?exe:undefined});
 try{
 const width=+process.argv[2]||390;
 for(const mode of (process.argv[3]||'legend,mega,raid,under,short,league').split(',')){
   const {page,state,errors}=await setup(browser,mode,width);
   try{
     await page.waitForFunction(()=>document.querySelector('[data-friend472]')&&!document.querySelector('[data-friend472]').textContent.includes('正在'),null,{timeout:32000});
     await page.waitForTimeout(150);
     const [actual,saved,starts]=await state();
     const r=await page.evaluate(()=>{
       const chip=document.querySelector('[data-friend472]'),box=chip.getBoundingClientRect();
       return {comparisons,guests,sentPersonal,gestures,debug,caption:chip.textContent,fit:box.left>=-1&&box.right<=innerWidth+1&&box.bottom<=document.querySelector('#evt-pick .evt-pick').getBoundingClientRect().top+1,
         slots:[...document.querySelectorAll('#evt-team >.slot[data-uid]')].map(el=>el.dataset.uid).filter(Boolean),
         tab:document.querySelector('#evt-seg .on').dataset.tab,used:Object.keys(real440.Game.S.fl.used)};
     });
     assert.equal(starts,0);assert.deepEqual(errors,[]);assert.deepEqual(actual,saved);
     assert.deepEqual(r.slots,saved);assert.equal(r.tab,'pc');assert.deepEqual(r.used,['f:demo:z']);
     assert.equal(r.comparisons,1);assert.equal(r.sentPersonal,false);assert.equal(r.guests,mode==='raid'?4:2);
     assert(!actual.includes('f:demo:z'));assert.equal(new Set(saved).size,saved.length);
     assert.equal(actual.filter(u=>u.startsWith('f:')).length,mode==='raid'?4:1,JSON.stringify(r));
     assert.equal(actual.length,['under','short'].includes(mode)?3:6);assert(r.gestures);
     assert(r.fit,JSON.stringify(r));assert.match(r.caption,/已借入.*未(开战|出发)/);
     if(process.env.PCP_SCREEN472)await page.screenshot({path:path.join(process.env.PCP_SCREEN472,'friend-'+width+'-'+mode+'.png')});
     console.log('PASS',width,mode,r.caption);
   }finally{await page.close()}
 }
 if(!process.argv[3])for(const abort of ['manual','account','withdraw','used','close']){
   const {page,state,errors}=await setup(browser,'legend',width,abort);
   try{
     await page.waitForFunction(()=>comparisons===1);
     const before=await state();
     if(abort==='manual')await page.locator('#evt-seg [data-tab=lend]').click();
     if(abort==='close')await page.locator('#evt-pick [data-evt-close]').first().click();
     if(abort==='account')await page.evaluate(()=>{real440.Game.S.trainer.id++;real440.Game.save()});
     if(abort==='withdraw')await page.evaluate(()=>{real440.Cloud.friends.list[0].lend=[]});
     if(abort==='used')await page.evaluate(()=>{real440.Game.S.fl.used['f:demo:a']=1;real440.Game.save()});
     await page.waitForTimeout(1950);
     assert.deepEqual(await state(),before);assert.equal(await page.evaluate(()=>gestures),0);assert.deepEqual(errors,[]);
     console.log('PASS guard',width,abort);
   }finally{await page.close()}
 }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
