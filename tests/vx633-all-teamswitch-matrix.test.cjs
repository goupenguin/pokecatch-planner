'use strict';
// Real EventTeam/VGrid, isolated browser contexts and synthetic trainers.
// Script most team proposals for deterministic order. Run the daily worker
// separately. The game owns every pointer transaction and save. Local public client fixtures are never redistributed.
const assert=require('node:assert/strict');
const path=require('node:path');
const fs=require('node:fs');
const {execFileSync}=require('node:child_process');
const play=require(process.env.PCP_PLAYWRIGHT||'playwright');
const root=process.cwd(),ext=path.resolve(process.env.EXT517||path.join(root,'chrome'));
const {selected:client,expose}=require('./client673.cjs');
const prefix='public-'+(client?.id||'0635b'),input=prefix+'-app.js';
const dist=[process.env.PCP_DIST633,path.join(root,'dist'),
  path.resolve(execFileSync('git',['rev-parse','--git-common-dir'],{encoding:'utf8'}).trim(),'../dist')]
  .find(d=>d&&fs.existsSync(path.join(d,input)));
assert(dist,'Set PCP_DIST633 to the local fixture folder with '+input);
const read=f=>fs.readFileSync(path.join(dist,f),'utf8');
const boot=read(client?prefix+'-boot.js':'official453/fetch440-boot.js').replaceAll('\r\n','\n');
const start=boot.indexOf('d=' + String.fromCharCode(96)+'\n  <div id="app"')+3;
assert(start>3);
const html=boot.slice(start,boot.indexOf(String.fromCharCode(96),start));
const css=read(client?prefix+'.css':'official453/game440.css');
const app=client?expose(read(input),'client633'):read(input).replace('Ua().catch(Aa)}()})();','window.client633=t}()})();');
assert(app.includes('window.client633='+(client?.name||'t')));
const origin='https://pokecatch-online.app';
const manifest=require(path.join(ext,'manifest.json'));
async function open(browser,width,height){
  const page=await browser.newPage({viewport:{width,height},hasTouch:true,serviceWorkers:'block'});
  page.errors=[];
  page.on('pageerror',e=>{page.errors.push(e.message);console.error(e.stack)});
  page.setDefaultTimeout(7000);
  await page.route('**/*',r=>{
    const u=new URL(r.request().url());
    if(u.protocol==='chrome-extension:')return r.continue();
    if(u.origin!==origin)return r.abort();
    if(u.pathname==='/')return r.fulfill({contentType:'text/html',body:'<!doctype html><html lang="fr" class="px"><meta charset=utf-8><body>'+html+'</body></html>'});
    if(/\.(png|svg|webp|gif)$/.test(u.pathname))return r.fulfill({contentType:'image/png',body:Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+ip1sAAAAASUVORK5CYII=','base64')});
    const f=path.join(ext,u.pathname);
    if(/^\/(?:data\/)?[\w.-]+\.(js|css|json)$/.test(u.pathname)&&fs.existsSync(f))return r.fulfill({path:f});
    return r.abort();
  });
  await page.goto(origin);
  await page.addStyleTag({content:css});
  await page.evaluate(([version,build])=>{
    const day=new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/Paris'}).format(Date.now());
    localStorage.setItem('pokecatch.dayfile',JSON.stringify({day}));
    window.ONLINE=1;window.BUILD=build;
    window.LANG_PICK={pref:'fr',lang:'fr',LANGS:['fr']};
    window.Theme={on(){},get:()=> 'dark',pref:'dark',resolved:()=> 'dark',set(){},apply(){}};
    const subs=new Set(), store=window.store633={};
    const event={addListener(){},removeListener(){}};
    window.browser={
      runtime:{id:'offline633',getManifest:()=>({version}),getURL:f=>location.origin+'/'+f,sendMessage:async()=>({}),onMessage:event,onConnect:event},
      storage:{onChanged:{addListener:f=>subs.add(f),removeListener:f=>subs.delete(f)},local:{
        get:async keys=>Object.fromEntries([].concat(keys).map(k=>[k,store[k]])),
        set:async values=>{
          Object.assign(store,values);
          for(const f of subs)f(Object.fromEntries(Object.entries(values).map(([k,newValue])=>[k,{newValue}])),'local');
        },remove:async()=>{}
      }}
    };
  },[manifest.version,client?.build||'4683d5b759']);
  await page.addScriptTag({content:app});
  await page.evaluate(()=>{
    const a=client633,E=a.Game;
    E.load();
    const day=JSON.parse(localStorage.getItem('pokecatch.dayfile')).day;
    const mons=[16,17,18,19,20,21,25,26,34,36,38,40,45,51,55,57,59,62,65,68,71,73,76,78,80,85,89,91,94,97,99,103,112,115,121,123,130,131,143,149,150]
      .map((id,i)=>({id,uid:'m'+i,rank:1,level:90,xp:0,shiny:false}));
    const list=Array.from({length:28},(_,i)=>({uid:'guest'+i,name:'LocalName'+i,since:i+11,pts:100,status:'accepted',
      lend:[248,376,445].map((id,j)=>({u:'p'+j,id:i===1&&j===0?229:id,level:100,rank:5,shiny:false}))}));
    Object.assign(E.S,{
      trainer:{id:633,since:777,name:'Demo'},team:mons.slice(0,6).map(m=>m.uid),mons,
      adv:{...a.Adventure.state,chapter:83,unlocked:101,badges:['Forêt','Maître Kanto','Maître Johto','Maître Hoenn','Maître Sinnoh','Maître Unys','Maître Kalos'],nodes:[{type:'wild',name:'Giant'}],node:0,gifts:{}},
      wb:{used:{m40:true}},fl:{day,under:{},used:{},copies:{}},eventTeams:{'raid:johto':['m6']},
      under:{day,best:150,extra:2,used:{},slots:[],sent:0,n:3,next:['dark','crystal','volcanic']}
    });
    if(a.Cloud?.friends?.test)a.Cloud.friends.test(list);
    else a.Cloud={...a.Cloud,eggServer:false,friends:{...a.Cloud.friends,list,loaded:true,isTest:true}};
    window.Cloud={friends:{loaded:true,list}};
    Object.defineProperty(a.App,'current',{get:()=>window.screen633||'raid',configurable:true});
    a.App.refresh=()=>{};
    document.querySelectorAll('.title-fx,#title-screen').forEach(x=>x.remove());
    document.body.classList.remove('titled');
    document.querySelectorAll('.screen.active').forEach(x=>x.classList.remove('active'));
    document.querySelector('#screen-raid').classList.add('active');
    E.save();
    window.saved633=()=>JSON.parse(localStorage.getItem(a.CONFIG.SAVE_KEY));
    window.daily633=()=>a.EventTeam.open(179,{key:'raid:johto',size:6,split:{own:2,lent:4},legends:1,label:'Raid',cap:100,reg:'johto',borrow:{reg:'johto',bonus:()=>'',line:()=>''}});
  });
  return page;
}

const game=fs.readFileSync(path.join(ext,'game.js'),'utf8');
async function inject(page,transform=source=>source){
  const instrumented=game
    .replace('worker.onmessage=({data})=>apply(data);',`worker.onmessage=({data})=>apply(data);
      if(window.case633?.real&&msg.kind==='daily'){
        window.post633={offers:msg.offers.length,leak:JSON.stringify(msg).includes('LocalName')};
        pane633.replaceChildren();
        client633.Game.S.mons[0].xp++;
        client633.Game.save();
      }`)
    .replace('async function batch8(action){',`
      window.batch633=async()=>{
        const s=read8(),roster=PCP.ugRoster(s);
        const rows=['dark','crystal','volcanic'].map((b,bay)=>{
          const team=[0,1,2].map(i=>'m'+(10+bay*3+i));
          return {b,bay,start:1,team,labels:team,ids:team.map(u=>roster.byUid.get(u).i)};
        });
        offer8={rows,stamp:roster.stamp(),day:PCP.ugDate(),preference:ugPreference,owner:PCP.ugOwner(s),
          goal:PCP.ugGoal(s),sent:0,done:0};
        await batch8('prepare');
        return [ugBatch.job?.prepared,note8];
      };
      async function batch8(action){`)
    .replace('function solve161(pk){',`
      window.test633={
        beginEdit447,
        entryChecks:()=>{
          const pk=PKEL,host=document.createElement('div'),entry447=document.createElement('button');
          document.body.append(host);host.append(entry447);
          const s={host,entry447,target:'raid:johto',day:PCP.ugDate()};
          const before=validEntry411(s);entry447.remove();const missing=validEntry411(s);
          s.picker=pk;const bound=validEntry411(s);
          host.className='det-out';const leaving=validEntry411(s);host.remove();
          return [before,missing,bound,leaving,validEntry411(s)];
        },
        snapshot:()=>snapshot20(),ready:()=>!!snapshot20()&&!!SP,
        refresh:()=>offerSave('pick',true),theme:()=>snapshot20()?.under?.next?.[0],
        status:()=>({target:opening?.target,day:opening?.day,done:opening?.done,
          running:opening?.running,cancelled:opening?.cancelled,message:opening?.message,
          confirmed:opening?.friend472?.confirmed,friend:opening?.friend472?.text,
          key:cur?.f.key,dirty:DIRTY,save:saveApplied===saveSequence,auto:!!PREF.mark,
          active:manualBoss20(PKEL),visible:visible(PKEL),detached:opening?.entry447?.isConnected===false}),
        read:()=>fightOf(PKEL),memo:()=>memo507.has('x'),seedMemo:()=>memo507.set('x',1),
      };
      function solve161(pk){if(window.case633&&!case633.worldLive)return;`)
    .replace("async function doSetTeam(", "window.test633.party=(team,ids)=>doSetTeam(team,ids,[],()=>{});async function doSetTeam(")
    .replace('function recOf(f,eligible){',`function recOf(f,eligible){
      if(!f.waiting&&window.case633&&Array.isArray(case633.own)&&!case633.real&&f.k!=='league'&&f.k!=='world'){
        if(f.k==='ug')f.roster=PCP.ugRoster(SNAP);
        return {team:case633.own,win:1,avg:10,floor:10,got:10,trials:24};
      }`)
    .replace('async function createPCPWorker(file,candy313=false){',`async function createPCPWorker(file,candy313=false){
      if(file==='worker.js'&&window.case633&&!case633.real&&!case633.realDuel)return {
        terminate(){},postMessage(msg){
          const c=window.case633,under=msg.jobs?.[0]?.job.lend440;
          if(msg.t==='compare91'){
            // Script the duel as well as the proposal in this editor test.
            // Empty presets must compare against the six actual adventure IDs.
            if(!msg.current?.length||msg.current.join()!==client633.Game.S.team.join()||
               msg.plan.map(String).join()!==c.own.join())throw Error('wrong fallback lineup');
            setTimeout(()=>this.onmessage?.({data:{result:{current:.3,plan:1,upgrade:true}}}),20);
            return;
          }
          if(msg.t!=='friends472'&&!under)return;
          const pool=under||msg;
          if(c.detach)window.pane633.replaceChildren();
          window.post633={kind:msg.kind||'ug',priority:pool.priorityFriends,offers:pool.offers.length,
            leak:JSON.stringify(msg).includes('LocalName')};
          const guests=c.loans.map(u=>'lend440-'+PCP.inputHash(u));
          if(!guests.every(uid=>pool.offers.some(m=>m.u===uid)))throw Error('Missing requested guest');
          const result={team:[...c.own.slice(0,c.size-guests.length),...guests],
            bonus:15,better:true,win:1,estimate:1,priorityCount633:pool.priorityFriends?guests.length:0,
            after:{floor:150,value:150,loot:{geodes:1}},before:{floor:120,value:120,loot:{geodes:1}}};
          setTimeout(()=>this.onmessage?.({data:under?{t:'done',gen:msg.gen,res:{borrow440:result}}:
            {t:'friends472',reqId582:msg.reqId582,result}}),100);
        }
      };`);
  for(const file of manifest.content_scripts[0].js){
    if(file==='game.js'){await page.addScriptTag({content:transform(instrumented)});break}
    await page.addScriptTag({url:origin+'/'+file});
  }
  await page.waitForFunction(()=>window.test633?.ready());
}
async function scene(page,c){
  await page.evaluate(c=>{
    window.case633=c;window.post633=null;
    const a=client633,S=a.Game.S;
    const entry=document.createElement('button'),pane=document.createElement('div');
    pane.id=c.key==='candy'?'candy-root':c.key.startsWith('raid:')?'chroma-root':'fixture633';
    entry.setAttribute('data-'+c.attr,c.value||'');
    if(c.tier)entry.dataset.mrTier=String(c.tier);
    entry.textContent='Edit';pane.append(entry);document.querySelector('#screen-raid').append(pane);
    if(c.key==='raid:johto'){
      pane.className='rc-det';
      pane.innerHTML='<span class="rc-det" data-rc="johto"><img src="/shiny/179.png?v=4"></span>';
      pane.append(entry);
    }
    const open=()=>{
      if(c.key==='raid:johto')return daily633();
      const cfg={key:c.key,size:c.size,noBoss:!c.id,label:'Raid',cap:100};
      if(c.loans.length)cfg.borrow=a.FriendLend.stepBorrow(null,'kanto');
      if(c.key.startsWith('under:')){
        cfg.log={html:()=>'<p>Carnet</p>',use:()=>{}};
        cfg.head=()=>'<span class="evt-leg ug-leg"></span><h2>Équipe '+(+c.key.slice(6)+1)+' · Souterrain</h2><span class="ug-theme">'+c.theme+'</span>';
      }
      if(c.key==='league:kanto')Object.assign(cfg,{species:true,league:true,head:()=>'<h2>Équipe · Ligue Élite</h2>'});
      if(c.key==='zone:386')Object.assign(cfg,{elite:5,label:'Élite V',legends:1});
      if(c.key==='zone:73831')Object.assign(cfg,c.tier?{zone:c.id,elite:c.tier,label:'Élite II',legends:1}:{elite:5,label:'Capture ✨'});
      if(c.key==='candy')cfg.head=()=>'<h2>Candy Factory</h2><span class="type" data-type="'+(c.type||'fire')+'"></span>';
      if(c.key==='bloc')cfg.head=()=>'<h2>Pokéblock</h2>';
      if(c.key==='wb')Object.assign(cfg,{noBoss:true,head:()=>'<span class="wb-leg"></span><h2>Arceus</h2>',lock:m=>S.wb.used[m.uid]});
      a.EventTeam.open(c.id||c.key,cfg);
    };
    entry.onclick=open;
    if(c.trusted){
      window.pane633=pane;
      entry.dataset.testEntry='true';
      entry.style.cssText='position:fixed;top:65vh;left:65vw;z-index:99999';
      return;
    }
    if(!c.manual)test633.beginEdit447(entry,pane);
    entry.click();
    if(c.key==='candy')setTimeout(()=>pane.remove(),1);
    if(c.gone){
      const s=document.querySelector('#evt-team > .slot.empty');
      s.classList.add('evt-gone');
    }
    if(c.stale){
      const seg=document.querySelector('#evt-seg');
      if(!seg.hidden)throw Error('unexpected lending UI');
      seg.innerHTML='<button class="on" data-tab="lend"></button><button data-tab="pc"></button>';
    }
    if(c.log){
      if(innerWidth<1000)document.querySelector('#evt-seg [data-tab=log]').click();
      else if(!document.querySelector('#evt-pop-side .evt-log'))throw Error('missing desktop Carnet');
    }
    window.pane633=pane;
  },c);
  if(c.trusted){
    const button=page.locator('[data-test-entry="true"]');
    if(c.trusted==='tap')await button.tap();else await button.click();
  }
  await page.waitForSelector('#evt-pick.open');
}
async function close(page){
  await page.evaluate(()=>{
    document.querySelector('#evt-pick.open [data-evt-close]').click();
    window.pane633?.remove();window.case633=null;
  });
  await page.waitForFunction(()=>!document.querySelector('#evt-pick.open')&&!test633.status().target);
  await page.waitForFunction(()=>test633.ready());
}
const daily={key:'raid:johto',size:6,id:179,attr:'raid-edit',value:'johto',own:['m6','m7'],
  loans:['f:guest0:p0','f:guest0:p1','f:guest0:p2','f:guest1:p0']};
async function inspect(page){
  return page.evaluate(()=>({status:test633.status(),post:window.post633,
    chip:document.querySelector('.pm-chip')?.textContent,
    slots:[...document.querySelectorAll('#evt-team > .slot')].map(x=>x.dataset.uid||''),
    saved:saved633().eventTeams,tab:document.querySelector('#evt-seg .on')?.dataset.tab}));
}

const team=(start,n=6)=>Array.from({length:n},(_,i)=>'m'+(start+i));
const guest=i=>'f:guest'+i+':p0';
const ug=(bay,theme,start,borrow=false)=>({key:'under:'+bay,size:3,attr:'ug-slot',value:bay+'.0',theme,own:team(start,3),
  loans:borrow?[guest(3)]:[],log:borrow,gone:borrow});
const cases=[
  {key:'fete15:kanto',size:2,attr:'f15-edit',value:'kanto',id:179,own:team(8,2),loans:[]},
  ug(0,'Obscurs',10,true),
  {key:'zone:386',attr:'lz-team',value:'386',id:386,size:6,own:['m40',...team(20,5)],loans:[],stale:true,gone:true},
  {key:'zone:9071301',attr:'lz-team',value:'9071301',id:71301,size:6,own:team(20),loans:[],manual:true},
  {key:'zone:73831',attr:'mr-team',value:'73831',id:73831,size:6,own:team(20),loans:[guest(5)]},
  {key:'league:kanto',attr:'lg-team',value:'kanto',size:6,own:team(20),loans:[guest(6)]},
  {key:'candy',attr:'cr-team',size:6,own:team(20),loans:[],stale:true},
  {key:'bloc',attr:'bb-team',size:10,own:team(20,10),loans:[]},
  {key:'wb',attr:'wb-pick',size:6,loans:[]},
  {key:'zone:493',attr:'wbz-team',size:6,id:493,loans:[]}
];

async function party(page){
  const members=team(26);
  return page.evaluate(async wanted=>{
    const a=client633,E=a.Game;
    a.Screens.team.init?.();
    a.App.show('team');a.App.refresh=()=>a.Screens.team.render();
    const q=s=>document.querySelector(s);
    const ids=wanted.map(u=>E.S.mons.find(m=>m.uid===u).id);
    if(!q('#pc-fav.on'))q('#pc-fav')?.click();
    const fav=!!q('#pc-fav.on');
    window.scrollTo(0,document.body.scrollHeight);
    const scroll=window.scrollY;
    q('#team-mini')?.classList.add('show');
    const mini=!!q('#team-mini.show');
    const result=await test633.party(wanted,ids);
    return {result,mini,scroll,fav,after:!!q('#pc-fav.on'),wanted,saved:saved633().team,
      slots:[...document.querySelectorAll('#team-slots > .slot')].map(s=>s.dataset.uid)};
  },members);
}

async function batch(page){
  await page.evaluate(()=>{
    const a=client633;
    window.screen633='underground';
    a.Cloud.friends.test?.([]);
    window.Cloud.friends.list=[];window.Cloud.friends.isTest=true;
    a.App.refresh=()=>a.Screens.underground.render();
    document.querySelector('#screen-raid').classList.remove('active');
    document.querySelector('#screen-underground').classList.add('active');
    a.Screens.underground.enter();a.Screens.underground.render();a.Game.save();
    window.receipts633=[];
    document.addEventListener('click',e=>{
      if(!e.target.closest('[data-evt-close]'))return;
      const index=Number(document.querySelector('#evt-pick-head h2').textContent.match(/\d+/)[0])-1;
      const slots=[...document.querySelectorAll('#evt-team > .slot')].map(el=>el.dataset.uid);
      if(slots.every(Boolean))receipts633.push({index,slots,saved:saved633().eventTeams['under:'+index]});
    },true);
  });
  await inject(page);
  const [ok,note]=await page.evaluate(()=>batch633());
  assert(ok,note);
  const rows=await page.evaluate(()=>receipts633);
  const byBay=new Map(rows.map(row=>[row.index,row]));
  assert.equal(byBay.size,3,JSON.stringify(rows));
  for(let i=0;i<3;i++)assert.deepEqual(byBay.get(i).slots,byBay.get(i).saved);
  assert.equal(new Set([...byBay.values()].flatMap(r=>r.slots)).size,9);
}

async function safety(page){
  const a=game.indexOf('async function firstEventTick('),b=game.indexOf('async function itemResetTick555(',a);
  assert(a>0&&b>a);
  // Only the map and clock are simulated. Run the actual firstEventTick and stop cleanup.
  const stop=game.match(/function arStop\(why,completed=false\).*$/m)[0];
  const helpers=game.match(/\/\/@@PCP-AR-HELPERS-BEGIN([\s\S]*?)\/\/@@PCP-AR-HELPERS-END/);
  assert(helpers?.[1].includes('function pcpRotomScreen634('),'Missing event screen helpers');
  await page.addScriptTag({content:`window.guard633=async()=>{
    ${helpers[1]}
    const noop=()=>{},no=()=>false,yes=()=>true;
    const rule={id:479,key:'rotom',chapter:12},snap={seed:{},mons:[]},S={adv:{chapter:12,nodes:[]}};
    const AR={on:true,rule,epoch:1,owner:'{}',owner105:1,runs:0,fail:0,missRuns633:0};
    let arBusy=false,mode='reset',success=true;
    const mapActions={capture441:{live:yes}},tabOwner={tick:yes},PCP={
      firstEventPlan:()=>({act:mode}),eventArrival:(r,a,s,n,p)=>p,wildShinyEnemy:no};
    const conflict103=no,arReadSave=()=>S,owner179=()=>1,eventView227=()=>snap,
      arCheckHandoff=()=>({}),arPaint=noop,isShinyBattleNow=no,mapActive=no,dead=no,
      panelActive=false,paused=false,pureAFK=false,disarmMap=noop,arObsOff=noop,arIvOff=noop,
      doReset=async()=>({ok:success,yield:!success}),pumpGo=async()=>({ok:true});
    ${stop}
    ${game.slice(a,b)}
    const tick=async(found=false)=>{
      S.adv.nodes=found?[{type:'static',id:479,once:'rotom'}]:[{type:'wild'}];
      AR.nextAt=0;await firstEventTick(S);
    };
    mode='go';await tick();mode='reset';success=false;await tick();success=true;
    if(AR.missRuns633!==0)throw Error('counted travel or failed reset');
    await tick();mode='wait';S.adv.event=true;await tick(true);S.adv.event=false;
    if(AR.missRuns633!==0)throw Error('found target did not clear counter');
    mode='reset';AR.repeat=true;
    for(let i=0;i<26;i++)await tick();
    if(!AR.on||AR.missRuns633!==0)throw Error('repeat cap');
    AR.repeat=false;
    for(let i=0;i<24;i++)await tick();
    if(!AR.on||AR.missRuns633!==24)throw Error('premature stop '+AR.why);
    await tick();return [AR.on,AR.missRuns633,AR.why];
  }`});
  assert.deepEqual(await page.evaluate(()=>guard633()),[false,0,'连续重开 25 次未出现目标事件，请核对当前天气与昼夜条件']);
}

async function receipt(page,c){
  try{
    await page.waitForFunction(()=>{
      const s=test633.status();
      return s.done&&!s.running&&(s.message||s.friend);
    });
    const v=await inspect(page),actual=v.slots.filter(Boolean);
    assert.equal(v.status.target,c.key);
    assert.equal(v.slots.length,c.size);
    assert.equal(actual.length,c.size);
    assert.deepEqual(actual,v.saved[c.key],c.key+' saved order');
    if(c.real&&c.key==='raid:johto'){
      assert(actual.slice(0,2).every(u=>!u.startsWith('f:')));
      assert(actual.slice(2).every(u=>u.startsWith('f:')));
    }else if(c.own)assert.deepEqual(actual,[...c.own.slice(0,c.size-c.loans.length),...c.loans]);
    if(c.loans.length){
      assert.equal(v.status.confirmed,true);
      assert.match(v.chip,/已借入/);
      assert.equal(v.post.leak,false);
    }else assert.match(v.status.message,/已核对出战队伍|地下 3 只已选好/);
    if(c.log)assert.equal(v.tab,page.viewportSize().width<1000?'log':'pc');
    if(c.key==='wb')assert(!actual.includes('m40'),'resting member entered shield team');
    if(c.key==='zone:386')assert.equal(await page.locator('.evt-legends').first().innerText().then(t=>/1\s*\/\s*1/.test(t)),true);
    if(c.key==='league:kanto')assert.equal(await page.evaluate(()=>new Set([...document.querySelectorAll('#evt-team .slot .sprbox img')].map(el=>el.dataset.id)).size),6);
    return v;
  }catch(e){console.error(c.key,await inspect(page));throw e}
}
async function badges(page){
  await scene(page,{...daily,manual:true});
  const resume=page.locator('[data-pcp-resume="1"]').first();
  await resume.waitFor();
  assert.equal(await resume.innerText(),'一键换队');
  assert.match((await inspect(page)).chip,/1\/2/);
  const preview=page.locator('.pm-chip [data-plan640]');
  assert.match(await preview.innerText(),/第 2 位 · 补上/);
  assert.doesNotMatch(await preview.innerText(),/m7|f:|LocalName/);
  if(process.env.PCP_SHOTS640){
    const dir=process.env.PCP_SHOTS640;fs.mkdirSync(dir,{recursive:true});
    const name=page.context().browser().browserType().name()+'-'+page.viewportSize().width;
    assert(await preview.evaluate(n=>n.scrollWidth<=n.clientWidth+1));
    assert(await resume.evaluate(n=>{const r=n.getBoundingClientRect();return n.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))}));
    await page.screenshot({path:path.join(dir,'daily-'+name+'.png')});
  }
  await page.evaluate(()=>{
    document.querySelector('#evt-seg [data-tab="lend"]').click();
    window.gestures633=0;
    for(const type of ['pointerdown','mousedown','touchstart','click'])
      document.querySelector('#evt-lend').addEventListener(type,()=>gestures633++);
    test633.seedMemo();
  });
  const badge=page.locator('[data-pcp-pfr-btn]').first();
  await badge.waitFor();
  assert.equal(await page.locator('[data-pcp-pfr-btn]').count(),84);
  assert.equal(await badge.textContent(),'☆');
  assert.deepEqual(await page.evaluate(()=>test633.entryChecks()),[true,false,true,false,true]);
  // On short displays these controls can be in different scroll viewports.
  await page.locator('[data-pcp-pfr="mode"]').tap({trial:true});
  await badge.tap({trial:true});
  assert((await page.screenshot()).length>1000);
  const layout=await page.locator('[data-pcp-pfr-btn]').evaluateAll(buttons=>buttons.every(b=>{
    const cell=b.parentElement,face=cell.querySelector('.evt-lend-face').getBoundingClientRect();
    const r=b.getBoundingClientRect(),lv=cell.querySelector('.lvl').getBoundingClientRect();
    return b.dataset.owner==='LocalName'+cell.dataset.uid.split(':')[1].slice(5)&&
      r.top>=face.bottom&&r.top>=lv.bottom&&r.height>=28&&b.scrollWidth<=b.clientWidth+1;
  }));
  if(process.env.PCP_SHOTS640)await page.screenshot({path:path.join(process.env.PCP_SHOTS640,'owners-'+page.context().browser().browserType().name()+'-'+page.viewportSize().width+'.png')});
  assert(layout);
  assert.equal(await page.locator('[data-uid^="f:guest1:"] [data-pcp-pfr-btn]').first().getAttribute('data-owner'),'LocalName1');
  // A cooldown title carries no lender. The live friend directory still does.
  await page.evaluate(()=>{
    window.Cloud.user={};
    const cell=document.querySelector('#evt-lend [data-uid^="f:guest1:"]');
    cell.querySelector('[data-pcp-pfr-btn]').remove();cell.title='6分钟';cell.classList.add('evt-lock');
    cell.querySelector('.lvl').textContent='6分钟';
  });
  await page.waitForFunction(()=>document.querySelector('#evt-lend .evt-lock [data-owner="LocalName1"]'));
  const search=page.locator('#evt-search');
  await search.fill('LocalName17');
  await page.waitForFunction(()=>document.querySelectorAll('[data-pcp-pfr-btn]').length===3);
  assert.equal(await page.locator('[data-owner="LocalName17"]').count(),3);
  await search.fill('');
  await page.waitForFunction(()=>document.querySelectorAll('[data-pcp-pfr-btn]').length===84);
  await badge.tap({trial:true});
  await badge.tap();
  assert.equal(await badge.textContent(),'💖');
  assert.equal(await page.evaluate(()=>test633.memo()),false);
  const saved=await page.evaluate(()=>store633.pcpPriorityFriends633);
  const hash=await page.evaluate(()=>PCP.inputHash('guest0'));
  assert.deepEqual(saved,{groups:[hash],mode:'prefer',labels:{[hash]:'LocalName0'}});
  assert.deepEqual(await page.locator('[data-uid^="f:guest0:"] [data-pcp-pfr-btn]').allTextContents(),['💖','💖','💖']);
  assert.equal(await page.evaluate(()=>gestures633),0);
  await page.locator('[data-pcp-pfr="mode"]').tap();
  assert.equal(await page.evaluate(()=>store633.pcpPriorityFriends633.mode),'only');
  await page.locator('[data-pcp-pfr="clear"]').tap();
  assert.equal(await badge.textContent(),'☆');
  await page.evaluate(saved=>browser.storage.local.set({pcpPriorityFriends633:saved}),saved);
  assert.equal(await badge.textContent(),'💖');
  assert.equal(await page.evaluate(()=>gestures633),0);
  assert.equal(await page.locator('[data-pcp-pfr="bar"]').count(),1);
  assert.deepEqual((await inspect(page)).saved[daily.key],['m6']);
  await page.waitForFunction(()=>post633?.priority?.groups?.length===1);
  // The worker posts before its reply. Resume only once the updated proposal is visible.
  await page.waitForFunction(()=>document.querySelector('.pm-chip')?.textContent.includes('优先好友'));
  await resume.tap();
  const v=await receipt(page,daily);
  assert.deepEqual(v.post.priority,{mode:'prefer',groups:[hash]});
  assert.match(v.chip,/💖 优先好友/);
  assert.match(v.chip,/补齐 5 位/);
  assert.doesNotMatch(v.chip,/f:guest|LocalName/);
  await close(page);
  assert.equal(await page.locator('[data-pcp-pfr-btn],[data-pcp-pfr]').count(),0);
}
async function fallback(page){
  await page.evaluate(()=>Object.defineProperty(navigator,'onLine',{configurable:true,value:false}));
  await scene(page,{...daily,loans:[]});
  await page.waitForFunction(()=>test633.status().message);
  const v=await inspect(page);
  assert.deepEqual(v.slots,['m6','m7','','','','']);
  assert.deepEqual(v.saved[daily.key],daily.own);
  assert.equal(v.post,null);
  await close(page);
  await page.evaluate(()=>{delete navigator.onLine;Cloud.friends.loaded=false});
  await scene(page,{...daily,detach:true});
  const retry=page.locator('[data-pcp-resume="1"]').first();
  await retry.waitFor({timeout:12000});
  assert.equal(await retry.innerText(),'继续换队');
  assert.match((await inspect(page)).chip,/好友列表未加载完成/);
  await page.evaluate(()=>Cloud.friends.loaded=true);
  await retry.tap();
  const r=await receipt(page,daily);
  assert(r.status.detached);
  assert.equal(r.post.offers,84);
  await close(page);
}
// Newer clients only choose a world team after receiving the public edition.
const isWorld633=c=>client?.id==='0640'&&(c.key==='wb'||c.key==='zone:493');
async function prepareWorld633(page,c){
  const {initWorld736,installBossTransport}=require('./world736-picker.ui.cjs');
  const shield=c.key==='wb';
  if(shield){
    const before=await page.evaluate(()=>saved633().eventTeams);
    await scene(page,c);
    await page.locator('.pm-chip').filter({hasText:'同步本期进度'}).waitFor();
    const blocked=await inspect(page);
    assert.deepEqual(blocked.saved,before);
    assert.equal(blocked.slots.filter(Boolean).length,0);
    assert(!blocked.status.done&&!blocked.status.running);
    await close(page);
  }
  await page.evaluate(initWorld736,shield?'first':'normal');
  await page.evaluate(()=>{
    const {Game}=client633,cache=JSON.parse(localStorage.getItem('pc-wb-snap'));
    const {n:ed,day}=PCP.worldState736(Game.S,cache);
    Game.S.wb={ed,day,n:1,used:{m40:true}};
    Game.save();
    test633.refresh();
    window.snap736=test633.snapshot;
  });
  await page.waitForFunction(phase=>test633.snapshot()?.world736?.stage===phase,shield?'shield':'capture');
  if(!shield)await installBossTransport(page);
}
async function runWorld633(page,c){
  const shield=c.key==='wb';
  await scene(page,{...c,worldLive:true,real:true});
  if(!shield){
    await page.waitForFunction(()=>test633.status().done&&!test633.status().running);
    const initial=await inspect(page);
    if(initial.status.message==='优势不足 · 沿用冒险队'){
      assert.equal(initial.saved[c.key],undefined);
      assert.equal(initial.slots.filter(Boolean).length,0);
      await page.locator('.pm-chip [data-pcp-resume="1"]').tap();
      await page.waitForFunction(()=>test633.status().message?.includes('已核对出战队伍'));
    }
  }
  const result=await receipt(page,c);
  assert.deepEqual(await page.evaluate(key=>client633.Game.S.eventTeams[key],c.key),result.slots);
  if(!shield)assert.deepEqual(await page.evaluate(()=>plans736.at(-1).team),result.slots);
  assert.deepEqual(await page.evaluate(()=>forbidden736),[]);
}
async function matrix(browser,engine,width,height){
  const run=async fn=>{
    const page=await open(browser,width,height);
    try{await fn(page);assert.deepEqual(page.errors,[])}
    finally{await page.close()}
  };
  await run(async page=>{
    await inject(page);
    await badges(page);
    await safety(page);
  });
  if(process.argv.includes('--pick-summary-only'))return;
  await run(async page=>{
    await inject(page);
    const c={key:'candy',attr:'cr-team',size:6,own:team(20),loans:[]};
    await page.evaluate(before=>{
      const g=client633.Game;
      g.S.eventTeams.candy=before;g.save();test633.refresh();
      window.moves655=[];
      document.addEventListener('pointerdown',e=>{
        const tile=e.target.closest?.('#evt-team .slot,#evt-pc .pc-cell');
        if(tile)moves655.push(tile.dataset.uid);
      },true);
    },c.own);
    c.own[3]='m26';
    await scene(page,c);
    const r=await receipt(page,c);
    assert.deepEqual(r.saved.candy,c.own);assert.deepEqual(r.slots,c.own);
    assert.deepEqual(await page.evaluate(()=>moves655),['m26'],'a single replacement may not clear the tail');
    await close(page);
  });
  if(process.argv.includes('--single-only'))return;
  await run(async page=>{await inject(page);await fallback(page)});
  await run(async page=>{
    await inject(page);
    await scene(page,{...daily,real:true});
    const v=await receipt(page,{...daily,real:true});
    assert(v.status.detached&&v.post.offers===84);
    await close(page);
  });
  await run(async page=>{
    await inject(page);
    for(const c of cases){
      if(isWorld633(c)){
        await prepareWorld633(page,c);
        await runWorld633(page,c);
        await close(page);
        continue;
      }
      await scene(page,c);
      if(c.manual)await page.locator('[data-pcp-resume="1"]').first().tap();
      await receipt(page,c);
      await close(page);
    }
    const result=await party(page);
    assert(result.result.ok&&result.fav&&!result.after&&result.mini&&result.scroll>0,JSON.stringify(result));
    assert.deepEqual(result.saved,result.wanted);
    assert.deepEqual(result.slots,result.wanted);
  });
  await run(async page=>{
    await inject(page);
    const themes={flooded:'Inondés',volcanic:'Volcaniques',crystal:'Cristaux',dark:'Obscurs',
      ancient:'Anciens',galleries:'Galeries',lush:'Luxuriants',industrial:'Industriels',
      frozen:'Gelés',ossuary:'Ossuaire',hideout:'Repaire',meteor:'Météorite'};
    let n=0;
    for(const [key,label] of Object.entries(themes)){
      await page.evaluate(key=>{
        const E=client633.Game;
        E.S.under.next[0]=key;E.save();test633.refresh();
      },key);
      await page.waitForFunction(key=>test633.theme()===key,key);
      const c=ug(0,label,10+3*(n++%2));
      await scene(page,c);
      await receipt(page,c);
      assert.equal(await page.evaluate(()=>test633.read().b),key);
      await close(page);
    }
  });
  await run(batch);
  console.log('PASS VX633B '+engine+' '+width+'x'+height+' 12 scenes, 12 UG themes, real daily worker, 84 offers, manual/auto/offline/retry, priority taps, 25 misses, 0 page errors');
}
module.exports={open,inject,scene,close,receipt,cases,daily,party,isWorld633,prepareWorld633,runWorld633};
if(require.main===module)(async()=>{
  for(const engine of ['chromium','firefox']){
    const browser=await play[engine].launch({headless:true});
    try{
      for(const [w,h] of [[390,844],[1280,800],[820,1180]])await matrix(browser,engine,w,h);
    }finally{await browser.close()}
  }
})().catch(e=>{console.error(e);process.exitCode=1});
