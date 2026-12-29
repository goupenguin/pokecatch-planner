'use strict';
// Opt-in native picker E2E. No live game, profile, external fetch or battle.
const fs=require('node:fs'),path=require('node:path'),net=require('node:net'),os=require('node:os');
const {randomUUID}=require('node:crypto');
const env=process.env,origin='https://pokecatch-online.app',root=path.resolve(__dirname,'..');
if(process.argv[2]==='packed'){
  const [form,engine,width]=process.argv.slice(3);
  if(process.argv.length!==6||!['script','extension'].includes(form)||!['chromium','firefox'].includes(engine)||
    !['390','820','1280'].includes(width)||!env.EXT418||!env.PCPSAVE||!env.PCP_OFFICIAL)throw Error('Invalid packed test input');
  env.PCP_PICK='bloc,candy';env.ENGINE407=engine;
  env.FILE418=path.join(root,'pcplanner-firefox-android-nightly.xpi');
  if(form==='script')env.SCRIPT440=path.join(root,'pcplanner.user.js');
  else delete env.SCRIPT440;
  process.argv.splice(2,3);
}
const kindList=(env.PCP_PICK||'bloc,candy').split(',');
const engines=(env.ENGINE407||'chromium,firefox').split(',');
const widths=process.argv.slice(2).map(Number);
const read=file=>fs.readFileSync(file,'utf8');
const here=name=>path.join(root,name);
const official=name=>read(path.join(env.PCP_OFFICIAL,name));
let stage='init';
function must(ok,what){if(!ok)throw new Error('CHECK '+what)}

async function freePort(){
  const server=net.createServer();
  await new Promise((resolve,reject)=>server.once('error',reject).listen(0,'127.0.0.1',resolve));
  const {port}=server.address();
  await new Promise(resolve=>server.close(resolve));
  return port;
}
// Temporary installation into the throwaway Playwright Firefox profile via WebDriver BiDi.
async function installFirefox(port,location){
  const ws=new WebSocket('ws://127.0.0.1:'+port+'/session');
  try{
    await new Promise((resolve,reject)=>{ws.onopen=resolve;ws.onerror=reject});
    function send(id,method,params){
      return new Promise((resolve,reject)=>{
        const timer=setTimeout(()=>reject(Error('timeout')),12000);
        ws.onmessage=event=>{
          const reply=JSON.parse(event.data);
          if(reply.id!==id)return;
          clearTimeout(timer);
          if(reply.type==='error')reject(Error('BiDi'));else resolve(reply.result);
        };
        ws.send(JSON.stringify({id,method,params}));
      });
    }
    await send(1,'session.new',{capabilities:{alwaysMatch:{}}});
    const result=await send(2,'webExtension.install',{extensionData:{type:'path',path:location}});
    must(result.extension==='{b527ddfa-b202-4855-9cf2-3094e3c1ab10}','Firefox id');
    return ws;
  }catch(e){ws.close();throw e}
}
function fixture(){
  const source=JSON.parse(read(env.PCPSAVE));
  source.trainer={id:991123,since:251,name:'示例'};
  for(const key of ['trades','tradeLog','npcTrades','tradeWish','npcOffers','mktOut','worldOuts','tradePostAt','teamSets'])delete source[key];
  for(const mon of source.mons){delete mon.nick;delete mon.nickname;delete mon.ot}
  // Force actual placements, without changing the box or synthesising team candidates.
  for(const kind of kindList)source.eventTeams[kind]=[];
  if(env.PCP_CANDY456){
    // A full party includes a departing Mega. Keep the native box and all game handlers.
    const ids=[639,64601,486,73761,485,464];
    source.eventTeams.candy=ids.map((id,k)=>source.mons.find(m=>m.id===id&&!!m.shiny===(k>0))?.uid);
    must(source.eventTeams.candy.every(Boolean),'full candy fixture needs a matching roster');
  }
  const daily=JSON.parse(official('day-24.json'));
  must(daily.day===daily.candy.day&&daily.day===daily.bloc.day,'dayfile');
  // Keep the frozen matchups, but use the same active game day in the
  // fixture and native picker. A stale DayFile makes it score a missing boss.
  const date=new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/Paris',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
  must(/^\d{4}-\d{2}-\d{2}$/.test(date),'Paris game date');
  const delta=Date.parse(date)-Date.parse(daily.day);
  const day=JSON.stringify(daily).replace(/"\d{4}-\d{2}-\d{2}"/g,key=>
    '"'+new Date(Date.parse(key.slice(1,-1))+delta).toISOString().slice(0,10)+'"');
  Object.assign(daily,JSON.parse(day));
  must(daily.day===date&&daily.candy.day===date&&daily.bloc.day===date,'aligned dayfile');
  const boot=official('fetch440-boot.js'),start=boot.indexOf('d=`\n  <div id="app"');
  const end=boot.indexOf('`',start+3);
  must(start>=0&&end>start,'native boot layout');
  const body=boot.slice(start+3,end);
  // Only bypass online bootstrap. Leave the native raid screen, picker, drags and saves intact.
  const game=official('game440.js');
  const hash=require('node:crypto').createHash('sha256').update(game).digest('hex').slice(0,10);
  const bundle=origin+'/bundle/app.'+hash+'.js';
  const current=hash==='c66a5bfb29';
  if(current)must(require('node:crypto').createHash('sha256').update(game).digest('hex')==='c66a5bfb2905558a9461b7262ca97c0689b6693031aa5c8d346c11de140b5734','0.6.332 SHA');
  const latest=hash==='cd5ebdd3b7';
  if(latest)must(require('node:crypto').createHash('sha256').update(game).digest('hex')==='cd5ebdd3b78b6384e06f3e8f38a896509d54ea5cdfa9539d42524a17f7c6ebba','0.6.35 SHA');
  const live628=hash==='a01ad7ce1a';
  if(live628)must(require('node:crypto').createHash('sha256').update(game).digest('hex')==='a01ad7ce1a7f443b350689f72798802ebdee72b76c618d8e12c45731b1923ee4','0.6.351 SHA');
  const live629=hash==='a1d85fb417';
  if(live629)must(require('./client673.cjs').client(path.join(env.PCP_OFFICIAL,'game440.js')).id==='06354','0.6.354 SHA');
  const entry={a1d85fb417:',ht().catch(Ba)}()})();',a01ad7ce1a:',ft().catch(Ga)}()})();',cd5ebdd3b7:',Ua().catch(Aa)}()})();',c66a5bfb29:',Ea().catch(Lt)}()})();','84d26a2ecc':',qt()}()})();',ed54d3cde5:',Gt()}()})();',d2ae51c7ab:',Nt()}()})();'}[hash];
  must(entry&&boot.includes(bundle)&&game.trimEnd().endsWith(entry),'native bootstrap signature');
  return {daily,day,source,body,bundle,game:game.replace(entry,live629?',window.native441=Rs}()})();':live628?',window.native441=Os}()})();':latest?',window.native441=Rs}()})();':current?',window.native441=t}()})();':',window.native441=a}()})();')};
}
const blank=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+ip1sAAAAASUVORK5CYII=','base64');
async function mount(context,page,fixture,script){
  const {day,source,body,game}=fixture;
  const {bundle}=fixture;
  await context.route('**/*',route=>{
    const url=new URL(route.request().url());
    if(['blob:','data:','chrome-extension:','moz-extension:'].includes(url.protocol))return route.continue();
    if(url.href===origin+'/')return route.fulfill({contentType:'text/html',body:'<!doctype html><html lang="zh-Hans" class="px"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"></head><body>'+body+'</body></html>'});
    if(url.href===bundle)return route.fulfill({contentType:'application/javascript; charset=utf-8',body:game});
    if(route.request().resourceType()==='image')return route.fulfill({body:blank,contentType:'image/png'});
    return route.abort();
  });
  // Initialise only the isolated profile, never connect to the player's browser.
  await context.setStorageState({cookies:[],origins:[{origin,localStorage:[
    {name:'gachamon-save-v1',value:JSON.stringify(source)},{name:'pokecatch.dayfile',value:day}
  ]}]});
  await page.addInitScript(()=>{
    window.ONLINE=1;window.BUILD='9e78ef7b17';
    window.LANG_PICK={pref:'zh-Hans',lang:'zh-Hans',LANGS:['zh-Hans','fr']};
    window.Theme={on(){},get(){return 'dark'},pref:'dark',apply(){}};
    const count=window.check441={moves:0,edits:0,closed:0,start:0,miss:0};
    let closePressed=false;
    window.addEventListener('pointerdown',e=>{closePressed=!!e.target.closest('[data-evt-close]')},true);
    window.addEventListener('pointercancel',()=>{closePressed=false},true);
    window.addEventListener('click',e=>{
      if(closePressed&&!e.target.closest('[data-evt-close]'))count.miss++;
      closePressed=false;
    },true);
    document.addEventListener('click',e=>{
      if(e.target.closest('[data-cr-go],[data-bb-go],#evt-go,[data-evt-go],[data-raid-go],[data-raid-reroll],[data-ev-go],[data-ev-join],[data-mr-go],[data-wb-atk]')){
        count.start++;e.preventDefault();e.stopImmediatePropagation();
      }
      if(e.target.closest('[data-cr-team],[data-bb-team],.bb-tiles'))count.edits++;
      if(e.target.closest('[data-evt-close]'))count.closed++;
    },true);
    document.addEventListener('pointerdown',e=>{if(e.target.closest('#evt-team .slot,#evt-pc .pc-cell'))count.moves++},true);
  });
  await page.bringToFront();
  await page.goto(origin+'/',{waitUntil:'domcontentloaded'});
  await page.addStyleTag({content:official('game440.css')});
  await page.addScriptTag({content:official('zh440.js')});
  await page.addScriptTag({url:bundle});
  await page.evaluate(()=>{
    const a=native441;
    a.Game.load();
    const daily=JSON.parse(localStorage.getItem('pokecatch.dayfile'));
    a.CandyRun.today=()=>daily.candy;a.BlocBoss.today=()=>daily.bloc;
    a.App.refresh=()=>a.Screens[a.App.current]?.render?.();
    a.App.show('raid');a.Screens.raid.render();
    window.cost441=()=>{
      const {money,items,candy,bloc}=a.Game.S;
      return JSON.stringify([money,items,candy?.runs,candy?.played,!!candy?.run,bloc?.runs,bloc?.played,!!bloc?.run]);
    };
    check441.initial=cost441();
  });
  if(script)await page.addScriptTag({path:script});
  await waitForPlanner(page);
}
async function waitForPlanner(page){
  // game.js installs the probe only after the live instance is initialized.
  await page.waitForFunction(()=>document.documentElement.dataset.pcpInst&&
    !window.dispatchEvent(new Event('pcp-probe441',{cancelable:true})));
}
async function storageFrame(host,url){
  const [view]=await Promise.all([
    host.waitForEvent('framenavigated',{predicate:f=>f.parentFrame()===host.mainFrame()&&f.url()===url,timeout:7000}),
    host.evaluate(url=>{const f=document.createElement('iframe');f.src=url;document.body.append(f)},url)
  ]);
  await view.waitForFunction(()=>!!globalThis.browser?.storage?.local);
  return view;
}
async function inspectPlan(view,kind,daily,script){
  const arg=kind==='bloc'?daily.bloc.boss:daily.candy.type;
  return view.evaluate(async({kind,arg,script})=>{
    const key='pcpChecked403_'+kind;
    let state;
    if(script){
      const db=await new Promise((resolve,reject)=>{
        const req=indexedDB.open('pcp-local-script');req.onsuccess=()=>resolve(req.result);req.onerror=reject;
      });
      const read=k=>new Promise((resolve,reject)=>{
        const request=db.transaction('planner').objectStore('planner').get(k);
        request.onsuccess=()=>resolve(request.result);request.onerror=reject;
      });
      try{state={[key]:await read(key),pcpEvtPlan:await read('pcpEvtPlan')}}finally{db.close()}
    }else state=await (globalThis.browser||chrome).storage.local.get([key,'pcpEvtPlan']);
    const cache=state.pcpEvtPlan,latest=cache?.['last|'+kind+'|'+arg]?.key;
    const rec=cache?.[latest]?.res,checked=state[key];
    if(checked?.team&&String(checked.arg)===String(arg))return checked.team.map(String);
    if(rec?.pending314||rec?.failed314||rec?.preview314)return [];
    return (rec?.team||[]).map(String);
  },{kind,arg,script:!!script});
}
function layout(page){return page.evaluate(clearLayout)}
function clearLayout(){
    const chips=document.querySelectorAll('.pm-chip'),rect=chips[0]?.getBoundingClientRect();
    const close=document.querySelector('#evt-pick [data-evt-close]'),r=close?.getBoundingClientRect();
    const dialog=document.querySelector('#evt-pick .evt-pick')?.getBoundingClientRect();
    return !!dialog&&!!r&&chips.length===1&&rect.width>0&&rect.height>0&&rect.left>=0&&rect.right<=innerWidth&&rect.top>=0&&rect.bottom<=dialog.top+0.5&&
      close.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));
}
async function bossReady(page,previous){
  const button=await page.waitForFunction(previous=>{
    const chip=document.querySelector('.pm-chip'),label=chip?.querySelector('[data-pcp-min]')?.innerText;
    return /胜率.*%/.test(chip?.innerText||'')&&['展开','收起'].includes(label)&&label!==previous&&label;
  },previous,{timeout:previous?7000:32000});
  await page.waitForFunction(clearLayout);
  return button.jsonValue();
}

// The live day file can have no active legend. Use the game's own card renderer,
// bindings and six-slot picker with an isolated event ID; never start an event.
async function bossPreview(page,engine,width){
  stage='native boss preview';
  const tap=selector=>page.locator(selector+':visible').first()[width<1200?'tap':'click']();
  await page.evaluate(()=>{
    const a=native441,host=document.querySelector('#screen-raid #raid-root');
    const card=document.createElement('div');
    card.dataset.evtId='146';card.innerHTML=a.EventTeam.strip(146);
    host.replaceChildren(card);a.EventTeam.bind(host);
    check441.baseline=JSON.stringify([a.Game.S.eventTeams,JSON.parse(localStorage.getItem('gachamon-save-v1')).eventTeams,check441.moves]);
  });
  await tap('[data-evt-edit]');
  let label=await bossReady(page);
  must(await page.locator('#evt-pick.open #evt-team > .slot').count()===6,'native six-slot picker');
  must(await layout(page),'boss: close and odds clear');
  for(const action of ['toggle','restore']){
    stage='native boss '+action;
    await tap('.pm-chip [data-pcp-min]');
    label=await bossReady(page,label);
    must(await layout(page)&&await page.evaluate(()=>/胜率.*%/.test(document.querySelector('.pm-chip')?.innerText||'')),'boss: odds after '+action);
  }
  await tap('#evt-pick [data-evt-close]');
  await page.waitForTimeout(400);
  must(!await page.locator('#evt-pick.open,.pm-chip,.pm-box:visible,[data-pcp=bosstip],[data-pcp-room],[data-filling412]').count(),'boss: stale HUD');
  must(await page.evaluate(()=>check441.start===0&&check441.initial===cost441()&&check441.baseline===JSON.stringify([native441.Game.S.eventTeams,
    JSON.parse(localStorage.getItem('gachamon-save-v1')).eventTeams,check441.moves])),'boss: preview changed team or cost');
  console.log('PASS',engine,width,'native boss odds, view only');
}

async function testMode(page,view,kind,width,daily,script,engine){
  const size=kind==='bloc'?10:6,edit=kind==='bloc'?'[data-bb-team]':'[data-cr-team]';
  const tap=selector=>page.locator(selector+':visible').first()[width<1200?'tap':'click']();
  const counters=()=>page.evaluate(()=>{
    const {moves,edits,closed,start}=check441;
    return {moves,edits,closed,start,safe:check441.initial===cost441(),opened:!!document.querySelector('#evt-pick.open')};
  });
  const before=await counters();
  const initial=await page.evaluate(kind=>native441.Game.S.eventTeams[kind]?.map(String)||[],kind);
  stage=kind+' native entry';
  const start=Date.now();
  if(script&&width===390)await page.evaluate(()=>window.__pcpPerfTrip('entry test',600));
  if(env.PCP_CANDY456&&kind==='candy')await page.evaluate(mode=>{
    document.addEventListener('click',e=>{
      const btn=e.target.closest('[data-cr-team]');if(!btn||window.rebuilt456)return;
      window.rebuilt456=true;
      const host=btn.closest('#candy-root');
      if(mode==='repaint'&&host){
        // Rebuild the activity panel while the original edit dialog remains open.
        const next=host.cloneNode(true);host.replaceWith(next);
        native441.Screens.raid.render();
      }
    },false);
  },env.PCP_CANDY456);
  await tap('[data-raid-page="'+kind+'"]');
  await page.locator(edit+':visible').first().waitFor();
  must(!before.opened,'entry starts outside picker');
  await page.locator('#evt-pick.open').waitFor();
  stage=kind+' receipt';
  if(env.PCP_CANDY456)console.log('entry',await page.evaluate(()=>[!!window.rebuilt456,!!document.querySelector('#screen-raid.active #candy-root')]));
  try{
    await page.waitForFunction(size=>{
      const t=document.querySelector('.pm-chip')?.innerText||'';
      return t.includes('已核对出战队伍')&&t.includes(size+'/'+size);
    },size,{timeout:44000});
  }catch(e){
    console.log('status',await counters(),await page.evaluate(()=>{
      const text=document.querySelector('.pm-chip')?.innerText||'';
      return {slots:document.querySelectorAll('#evt-team .slot[data-uid]').length,
        notes:text.match(/复核中断|复核中|已核对|暂停|未读到|超时|未取得|计算|逐格|已用完|正在|中止|失败|属性|等待|队伍|保存|活动|推荐/g)};
    }));
    throw e;
  }
  const elapsed=Date.now()-start;
  await page.waitForTimeout(420);
  const now=await counters();
  must(now.safe&&now.start===0&&now.edits===before.edits+1&&now.moves>before.moves&&now.closed===before.closed&&now.opened,'picker actions');
  stage=kind+' plan and saved order';
  const want=await inspectPlan(view,kind,daily,script);
  must(want.length===size&&new Set(want).size===size,'complete planner result');
  const matches=()=>page.evaluate(({want,kind})=>{
    const saved=JSON.parse(localStorage.getItem('gachamon-save-v1'));
    const slots=[...document.querySelectorAll('#evt-team > .slot')].map(s=>s.dataset.uid);
    const live=native441.Game.S.eventTeams[kind],raw=saved.eventTeams[kind];
    const owned=new Set(saved.mons.map(m=>String(m.uid)));
    return [slots,live,raw].every(arr=>arr?.length===want.length&&want.every((uid,i)=>owned.has(uid)&&uid===String(arr[i])));
  },{want,kind});
  must(await matches(),'visible, in-memory and saved UID order');
  if(env.PCP_CANDY456&&kind==='candy'){
    const overlap=initial.filter(u=>want.includes(u)).length;
    const result=await page.evaluate(()=>{
      const ids=native441.Game.S.eventTeams.candy.map(uid=>native441.Game.getMon(uid)?.id);
      return {changed:!ids.includes(73761)&&ids.some(id=>id>=70000&&id<80000),redrawn:!!window.rebuilt456};
    });
    console.log('FULL candy retained',overlap,'of',size,'Mega changed',result.changed);
    must(initial.length===6&&overlap===3&&result.changed,'3/6 to 6/6 including a new Mega');
    if(env.PCP_CANDY456==='repaint')must(result.redrawn,'activity was redrawn');
  }
  stage=kind+' HUD';
  must(await layout(page),'HUD clear of close button');
  // Force an active slow-frame guard after the real team receipt. Opening
  // cached details must still meet the same delay and preserve that guard.
  const slow=!!script&&width===1280&&kind==='bloc';
  if(slow)await page.evaluate(()=>{
    window.__pcpPerfTrip('offline picker test',600);
    check441.until=window.__pcpPerf.until;
  });
  await tap('.pm-chip [data-pcp-min]');
  await page.waitForTimeout(350);
  must(await layout(page)&&await matches(),'details preserve team');
  if(env.PCP_SHOTS456&&kind==='candy')await page.screenshot({path:path.join(env.PCP_SHOTS456,engine+'-'+width+(script?'-script':'')+'.png')});
  must(await page.evaluate(kind=>{
    const chip=document.querySelector('.pm-chip').innerText;
    return kind==='bloc'?/方块首领/.test(chip):/糖果工厂/.test(chip)&&/层/.test(chip);
  },kind),'mode-specific details');
  if(slow)must(await page.evaluate(()=>window.__pcpPerf.until>=check441.until&&Date.now()<check441.until),'slow-frame guard kept');
  stage=kind+' close and leave';
  await tap('#evt-pick [data-evt-close]');
  await page.waitForTimeout(280);
  const clean=async phase=>{
    const after=await counters();
    const stable=after.safe&&after.start===0&&!after.opened&&after.edits===now.edits&&after.closed===now.closed+1&&after.moves===now.moves;
    if(!stable)console.error('picker counters',phase,{now,after});
    must(stable,'stay closed '+phase);
    must(!await page.locator('.pm-chip,.pm-box:visible,[data-pcp=bosstip],[data-pcp-room],[data-filling412]').count(),'no stale HUD');
  };
  await clean('picker');
  await tap('[data-raid-close]');
  await page.waitForTimeout(550);
  await clean('raid');
  console.log('PASS',engine,width,kind,'slots',size,'ms',elapsed,'moves',now.moves-before.moves);
}
async function run(engine,width){
  stage='setup';
  const play=require(env.PCP_PLAYWRIGHT||'playwright'),ff=engine==='firefox',script=env.SCRIPT440;
  const port=ff&&!script?await freePort():0,uuid=randomUUID(),ext=path.resolve(env.EXT418||here('chrome'));
  const temp=ff&&!script&&!env.FILE418?fs.mkdtempSync(path.join(os.tmpdir(),'picker441-')):null;
  let session,context;
  try{
    if(temp){
      fs.cpSync(ext,temp,{recursive:true});
      fs.copyFileSync(here('manifests/firefox-classic.json'),path.join(temp,'manifest.json'));
    }
    const fixtureData=fixture();
    stage=engine+' launch';
    const mobile=width<1200;
    context=await play[engine].launchPersistentContext('',{
      headless:true,viewport:{width,height:{390:844,820:1180,1280:800}[width]},hasTouch:mobile,
      proxy:{server:'http://127.0.0.1:9'},timezoneId:'Asia/Shanghai',
      ...(mobile?{userAgent:ff?'Mozilla/5.0 (Android 15; '+(width===390?'Mobile':'Tablet')+'; rv:144.0) Gecko/144.0 Firefox/144.0':
        'Mozilla/5.0 (Linux; Android 15) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/144.0.0.0 '+(width===390?'Mobile ':'')+'Safari/537.36'}:{}),
      ...(script?{}:ff?{args:['--remote-debugging-port='+port],firefoxUserPrefs:{'extensions.webextensions.uuids':JSON.stringify({'{b527ddfa-b202-4855-9cf2-3094e3c1ab10}':uuid})}}:
        {channel:'chromium',args:['--disable-extensions-except='+ext,'--load-extension='+ext]})
    });
    const page=await context.newPage();page.setDefaultTimeout(7000);
    let errors=0;
    page.on('pageerror',()=>errors++);
    let view=page;
    if(!script){
      stage='extension control';
      if(ff){
        session=await installFirefox(port,path.resolve(env.FILE418||temp));
        // BiDi install has acknowledged the extension ID. mount verifies the live instance.
      }else view=context.serviceWorkers()[0]||await context.waitForEvent('serviceworker',{timeout:8000});
    }
    stage='native setup';
    await mount(context,page,fixtureData,script);
    if(ff&&!script){
      stage='Firefox observer';
      const host=await context.newPage();
      view=await storageFrame(host,'moz-extension://'+uuid+'/planner.html');
      must(await view.evaluate(()=>!!globalThis.browser?.storage?.local),'Firefox storage observer');
      await page.bringToFront();
    }
    for(const kind of kindList)await testMode(page,view,kind,width,fixtureData.daily,script,engine);
    if(!env.PCP_CANDY456)await bossPreview(page,engine,width);
    must(await page.evaluate(()=>check441.miss===0),'all close taps hit close');
    must(!errors,'page error');
  }finally{
    await context?.close();session?.close();
    if(temp)fs.rmSync(temp,{recursive:true,force:true});
  }
}
module.exports={waitForPlanner,storageFrame,bossReady};
if(require.main===module)(async()=>{
  if(!env.PCPSAVE||!env.PCP_OFFICIAL){console.log('SKIP picker441 requires PCPSAVE and PCP_OFFICIAL');return}
  for(const engine of engines)for(const width of widths.length?widths:[390,820,1280]){
    console.log('RUN',engine,width);await run(engine,width);
  }
})().catch(e=>{
  console.error('FAIL',stage,e.message?.startsWith('CHECK ')?e.message:e.name,e.stack?.match(/picker441\.ui\.cjs:\d+/)?.[0]);
  process.exitCode=1;
});
