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
  await p.evaluate(()=>{
   mock.roam={at:{380:{ch:0,until:Date.now()+900000}},caught:[]};mock.adv.nodes[0].roamer=380;mock.under={};store161();
   document.body.innerHTML='<style>.slot,.pc-cell{display:inline-block;width:42px;height:40px}</style><div id="tabs"><button data-screen="team">team</button><button data-screen="adventure">adv</button></div><div id="screen-adventure" class="active"><div id="bag-panel"></div></div><div id="screen-team"><input id="pc-search"><div id="team-slots"></div><div id="pc-grid"></div></div>';
   const $=s=>document.querySelector(s);let drag;
   function draw(){$('#team-slots').innerHTML=mock.team.map(u=>'<div class="slot" data-uid="'+u+'">'+u+'</div>').join('');$('#pc-grid').innerHTML=mock.mons.filter(m=>!mock.team.includes(m.uid)).map(m=>'<span class="pc-cell" data-uid="'+m.uid+'">'+m.uid+'</span>').join('')}
   document.addEventListener('click',e=>{if(e.target.dataset.screen){for(const k of ['team','adventure'])$('#screen-'+k).classList.toggle('active',k===e.target.dataset.screen);draw()}});
   document.addEventListener('pointerdown',e=>{drag=e.target.dataset.uid});
   document.addEventListener('pointerup',e=>{if(!drag)return;const i=[...$('#team-slots').children].findIndex(el=>{const r=el.getBoundingClientRect();return e.clientX>=r.left&&e.clientX<r.right&&e.clientY>=r.top&&e.clientY<r.bottom});if(i<0)return;const f=mock.team.indexOf(+drag);if(f>=0)mock.team[f]=mock.team[i];mock.team[i]=+drag;drag=null;draw();setTimeout(store161,1800)});
   draw();window.dispatchEvent(new Event('storage'));
  });
  await p.waitForTimeout(1300);await p.locator('[data-pcp=btn]').first().evaluate(e=>e.click());
  await p.waitForTimeout(1600);const f=p.frames().find(x=>x.url().includes('planner.html'));assert(f);f.page().setDefaultTimeout(8000);
  await f.locator('[data-find218]').click();await f.locator('dialog input').fill('拉帝亚斯');await f.locator('dialog [data-tasks] button').first().click();
  console.log('UI',await f.locator('#pcp-boss-setteam').textContent(),await f.locator('#tools').isVisible());
  const size=()=>f.locator('#pcp-boss-setmsg').evaluate(e=>parseFloat(getComputedStyle(e).fontSize));const before=await size();
  await f.locator('#tools summary').click();
  await f.locator('button[data-fit="small"]').click();await f.locator('[data-text224="-5"]').click();
  assert.equal(await f.locator('#text-value224').textContent(),'95%');assert.equal(await f.locator('#zoom-value').textContent(),'76%');
  await f.locator('#tools summary').click();
  console.log("font",before,await size());assert((await size())<before);
  for(const width of [320,360,390,430]){
    await p.setViewportSize({width,height:740});await p.waitForTimeout(250);
    const dims=await f.evaluate(()=>[innerWidth,document.documentElement.scrollWidth]);console.log('width',width,dims);assert(dims[1]<=dims[0]+1);
  }
  await f.locator('#pcp-boss-setteam').click();
  await p.waitForTimeout(5000);const msg=await f.locator('#pcp-boss-setmsg').textContent();console.log('RESULT',msg,await p.evaluate(()=>mock.team));assert.match(msg,/已核对/);
  const expected=[28,20,8,4,12,7],read=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('gachamon-save-v1')).team);
  assert.deepEqual(await read(),expected);assert.equal(await p.locator('[data-pcp=roam222]').count(),0);
  await f.locator('#tabs .subtabs [data-t="story"]').click();await f.locator('[data-roam219="380"]').click();
  await p.evaluate(()=>{mock.team=[1,2,3,4,5,6];store161();document.querySelector('[data-screen=team]').click();window.dispatchEvent(new Event('storage'))});
  await p.waitForTimeout(1200);await f.locator('#pcp-story-setteam').click();await p.waitForTimeout(5000);
  console.log('STORY',await f.locator('#pcp-story-setmsg').textContent(),await read());assert.deepEqual(await read(),expected);
  await f.locator('#pcp-story-roam-follow223').click();const tracker=p.locator('[data-pcp=roam222]');await tracker.waitFor({timeout:7000});
  console.log('FOLLOW',await tracker.textContent());
  await p.evaluate(()=>{mock.team=[1,2,3,4,5,6];store161();window.dispatchEvent(new Event('storage'))});
  await p.waitForFunction(w=>JSON.stringify(JSON.parse(localStorage.getItem('gachamon-save-v1')).team)===JSON.stringify(w),expected,{timeout:19000});
  await tracker.locator('button').click();console.log('STOP',await tracker.textContent());assert(await tracker.locator('button').isHidden());
  await p.waitForTimeout(1500);await p.locator('[data-pcp=btn]').first().evaluate(e=>e.click());await p.waitForTimeout(1800);
  const again=p.frames().find(x=>x.url().includes('planner.html'));assert(again);
  assert.equal(await again.locator('#text-value224').textContent(),'95%');assert.equal(await again.locator('#zoom-value').textContent(),'76%');
  assert.deepEqual(errors.filter(e=>e.includes('ReferenceError')||e.includes('TypeError')),[]);
  console.log('PASS installed XPI both team entrances, saved order, follow, repair, stop, mobile sizing');
 }finally{if(errors.length)console.error(errors.slice(0,3));connection?.close();await ctx.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
