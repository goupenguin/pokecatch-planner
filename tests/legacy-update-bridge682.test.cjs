'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const read=p=>fs.readFileSync(p,'utf8');
const bgCode=read('chrome/bg.js'),appCode=read('chrome/app.js');
const updates=JSON.parse(read('updates.json')),ver=JSON.parse(read('version.json'));
const base='https://raw.githubusercontent.com/goupenguin/pokecatch-planner/';
const tick=()=>new Promise(ok=>setImmediate(ok));
const event=()=>({handlers:new Set(),addListener(f){this.handlers.add(f)},emit(...a){for(const f of this.handlers)f(...a)}});
async function checkOldClient(addonId,oldVer){
  const manifest=JSON.parse(read('manifests/firefox-classic.json'));
  manifest.version=oldVer;
  manifest.browser_specific_settings.gecko.id=addonId;
  const data={},messages=event(),changed=event(),alarms=new Map(),banner={hidden:true,innerHTML:''};
  const storage={
    async get(k){return Object.fromEntries([k].flat().map(x=>[x,data[x]]))},
    async set(o){Object.assign(data,o);changed.emit(Object.fromEntries(Object.entries(o).map(([k,v])=>[k,{newValue:v}])),'local')},
    async remove(k){delete data[k];changed.emit({[k]:{}},'local')}
  };
  const api={runtime:{id:'tester',onMessage:messages,onStartup:event(),onInstalled:event(),getManifest:()=>manifest,getURL:k=>'local:'+k,reload(){}},
    action:{onClicked:event()},tabs:{onActivated:event()},storage:{local:storage,onChanged:changed},
    alarms:{onAlarm:event(),getAll:async()=>[...alarms.values()],create:(n,o)=>alarms.set(n,{name:n,...o}),clear:async k=>alarms.delete(k)}};
  const syntheticFeed={addons:{[addonId]:{updates:[{version:ver.version,update_link:base+'main/pcplanner-firefox-android-nightly.xpi',update_hash:'sha256:'+ver.firefoxSha256}]}}};
  const syntheticVer={...ver,revision:/^[a-f0-9]{40}$/.test(ver.revision||'')?ver.revision:'a'.repeat(40)};
  const ctx=vm.createContext({browser:api,console,Date,AbortSignal,TextDecoder,setTimeout:()=>1,clearTimeout(){},
    fetch:async url=>{
      if(url.includes('news-zh.json'))return {ok:false};
      return new Response(JSON.stringify(url.includes('updates.json')?syntheticFeed:syntheticVer));
    }});
  vm.runInContext(bgCode,ctx);await tick();
  const res=await new Promise(ok=>messages.emit({pcp:'checkPublicVersion',force:true},{id:'tester'},ok));await tick();
  assert.equal(res,'update','old Firefox client must detect update');
  const front={window:ctx,document:{getElementById:()=>banner},esc:s=>String(s).replaceAll('<','&lt;')};
  vm.runInNewContext(appCode.slice(appCode.indexOf('async function showPubBanner'),appCode.indexOf('function showVer()')),front);
  await front.showPubBanner();
  assert.equal(banner.hidden,false,'top banner must be visible');
  assert.ok(banner.innerHTML.includes('pcplanner-firefox-android-nightly.xpi'),'top banner must link to new XPI');
  assert.ok(banner.innerHTML.includes('v'+ver.version),'top banner must display latest version');
}
(async()=>{
  const ids=Object.keys(updates.addons);
  assert.ok(ids.length>=2,'updates.json should contain primary UUID and legacy migration bridge');
  const latest=updates.addons[ids[0]].updates.at(-1);
  for(const aid of ids)assert.deepEqual(updates.addons[aid].updates.at(-1),latest,'all addon keys must stay synced');
  await checkOldClient('legacy-addon@example.invalid','6.5.37');
  await checkOldClient(ids[0],'6.5.38');
  console.log('PASS legacy-update-bridge682: both legacy and new Firefox clients render top download banner -> v'+ver.version);
})().catch(e=>{console.error(e);process.exitCode=1});
