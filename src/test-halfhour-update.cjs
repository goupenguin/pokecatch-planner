const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const path=require('node:path');
const settle=()=>new Promise(resolve=>setImmediate(resolve));
const root='https://raw.githubusercontent.com/goupenguin/pokecatch-planner/main/';
const xpi=root+'pcplanner-firefox-android-nightly.xpi';
async function test(folder){
  const read=name=>fs.readFileSync(path.join(__dirname,folder,name),'utf8');
  const manifest=JSON.parse(read('manifest.json'));
  const firefox=manifest.manifest_version===2;
  manifest.version='0.4.40';
  assert(manifest.permissions.includes('alarms'));
  const event=()=>({listeners:[],addListener(callback){this.listeners.push(callback)},emit(...args){this.listeners.forEach(callback=>callback(...args))}});
  const state={},alarms=new Map(),timers=new Map(),banner={},requests=[];
  const changed=event(),onAlarm=event();
  const api={runtime:{getManifest:()=>manifest,getURL:name=>'local:'+name,onMessage:event(),onInstalled:event(),onStartup:event()},
    action:{onClicked:event()},tabs:{onActivated:event()},storage:{onChanged:changed,local:{
      get:async key=>({[key]:state[key]}),
      set:async values=>{Object.assign(state,values);changed.emit(values,'local')},
      remove:async key=>{delete state[key];changed.emit({[key]:{}},'local')}
    }},alarms:{onAlarm,getAll:async()=>[...alarms.values()],create:(name,info)=>alarms.set(name,{name,...info}),clear:async name=>alarms.delete(name)}};
  const feed=version=>firefox?{addons:{'{b527ddfa-b202-4855-9cf2-3094e3c1ab10}':{updates:[{version,update_link:xpi},{version:'99.0',update_link:'https://invalid.example/'},{version:'0.4.9',update_link:xpi}]}}}:{version};
  let payload=feed('0.4.100');
  const context=vm.createContext({[firefox?'browser':'chrome']:api,AbortSignal,console,
    setTimeout:(callback,delay)=>timers.set(delay,callback),clearTimeout:()=>{},
    fetch:async(url,options)=>{
      if(url==='local:manifest.json'||url.startsWith('local:manifest.json?'))return {json:async()=>manifest};
      requests.push([url,options.credentials]);if(!payload)throw Error('offline');
      return {ok:true,json:async()=>payload};
    }});
  vm.runInContext(read('bg.js'),context);
  const app=read('app.js');
  vm.runInNewContext(app.slice(app.indexOf('async function showPubBanner'),app.indexOf('function showVer()')),{window:context,document:{getElementById:()=>banner},esc:String});
  await settle();
  assert.equal(alarms.get('pcp-pubver').periodInMinutes,30);
  assert.equal(alarms.has('pcp-upd'),!firefox);
  for(const version of ['0.4.39','0.4.9','0.4.40','0.4.40.0','bad',null]){
    await api.storage.local.set({pcpPubUpdate:{version}});await settle();
    assert.equal(banner.hidden,true);assert.equal(banner.innerHTML,'');assert.equal(state.pcpPubUpdate,undefined);
  }
  await api.storage.local.set({pcpPubUpdate:{version:'0.4.41',zip:'https://invalid.example/'}});await settle();
  assert.equal(banner.hidden,false);assert(banner.innerHTML.includes('v0.4.41'));
  assert(banner.innerHTML.includes(firefox?xpi:root+'pcplanner-chrome.zip'));
  if(firefox)assert.doesNotMatch(banner.innerHTML,/chrome|解压|覆盖/i);
  else assert.match(banner.innerHTML,/下载电脑 Chrome 版.*重新加载扩展/);
  timers.get(8000)();await settle();
  assert.deepEqual(requests,[[root+(firefox?'updates.json':'version.json'),'omit'],[root+'news-zh.json','omit']]);
  assert.equal(state.pcpPubUpdate.version,'0.4.100');
  assert.equal(banner.hidden,false);
  assert(banner.innerHTML.includes(firefox?xpi:root+'pcplanner-chrome.zip'));
  if(firefox)assert(!banner.innerHTML.includes('chrome://'));
  for(const invalid of [null,{},feed('bad')]){
    payload=invalid;if(firefox&&invalid?.addons)payload.addons['{b527ddfa-b202-4855-9cf2-3094e3c1ab10}'].updates.pop();
    onAlarm.emit({name:'pcp-pubver'});await settle();assert.equal(state.pcpPubUpdate.version,'0.4.100');
  }
  for(const version of ['0.4.39',manifest.version]){
    payload=feed(version);onAlarm.emit({name:'pcp-pubver'});await settle();
    assert.equal(banner.hidden,true);assert.equal(state.pcpPubUpdate,undefined);
  }
  console.log('PASS',folder,'schedule, platform feed, live banner, failure retention, current version');
}
test('.').then(()=>test('../chrome')).catch(error=>{console.error(error);process.exitCode=1});
