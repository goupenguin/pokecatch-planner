'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const play=require(process.env.PCP_PLAYWRIGHT||'playwright'),setup=require('./heat515.ui.cjs');
const dir=path.resolve(process.env.CHROME515||'chrome'),shots=process.env.PCP_SHOTS884;
process.env.BOX515='180';
const original=JSON.stringify({atk:false,weather:true,glint:true,glass:true,bg:true,banner:true,sleep:0});
async function check(p,name,width){
  p.setDefaultTimeout(15000);
  await p.evaluate(()=>real440.Mega?.rankBack?.());
  const html=fs.readFileSync(path.join(dir,'planner.html'),'utf8');
  const body=html.replace('<head>','<head><script>window.browser=parent.browser;</script>');
  await p.route('**/planner.html*',r=>r.fulfill({contentType:'text/html',body}));
  await p.waitForFunction(()=>window.__pcpFastSave?.(['stats'])?.stats&&!document.documentElement.hasAttribute('data-pcp-waiting'));
  const read=()=>p.evaluate(()=>localStorage.getItem('pokecatch-perf'));
  assert.equal(await read(),original);
  await p.evaluate(()=>window.__pcpOpen(true));
  const f=await(await p.waitForSelector('iframe[data-pcp=panel][data-health=ok]')).contentFrame();
  await f.waitForFunction(()=>window.PCP_APP?.data()?.moves);
  await f.locator('#tabs [data-t=rem]').first().click();
  const health=f.locator('[data-fold=health74]'),toggle=f.locator('[data-native-decor884]');
  await health.locator('summary').click();
  await toggle.waitFor({state:'visible'});
  await toggle.evaluate(n=>n.scrollIntoView({block:'center'}));
  assert.equal(await toggle.innerText(),'同时关闭游戏装饰');
  assert.ok(await toggle.evaluate(n=>{const r=n.getBoundingClientRect();return r.x>=0&&r.right<=innerWidth+1&&n.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))}));
  if(shots){fs.mkdirSync(shots,{recursive:true});await p.screenshot({path:path.join(shots,'decor-'+name+'-'+width+'.png')})}
  await toggle.click();
  await p.waitForFunction(()=>JSON.parse(localStorage.getItem('pokecatch-perf')).weather===false);
  assert.equal(JSON.parse(await read()).atk,false);
  await f.locator('[data-native-decor884="0"]').waitFor({state:'visible'});
  await p.evaluate(()=>{const k='pokecatch-perf';localStorage.setItem(k,JSON.stringify({...JSON.parse(localStorage.getItem(k)),atk:true,glint:true,sleep:300000}))});
  await toggle.click();
  await p.waitForFunction(()=>!localStorage.getItem('pcp-perf-backup579'));
  assert.deepEqual(JSON.parse(await read()),{...JSON.parse(original),atk:true,sleep:300000});
  console.log('PASS',name,width,'embedded decoration button, acknowledgement and restore');
}
(async()=>{for(const name of ['chromium','firefox']){
  const b=await play[name].launch({headless:true});
  try{for(const w of [390,820,1280])await setup(b,w,p=>check(p,name,w),
    p=>p.evaluate(v=>localStorage.setItem('pokecatch-perf',v),original))}
  finally{await b.close()}
}})().catch(e=>{console.error(e);process.exitCode=1});
