// Node 22+, Playwright Firefox. Temporary WebDriver BiDi install in an isolated test profile.
// The game origin is fulfilled locally. No live save, dispatch or battle.
'use strict';
const {firefox}=require('playwright');
const fs=require('node:fs'),path=require('node:path'),net=require('node:net'),assert=require('node:assert/strict');
async function freePort(){
 const srv=net.createServer();
 await new Promise((ok,bad)=>srv.once('error',bad).listen(0,'127.0.0.1',ok));
 const port=srv.address().port;await new Promise(ok=>srv.close(ok));return port;
}
async function install(port){
 const socket=new WebSocket('ws://127.0.0.1:'+port+'/session');
 try{
  await new Promise((ok,bad)=>{socket.onopen=ok;socket.onerror=bad});
  function send(id,method,params){
   return new Promise((ok,bad)=>{
    const timeout=setTimeout(()=>bad(Error(method+' timed out')),15000);
    socket.onmessage=ev=>{
     const data=JSON.parse(ev.data);
     if(data.id!==id)return;
     clearTimeout(timeout);
     if(data.type==='error')bad(Error(data.message));else ok(data.result);
    };
    socket.send(JSON.stringify({id,method,params}));
   });
  }
  await send(1,'session.new',{capabilities:{alwaysMatch:{}}});
  const ext=await send(2,'webExtension.install',{extensionData:{type:'path',path:path.resolve(__dirname,'../pcplanner-firefox-android-nightly.xpi')}});
  assert.equal(ext.extension,'{b527ddfa-b202-4855-9cf2-3094e3c1ab10}');
  return socket;
 }catch(e){socket.close();throw e}
}
(async()=>{
 const port=await freePort(),errors=[];
 const ctx=await firefox.launchPersistentContext('',{viewport:{width:360,height:810},timezoneId:'Asia/Shanghai',headless:true,
  args:['--remote-debugging-port='+port]});
 let connection;
 try{
  const p=ctx.pages()[0]||await ctx.newPage();
  p.on('pageerror',e=>errors.push(e.message));
  p.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
  const test=fs.readFileSync(path.join(__dirname,'test-goal201.cjs'),'utf8');
  const start=test.indexOf(' const day=new Intl'),end=test.indexOf(' window.runs161=0');
  assert(start>0&&end>start);
  const mock='<!doctype html><html><head><meta charset="utf-8"></head><body><script>'+test.slice(start,end)+`
  mock.adv.zone={id:716,foe:716};mock.adv.battle={zone:716,enemies:[{id:716,hp:35,maxHp:70}]};
  mock.items={};mock.wildN=7964;mock.money=600000;mock.casino={coins:15,sq:{}};store161();
  localStorage.setItem('pcp-wild-lock',JSON.stringify({uid:'w202',seed:'123:45',id:16,nm:'Route 1',ci:0,part:1,at:9299,createdAt:Date.now(),updatedAt:Date.now()}));
  document.body.innerHTML='<div id="screen-casino" class="active" data-tab="slots"><div id="cs-root"><div class="cs-tabs"></div><div class="cs-slots"><button class="cs-mult">×1</button><button class="cs-start"><span class="cs-betv">2500</span></button></div></div></div>';
  window.bets=0;
  const units=[1,5,10,50,100,250];let ix=0;
  document.querySelector('.cs-mult').onclick=function(){ix=(ix+1)%6;this.textContent='×'+units[ix];document.querySelector('.cs-betv').textContent=units[ix]*2500};
  document.querySelector('.cs-start').onclick=()=>window.bets++;
  `+'</script></body></html>';
  const url='https://pokecatch-online.app/';
  await ctx.route('**/*',r=>r.request().url()===url?r.fulfill({contentType:'text/html',body:mock}):r.abort());
  connection=await install(port);
  await p.goto(url);
  console.log(await p.evaluate(()=>navigator.userAgent));
  await p.waitForTimeout(2500);
  const button=p.locator('[data-fast166]');
  console.log(await p.evaluate(()=>[document.body.innerText.slice(0,185),localStorage.getItem('pcp-wild-lock')?.slice(0,130)]));
  await button.click({timeout:6000});
  await p.waitForTimeout(1850);
  const r=await p.evaluate(()=>[window.bets,document.querySelector('[data-result166]')?.textContent,JSON.parse(localStorage.getItem('pcp-wild-lock'))?.at]);
  console.log(r);assert.equal(r[2],9299);assert.equal(r[0],1);
  assert.deepEqual(errors,[]);
 }finally{if(errors.length)console.error(errors.slice(0,3));connection?.close();await ctx.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
