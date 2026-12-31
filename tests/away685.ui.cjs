'use strict';
// Offline, synthetic profile. Start with a battle open, then use the native title and catch-up.
const pw=require(process.env.PCP_PLAYWRIGHT||'playwright'),fs=require('fs'),path=require('path'),assert=require('node:assert/strict');
const {app,host,gameFile,document677}=require('./boss677.browser-fixture.cjs');
const {selected}=require('./client673.cjs');
const modern=selected?.id==='0640';
const chrome=process.argv.includes('extension'),firefox=process.argv.includes('firefox'),stop=process.argv.includes('cancel');
const shiny=process.argv.includes('shiny'),conflict=process.argv.includes('conflict');
const root=path.join('dist','away685',process.argv.slice(2).filter(a=>/^[a-z0-9]+$/i.test(a)).join('-')||'script');
// In an isolated, network-blocked browser only, supply a known winning
// mid-battle fixture for the first title. Never change the settlement code.
function titleFixture(){
 const {make,cold}=require('./boss677.official.cjs').official();
 const s=make({at:Date.now(),step:2,chroma:true});
 s.adv.battle.enemies[0].hp=1;
 if(modern){
  const hit=global.PCP.bossForecast736({...s,client640:true},{mode:'fixed'});
  assert(hit&&hit.first>0);
  s.bossN=hit.serial+hit.first-2;
 }
 for(let k=0;k<(modern?1:2000);k++){
  s.lastTick++;
  if(cold(JSON.stringify(s),10000).elapsed){
   // Preserve the synthetic profile migrations performed by the first game load.
   const patch={adv:s.adv,lastTick:s.lastTick,...(modern?{bossN:s.bossN}:{})};
   return 'G.load();Object.assign(G.S,'+JSON.stringify(patch)+');G.save({idle:true});';
  }
 }
 throw Error('no matching synthetic title fixture');
}
fs.mkdirSync(root,{recursive:true});
async function test(){
 const ffExt=firefox&&process.argv.includes('xpi');
 const {freePort,install}=require('./plan669-extensions.ui.cjs');
 const port=ffExt?await freePort():0;
 const ctx=await pw[firefox?'firefox':'chromium'].launchPersistentContext('',{
  headless:true,executablePath:firefox?process.env.FIREFOX685:process.env.CHROME685||pw.chromium.executablePath(),
  proxy:{server:'http://127.0.0.1:9'},viewport:{width:390,height:844},hasTouch:true,
  args:ffExt?['--remote-debugging-port='+port]:chrome?['--disable-extensions-except='+path.resolve(process.env.EXT669||'chrome'),'--load-extension='+path.resolve(process.env.EXT669||'chrome')]:[]});
 let p,ws,loads=0;
 try{
  if(ffExt)ws=await install(port);
  const body=document677({runtime:true,live:true,script:!chrome&&!ffExt,auto685:true,chroma:shiny,plain:modern&&process.argv.includes('miss')});
  await ctx.route('**/*',r=>{
   const u=r.request().url();
   if(/^(?:chrome-extension|moz-extension|blob|data):/.test(u))return r.continue();
   if(u===host){
    loads++;
    const sample=loads===2&&shiny&&process.argv.includes('winning');
    return r.fulfill({contentType:'text/html',body:sample?body.replace('if(existing&&auto685){','if(existing&&auto685){'+titleFixture()):body});
   }
   if(u===gameFile||u===host+'fixture.js')return r.fulfill({contentType:'text/javascript',body:u===gameFile?app:fs.readFileSync('pcplanner.user.js','utf8')});
   if(u.startsWith(host+'?clock='))return r.fulfill({status:200,headers:{date:new Date().toUTCString()}});
   return r.abort();
  });
  p=await ctx.newPage();p.setDefaultTimeout(13000);
  p.on('pageerror',e=>console.log('error',e.message.slice(0,120)));
  await p.goto(host,{waitUntil:'domcontentloaded'});await p.bringToFront();
  const start=p.locator('[data-pcp=away-start]'),panel=p.locator('[data-pcp=away-auto]');
  await start.waitFor();await p.waitForTimeout(2000);
  const shots=async(stage,loc)=>{
   if(stage==='title')assert.match(await loc.innerText(),shiny?/异色/:/普通/);
   for(const [width,height] of [[1280,800],[820,1180],[390,844]]){
    await p.setViewportSize({width,height});await p.waitForTimeout(150);await loc.scrollIntoViewIfNeeded();
    const r=await loc.boundingBox();assert(r&&r.x>=0&&r.y>=0&&r.x+r.width<=width+1&&r.y+r.height<=height+1,JSON.stringify(r));
    if(stage==='finish'){
      const game=await p.locator('#modal-root.open .oc-modal').first().boundingBox({timeout:2500});
      assert(game&&r.y+r.height<=game.y+1,'receipt covers game report '+JSON.stringify({r,game}));
    }
    await p.screenshot({path:root+'/'+(chrome?'ext':firefox?'ff':'web')+'-'+stage+width+'.png'});
   }
  };
  await shots('start',start);
  assert.match(await p.locator('[data-pcp=boss-live]').innerText(),/^(首领|异色捕捉) · 超梦 · /);
  console.log('starting',await start.isEnabled());
  if(process.argv.includes('first'))await p.locator('[aria-label=离线捕获目标]').selectOption('first');
  await start.click();
  const warning=p.locator('[data-pcp=away-warning]');
  {
    assert(await warning.isVisible());assert.equal(loads,1);
    if(modern){
      assert.match(await warning.innerText(),/顺序固定[\s\S]*不会重抽[\s\S]*只刷新一次[\s\S]*账号/);
      assert.equal(await warning.locator('[data-pcp=away-repeat]').count(),0);
      assert(await warning.locator('[data-pcp=away-once]').isVisible());
    }else{
      assert.match(await warning.innerText(),/30 次[\s\S]*流量[\s\S]*账号/);
      assert(await warning.locator('[data-pcp=away-repeat]').isVisible());
    }
    await shots('warning',warning);
    await warning.locator('[data-pcp=away-cancel]').click();assert.equal(loads,1);
    assert(!await warning.isVisible());
    await start.click();
    await warning.locator(modern||process.argv.includes('once')?'[data-pcp=away-once]':'[data-pcp=away-repeat]').click();
  }
  await panel.waitFor();
  console.log('title',loads,await panel.innerText());

  if(process.argv.includes('directstop')||process.argv.includes('restore')){
    assert.match(await panel.innerText(),modern?/只刷新一次/:/第 1 \/ 30 次/);
    const end=panel.locator('[data-pcp=away-end]');
    assert(await end.isVisible());
    assert.match(await end.innerText(),/停止/);
    await shots('running',panel);
    await end.tap();assert.equal(await panel.count(),0);
    assert.equal(await p.evaluate(()=>sessionStorage.getItem('pcp.away685')),null);
    await p.waitForTimeout(1200);assert.equal(loads,2);
    if(process.argv.includes('restore')){
      // A legacy record on an ordinary refresh is not the planner's navigation.
      await p.evaluate(()=>{
        const at=Date.now();
        sessionStorage.setItem('pcp.away685',JSON.stringify({mode:'5',round:4,rows:[],until:at+500000,at,
          name:'测试',id:150,once:false,shiny:false,previous:0}));
      });
      await p.reload({waitUntil:'domcontentloaded'});await panel.waitFor();
      assert.match(await panel.innerText(),/继续上次的刷新捕获/);
      assert.match(await panel.innerText(),/第 4 \/ 30 次/);
      assert(await end.evaluate(b=>document.activeElement===b));
      await shots('restore',panel);await p.waitForTimeout(1600);
      assert.equal(loads,3);assert(await end.isVisible());
      await end.tap();assert.equal(await panel.count(),0);
      await p.reload({waitUntil:'domcontentloaded'});await p.waitForTimeout(1400);
      assert.equal(await panel.count(),0);assert.equal(loads,4);
      assert.equal(await p.evaluate(()=>sessionStorage.getItem('pcp.away685')),null);
      if(modern){
        // On 0.6.40+, even confirming a legacy multi-refresh record must stop without entering or reloading.
        await p.evaluate(()=>{
          const at=Date.now();
          sessionStorage.setItem('pcp.away685',JSON.stringify({mode:'5',round:4,rows:[],until:at+500000,at,
            name:'测试',id:150,once:false,shiny:false,previous:0}));
        });
        await p.reload({waitUntil:'domcontentloaded'});await panel.waitFor();
        await panel.locator('[data-pcp=away-toggle]').click();
        await p.waitForFunction(()=>/旧版连续刷新任务已停止/.test(document.querySelector('[data-pcp=away-auto]')?.innerText||''));
        assert(await p.evaluate(()=>document.body.classList.contains('titled')));
        assert.equal(loads,5);
      }
    }
    return;
  }
  if(process.argv.includes('touch')){
    const left=async()=>Number((await panel.innerText()).match(/(\d+) 秒后/)?.[1]);
    await p.waitForFunction(()=>/秒后返回结算/.test(document.querySelector('[data-pcp=away-auto]')?.innerText));
    const before=await left();
    await p.touchscreen.tap(16,25);await p.mouse.click(15,24);await p.keyboard.press('ArrowDown');
    await p.waitForTimeout(1200);
    assert((await left())<before,'background tap stopped countdown: '+await panel.innerText());
    assert(!/已交还|已停止|已暂停/.test(await panel.innerText()));
    assert.equal(loads,2);
    const toggle=panel.locator('[data-pcp=away-toggle]');
    await toggle.click();
    const paused=async()=>Number((await panel.innerText()).match(/还剩 (\d+) 秒/)?.[1]);
    const startLeft=await paused();
    assert(startLeft>0&&startLeft<=before);
    await p.waitForTimeout(1200);
    assert((await paused())<startLeft);
    assert.match(await panel.innerText(),/恢复自动捕获/);
    await shots('paused',panel);
    if(conflict){
      await p.evaluate(()=>window.dispatchEvent(new StorageEvent('storage',{key:'gachamon-save-v1'})));
      assert.match(await panel.innerText(),/其他页面更新/);
      assert(!/恢复自动捕获/.test(await panel.innerText()));
      assert.equal(loads,2);return;
    }
    if(process.argv.includes('expired')){
      await p.waitForFunction(()=>document.querySelector('[data-pcp=away-auto]')?.innerText.includes('已到时间'),null,{timeout:35000});
      await p.waitForTimeout(1100);
      assert(await p.evaluate(()=>document.body.classList.contains('titled')));
      assert.equal(loads,2);
    }
    await toggle.click();
    assert(!/已暂停|已改变/.test(await panel.innerText()));
    console.log('touch, pause, resume',before,startLeft,process.argv.includes('expired')?'after deadline':'before deadline');
  }

  if(conflict){
   await p.evaluate(()=>window.dispatchEvent(new StorageEvent('storage',{key:'gachamon-save-v1'})));
   await p.waitForTimeout(1500);
   assert.match(await panel.innerText(),/其他页面更新/);assert.equal(loads,2);return;
  }
  if(stop){
    await panel.locator('[data-pcp=away-toggle]').click();await p.waitForTimeout(1200);
    assert.match(await panel.innerText(),/已暂停/);
    await panel.locator('[data-pcp=away-end]').click();assert.equal(await panel.count(),0);
    assert.equal(loads,2);return;
  }
  await shots('title',panel);
  await p.waitForFunction(()=>/已核实入包|自动操作已停止/.test(document.querySelector('[data-pcp=away-auto]')?.innerText||''),null,{timeout:370000});
  console.log('result',loads,await panel.innerText());
  if(process.argv.includes('miss')){
    assert.match(await panel.innerText(),modern?/刷新不会重抽/:/筛选结束/);assert.equal(loads,2);
    if(modern)assert(await p.evaluate(()=>document.body.classList.contains('titled')));
    await p.waitForTimeout(2500);assert.equal(loads,2);return;
  }
  if(process.argv.includes('exhaust')){
   assert(!modern,'0.6.40+ disables multi-refresh rerolls');
   assert.equal(loads,31);assert.match(await panel.innerText(),/筛选结束/);return;
  }
  if(process.argv.includes('winning'))assert.equal(loads,2);
  assert.match(await panel.innerText(),/已核实入包/);
  assert.match(await panel.innerText(),/从点击到停止共 (?:\d+ 分 )?\d+ 秒/);
  if(!shiny)assert.match(await panel.innerText(),/离线第 \d+ 球/);
  await shots('finish',panel);
  await panel.locator('summary').click();
  assert.match(await panel.innerText(),/预计第 \d+ 球/);
  await p.waitForFunction(()=>{
    const receipt=document.querySelector('[data-pcp=away-auto]'),modal=document.querySelector('#modal-root.open .oc-modal');
    return receipt&&modal&&receipt.getBoundingClientRect().bottom<=modal.getBoundingClientRect().top+1;
  });
  await panel.locator('button').click();assert.equal(await panel.count(),0);
  assert(await p.locator('#modal-root.open .oc-modal').isVisible());
  assert(await p.evaluate(flag=>window.client677.Game.S.mons.some(m=>m.id===150&&!!m.shiny===flag&&m.caughtAt),shiny));
 }catch(e){
  if(p){console.log(await p.evaluate(()=>[document.body.className,document.querySelector('.ti-go')?.innerText,document.querySelector('[data-pcp=boss-live]')?.innerText?.slice(-270),document.querySelector('[data-pcp=away-auto]')?.innerText,document.querySelector('#modal-root')?.innerText?.slice(0,80)]).catch(()=>''));await p.screenshot({path:root+'/fail-'+process.argv.slice(2).join('-')+'.png'}).catch(()=>{})}
  throw e;
 }finally{ws?.close();await ctx.close()}
}
test().then(()=>console.log('PASS AWAY685')).catch(e=>{console.error(e);process.exitCode=1});
