'use strict';
// Offline 0.6.41 game. The native click handlers and save format are unchanged.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const pw=require(process.env.PCP_PLAYWRIGHT||'playwright');
const {open}=require('./vx633-all-teamswitch-matrix.test.cjs');
const {setupPension710}=require('./pen710-feed.ui.cjs');
const root=path.resolve('chrome');
async function run(browser,mode){
 const page=await open(browser,390,844);
 try{
  await page.evaluate(setupPension710);
  await page.evaluate(mode=>{
    const a=client633,g=a.Game,s=g.S;
    const mon=(id,uid)=>({uid,id,level:82,rank:5,reg:'kanto',shiny:true,xp:0});
    const residents=mode.startsWith('put')?[]:[mon(25,'first'),mon(54,'second')];
    s.mons.unshift(mon(132,'helper'));
    s.pension={pts:2500,lvSeen:4,supIn:1,mons:residents.map(m=>({mon:m,at:g.time(),candy:0})),eggs:[],tick:g.time(),egg:0,laid:0};
    g.save();a.Screens.pension.render();
    window.log893={take:0,put:0,start:0};
    document.addEventListener('click',e=>{
      if(e.target.closest('#pen-res [data-take]'))log893.take++;
      if(e.target.closest('#pen-grid .pc-cell'))log893.put++;
      if(e.target.closest('#evt-go,[data-cr-go]')){e.stopImmediatePropagation();e.preventDefault();log893.start++}
    },true);
  },mode);
  for(const file of require(path.join(root,'manifest.json')).content_scripts[0].js){
    if(file!=='game.js'){await page.addScriptTag({path:path.join(root,file)});continue}
    const code=fs.readFileSync(path.join(root,file),'utf8').replace('  pullPension728=withdrawFromPension678;',
      '$& window.guard893={tabOwner,autoTake,autoFree,control20,withdrawFromPension678,depositToPension678,active:()=>AUTO.who};');
    await page.addScriptTag({content:code});
  }
  await page.waitForFunction(()=>window.guard893?.tabOwner.tick()&&document.querySelector('[data-pcp-pen-ditto678]'));
  // Keep the second native tile out of view until the next trusted gesture.
  // This models a delayed game redraw between two acknowledged withdrawals.
  const gesture=mode.replace(/^take-/,'');
  if(['key','pause','touch'].includes(gesture))await page.evaluate(()=>{
    const pending=()=>document.querySelector('#pen-res [data-take="second"]');
    const hide=()=>pending()?.remove();
    if(!pending())throw Error('second tile missing before delay');
    hide();
    const obs=new MutationObserver(hide);
    obs.observe(document.getElementById('screen-pension'),{subtree:true,childList:true});
    const seen=e=>{
      if(!e.isTrusted)return;
      log893.gesture=e.type;
      obs.disconnect();
      client633.Screens.pension.render();
    };
    document.addEventListener('pointerdown',seen,{once:true,capture:true});
    document.addEventListener('keydown',seen,{once:true,capture:true});
  });
  const operation=page.evaluate(async mode=>{
    const api=guard893,s=PCP.slim(saved633(),{client640:true,client641:true});
    const m=s.mons.filter(x=>x.w==='pension').map(x=>({u:String(x.u),i:x.i,s:+!!x.s}));
    const day=PCP.ugDate(),owner=PCP.ugOwner(s);
    const first=document.querySelector('#pen-res [data-take]');
    const name=mode.replace(/^(put|take)-/,'');
    let hold=name==='busy'?api.autoTake('set-team',30000):null;
    if(name==='busy'&&!hold)throw Error('fixture failed to take control');
    if(name==='lost')api.tabOwner.leave();
    if(name==='offline')Object.defineProperty(navigator,'onLine',{value:false,configurable:true});
    if(name==='wild'){
      const g=client633.Game;
      g.S.adv={battle:{kind:'wild',enemies:[{shiny:true}]}};
      g.save();
    }
    if(name==='modal'){
      const dialog=document.body.appendChild(document.createElement('dialog'));
      dialog.showModal();
    }
    if(['interrupt','leave','superseded'].includes(name)){
      if(!first)throw Error('expected resident');
      first.addEventListener('click',()=>{
        if(name==='leave')api.tabOwner.leave();else api.control20.interrupt('interrupted');
        if(name==='superseded')hold=api.autoTake('set-team',30000);
      },{capture:true,once:true});
    }
    const result=mode.startsWith('put')?
      await api.depositToPension678([s.mons.find(x=>x.u==='helper')],'辅助位',{seed:s.seed,day,modern:true,client641:true}):
      await api.withdrawFromPension678(m.map(x=>x.u),{members:m,day,owner});
    const active=api.active(),stillHeld=hold&&api.control20.valid(hold);
    if(hold)api.autoFree('set-team',hold);
    return {mode,active,stillHeld,result,log:log893,actual:saved633().pension.mons.map(x=>x.mon.uid)};
  },mode);
  if(['key','pause','touch'].includes(gesture)){
    await page.waitForFunction(()=>log893.take>=1,null,{timeout:2600});
    assert.equal(await page.evaluate(()=>guard893.active()),'pension','gesture arrives while waiting for the second tile');
    if(gesture==='key')await page.keyboard.press('Shift');
    else if(gesture==='pause')await page.locator('[data-pcp=pause]').tap();
    else await page.touchscreen.tap(3,450);
    if(gesture==='pause')assert.equal(await page.evaluate(()=>localStorage.getItem('pcpPaused')),'1');
    assert.equal(await page.evaluate(()=>log893.gesture),gesture==='key'?'keydown':'pointerdown');
  }
  const result=await operation;
  const ok=mode.endsWith('-ok'),put=mode.startsWith('put'),partial=/interrupt|leave|superseded|key|pause|touch/.test(mode);
  console.log('OBS',mode,JSON.stringify(result));
  assert.equal(result.log.start,0);
  assert.equal(result.result.ok,ok);
  assert.equal(result.log.take,put?0:ok?2:partial?1:0);
  assert.equal(result.log.put,put&&ok?1:0);
  assert.equal(result.actual.length,put?(ok?1:0):ok?0:partial?1:2);
  if(/busy|superseded/.test(mode))assert.equal(result.stillHeld,true);
  else assert.equal(result.active,'');
  assert.deepEqual(page.errors,[]);
 }finally{await page.close()}
}
(async()=>{
 const b=await pw[process.env.ENGINE407||'chromium'].launch({headless:true}),failed=[];
 try{
  for(const mode of process.argv.length>2?process.argv.slice(2):['take-key','take-touch','take-pause','put-busy','take-busy','take-interrupt','take-leave','put-lost','take-lost','put-offline','take-offline','put-wild','take-wild','put-modal','take-modal','take-superseded','put-ok','take-ok']){
    try{await run(b,mode)}catch(e){console.error('FAIL',mode,e);failed.push(mode)}
  }
  assert.deepEqual(failed,[]);
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
