// Historical filename retained; 2.0.11 uses five-minute version checks.
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const settle=()=>new Promise(resolve=>setImmediate(resolve));
const root='https://raw.githubusercontent.com/goupenguin/pokecatch-planner/main/',xpi=root+'pcplanner-firefox-android-nightly.xpi';
async function test(folder){
  const read=name=>fs.readFileSync(path.join(__dirname,folder,name),'utf8');
  const manifest=JSON.parse(read('manifest.json')),firefox=manifest.manifest_version===2;
  manifest.version='2.0.10';
  const event=()=>({listeners:[],addListener(callback){this.listeners.push(callback)},emit(...args){return this.listeners.map(callback=>callback(...args))}});
  let now=Date.parse('2026-12-18T00:00:00Z'),writes=0;const state={},alarms=new Map([['pcp-pubver',{name:'pcp-pubver',periodInMinutes:30}]]),timers=new Map(),banner={hidden:true,innerHTML:''},requests=[];
  const changed=event(),onAlarm=event(),messages=event();
  const api={runtime:{id:'tester',getManifest:()=>manifest,getURL:name=>'local:'+name,onMessage:messages,onInstalled:event(),onStartup:event()},
    action:{onClicked:event()},tabs:{onActivated:event()},storage:{onChanged:changed,local:{
      get:async key=>Object.fromEntries([key].flat().map(k=>[k,state[k]])),
      set:async values=>{writes++;const changes={};for(const [k,v] of Object.entries(values)){changes[k]={oldValue:state[k],newValue:v};state[k]=v}changed.emit(changes,'local')},
      remove:async key=>{writes++;const oldValue=state[key];delete state[key];changed.emit({[key]:{oldValue,newValue:undefined}},'local')}
    }},alarms:{onAlarm,getAll:async()=>[...alarms.values()],create:(name,info)=>alarms.set(name,{name,...info}),clear:async name=>alarms.delete(name)}};
  const feed=version=>firefox?{addons:{'{b527ddfa-b202-4855-9cf2-3094e3c1ab10}':{updates:[{version,update_link:xpi},{version:'99.0',update_link:'https://invalid.example/'},{version:'2.0.7',update_link:xpi}]}}}:{version};
  let payload=feed('2.0.11'),hold=null;
  class Clock extends Date{static now(){return now}}
  const context=vm.createContext({[firefox?'browser':'chrome']:api,AbortSignal,console,Date:Clock,
    setTimeout:(callback,delay)=>timers.set(delay,callback),clearTimeout:()=>{},
    fetch:async(url,options)=>{
      if(url==='local:manifest.json'||url.startsWith('local:manifest.json?'))return {json:async()=>manifest};
      requests.push([url,options.credentials,options.cache]);
      if(String(url).includes('news-zh.json'))return {ok:true,headers:{get:()=>null},text:async()=>JSON.stringify([{title:'测试',version:'0.6.252',date:'2026-12-18',lines:['测试']}])};
      if(hold)await hold;if(!payload)throw Error('offline');return {ok:true,json:async()=>payload};
    }});
  vm.runInContext(read('bg.js'),context);
  const app=read('app.js');
  vm.runInNewContext(app.slice(app.indexOf('async function showPubBanner'),app.indexOf('function showVer()')),{window:context,document:{getElementById:()=>banner},esc:String});
  await settle();await settle();
  assert.equal(alarms.get('pcp-pubver').periodInMinutes,5);
  assert.equal(alarms.has('pcp-upd'),!firefox);
  timers.get(8000)();await settle();await settle();
  const versionRequests=()=>requests.filter(x=>!x[0].endsWith('news-zh.json'));
  const newsRequests=()=>requests.filter(x=>x[0].endsWith('news-zh.json'));
  assert.equal(versionRequests().length,1);
  assert.match(versionRequests()[0][0],new RegExp('^'+root.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+(firefox?'updates\\.json':'version\\.json')+'\\?t=\\d+$'));
  assert.deepEqual(versionRequests()[0].slice(1),['omit','no-cache']);
  assert.equal(newsRequests().length,1);
  assert.equal(state.pcpPubUpdate.version,'2.0.11');assert.equal(banner.hidden,false);assert.match(banner.innerHTML,/v2\.0\.11/);
  if(firefox)assert.match(banner.innerHTML,/未签名/);
  assert(banner.innerHTML.includes(firefox?xpi:root+'pcplanner-chrome.zip'));
  const send=(force=false)=>new Promise(resolve=>messages.emit({pcp:'checkPublicVersion',force},{id:'tester'},resolve));
  const tick=async(ms=300000)=>{now+=ms;onAlarm.emit({name:'pcp-pubver'});await settle();await settle()};
  assert.equal(await send(),'update');assert.equal(versionRequests().length,1);
  assert.equal(await send(true),'update');assert.equal(versionRequests().length,1);
  const startWrites=writes;
  for(let i=0;i<5;i++)await tick();
  assert.equal(versionRequests().length,6);assert.equal(newsRequests().length,1);assert.equal(writes,startWrites,'unchanged checks do not write');
  payload=null;await tick();assert.equal(newsRequests().length,2);assert.equal(state.pcpPubError,true);assert.equal(state.pcpPubUpdate.version,'2.0.11');assert.equal(banner.hidden,false);
  payload=feed(manifest.version);await tick();assert.equal(state.pcpPubError,undefined);assert.equal(state.pcpPubUpdate,undefined);assert.equal(banner.hidden,true);
  payload={};await tick();assert.equal(state.pcpPubError,true);assert.match(banner.innerHTML,/5分钟后重试/);
  payload=feed('2.0.12');let release;hold=new Promise(r=>release=r);now+=60000;const pending=send(true);await settle();assert.equal(await send(true),'busy');release();hold=null;assert.equal(await pending,'update');await settle();
  assert.equal(state.pcpPubUpdate.version,'2.0.12');assert.equal(state.pcpPubError,undefined);
  await api.storage.local.set({pcpPaused:true});await settle();
  const reqs=versionRequests().length;await tick();assert.equal(versionRequests().length,reqs);assert.equal(await send(true),'paused');assert.equal(alarms.has('pcp-pubver'),false);
  await api.storage.local.set({pcpPaused:false});await settle();assert.equal(alarms.get('pcp-pubver').periodInMinutes,5);
  console.log('PASS',folder,'5m schedule migration, duplicate coalescing, 30m news, no repeated writes, failure retention, retry and pause');
}
test('.').then(()=>test('../chrome')).catch(e=>{console.error(e);process.exitCode=1});
