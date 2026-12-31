'use strict';
// Real trusted input in the bundled iframe. Only the queue clock, power
// status and a deliberately pending background job are simulated.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const pw=require(process.env.PCP_PLAYWRIGHT||'playwright'),setup=require('./heat515.ui.cjs');
const engine=process.env.ENGINE407||'chromium',base=process.argv.includes('--baseline');
const dir=path.resolve(process.env.CHROME515||'chrome');
const script=process.env.SCRIPT707;
if(script)process.env.REF515='off';
if(base){
  assert.ok(!script&&process.env.CHROME515,'set CHROME515 to the extracted 6.5.63 Chrome package');
  for(const file of ['glue.js','idle416.js','game.js']){
    const ref=require('node:child_process').execFileSync('git',['show','def663b6:chrome/'+file],{encoding:'utf8',windowsHide:true,maxBuffer:8e6});
    assert.ok(fs.readFileSync(path.join(dir,file),'utf8').replaceAll('\r\n','\n')===ref.replaceAll('\r\n','\n'),file+' baseline mismatch');
  }
}
process.env.BOX515='1544';
const html=fs.readFileSync(path.join(dir,'planner.html'),'utf8').replace('<head>','<head><script>window.browser=parent.browser;</script>');
async function instrument(page){
  await page.evaluate(()=>{
    const battery=new EventTarget();
    Object.assign(battery,{level:.9,charging:false});
    Object.defineProperty(navigator,'getBattery',{configurable:true,value:async()=>battery});
    const logs={starts:0,aborts:0,signals:0,messages:0};
    let t=Date.now(),id=0;
    const pending=new Map();
    const wrap=create=>o=>{
      const task={kind:'probe',prepare:s=>({key:s.cycle}),run:(item,signal)=>new Promise(ok=>{
        logs.starts++;signal.addEventListener('abort',()=>{logs.aborts++;ok(false)},{once:true});
      })};
      const q=create({...o,jobs:[task],now:()=>t,limited:()=>false,
        schedule(fn,ms){pending.set(++id,{fn,at:t+ms});return id},clear:k=>pending.delete(k)});
      const send=q.input;
      q.input=age=>{logs.signals++;send(age)};
      return q;
    };
    if(globalThis.PCPIdle416)PCPIdle416.create=wrap(PCPIdle416.create);
    else Object.defineProperty(window,'PCPIdle416',{configurable:true,set(api){
      api.create=wrap(api.create);
      Object.defineProperty(window,'PCPIdle416',{value:api,configurable:true,writable:true});
    }});
    addEventListener('message',e=>{if(e.data?.pcp==='panel-input707')logs.messages++});
    window.sample707=()=>({...logs,run:window.__pcpDiagnostics20().precompute?.running,next:pending.size});
    window.advance707=async ms=>{
      const end=t+ms;
      for(let n=0;n<40;n++){
        const row=[...pending.entries()].sort((a,b)=>a[1].at-b[1].at)[0];
        if(!row||row[1].at>end){t=end;return sample707()}
        t=row[1].at;pending.delete(row[0]);row[1].fn();await Promise.resolve();await Promise.resolve();
      }
      throw Error('unexpected queue loop');
    };
    window.battery707=(level,charging)=>{
      const kind=charging!==battery.charging?'chargingchange':'levelchange';
      Object.assign(battery,{level,charging});battery.dispatchEvent(new Event(kind));return sample707();
    };
  });
}
async function run(page,width){
  page.setDefaultTimeout(16000);
  if(script){
    await page.evaluate(()=>{delete window.browser});
    await instrument(page);
    await page.addScriptTag({path:script});
  }else await page.route('**/planner.html*',r=>r.fulfill({contentType:'text/html',body:html}));
  await page.waitForFunction(()=>window.__pcpFastSave?.(['stats'])?.stats&&window.__pcpDiagnostics20?.().precompute);
  await page.evaluate(()=>window.__pcpOpen(true));
  const el=await page.waitForSelector('iframe[data-pcp=panel][data-health=ok]');
  const frame=await el.contentFrame();
  await frame.waitForFunction(()=>window.PCP_APP?.data()?.moves);
  const tab=frame.locator('#tabs .main-tabs [data-t=lv]');
  await tab.waitFor();
  await page.waitForTimeout(250);
  const before=await page.evaluate(()=>sample707());
  const almost=await page.evaluate(()=>advance707(599999));
  assert.equal(almost.run,'');
  const start=await page.evaluate(()=>advance707(1));
  assert.equal(start.run,'probe','ten minutes '+JSON.stringify({before,start}));
  // A script event, wrong token or sibling frame cannot interrupt the job.
  await frame.evaluate(()=>{
    window.dispatchEvent(new Event('pointerdown'));
    parent.postMessage({pcp:'panel-input707',tk:'wrong'},'https://pokecatch-online.app');
  });
  await page.evaluate(()=>postMessage({pcp:'panel-input707',tk:document.querySelector('iframe[data-pcp=panel]').contentWindow.PCP_TK},location.origin));
  await page.waitForTimeout(60);
  const protectedState=await page.evaluate(()=>sample707());
  assert.equal(protectedState.run,'probe');
  const box=await tab.boundingBox();
  await page.touchscreen.tap(box.x+box.width/2,box.y+box.height/2);
  await frame.locator('#tabs .subtabs [data-t=box]').waitFor();
  await page.waitForTimeout(100);
  const touch=await page.evaluate(()=>sample707());
  assert.equal(touch.aborts,base?0:1,'touch '+JSON.stringify(touch));
  if(base){console.log('BASE',engine,width,'real panel touch, still running',touch.run);return}
  assert.equal(touch.run,'');assert.equal(touch.messages-protectedState.messages,1,'one touch = one message');
  // A tap may yield several browser events. At most one more activity
  // message marks the end of the gesture, without a recurring timer.
  await page.waitForTimeout(1050);
  const settled=await page.evaluate(()=>sample707());
  assert(settled.messages-touch.messages<=1);
  assert.equal(settled.aborts,1);
  assert.equal((await page.evaluate(()=>advance707(599999))).run,'');
  assert.equal((await page.evaluate(()=>advance707(1))).run,'probe');
  const low=await page.evaluate(()=>battery707(.25,false));
  assert.equal(low.run,'');assert.equal(low.aborts,2);
  assert.equal((await page.evaluate(()=>advance707(120000))).starts,2);
  await page.evaluate(()=>battery707(.2,true));
  const plug=await page.evaluate(()=>advance707(60000));
  assert.equal(plug.run,'probe','charging '+JSON.stringify(plug));
  // The manual tab change must still finish, and only the idle job stops.
  await frame.locator('#tabs .subtabs [data-t=box]').focus();
  await page.waitForTimeout(1050);
  await page.keyboard.press('Enter');
  await frame.locator('#boxg .bcard').first().waitFor();
  await page.waitForFunction(()=>!sample707().run);
  const key=await page.evaluate(()=>sample707());
  assert.equal(key.aborts,3);assert.equal(key.messages-settled.messages,1);
  assert.equal(await frame.locator('#box-pages').evaluate(el=>el.textContent.replace(/[,\s]/g,'').includes('1544')),true);
  console.log('PASS',engine,width,script?'userscript':'extension','touch, one message, 25% battery, charge, keyboard, manual box, stale inputs',key);
}
(async()=>{
  const b=await pw[engine].launch({headless:true});
  try{for(const w of (process.env.WIDTH707||'390,820,1280').split(',').map(Number))await setup(b,w,p=>run(p,w),instrument)}
  finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
