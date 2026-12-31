'use strict';
// Official settings, trusted Playwright input and isolated synthetic profiles.
// Only the activity card, worker delivery and the planner's save timing are fixtures.
const fs=require('node:fs'),cp=require('node:child_process'),assert=require('node:assert/strict');
const {app,host,gameFile,document677}=require('./boss677.browser-fixture.cjs');
const pw=require(process.env.PCP_PLAYWRIGHT||'playwright'),base=process.argv.includes('--baseline');
const dir=process.env.CHROME515||'chrome';
const src=base?cp.execFileSync('git',['show','b6f042ce:chrome/game.js'],{windowsHide:true,encoding:'utf8',maxBuffer:8e6}):fs.readFileSync(dir+'/game.js','utf8');
const helper=src.slice(src.indexOf('  function gain706'),src.indexOf('  function showTower()'));
assert.ok(helper.includes('function check706('));
const html=document677({live:true,plain:true}).split('<script>('+ 'async function battle')[0];
function fixtures(){
  const g=client677.Game;g.load();
  const open=document.querySelector('#options-btn'),root=document.querySelector('#screen-raid');
  root.classList.add('active');
  const card=document.createElement('div');root.appendChild(card);
  card.innerHTML='<button data-tw-go></button><div data-switch635></div>';
  const note=card.lastElementChild;
  const log={jobs:0,stopped:0,go:0,open:0,clicks:0,writes:0,errors:[],reads:0};
  const original=g.save.bind(g);
  g.save=()=>{log.writes++;return original()};
  open.onclick=()=>{log.open++;client677.Options.open()};
  card.firstElementChild.onclick=()=>log.go++;
  document.addEventListener('click',e=>{if(!e.isTrusted&&e.target.closest?.('[data-sw=autoswitch]'))log.clicks++},true);
  window.ctx708={log,root,card,note,g,open,reset(){
    stop706();manual706=false;handled706='';note.textContent='';
    Object.assign(window,{paused:false,blocked708:false,hidden708:false,fault708:false,offline708:false});
    tabOwner.blocked=false;root.classList.add('active');card.firstElementChild.disabled=false;
    if(!card.isConnected)root.appendChild(card);
    g.S.autoSwitch=false;
    this.snap={seed:{id:33,since:7},autoSwitch:false,team:'A'};
    this.reading=false;this.raw=saveRaw='current';
    this.worker=null;this.initial={...log};
  },async start(key='test'){
    return check706('tower',card,this.snap,key,{},x=>x.team==='A'&&!card.firstElementChild.disabled,()=>true);
  },result(){return this.worker.onmessage({data:{t:'result'}})},
  deliver(state=true){
    this.reading=false;saveRaw=this.raw;
    this.snap={...this.snap,autoSwitch:state};
    window.dispatchEvent(new Event('pcp-save-ready'));
  },read(){
    const d={pending:!!pending706,manual:!!manual706,opened:!!document.querySelector('#modal-root.open'),
      native:g.S.autoSwitch,note:note.textContent,errors:log.errors};
    for(const k of Object.keys(log))if(typeof log[k]==='number')d[k]=log[k]-this.initial[k];
    return d;
  }};
}
async function run(b,width){
  const p=await b.newPage({viewport:{width,height:width===390?844:width===820?1180:800},hasTouch:true,serviceWorkers:'block'});
  p.setDefaultTimeout(7500);
  const errors=[];p.on('pageerror',e=>errors.push(e.message.slice(0,120)));
  try{
    await p.route('**/*',r=>r.request().url()===host?r.fulfill({body:html,contentType:'text/html'}):
       r.request().url()===gameFile?r.fulfill({body:app,contentType:'text/javascript'}):r.abort());
    await p.goto(host);
    await p.evaluate(fixtures);
    await p.addScriptTag({path:dir+'/core.js'});
    await p.addScriptTag({content:[
      'const NativeObserver=MutationObserver,cleanup588=()=>{},onGlobal588=(el,ev,fn,o)=>{el.addEventListener(ev,fn,o);return ()=>el.removeEventListener(ev,fn,o)};',
      'const dead=()=>!!window.blocked708,tabOwner={},conflict103=()=>!!window.fault708,saving110=()=>!!window.offline708;',
      'const B={runtime:{getURL:p=>p}},snapshot20=()=>ctx708.reading?null:ctx708.snap,swallow588=tag=>ctx708.log.errors.push(tag);',
      'const rawSave=()=>ctx708.raw,offerSave=()=>{ctx708.log.reads++};let saveRaw;',
      'const createPCPWorker=async()=>ctx708.worker={postMessage(){ctx708.log.jobs++},terminate(){ctx708.log.stopped++}};',
      'Object.defineProperty(document,"hidden",{configurable:true,get:()=>!!window.hidden708});',
      helper
    ].join('\n')});
    const reset=()=>p.evaluate(()=>ctx708.reset()),read=()=>p.evaluate(()=>ctx708.read());
    const closed=()=>p.waitForFunction(()=>!document.querySelector('#modal-root.open')&&!document.querySelector('.opt-modal'));
    const open=async()=>{
      await p.evaluate(()=>ctx708.open.click());
      const dialog=p.locator('#modal-root .opt-modal');await dialog.waitFor({state:'attached'});
      if(!await dialog.locator('[data-sw=autoswitch]').count())await dialog.locator('[data-p=general]').evaluate(el=>el.click());
      const toggle=dialog.locator('[data-sw=autoswitch]');
      await toggle.waitFor({state:'visible'});return toggle;
    };
    const close=async()=>{await p.locator('#modal-root .opt-modal .dc-x').evaluate(el=>el.click());await closed()};
    for(const key of ['Enter','Space','tap']){
      await reset();
      await p.evaluate(()=>{ctx708.g.S.autoSwitch=true;ctx708.snap.autoSwitch=true});
      const toggle=await open();
      if(key==='tap')await toggle.tap();
      else{await toggle.focus();await p.keyboard.press(key)}
      assert.equal(await toggle.getAttribute('aria-checked'),'false',key);
      await close();await p.evaluate(async()=>{ctx708.deliver(false);await ctx708.start('after manual');if(pending706)await ctx708.result()});
      const d=await read(),reopened=base&&key!=='tap';
      assert.equal(d.jobs,+reopened,key+' queued '+JSON.stringify(d));
      assert.equal(d.native,reopened,key+' reversed '+JSON.stringify(d));
      assert.equal(d.go,0);assert.deepEqual(d.errors,[]);
      console.log(base?'BASE':'PASS',b.browserType().name(),width,key,'turned back on:',d.native);
    }
    await reset();await p.evaluate(async()=>{await ctx708.start();window.reply708=ctx708.result()});
    await p.waitForFunction(()=>ctx708.log.clicks>ctx708.initial.clicks);await closed();
    const early=await read();
    assert.equal(early.clicks,1);assert.equal(early.native,true);
    assert.equal(!!early.note,base,'success before a confirmed save '+JSON.stringify(early));
    console.log(base?'BASE':'PASS',b.browserType().name(),width,'premature success:',!!early.note);
    if(base)return;
    await p.evaluate(()=>ctx708.deliver());await p.evaluate(()=>reply708);
    const ok=await read();assert.ok(ok.note);assert.equal(ok.pending,false);assert.equal(ok.go,0);
    assert.equal(ok.clicks,1);assert.equal(ok.writes,1);assert.deepEqual(ok.errors,[]);
    for(const reason of ['late error','duplicate','save started','save already queued']){
      await reset();
      await p.evaluate(async reason=>{
        const q=ctx708;
        await q.start();
        if(reason.startsWith('save')){
          q.reading=true;q.raw='unrelated xp';
          if(reason==='save already queued')saveRaw=q.raw;
        }
        window.reply708=q.result();
        if(reason==='late error')q.worker.onerror?.(new Event('error'));
        if(reason==='duplicate')q.worker.onmessage?.({data:{t:'result'}});
        if(reason.startsWith('save'))q.deliver(false);
      },reason);
      await p.waitForFunction(()=>ctx708.log.clicks>ctx708.initial.clicks||!pending706);
      await closed();await p.evaluate(()=>ctx708.deliver());await p.evaluate(()=>reply708);
      const d=await read();
      assert.equal(d.clicks,1,reason+' '+JSON.stringify(d));assert.equal(d.stopped,1,reason);
      assert.equal(d.open,1,reason);assert.ok(d.note,reason);assert.equal(d.go,0,reason);
    }
    // A player's choice applies to this trainer. A different trainer should
    // get an independent comparison even if the same page is still open.
    await reset();await p.evaluate(async()=>{await ctx708.start();window.reply708=ctx708.result()});
    await p.waitForFunction(()=>ctx708.log.clicks>ctx708.initial.clicks);await closed();
    const changed=await open();await changed.focus();await p.keyboard.press('Enter');await close();
    await p.evaluate(async()=>{
      const q=ctx708;await reply708;q.deliver(false);
      await q.start('changed party');
    });
    const afterManual=await read();
    assert.ok(afterManual.manual);assert.equal(afterManual.native,false);
    assert.equal(afterManual.jobs,1);assert.equal(afterManual.pending,false);assert.equal(afterManual.note,'');
    await p.evaluate(async()=>{
      const q=ctx708;
      q.snap={...q.snap,seed:{id:33,since:88}};await q.start('new trainer');
      if(pending706)window.reply708=q.result();
    });
    await p.waitForFunction(()=>ctx708.log.clicks>ctx708.initial.clicks+1||!pending706);await closed();
    await p.evaluate(()=>ctx708.deliver());await p.evaluate(()=>reply708);
    const independent=await read();
    assert.equal(independent.jobs,2);assert.equal(independent.clicks,2);assert.ok(independent.note);
    assert.equal(independent.go,0);assert.deepEqual(independent.errors,[]);
    // A new, unread native save can land while Options.open() is mounting.
    await reset();
    await p.evaluate(async()=>{
      const q=ctx708;
      q.open.addEventListener('click',()=>{q.raw='fresh roster'},{once:true});
      await q.start();await q.result();
    });
    await closed();
    const duringMount=await read();
    assert.equal(duringMount.clicks,0);assert.equal(duringMount.open,1);
    assert.equal(duringMount.native,false);assert.equal(duringMount.note,'');assert.equal(duringMount.go,0);
    await reset();
    await p.evaluate(async()=>{await ctx708.start();await ctx708.result();await ctx708.start()});
    const miss=await read();assert.equal(miss.note,'');assert.equal(miss.clicks,1);assert.equal(miss.jobs,1);assert.equal(miss.go,0);
    await reset();await p.evaluate(()=>ctx708.start());
    const own=await open();await p.evaluate(()=>ctx708.result());
    assert.equal(await own.getAttribute('aria-checked'),'false');
    assert.equal((await read()).opened,true);await close();
    for(const field of ['paused','hidden708','blocked708','fault708','offline708','other-tab','team','owner','started','new activity','detached','left']){
      await reset();
      await p.evaluate(async f=>{
        const q=ctx708;await q.start();
        if(f==='other-tab')tabOwner.blocked=true;
        else if(f==='team')q.snap={...q.snap,team:'B'};
        else if(f==='owner')q.snap={...q.snap,seed:{id:33,since:8}};
        else if(f==='started')q.card.firstElementChild.disabled=true;
        else if(f==='new activity')q.snap={...q.snap,story:{activity:'event'}};
        else if(f==='detached')q.card.remove();
        else if(f==='left')q.root.classList.remove('active');
        else window[f]=true;
        if(f==='hidden708')document.dispatchEvent(new Event('visibilitychange'));
        await q.result();
      },field);
      const d=await read();
      assert.equal(d.open,0,field);assert.equal(d.clicks,0,field);assert.equal(d.pending,false,field);
      assert.equal(d.go,0);assert.deepEqual(d.errors,[]);
    }
    await reset();
    await p.evaluate(async()=>{await ctx708.start();window.reply708=ctx708.result()});
    await p.waitForFunction(()=>ctx708.log.clicks>ctx708.initial.clicks);await closed();
    await p.evaluate(()=>{ctx708.snap={...ctx708.snap,seed:{id:6,since:7}};ctx708.deliver()});
    await p.evaluate(()=>reply708);
    assert.equal((await read()).note,'','new owner receipt');
    assert.deepEqual(errors,[]);assert.deepEqual((await read()).errors,[]);
    console.log('PASS',b.browserType().name(),width,'real settings, delayed/missing receipt, player modal, cancellation, no battle');
  }finally{await p.close()}
}
(async()=>{
  const b=await pw[process.env.ENGINE407||'chromium'].launch({headless:true});
  try{for(const width of (process.env.WIDTH708||'390,820,1280').split(',').map(Number))await run(b,width)}
  finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
