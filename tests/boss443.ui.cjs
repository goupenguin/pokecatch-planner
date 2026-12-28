'use strict';
// Offline Playwright, synthetic snapshots only. Run from the repository root.
// PCP_PLAYWRIGHT may point to an installed playwright package. Same dependencies on both sides.
const fs=require('node:fs'),assert=require('node:assert/strict'),{execFileSync}=require('node:child_process');
const play=require(process.env.PCP_PLAYWRIGHT||'playwright');
const baseline=execFileSync('git',['show','bc8b4241c5209b03e24688922ecf5aba0a17fe33:chrome/app.js'],{encoding:'utf8',maxBuffer:16000000,windowsHide:true});
function probe(){
  TAB='bosses';BOPEN='';
  const snap=PCP.slim({trainer:{id:22,since:11},mons:Array.from({length:60},(_,i)=>({id:i+1,uid:i+2,level:100,rank:5})),
    team:[2,3,4,5,6,7],adv:{chapter:0,unlocked:101,badges:{},gifts:{}},mega:{g:{},s:{}}});
  const all=Array.from({length:721},(_,i)=>i+1);
  function load(caught,shiny=[],best=0,done=false,roam={}){
    SNAP={...snap,dexCaught:caught,dexShiny:shiny,elite:{[C.bossZone(144)]:{r:{t:best},cx:{caught:done}}},roam};
    SH=C.shinyCtx(SNAP);C.setTiers(SNAP);
  }
  function sample(...args){
    load(...args);
    let calls=0,sets=0;
    const original=bossTier,Native=window.Set,source=SNAP.dexCaught;
    // Track the normalized array as well as the original one. Since numeric
    // and text IDs both occur, bossList0 now passes dexCaught.map(Number).
    const inputs=new WeakSet([source]);
    Object.defineProperty(source,'map',{configurable:true,value:function(...args){
      const values=Array.prototype.map.apply(this,args);
      inputs.add(values);return values;
    }});
    try{
      bossTier=(...a)=>{calls++;return original(...a)};
      window.Set=class extends Native{constructor(values){super(values);if(inputs.has(values))sets++}};
      const rows=bossList().map(b=>[b.bid,b.cat,b.gen,b.tier,b.cleared,b.roaming222,b.rule,b.model,b.plan]);
      return {rows,calls,sets};
    }finally{bossTier=original;window.Set=Native;delete source.map}
  }
  const cases=[sample([]),sample(all),sample([144,243],[144],3),sample(all,[243],5,false,{at:{243:{ch:2,until:Date.now()+60000}}}),
    sample(all,[144],5,true),sample([],all),sample([])];
  function bench(n){
    load(n?all:[]);
    const start=performance.now();
    for(let i=0;i<25;i++)bossList0();
    return (performance.now()-start)/25;
  }
  function close(tab,id){
    TAB=tab;BOPEN=String(id);scope89='';load([]);
    const cache=window.PCP_CACHE,saveCancel=cache.cancel,saveSchedule=cache.schedule,saveList=bossList,saveRender=render;
    // Retain real close handling and scope cleanup, suppress the delayed page paint.
    render=()=>syncScope89();
    const jobs=[];let cancels=0,lists=0;
    cache.cancel=()=>{cancels++};
    cache.schedule=(s,g,m,v,opt)=>jobs.push(opt.jobs.map(j=>[j.k,j.bid,j.elite]));
    bossList=()=>{lists++;return saveList()};
    try{
      scheduleVisible(true);
      const first=jobs.length;
      lists=0;
      BOSS_SETMSG='pending';BSCROLL=true;
      const button=document.createElement('button');
      button.dataset.dclose='boss';document.body.append(button);button.click();button.remove();
      if(BOPEN||BSCROLL||BOSS_SETMSG!==null||localStorage.getItem('pcp-bopen')!=='')throw Error('close state');
      scheduleVisible(true);scheduleVisible(false);
      window.progress443({running:false});
      const closed={cancels,lists,scope:scope89,count:jobs.length};
      BOPEN=String(id);scheduleVisible(true);
      return {first,closed,jobs};
    }finally{cache.cancel=saveCancel;cache.schedule=saveSchedule;bossList=saveList;render=saveRender}
  }
  const raid=cases[0].rows.find(r=>r[1]==='章节超级团体战'&&r[7]);
  const closed=[close('bosses',144),close('raids',raid[0])];
  BOPEN='';TAB='bosses';window.bench443=bench;
  return {cases,closed};
}
const hook='window.PCP_APP={setSnap,';
function instrument(s){
  assert(s.includes(hook));
  return s.replace("function progressFrames(update){","function progressFrames(update){window.progress443=update;").replace(hook,'window.PCP_APP={probe443:('+probe.toString()+'),setSnap,');
}
async function open(browser,app,errors){
  const page=await browser.newPage({viewport:{width:390,height:844},timezoneId:'Asia/Shanghai',hasTouch:true});
  page.on('pageerror',e=>errors.push(e.message));
  page.setDefaultTimeout(10000);
  await page.route('**/*',r=>{
    const u=new URL(r.request().url()),file='chrome'+u.pathname;
    if(u.origin!=='http://localhost'||!/^\/[\w./-]+$/.test(u.pathname)||!fs.existsSync(file)||!fs.statSync(file).isFile())return r.abort();
    return u.pathname==='/app.js'?r.fulfill({contentType:'text/javascript',body:app}):r.fulfill({path:file});
  });
  await page.addInitScript(version=>{
    const memory={};
    window.browser={runtime:{id:'fixture',getURL:x=>location.origin+'/'+x,getManifest:()=>({version}),sendMessage:async()=>({}),onMessage:{addListener(){}}},storage:{local:{get:async()=>memory,set:async o=>Object.assign(memory,o),remove:async()=>{}},onChanged:{addListener(){}}}};
  },require('../chrome/manifest.json').version);
  await page.goto('http://localhost/planner.html');
  await page.waitForFunction(()=>window.PCP_APP?.data()?.moves);
  return page;
}

async function run(engine){
  const browser=await play[engine].launch({headless:true}),errors=[],pages=[],results=[];
  try{
    for(const source of [baseline,fs.readFileSync('chrome/app.js','utf8')]){
      const page=await open(browser,instrument(source),errors);
      pages.push(page);
      results.push(await page.evaluate(()=>PCP_APP.probe443()));
    }
    const [before,after]=results;
    const rows=after.cases.map(c=>c.rows);
    // The comparison release predates separate Genesect drives. These fixtures
    // have no drive IDs, so every drive is still in the normal capture stage
    // even if the base species is owned. Compare all other fields unchanged.
    const expected=before.cases.map(({rows})=>rows.map(r=>{
      if(![64901,64902,64903,64904].includes(r[0]))return r;
      const entry=r.slice();
      entry[3]={elite:0,drive:'normal',txt:'卡带无精英档：现在打的是普通捕捉战，队伍里传说数量不限'};
      entry[4]=undefined;
      entry[6]={maxMega:1};
      return entry;
    }));
    assert.deepEqual(rows,expected,'order, tiers, clearing, roaming, rule, model or plan changed');
    assert.deepEqual(rows[0],rows.at(-1));
    const entry=(i,bid)=>rows[i].find(r=>r[0]===bid);
    assert.deepEqual(rows.map((_,i)=>entry(i,144)[3].elite),[0,1,4,5,5,0,0]);
    assert.equal(entry(4,144)[4],true);
    assert.equal(entry(0,243)[5],true);assert.equal(entry(1,243)[5],false);
    assert.equal(entry(3,243)[5],true);assert.equal(entry(3,243)[3].elite,0);
    assert(rows[0].some(r=>r[1]==='章节超级团体战'&&!r[3]));
    for(const c of after.cases){
      assert.equal(c.calls,c.rows.filter(r=>r[1]==='传说首领').length);
      assert.equal(c.sets,1);
    }
    for(const [i,r] of after.closed.entries()){
      assert(r.first>0);assert.equal(r.closed.count,r.first);
      assert.equal(before.closed[i].closed.lists,3);assert.equal(r.closed.lists,0);assert.equal(r.closed.cancels,1);
      assert.equal(r.closed.scope,i?'raids|':'bosses|');
      assert.deepEqual(r.jobs,before.closed[i].jobs);assert.deepEqual(r.jobs[0],r.jobs[1]);
    }
    // List construction only, deliberately bypassing the existing whole-list hit path.
    for(const [index,n] of [0,721].entries()){
      const times=[[],[]];
      for(let r=0;r<9;r++)for(const k of r%2?[1,0]:[0,1]){
        const ms=await pages[k].evaluate(x=>bench443(x),n);
        if(r>=2)times[k].push(ms);
      }
      const median=times.map(t=>+t.sort((a,b)=>a-b)[3].toFixed(3));
      console.log('PASS',engine,n,JSON.stringify({ms:median,calls:results.map(v=>v.cases[index].calls),sets:results.map(v=>v.cases[index].sets)}));
    }
    assert.deepEqual(errors,[]);
  }finally{await browser.close()}
}
(async()=>{for(const engine of (process.env.ENGINE407||'chromium,firefox').split(','))await run(engine)})().catch(e=>{console.error(e);process.exitCode=1});
