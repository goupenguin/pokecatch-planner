'use strict';
// Deterministic storage races. No accounts, network or live game data.
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const baseline=process.argv.includes('--baseline');
const source=baseline?require('node:child_process').execFileSync('git',['show','c3120c2e:chrome/glue.js'],{encoding:'utf8',windowsHide:true}):
  fs.readFileSync((process.env.CHROME515||'chrome')+'/glue.js','utf8');
const tick=()=>new Promise(resolve=>setImmediate(resolve));
function create(style,mode='keys',embedded=false,early=false){
  const legacy=style==='callback',sub=[],wait=[],applied=[],prefs=[],times=[],traffic=[],messages=[];
  const data={pcpSnap:{owner:1,src:'disk',mons:Array.from({length:1544},(_,i)=>({u:i,i:i%721,l:88,x:11111}))},
    pcpPref:{p:1},pcpRem:{r:1},pcpLvPace:{n:1},pcpXpLog:{n:1},pcpGainLog:{n:1},pcpMegaQ:[1],
    'pcpRaidCycleV2:r:6':{ms:600},pcpSaveClock435:{at:1},
    pcpCalcCache026:'x'.repeat(480000),pcpSync:{relay:'unrelated-fixture'}};
  const runtime={id:'test',getManifest:()=>({version:'1.0.1'}),sendMessage:m=>{messages.push(m.pcp);return Promise.resolve()}};
  const local={get(k,cb){
    const keys=k==null?Object.keys(data):[].concat(k);
    const o=structuredClone(Object.fromEntries(keys.filter(n=>n in data).map(n=>[n,data[n]])));
    traffic.push({bytes:Buffer.byteLength(JSON.stringify(o)),keys});
    const push=done=>wait.push((bad=false)=>done(bad?undefined:o));
    if(legacy)return push(v=>{if(!v)runtime.lastError={message:'offline'};cb(v);delete runtime.lastError});
    return new Promise((ok,no)=>push(v=>v?ok(v):no(Error('offline'))));
  }};
  if(mode!=='legacy')local.getKeys=cb=>{
    if(mode==='throw')throw Error('unsupported');
    if(legacy){
      if(mode==='reject')runtime.lastError={message:'offline'};
      cb(mode==='reject'?undefined:Object.keys(data));delete runtime.lastError;
      return;
    }
    return mode==='reject'?Promise.reject(Error('offline')):Promise.resolve(Object.keys(data));
  };
  const api={runtime,storage:{local,onChanged:{addListener:f=>sub.push(f)}}};
  const ctx={document:{addEventListener(){},getElementById(){return null}},location:{hash:'',search:''},
    URLSearchParams,queueMicrotask,addEventListener(){},setTimeout(){},clearTimeout(){},
    localStorage:{getItem(){},setItem(){},removeItem(){}},PCR:{norm:o=>o||{}},
    PCP_APP:{setSnap:(o,why)=>applied.push([o.owner,why]),saveTime435:c=>times.push(c.at)},
    PCP_APPLY_PREF:o=>prefs.push(o.p),[legacy?'chrome':'browser']:api};
  ctx.window=ctx;ctx.parent=embedded?{postMessage:m=>messages.push(m.pcp)}:ctx;
  if(early)ctx.PCPPanelData={};
  vm.runInNewContext(source,ctx);
  function change(bag,area='local'){
    const c=Object.fromEntries(Object.entries(bag).map(([key,newValue])=>[key,{newValue}]));
    for(const fn of sub)fn(c,area);
  }
  return {ctx,change,data,applied,prefs,times,traffic,wait,messages};
}
async function boot(style,mode,embedded=false,fail=false){
  const {ctx,traffic,wait,applied,messages,times,prefs}=create(style,mode,embedded);
  ctx.PCP_ONREADY();ctx.PCP_REFRESH();
  await tick();
  assert.deepEqual(messages,[embedded?'refresh':'refresh-game']);
  const size=traffic.reduce((n,t)=>n+t.bytes,0);
  assert.equal(traffic.length,baseline&&!embedded?2:1);
  if(!baseline&&mode==='keys'){
    assert.ok(!traffic[0].keys.includes('pcpCalcCache026')&&!traffic[0].keys.includes('pcpSync'));
    assert.ok(size<100000);
  }
  wait.shift()(fail);await tick();
  if(fail||baseline&&!embedded){assert.equal(wait.length,1);wait.shift()();await tick()}
  assert.deepEqual(applied,baseline&&!embedded?[[1,'disk'],[1,'manual']]:[[1,embedded?'disk':'manual']]);
  if(!fail){
    assert.deepEqual(times,[1]);assert.deepEqual(prefs,[1]);
    assert.equal(ctx.PCP_RAID_RATES['r:6'].ms,600);
    assert.equal(ctx.PCP_MEGAQ[0],1);
    assert.equal(ctx.PCP_REM.r,1);
    assert.equal(ctx.PCP_LVPACE.n,1);
  }
  assert.equal(wait.length,0);
  return size;
}
async function race(style){
  const {ctx,change,wait,applied,prefs,times,data}=create(style);
  ctx.PCP_ONREADY();await tick();
  change({pcpSnap:{owner:10}},'sync');
  change({pcpSnap:{owner:2},pcpSaveClock435:{at:2},pcpRem:{r:2},pcpPref:{p:2},
    pcpMegaQ:[2],pcpXpLog:{n:2},pcpGainLog:{n:2},'pcpRaidCycleV2:r:6':{ms:1200}});
  wait.shift()();await tick();
  assert.deepEqual(applied,baseline?[[2,'live572'],[1,'disk']]:[[2,'live572']]);
  if(!baseline){
    assert.deepEqual(times,[2]);assert.deepEqual(prefs,[2]);assert.equal(ctx.PCP_MEGAQ[0],2);
    assert.equal(ctx.PCP_REM.r,2);assert.equal(ctx.PCP_RAID_RATES['r:6'].ms,1200);
    assert.deepEqual([ctx.PCP_XPLOG.n,ctx.PCP_GAINLOG.n,ctx.PCP_LVPACE.n],[2,2,1]);
  }
  applied.length=0;
  for(const owner of [3,4]){data.pcpSnap.owner=owner;ctx.PCP_REFRESH();await tick()}
  wait.pop()();await tick();wait.pop()();await tick();
  assert.deepEqual(applied,baseline?[[4,'manual'],[3,'manual']]:[[4,'manual']]);
  ctx.PCP_REFRESH();await tick();change({pcpSnap:undefined});wait.pop()();await tick();
  assert.equal(applied.length,baseline?3:1);
  ctx.PCP_REFRESH();await tick();change({pcpSnap:{owner:5}});wait.pop()();await tick();
  assert.equal(applied.at(-1)[0],baseline?4:5);
  applied.length=0;
  for(const owner of [6,7]){data.pcpSnap.owner=owner;ctx.PCP_REFRESH();await tick()}
  wait.shift()();await tick();
  assert.equal(applied.length,baseline?1:0,'outstanding newer request');
  wait.shift()();await tick();
  assert.equal(applied.at(-1)[0],7);
}
async function prefetch(style){
  for(const order of ['disk','liveFirst','liveLast','deleted','pending']){
    const {ctx,wait,applied,traffic,change,prefs,times}=create(style,'keys',false,true);
    const {PCP_APP,PCP_APPLY_PREF}=ctx;
    delete ctx.PCP_APP;delete ctx.PCP_APPLY_PREF;
    await tick();
    assert.equal(traffic.length,1,'panel can read while the scripts load');
    assert.equal(wait.length,1);
    const live=()=>change({pcpSnap:{owner:4},pcpPref:{p:7},pcpSaveClock435:{at:9},pcpRem:{r:2}});
    if(order==='liveFirst'||order==='pending')live();
    if(order!=='pending'){wait.shift()();await tick()}
    if(order==='liveLast'||order==='deleted'){live();change({pcpSnap:{owner:5}})}
    if(order==='deleted')change({pcpSnap:undefined});
    assert.deepEqual(applied,[],'no snapshot published before the app is ready');
    ctx.PCP_APP=PCP_APP;ctx.PCP_APPLY_PREF=PCP_APPLY_PREF;
    ctx.PCP_ONREADY();ctx.PCP_REFRESH();await tick();
    if(order==='pending'){
      assert.deepEqual(applied,[[4,'live572']]);
      change({pcpSnap:{owner:6}});wait.shift()();await tick();
    }
    assert.deepEqual(applied,order==='disk'?[[1,'manual']]:order==='deleted'?[]:
      order==='pending'?[[4,'live572'],[6,'live572']]:[[order==='liveLast'?5:4,'live572']]);
    assert.deepEqual(prefs,[order==='disk'?1:7]);
    assert.deepEqual(times,[order==='disk'?1:9]);
    assert.equal(ctx.PCP_REM.r,order==='disk'?1:2);
    assert.equal(ctx.PCP_LVPACE.n,1);
    assert.equal(traffic.length,1);
    assert.equal(wait.length,0);
  }
}
async function unavailable(style,throws){
  const {ctx,traffic,applied,wait}=create(style);
  const api=ctx.browser||ctx.chrome,store=api.storage;
  if(throws)Object.defineProperty(api,'storage',{configurable:true,get(){throw Error('reloading')}});
  else delete api.storage;
  ctx.PCP_ONREADY();ctx.PCP_REFRESH();await tick();
  assert.deepEqual(traffic,[]);assert.deepEqual(applied,[]);
  Object.defineProperty(api,'storage',{configurable:true,value:store});
  ctx.PCP_ONREADY();await tick();
  assert.equal(wait.length,1,'storage available again');
  wait.shift()();await tick();
  assert.deepEqual(applied,[[1,'disk']]);
}
(async()=>{
  for(const style of ['promise','callback']){
    const n=await boot(style,'keys');
    for(const mode of ['legacy','reject','throw'])await boot(style,mode);
    await boot(style,'keys',true);
    if(!baseline)await boot(style,'keys',false,true);
    if(!baseline)for(const throws of [false,true])await unavailable(style,throws);
    await race(style);
    if(!baseline)await prefetch(style);
    console.log('PASS',style,baseline?'baseline':'current','boot bytes',n,'startup, reverse refresh, removal and live account');
  }
})().catch(e=>{console.error(e);process.exitCode=1});
