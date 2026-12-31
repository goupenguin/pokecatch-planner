'use strict';
// Real pension handlers and bloc renderer from a pinned offline client. Fixtures
// are disposable. External requests are blocked by the shared page harness.
const assert=require('node:assert/strict'),path=require('node:path');
process.env.PCP_CLIENT||='0640';
const pw=require(process.env.PCP_PLAYWRIGHT||'playwright');
const {open}=require('./vx633-all-teamswitch-matrix.test.cjs');
const {setupPension710}=require('./pen710-feed.ui.cjs');
const old=process.argv.includes('--baseline758'),out=process.env.PCP_SHOTS;
const ext=path.resolve(process.env.PCP_EXT758||'chrome');
const hint='[data-pcp=bloc758]';
async function setup(){
  const a=client633,g=a.Game,s=g.S,day=a.Raids.dateKey();
  const bloc={day,boss:71,taste:'atk'};
  localStorage.setItem('pokecatch.dayfile',JSON.stringify({day,candy:'fire',bloc}));
  a.Cloud={...a.Cloud,user:{},bloc:{day:async()=>({data:bloc})}};
  await a.BlocBoss.loadDay();
  const activate=id=>{
    document.querySelectorAll('.screen.active').forEach(n=>n.classList.remove('active'));
    document.getElementById('screen-'+id).classList.add('active');window.screen633=id;
  };
  const money=()=>Object.fromEntries(Object.keys(s.bloc.last.items).map(k=>[k,g.itemCount(k)]));
  const party=[73831,132,36,383,486,716,250,184,376,248,26,25];
  s.mons=party.map((id,i)=>({id,uid:'p'+i,rank:5,level:100,reg:'kanto',shiny:i===1,xp:0}));
  s.team=['p11'];s.eventTeams={bloc:s.mons.slice(0,10).map(m=>m.uid)};
  s.bloc={ignoreLock:true,played:null,last:null,best:-1};
  s.pension={pts:44000,lvSeen:8,mons:[],eggs:[],tick:g.time(),laid:0,supIn:1};
  s.items={};g.save();
  a.App.show=id=>{window.screen633=id};
  window.go758=()=>{
    activate('raid');
    a.Screens.raid.open('bloc');a.Screens.raid.enter();a.Screens.raid.render();
  };
  window.pen758=()=>{
    a.Screens.raid.leave();activate('pension');
    a.Screens.pension.enter();a.Screens.pension.render();
  };
  a.App.refresh=()=>a.Screens[screen633].render();
  const trace=window.bloc758={attacks:0,moves:0,paid:money};
  for(const [object,key] of [[g,'toPension'],[g,'swapPension'],[a.BlocBoss,'attack']]){
    const fn=object[key];object[key]=function(...args){
      trace[key==='attack'?'attacks':'moves']++;return fn.apply(this,args);
    };
  }
  go758();
  if(!document.querySelector('[data-bb-go]'))throw Error('initial bloc '+document.querySelector('#raid-root').innerText.slice(-240));
}
// The last capture listener stands in for the native commit during negative
// controls. Vary the read receipt without changing the official save.
function boundaries(){
  const read=Storage.prototype.getItem,confirm=window.confirm;
  const cell=document.querySelector('#pen-grid [data-uid=p0]');
  const cases={},key=client633.CONFIG.SAVE_KEY,base=saved633();
  let hits=0,passed=0,value;
  const record=e=>{passed++;e.stopImmediatePropagation();e.preventDefault()};
  try{
    cell.addEventListener('click',record,true);
    window.confirm=()=>{hits++;return false};
    Storage.prototype.getItem=function(k){return k===key?value:read.call(this,k)};
    for(const name of ['partial','wire','other','filled','owner','since','future','expired','day','bad','duplicate','empty','party','changed']){
      const s=structuredClone(base),r=s.bloc.last;
      r.at=Date.now()-10;
      if(name==='partial')r.team.length=2;
      if(name==='other')r.team.shift();
      if(name==='filled')s.eventTeams.bloc[0]='p10';
      if(name==='owner')s.trainer.id++;
      if(name==='since')s.trainer.since++;
      if(name==='future')r.at+=60000;
      if(name==='expired')r.at-=152000;
      if(name==='day')r.day=s.bloc.played=PCP.ugDate(r.at-86400000);
      if(name==='bad')r.at='recent';
      if(name==='duplicate')r.team[1]=r.team[0];
      if(name==='empty')r.team=[];
      if(name==='party')s.team.push('p0');
      if(name==='changed')window.confirm=()=>{hits++;value=null;return true};
      value=JSON.stringify(name==='wire'?client633.SaveWire.pack(s):s);
      hits=passed=0;cell.click();cases[name]=[hits,passed];
    }
  }finally{
    cell.removeEventListener('click',record,true);
    Storage.prototype.getItem=read;window.confirm=confirm;
  }
  return cases;
}
async function run(browser,name,w,h){
  const p=await open(browser,w,h),dialogs=[];
  let accept=false;
  p.on('dialog',async d=>{dialogs.push(d.message());if(accept)await d.accept();else await d.dismiss()});
  const click=async sel=>w<1000?p.locator(sel).first().tap():p.locator(sel).first().click();
  const cell=u=>'#pen-grid .pc-cell[data-uid="'+u+'"]';
  const read=()=>p.evaluate(()=>({
    last:saved633().bloc.last,loot:bloc758.paid(),team:saved633().eventTeams.bloc,
    guests:saved633().pension.mons.map(r=>r.mon.uid),moves:bloc758.moves,attacks:bloc758.attacks
  }));
  const shot=async label=>{
    if(!out)return;
    // The drawer is initially at zero opacity although hit testing succeeds.
    if(label==='missing'||label==='next')await p.waitForFunction(()=>{
      const pane=document.querySelector('#bloc-root')?.closest('.rh-pane');
      return pane&&Number(getComputedStyle(pane).opacity)===1&&!document.querySelector('#toasts > *');
    });
    await p.screenshot({path:path.join(out,['bloc758',name,w,label].join('-')+'.png')});
  };
  try{
    await p.evaluate(setupPension710);
    await p.evaluate(setup);
    for(const file of require(path.join(ext,'manifest.json')).content_scripts[0].js)
      await p.addScriptTag({path:path.join(/^(game|core)\.js$/.test(file)?ext:'chrome',file)});
    await p.waitForFunction(()=>!!window.__pcpFastSave?.(['stats'])?.stats);
    await click('#bloc-root [data-bb-go]');
    const first=await read();
    assert.equal(first.attacks,1);assert.equal(first.last.team.length,10);
    assert.deepEqual(first.last.items,first.loot);
    if(w===390){
      // Leave during an actual reward flight. In the stock client a detached
      // drop can still finish against the disposed stage and read gotN.
      await p.waitForFunction(()=>document.querySelector('#bloc-root .bb-drop')?.getAnimations().some(a=>a.playState==='running'));
      await p.evaluate(()=>{
        window.drops758=[...document.querySelectorAll('#bloc-root .bb-drop')].flatMap(e=>e.getAnimations());
        pen758();
      });
      const pending=await p.evaluate(()=>drops758.filter(a=>a.playState==='running'||a.pending).length);
      assert.equal(pending,0,'leaving the raid must retire the departed stage’s reward callbacks');
    }else await p.evaluate(()=>pen758());
    await p.waitForSelector('[data-pcp-pen-ditto678]:enabled');
    await click(cell('p0'));
    const cancelled=await read();
    if(old){
      assert.deepEqual(cancelled.guests,['p0']);assert.equal(dialogs.length,0);
      assert.deepEqual(cancelled.last,first.last);
      console.log('BASELINE',name,w,'first tap moved Groudon, no confirmation');return;
    }
    assert.deepEqual(cancelled,first,'cancel must precede the native move');
    assert.match(dialogs.at(-1),/原始固拉多.*结算.*下场要补位/s);
    const seconds=Number(dialogs.at(-1).match(/最多还要等 (\d+) 秒/)?.[1]);
    assert(seconds>0&&seconds<=152,'show a bounded wait even if a knockout ends the replay sooner');
    assert.equal(dialogs.length,1);
    const cases=await p.evaluate(boundaries);
    for(const [name,v] of Object.entries(cases))
      assert.deepEqual(v,['partial','wire','changed'].includes(name)?[1,0]:[0,1],name);
    await click('[data-pcp-pen-ditto678]');
    await p.waitForFunction(()=>document.querySelector('[data-pcp-pen-status678]')?.textContent.includes('已暂停一键放入'));
    assert.deepEqual(await read(),first,'the planner must not click through');
    await shot('quick');
    await click(cell('p1'));
    assert.equal(dialogs.length,1,'picking a position is safe');
    await click('#pen-sup [data-put=sup]');
    assert.equal(dialogs.length,2);
    assert.match(dialogs.at(-1),/异色百变怪/);
    assert.deepEqual(await read(),first);
    await click('#pen-res [data-put=res]');
    assert.equal(dialogs.length,3);
    assert.deepEqual(await read(),first);
    await click(cell('p1'));
    await click('#pen-sup [data-help]');
    const row='.pen-helps .ach-row[data-in=p1]';
    await p.waitForSelector(row);
    await click(row);
    assert.equal(dialogs.length,4,'direct support change');
    await p.locator(row).press('Enter');
    assert.equal(dialogs.length,5,'keyboard support change');
    await p.locator(row).evaluate(el=>el.dispatchEvent(new CustomEvent('pen-drop',{bubbles:true,detail:{uid:'p1'}})));
    assert.equal(dialogs.length,6,'support drop');
    await click('.pen-helps .dc-x');
    await p.waitForSelector('.pen-helps',{state:'detached'});
    assert.deepEqual(await read(),first);
    if(w===1280){
      const source=p.locator(cell('p0')),target=p.locator('#pen-res .pen-guest.free').first();
      await source.evaluate(el=>el.scrollIntoView({block:'center',behavior:'instant'}));
      const from=await source.boundingBox(),to=await target.boundingBox();
      await p.mouse.move(from.x+from.width/2,from.y+from.height/2);
      await p.mouse.down();
      await p.mouse.move(to.x+to.width/2,to.y+to.height/2,{steps:6});
      await p.waitForSelector('#pen-res .drop-over');
      await p.mouse.up();
      await p.waitForFunction(()=>!document.querySelector('.mon-sorting,.dragging,.drop-over'));
      assert.equal(dialogs.length,7,'PC drag');
      assert.deepEqual(await read(),first);
    }
    const beforeSwap=dialogs.length;
    await p.evaluate(()=>{
      const {Game:g,Screens}=client633;
      g.S.pension.mons=[10,11,12,13].map(id=>({mon:{id,uid:'resident'+id,level:20,reg:'kanto',xp:0},candy:0}));
      g.save();Screens.pension.render();
    });
    await click(cell('p0'));
    assert.equal(dialogs.length,beforeSwap,'full pension selection only');
    await click('#pen-res .pen-guest.swap[data-take]');
    assert.equal(dialogs.length,beforeSwap+1,'guest exchange');
    assert.equal((await read()).moves,0);
    await click(cell('p0'));
    await p.evaluate(()=>{
      const {Game:g,Screens}=client633;
      g.S.pension.mons=[];g.save();Screens.pension.render();
    });
    accept=true;
    await click(cell('p0'));
    const moved=await read();
    assert.equal(moved.moves,1);
    assert.deepEqual(moved.guests,['p0']);
    assert.deepEqual(moved.last,first.last);assert.deepEqual(moved.loot,first.loot);
    await p.evaluate(()=>go758());
    await p.waitForSelector(hint);
    assert.match(await p.locator(hint).innerText(),/下场.*缺 1 只/);
    await p.locator(hint).evaluate(el=>el.scrollIntoView({block:'center',behavior:'instant'}));
    const fit=await p.locator(hint).evaluate(el=>{
      const r=el.getBoundingClientRect(),eye=el.closest('.bb-eye');
      return r.left>=0&&r.right<=innerWidth&&r.top>=0&&r.bottom<=innerHeight&&
        eye.scrollWidth<=eye.clientWidth+1&&document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)===el;
    });
    assert.ok(fit,'missing count must be visible');
    await shot('missing');
    if(process.argv.includes('--replay758')&&w===390){
      // Let the real clock elapse off-screen, with no fake timers or new attack.
      await p.evaluate(()=>pen758());
      await p.waitForFunction(()=>client633.Game.time()-saved633().bloc.last.at>=152000,null,{timeout:164000,polling:1000});
      const beforeExpiry=dialogs.length;
      accept=false;
      await click(cell('p3'));
      assert.equal(dialogs.length,beforeExpiry,'no expired confirmation');
      assert.equal((await read()).moves,2,'normal guest click after expiry');
      await p.evaluate(()=>{
        const {Game:g}=client633;
        if(g.fromPension('p3').error)throw Error('restore synthetic guest');
      });
      await p.evaluate(()=>go758());
      await p.waitForSelector('#bloc-root [data-bb-go]:enabled');
      await p.waitForSelector(hint);
      await p.locator(hint).evaluate(el=>el.scrollIntoView({block:'center',behavior:'instant'}));
      await shot('next');
      assert.equal((await read()).moves,2);assert.equal((await read()).attacks,1);
      assert.deepEqual((await read()).loot,first.loot);
      console.log('PASS',name,w,'native replay expired, full rewards, next attack available with 9');
    }
    await p.evaluate(()=>{
      const old=document.querySelector('[data-pcp=bloc758]');
      const observer=new MutationObserver(records=>{window.redraw758+=records.length});
      window.redraw758=0;
      observer.observe(old.parentElement,{childList:true,subtree:true,characterData:true});
      window.same758=()=>old.isConnected&&redraw758===0;
      for(let i=0;i<24;i++)dispatchEvent(new Event('pcp-save-ready'));
    });
    await p.waitForTimeout(340);
    assert.ok(await p.evaluate(()=>same758()),'unchanged view must not redraw');
    await p.evaluate(()=>{
      const a=client633;
      a.Screens.raid.leave();
      a.Game.S.eventTeams.bloc.push('p10');a.Game.save();go758();
    });
    await p.waitForFunction(()=>document.querySelectorAll('#bloc-root .bb-tile:not(.free)').length===10);
    await p.waitForTimeout(300);
    assert.equal(await p.locator(hint).count(),0,'full team');
    assert.equal((await read()).attacks,1,'no second attack');
    assert.deepEqual((await read()).last,first.last);
    assert.deepEqual(p.errors,[]);
    console.log('PASS',name,w,'guard, native continuation, unchanged loot and next roster');
  }catch(e){
    await shot('failure');
    console.error(await p.evaluate(()=>({
      screen:window.screen633,why:client633.BlocBoss.why(),status:document.querySelector('[data-pcp-pen-status678]')?.textContent,
      grid:[...document.querySelectorAll('#pen-grid .pc-cell')].slice(0,4).map(x=>[x.dataset.uid,x.className]),
      raid:document.querySelector('#raid-root').innerText.slice(-240),
      actions:[...document.querySelectorAll('#bloc-root button')].map(b=>b.textContent)
    })),dialogs);
    throw e;
  }finally{await p.close()}
}
let done=false;
process.once('beforeExit',()=>{if(!done&&!process.exitCode)process.exitCode=1});
(async()=>{
  for(const engine of process.env.ENGINE407?[process.env.ENGINE407]:['chromium','firefox']){
    const b=await pw[engine].launch({headless:true});
    try{for(const [w,h] of [[390,844],[820,1180],[1280,800]])await run(b,engine,w,h)}
    finally{await b.close()}
  }
  done=true;
})().catch(e=>{console.error(e);process.exitCode=1});
