'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const read=name=>fs.readFileSync(name,'utf8'),code=read('chrome/bg.js'),app=read('chrome/app.js');
const base='https://raw.githubusercontent.com/goupenguin/pokecatch-planner/';
const files={chrome:'pcplanner-chrome.zip',firefox:'pcplanner-firefox-android-nightly.xpi',script:'pcplanner.user.js'};
const tick=()=>new Promise(ok=>setImmediate(ok));
const event=()=>({handlers:new Set(),addListener(f){this.handlers.add(f)},emit(...args){for(const f of this.handlers)f(...args)}});
async function run(kind,cold=false){
  const ff=kind==='firefox',script=kind==='script';
  const manifest=JSON.parse(read(ff?'manifests/firefox-classic.json':'chrome/manifest.json'));
  manifest.version='4.0.30';if(script)manifest.manifest_version=2;
  if(cold&&ff)delete manifest.browser_specific_settings.gecko.update_url;
  const id=script?'pcplanner-userscript':'tester',changed=event(),messages=event(),alarms=new Map(),timers=new Map();
  const data={},requests=[],banner={hidden:true,innerHTML:''};
  let writes=0,reloads=0,disk='4.0.30',diskReads=0,offline=false,now=1e10,hold,oversized=false,retryVersion,pauseOnRetry=false;
  const storage={
    async get(keys){return Object.fromEntries([keys].flat().map(k=>[k,data[k]]))},
    async set(o){writes++;Object.assign(data,o);changed.emit(Object.fromEntries(Object.entries(o).map(([k,v])=>[k,{newValue:v}])),'local')},
    async remove(k){writes++;delete data[k];changed.emit({[k]:{}},'local')}
  };
  const api={runtime:{id,onMessage:messages,onStartup:event(),onInstalled:event(),getManifest:()=>manifest,getURL:k=>'local:'+k,reload:()=>reloads++},
    action:{onClicked:event()},tabs:{onActivated:event()},storage:{local:storage,onChanged:changed},
    alarms:{onAlarm:event(),getAll:async()=>[...alarms.values()],create:(name,o)=>alarms.set(name,{name,...o}),clear:async k=>alarms.delete(k)}};
  const revision='b'.repeat(40),version='4.0.31';
  const record={version,summary:'<img src=x> 测试版本',revision,firefoxSha256:'c'.repeat(64),zip:'https://invalid.example/'};
  const entry={version,update_link:base+'main/'+files.firefox,update_hash:'sha256:'+record.firefoxSha256};
  const feed={addons:{'{b527ddfa-b202-4855-9cf2-3094e3c1ab10}':{updates:[entry,{...entry,update_link:'https://invalid.example/',version:'99.0.0'}]}}};
  class Clock extends Date{static now(){return now}}
  let timer=0;
  const ctx=vm.createContext({[kind==='chrome'?'chrome':'browser']:api,console,Date:Clock,AbortSignal,TextDecoder,
    setTimeout:(f,ms)=>{timers.set(++timer,{f,ms});return timer},clearTimeout:id=>timers.delete(id),
    fetch:async(url,opts)=>{
      if(url.startsWith('local:manifest.json')){diskReads++;return {ok:true,json:async()=>({version:disk,manifest_version:3})}}
      if(url.endsWith('news-zh.json'))return {ok:false};
      assert.equal(opts.credentials,'omit');assert.equal(opts.redirect,'error');assert.equal(opts.cache,'no-cache');
      assert.ok(url.startsWith(base+'main/'));requests.push(url);
      if(hold)await hold;
      if(offline)throw Error('offline');
      const payload=structuredClone(url.includes('updates.json')?feed:record);
      if(url.includes('&retry=1')){
        if(pauseOnRetry)await storage.set({pcpPaused:true});
        if(retryVersion)(payload.addons?.['{b527ddfa-b202-4855-9cf2-3094e3c1ab10}'].updates[0]||payload).version=retryVersion;
      }
      if(oversized)payload.padding='一'.repeat(90000); // >256 KiB in UTF-8, no Content-Length
      return new Response(JSON.stringify(payload));
    }});
  vm.runInContext(code,ctx);
  const front={window:ctx,document:{getElementById:()=>banner},esc:s=>String(s).replaceAll('<','&lt;')};
  vm.runInNewContext(app.slice(app.indexOf('async function showPubBanner'),app.indexOf('function showVer()')),front);
  const send=async(pcp='checkPublicVersion',force=true)=>{
    const result=await new Promise(ok=>messages.emit({pcp,force},{id},ok));await tick();return result;
  };
  await tick();
  if(cold){
    // Service worker restarts with an already verified release in local storage.
    const cached=data.pcpPubUpdate={version:'4.0.39',revision,summary:'已验新版',hash:entry.update_hash};
    record.version=entry.version='4.0.30';
    assert.equal(await send(),'error');assert.equal(data.pcpPubUpdate,cached);assert.equal(data.pcpPubError,true);
    assert.match(banner.innerHTML,/4\.0\.39/);assert.equal(requests.length,2);
    if(ff)assert.ok(requests.every(url=>url.startsWith(base+'main/updates.json?')));
    now+=5000;manifest.version='4.0.39';
    assert.equal(await send(),'current');assert.equal(data.pcpPubUpdate,undefined);assert.ok(banner.hidden);
    return;
  }
  if(script){
    assert.equal(alarms.size,0);const t=[...timers].find(([,v])=>v.ms===8000);timers.delete(t[0]);t[1].f();await tick();
    assert.equal([...timers.values()].filter(t=>t.ms===300000).length,1);
  }else assert.equal(alarms.get('pcp-pubver').periodInMinutes,5);
  assert.equal(await send(),'update');
  assert.equal(data.pcpPubUpdate.version,version);
  assert.equal(requests.length,ff?2:1);
  assert.ok(banner.innerHTML.includes(base+revision+'/'+files[kind]));
  assert.match(banner.innerHTML,/运行中 v4\.0\.30/);assert.doesNotMatch(banner.innerHTML,/<img|invalid.example/);
  assert.equal(diskReads,ff||script?0:1);
  assert.equal(banner.innerHTML.includes('重新加载'),kind==='chrome');
  const stable=writes;
  for(let i=0;i<5;i++){now+=300000;assert.equal(await send('checkPublicVersion',false),'update')}
  assert.equal(writes,stable);assert.equal(requests.length,ff?7:6);
  offline=true;now+=300000;assert.equal(await send(),'error');assert.match(banner.innerHTML,/5分钟后重试/);
  assert.ok(banner.innerHTML.includes(revision));offline=false;now+=5000;
  assert.equal(await send(),'update');assert.equal(data.pcpPubError,undefined);
  const saved=data.pcpPubUpdate;
  if(ff){
    entry.update_hash='sha256:'+'e'.repeat(64);now+=300000;
    assert.equal(await send(),'error');assert.equal(data.pcpPubUpdate,saved);
    record.firefoxSha256='e'.repeat(64);
  }
  now+=300000;record.revision='../evil';assert.equal(await send(),'error');
  assert.equal(data.pcpPubUpdate,saved);record.revision='f'.repeat(40);record.summary='更正后的说明';
  now+=300000;assert.equal(await send(),'update');assert.match(banner.innerHTML,/更正后的说明/);
  if(kind==='chrome'){
    for(const bad of ['4.0.30','3.8','4.x.1','9'.repeat(50)]){disk=bad;assert.equal(await send('checkupdate'),'unchanged')}
    assert.equal(reloads,0);
    disk=version;now+=300000;assert.equal(await send(),'reload');
    assert.match(banner.innerHTML,/已在本机/);assert.doesNotMatch(banner.innerHTML,/href/);
    assert.deepEqual(await Promise.all([send('checkupdate'),send('checkupdate')]),['loading','loading']);
    assert.equal(reloads,1);assert.equal(await send('checkupdate'),'cooldown');assert.equal(reloads,1);
    assert.equal(data.pcpReloadTarget709,version);
    now+=300000;assert.equal(await send('checkupdate'),'attempted');assert.equal(reloads,1);
  }else assert.equal(await send('checkupdate'),'unsupported');
  let release;hold=new Promise(ok=>release=ok);now+=300000;const pending=send();await tick();await storage.set({pcpPaused:true});release();
  assert.equal(await pending,'paused');assert.equal(await send(),'paused');assert.equal(timers.size,0);
  hold=null;await storage.set({pcpPaused:false});manifest.version=version;now+=300000;
  assert.equal(await send(),'current');assert.equal(data.pcpPubUpdate,undefined);assert.ok(banner.hidden);
  if(kind==='chrome'){
    assert.equal(await send('checkupdate'),'unchanged');assert.equal(data.pcpReloadTarget709,undefined);
    assert.equal(reloads,1);
  }
  record.version=entry.version='4.0.39';now+=300000;assert.equal(await send(),'update');
  const cached=data.pcpPubUpdate;
  for(const stale of ['4.0.38','4.0.31']){
    record.version=entry.version=stale;now+=300000;const before=requests.length;
    assert.equal(await send(),'error','stale release '+stale);assert.equal(requests.length-before,2);
    assert.equal(data.pcpPubUpdate,cached);assert.equal(data.pcpPubError,true);
    assert.match(banner.innerHTML,/4\.0\.39/);
  }
  // A fresh second response can recover without waiting for the next alarm.
  retryVersion='4.0.39';now+=5000;
  assert.equal(await send('checkPublicVersion',false),'error'); // still throttled
  now+=300000;assert.equal(await send('checkPublicVersion',false),'update');
  assert.equal(data.pcpPubError,undefined);assert.equal(data.pcpPubUpdate,cached);retryVersion=undefined;
  record.version=entry.version='4.0.39';record.summary='同一安装包的新说明';
  now+=60000;assert.equal(await send(),'update');assert.match(banner.innerHTML,/同一安装包的新说明/);
  const verified=data.pcpPubUpdate;
  oversized=true;now+=300000;assert.equal(await send(),'error');assert.equal(data.pcpPubUpdate,verified);
  oversized=false;now+=5000;assert.equal(await send(),'update');assert.equal(data.pcpPubError,undefined);
  record.version=entry.version='4.0.38';pauseOnRetry=true;now+=300000;
  assert.equal(await send(),'paused');assert.equal(data.pcpPubUpdate,verified);assert.equal(data.pcpPubError,undefined);
  assert.equal(await send(),'paused');assert.equal(timers.size,0);
}
(async()=>{
  for(const k of Object.keys(files)){
    await run(k);await run(k,true);
    console.log('PASS',k,'cache rollback, restart, retry, metadata, byte limit, pause, reload and running version');
  }
  const head=read('pcplanner.user.js').split('// ==/UserScript==')[0];
  for(const key of ['updateURL','downloadURL'])assert.ok(head.match(new RegExp('@'+key+'\\s+(\\S+)'))?.[1]===base+'main/'+files.script);
  assert.equal(head.match(/@version\s+(\S+)/)?.[1],JSON.parse(read('version.json')).version);
})().catch(e=>{console.error(e);process.exitCode=1});
