'use strict';
// Verify the public game → local save → extension → real iframe on synthetic trainers.
// open() blocks network requests and checks the local client hash before every run.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const pw=require(process.env.PCP_PLAYWRIGHT||'playwright');
const {open}=require('./vx633-all-teamswitch-matrix.test.cjs');
const {setupPension710}=require('./pen710-feed.ui.cjs');
const ext=path.resolve(process.env.EXT517||'chrome'),user=process.env.PCP_USER728,out=process.env.PCP_SHOTS;
const sizes=[[390,844],[820,1180],[1280,800]];
async function run(b,engine,w,h){
 const page=await open(b,w,h);
 const shot=async label=>{if(out)await page.screenshot({path:path.join(out,'park860-'+(user?'user-':'ext-')+engine+'-'+w+'-'+label+'.png'),scale:'css'})};
 let frame;
 try{
  await page.evaluate(setupPension710);
  const spec=await page.evaluate(()=>{
    const {Game:G,Perf,PensionScene,CONFIG,Screens}=client633;
    Perf.set('preset','eco');
    G.S.pension.mons.push({mon:{id:39,level:90,xp:0,reg:'kanto',rank:1,uid:'singer'},candy:0});
    G.save();Screens.pension.render();
    return {version:CONFIG.VERSION,limit:CONFIG.PENSION.FUN,alive:Perf.on('alive'),keys:[132,...PensionScene.funs()].sort((a,b)=>a-b),
      types:[...new Set(Object.values(G.DEX).flatMap(m=>m?.types||[]).map(t=>t.toLowerCase()))].sort()};
  });
  assert.equal(spec.version,require('./client673.cjs').selected.version);assert.equal(spec.limit,50);assert.equal(spec.alive,false);
  if(user){
   await page.evaluate(()=>{delete window.browser});
   await page.addScriptTag({path:path.resolve(user)});
  }else{
   await page.evaluate(()=>{
    const api=browser.storage.local,{get,set}=api;
    api.getKeys=async()=>Object.keys(store633);
    api.get=async k=>structuredClone(k==null?store633:await get(k));
    api.set=v=>set(structuredClone(v));
   });
   const html=fs.readFileSync(path.join(ext,'planner.html'),'utf8');
   const body=html.replace('<head>','<head><script>window.browser=parent.browser;</script>');
   assert.notEqual(html,body);
   await page.route('**/planner.html*',r=>r.fulfill({contentType:'text/html',body}));
   for(const file of require(path.join(ext,'manifest.json')).content_scripts[0].js)
    await page.addScriptTag({path:path.join(ext,file)});
  }
  const go=page.locator('#screen-pension [data-route2113="breed:fun"]');
  await go.waitFor();
  await go.evaluate(el=>el.scrollIntoView({block:'center',behavior:'instant'}));
  await page.waitForFunction(()=>{
    const el=document.querySelector('#screen-pension [data-route2113="breed:fun"]');
    el.scrollIntoView({block:'center',behavior:'instant'});
    const r=el.getBoundingClientRect();
    return r.left>=0&&r.right<=innerWidth+1&&r.height>=39&&
       document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)?.closest('[data-route2113]')===el;
  });
  const row=await go.evaluate(el=>{
    const bar=el.parentElement;
    return [bar.scrollWidth,bar.clientWidth,...Array.from(bar.children,b=>b.getBoundingClientRect().right)];
  });
  assert(row[0]<=row[1]+2&&row.slice(2).every(x=>x<=w+1),'native routes fit '+JSON.stringify(row));
  await shot('route');
  const read=()=>page.evaluate(()=>[localStorage.getItem(client633.CONFIG.SAVE_KEY),localStorage.getItem('pokecatch-perf')]);
  const baseline=await read();
  await go.tap();
  frame=await (await page.waitForSelector('iframe[data-pcp=panel][data-health=ok]',{timeout:15000})).contentFrame();
  const count=n=>frame.waitForFunction(n=>document.querySelector('[data-park-count]')?.textContent===n+' / 50',n,{timeout:14000});
  const check=msg=>frame.waitForFunction(msg=>document.querySelector('[data-park-motion]')?.textContent.includes(msg),msg);
  await count(0);
  await check('关了公园动画');
  assert.equal(await page.evaluate(()=>client633.Frames.open('penfun')),false);
  const keys=await frame.evaluate(()=>PCP.penFun860.list({},PCP_APP.data().species.sp).map(r=>r.key));
  assert.deepEqual(keys.filter(k=>typeof k==='number').sort((a,b)=>a-b),spec.keys);
  assert.deepEqual(keys.filter(k=>typeof k==='string').sort(),spec.types);
  assert.equal(await frame.locator('[data-park-key]').count(),50);
  await shot('off');
  assert.deepEqual(await read(),baseline,'opening the guide must not write settings or a game save');
  assert.equal(await page.evaluate(()=>{client633.Perf.set('alive',true);return client633.Perf.on('alive')}),true);
  await frame.locator('[data-park-check]').tap();
  await check('已开启');
  await page.emulateMedia({reducedMotion:'reduce'});
  await frame.locator('[data-park-check]').tap();
  await check('系统正在减少');
  await page.emulateMedia({reducedMotion:'no-preference'});
  await frame.locator('[data-park-check]').tap();
  await check('已开启');
  const insert=arr=>page.evaluate(arr=>{
    const G=client633.Game,results=arr.map(k=>G.penFound(k));
    G.save();return results;
  },arr);
  assert.deepEqual(await insert(['fire',39,39]),[{n:1,all:false},{n:2,all:false},null]);
  await count(2);
  await frame.locator('[data-park-filter=done]').tap();
  assert.equal(await frame.locator('[data-park-key]').count(),2);
  const remaining=keys.filter(k=>k!==39&&k!=='fire'),last=remaining.pop();
  const done=await insert(remaining);
  assert.deepEqual(done.at(-1),{n:49,all:false});
  await count(49);
  assert.equal(await page.evaluate(()=>client633.Frames.open('penfun')),false);
  assert.deepEqual(await insert([last]),[{n:50,all:true}]);
  assert.equal(await page.evaluate(()=>client633.Frames.open('penfun')),true);
  const full=await read();
  await count(50);
  assert.match(await frame.locator('[data-park-reward]').textContent(),/已解锁.*开心果/);
  assert.equal(await frame.locator('[data-park-key][data-state=done]').count(),50);
  await shot('complete');
  assert.deepEqual(await read(),full,'viewing all entries must leave game storage untouched');
  assert.deepEqual(page.errors,[]);
  console.log('PASS PENFUN860 native',engine,w,h,user?'userscript':'extension','50 official keys, native route, eco, alive, OS, 0 → 2 → 49 → 50, frame unlock, 0 plugin writes');
 }catch(e){
  await shot('error').catch(()=>{});
  console.log('native',await page.evaluate(()=>[!!window.__pcpFastSave,document.querySelector('iframe[data-pcp=panel]')?.dataset.health,
   document.querySelector('[data-route2113="breed:fun"]')?.getBoundingClientRect().toJSON(),store633?.pcpSnap?.pen734?.fun,client633.Game.S.pension.fun?.length]).catch(()=>null));
  if(frame)console.log('panel',await frame.evaluate(()=>[!!window.PCP_TK,document.querySelector('[data-park-motion]')?.textContent,document.querySelector('[data-park-count]')?.textContent,document.body.innerText.slice(0,240)]).catch(()=>null));
  throw e;
 }finally{await page.close()}
}
let finished=false;
process.once('beforeExit',()=>{if(!finished&&!process.exitCode){console.error('Incomplete PENFUN860 test');process.exitCode=1}});
(async()=>{
 for(const engine of process.env.ENGINE407?[process.env.ENGINE407]:['chromium','firefox']){
  const b=await pw[engine].launch({headless:true});
  try{for(const [w,h] of sizes)await run(b,engine,w,h)}finally{await b.close()}
 }
 finished=true;
})().catch(e=>{console.error(e);process.exitCode=1});
