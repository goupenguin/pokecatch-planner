'use strict';
const {chromium}=require('playwright'),fs=require('node:fs'),assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']});
 try{
  const page=await browser.newPage({viewport:{width:360,height:780},timezoneId:'Asia/Shanghai'});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/*',r=>{
    const p=new URL(r.request().url()).pathname;
    if(p==='/')return r.fulfill({contentType:'text/html',body:'<!doctype html><body><div id="screen-adventure" class="active"></div><div id="tabs"></div><div id="screen-map"></div></body>'});
    return /^\/(data\/)?[\w.-]+$/.test(p)&&fs.existsSync('chrome'+p)?r.fulfill({path:'chrome'+p}):r.abort();
  });
  await page.goto('http://localhost/');
  await page.evaluate(manifest=>{
    const store={},listeners=[];
    window.browser={runtime:{id:'simulation',getURL:x=>location.origin+'/'+x,getManifest:()=>manifest,sendMessage:async()=>({}),onMessage:{addListener(){}}},
      storage:{onChanged:{addListener:f=>listeners.push(f)},local:{get:async()=>({...store}),remove:async()=>{},set:async obj=>{
       Object.assign(store,obj);for(const f of listeners)f(Object.fromEntries(Object.entries(obj).map(([k,v])=>[k,{newValue:v}])),'local');
      }}}};
    window.write=id=>{
      const team=[308,4,7,12,15,25],s={trainer:{id,since:22},adv:{chapter:52,unlocked:101,nodes:[{name:'Route 214',type:'wild'}],node:0},
       mons:team.map(id=>({uid:id,id,level:88,rank:4})),team,stats:{playMs:200000,battles:id},wildN:id,elite:{}};
      localStorage.setItem('gachamon-save-v1',JSON.stringify(s));
    };
    window.writes=[];window.kills=0;
    window.Worker=class{postMessage(m){if(m.type==='save')writes.push(m.id)}terminate(){kills++}};
    write(45);
  },require('../chrome/manifest.json'));
  for(const f of require('../chrome/manifest.json').content_scripts[0].js)await page.addScriptTag({path:'chrome/'+f});
  await page.waitForFunction(()=>writes.length>0,null,{timeout:6000});
  const state=await page.evaluate(()=>{
    __pcpSetPaused(true);const stopped=__pcpDiagnostics20();
    write(70);__pcpSetPaused(false);return [stopped.busy,stopped.queued,kills,__pcpDiagnostics20().requested];
  });
  assert(!state[0]&&!state[1]&&state[2]>0);
  await page.waitForFunction(id=>{const x=__pcpDiagnostics20();return x.applied>=id&&x.applied===x.requested&&x.fallback&&!x.busy},state[3],{timeout:9000});
  const res=await page.evaluate(()=>{const x=__pcpDiagnostics20();return [x.applied,x.recoveries,localStorage.getItem('gachamon-save-v1')]});
  assert.equal(res[1],1);assert.equal(JSON.parse(res[2]).trainer.id,70);
  await page.evaluate(()=>localStorage.removeItem('gachamon-save-v1'));
  await page.waitForFunction(()=>__pcpDiagnostics20().readError==='本页暂时没有存档',null,{timeout:4500});
  await page.evaluate(()=>write(71));
  await page.waitForFunction(id=>{const x=__pcpDiagnostics20();return x.applied>id&&x.applied===x.requested&&!x.readError},res[0],{timeout:6000});
  assert.deepEqual(errors,[]);
  console.log('PASS 360px bundled scripts, stalled save, pause, new trainer, fallback, missing and restored storage');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
