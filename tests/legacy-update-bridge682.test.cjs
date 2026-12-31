'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const read=p=>fs.readFileSync(p,'utf8');
const bgCode=read('chrome/bg.js'),appCode=read('chrome/app.js');
const updates=JSON.parse(read('updates.json')),ver=JSON.parse(read('version.json'));
const base='https://raw.githubusercontent.com/goupenguin/pokecatch-planner/';
const tick=()=>new Promise(ok=>setImmediate(ok));
const event=()=>({handlers:new Set(),addListener(f){this.handlers.add(f)},emit(...a){for(const f of this.handlers)f(...a)}});
async function checkOldClient(addonId,oldVer,legacy=false){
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
  const syntheticFeed={addons:{[addonId]:{updates:[updates.addons[addonId].updates.at(-1)]}}};
  const syntheticVer={...ver,revision:/^[a-f0-9]{40}$/.test(ver.revision||'')?ver.revision:'a'.repeat(40)};
  const ctx=vm.createContext({browser:api,console,Date,AbortSignal,TextDecoder,setTimeout:()=>1,clearTimeout(){},
    fetch:async url=>{
      if(url.includes('news-zh.json'))return {ok:false};
      return new Response(JSON.stringify(url.includes('updates.json')?syntheticFeed:syntheticVer));
    }});
  // The already-installed client cannot be changed by a new release.
  // Exercise the exact old reader and banner where full history is present.
  const old=file=>require('node:child_process').execFileSync('git',['show','86777ce0:chrome/'+file],{windowsHide:true,encoding:'utf8',maxBuffer:8<<20});
  const app=legacy?old('app.js'):appCode;
  vm.runInContext(legacy?old('bg.js'):bgCode,ctx);await tick();
  const res=await new Promise(ok=>messages.emit({pcp:'checkPublicVersion',force:true},{id:'tester'},ok));await tick();
  assert.equal(res,'update','old Firefox client must detect update');
  const front={window:ctx,document:{getElementById:()=>banner},esc:s=>String(s).replaceAll('<','&lt;')};
  vm.runInNewContext(app.slice(app.indexOf('async function showPubBanner'),app.indexOf('function showVer()')),front);
  await front.showPubBanner();
  assert.equal(banner.hidden,false,'top banner must be visible');
  assert.ok(banner.innerHTML.includes('pcplanner-firefox-android-nightly.xpi'),'top banner must link to new XPI');
  assert.ok(banner.innerHTML.includes('v'+ver.version),'top banner must display latest version');
  assert.ok(banner.innerHTML.includes(base+syntheticVer.revision+'/pcplanner-firefox-android-nightly.xpi'));
  assert.match(banner.innerHTML,/从文件安装/);
  assert.match(banner.innerHTML,/关于 Firefox Nightly.*徽标 7 次再返回设置/,'the hidden file picker must be discoverable even in the old 112-character banner');
  if(legacy)assert.match(banner.innerHTML,/导出配置.*停用.*刷新游戏/);
  else assert.doesNotMatch(banner.innerHTML,/停用旧版/);
}
(async()=>{
  const ids=Object.keys(updates.addons);
  assert.ok(ids.length>=2,'updates.json should contain primary UUID and legacy migration bridge');
  const ff=JSON.parse(read('manifests/firefox-classic.json')),primary=ff.browser_specific_settings.gecko.id;
  assert.match(ff.name,/Nightly/);
  const latest=updates.addons[primary].updates.at(-1);
  assert.equal(latest.version,ver.version);assert.equal(latest.update_hash,'sha256:'+ver.firefoxSha256);
  assert.equal(latest.applications,undefined);
  for(const id of ids)if(id!==primary){
    const {applications,...notice}=updates.addons[id].updates.at(-1);
    assert.deepEqual(notice,latest,'the legacy banner needs the verified new package');
    assert.equal(applications?.gecko?.strict_max_version,'114.*','never auto-install an incompatible ID');
    await checkOldClient(id,'6.5.35',true);
  }
  await checkOldClient(primary,'6.5.38');
  console.log('PASS FF682-R old banner, separate ID, hash and pinned link, current Nightly upgrade -> v'+ver.version);
})().catch(e=>{console.error(e);process.exitCode=1});
