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
  const mock='<!doctype html><html><head><meta charset="utf-8"></head><body><script>'+test.slice(start,end)+'</script></body></html>';
  const url='https://pokecatch-online.app/';
  await ctx.route('**/*',r=>r.request().url()===url?r.fulfill({contentType:'text/html',body:mock}):r.abort());
  connection=await install(port);
  await p.goto(url);
  console.log(await p.evaluate(()=>navigator.userAgent));

  p.setDefaultTimeout(12000);
  await p.waitForSelector('[data-pcp-maximize] select');
  await p.evaluate(()=>{
   const tabs=document.getElementById('tabs')||document.body.appendChild(document.createElement('div'));tabs.id='tabs';
   const btn=document.createElement('button');btn.dataset.screen='casino';btn.className='locked';tabs.append(btn);
   const screen=document.createElement('section');screen.id='screen-casino';document.body.append(screen);
   window.openCount=0;btn.onclick=()=>{openCount++;screen.className='active'};
  });
  await p.locator('[data-pcp=btn]').evaluate(b=>b.click());
  const f=p.frameLocator('iframe[data-pcp=panel]');
  await f.locator('.main-tabs [data-t=breed]').click();
  await f.locator('.subtabs [data-t=casino]').click();
  await f.locator('[data-game2111]').click();
  await f.locator('[data-game-note]:not(:empty)').waitFor();
  await p.waitForTimeout(250);
  assert.equal(await p.evaluate(()=>openCount),0);
  await p.evaluate(()=>document.querySelector('#tabs [data-screen=casino]').className='');
  await f.locator('[data-game2111]').click();
  await p.locator('iframe[data-pcp=panel]').waitFor({state:'detached'});
  assert.equal(await p.evaluate(()=>openCount),1);
  assert.deepEqual(errors,[]);
  console.log('PASS installed XPI, locked and open casino');
 }finally{if(errors.length)console.error(errors.slice(0,3));connection?.close();await ctx.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
