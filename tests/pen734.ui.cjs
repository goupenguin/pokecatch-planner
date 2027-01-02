'use strict';
const assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs');
const pw=require(process.env.PCP_PLAYWRIGHT||'playwright');
const {open}=require('./vx633-all-teamswitch-matrix.test.cjs');
const {setupPension710}=require('./pen710-feed.ui.cjs');
const root=path.resolve(process.env.PCP_EXT712||'chrome'),script=process.env.PCP_USER728;
const out=process.env.PCP_SHOTS;
if(out)fs.mkdirSync(out,{recursive:true});
async function run(b,name,w,h){
 const page=await open(b,w,h);
 const btn='[data-pcp-pen-ditto678]',hint='[data-pcp-pen-pair730]';
 const shot=async label=>{
   const fit=await page.evaluate(()=>{
     const bar=document.querySelector('[data-pcp=minbar]'),screen=document.getElementById('screen-pension');
     const r=bar?.getBoundingClientRect(),box=document.getElementById('toasts')?.getBoundingClientRect();
     const head=screen.querySelector('.map-head,.pen-head')?.getBoundingClientRect();
     if(!r?.height||!box)return {missing:true};
     return {bottom:r.bottom,top:box.top,title:head?.top,scroll:screen.scrollTop};
   });
   if(out)await page.screenshot({path:path.join(out,'pen734-'+name+'-'+w+'-'+label+'.png')});
   if(label!=='failure'){
     assert(fit.top>=fit.bottom,'native confirmations must clear the clock '+JSON.stringify(fit));
     if(label==='empty'&&!fit.scroll&&fit.title!=null)assert(fit.title>=fit.bottom,'title must clear the clock '+JSON.stringify(fit));
   }
 };
 try{
  await page.evaluate(setupPension710);
  await page.evaluate(()=>{
    const {Game:G,Screens}=client633,S=G.S;
    const mon=(id,uid,shiny=false)=>({uid,id,level:82,reg:'kanto',shiny,rank:5,xp:0});
    S.mons.unshift(mon(132,'helper',true),mon(132,'plain'),mon(25,'layer',true));
    S.pension={pts:2500,lvSeen:4,supIn:1,mons:[],eggs:[],tick:G.time(),egg:0,laid:0};
    window.requests734=[];
    browser.runtime.onMessage={addListener:fn=>requests734.push(fn),removeListener(){}};
    window.ack734=()=>{G.save();Screens.pension.render()};
    ack734();
  });
  if(script)await page.addScriptTag({path:path.resolve(script)});
  else for(const file of require(path.join(root,'manifest.json')).content_scripts[0].js)await page.addScriptTag({path:path.join(root,file)});
  await page.waitForSelector(btn);
  await page.waitForSelector('[data-pcp-pen-shiny679]');
  await page.waitForTimeout(180);
  await shot('empty');
  const v41=await page.evaluate(()=>typeof client633.Game.penLay==='function');
  assert.match(await page.locator(hint).textContent(),v41?/普通放产蛋位/:/辅助位缺百变怪/);
  await page.locator(btn).click({timeout:2500});
  await page.waitForFunction(()=>saved633().pension.mons.some(x=>x.sup&&x.mon.uid==='helper'),null,{timeout:3800});
  await page.evaluate(()=>client633.Screens.pension.render());
  await page.waitForFunction(()=>document.querySelector('[data-pcp-pen-pair730]')?.textContent.includes('×1.25'));
  await page.waitForFunction(()=>{
    const el=document.querySelector('[data-pcp-pen-shiny679]');if(!el)return false;
    el.scrollIntoView({block:'center',behavior:'instant'});
    const b=el.getBoundingClientRect();
    return !!document.elementFromPoint(b.left+b.width/2,b.top+b.height/2)?.closest('[data-pcp-pen-shiny679]');
  },null,{timeout:6000,polling:150});
  await shot('helper');
  assert.equal(await page.locator(btn).isDisabled(),true);
  const fit=await page.locator('[data-pcp-slot600="pension-eta"]').evaluate(el=>{
    const r=el.getBoundingClientRect(),b=el.querySelector('[data-pcp-pen-shiny679]').getBoundingClientRect();
    return r.left>=0&&r.right<=innerWidth+1&&el.scrollWidth<=el.clientWidth+1&&document.elementFromPoint(b.left+b.width/2,b.top+b.height/2)?.closest('[data-pcp-pen-shiny679]')!=null;
  });
  assert(fit,'toolbar fits and is clickable');
  await page.locator('[data-pcp-pen-shiny679]:not(:disabled)').click({timeout:3200});
  await page.waitForFunction(()=>saved633().pension.mons.filter(x=>!x.sup).length===2,null,{timeout:4500});
  await page.waitForFunction(()=>document.querySelector('[data-pcp-pen-status678]')?.textContent.includes('已配好'),null,{timeout:4100});
  await page.evaluate(()=>client633.Screens.pension.render());
  await page.locator('[data-pcp-pen-toggle]').click();
  await page.waitForFunction(()=>document.querySelector('[data-pcp-slot600="pension-eta"]')?.textContent.includes('270 分钟'));
  await shot('parents');
  assert.equal(await page.locator('[data-pcp-pen-fill678]').isDisabled(),true);
  let panel=page;
  if(script){
    await page.locator('[data-pcp=btn]').evaluate(b=>b.click());
    panel=await(await page.waitForSelector('iframe[data-pcp=panel][data-health=ok]')).contentFrame();
    await panel.waitForFunction(()=>window.PCP_APP?.data()?.moves);
  }
  const take=async(support)=>{
   const state=await page.evaluate(()=>saved633());
   return panel.evaluate(({support,script,state})=>{
    const snap=PCP.slim(state);
    const m=snap.mons.find(m=>m.w==='pension'&&!!m.penSupport===support);
    const msg={pcp:'pensionWithdraw678',owner:PCP.ugOwner(snap),day:PCP.ugDate(),members:[{u:String(m.u),i:m.i,s:+!!m.s}],uids:[String(m.u)]};
    if(script)return browser.runtime.sendMessage(msg);
    return new Promise(resolve=>{
      for(const fn of requests734)if(fn(msg,{id:browser.runtime.id,url:browser.runtime.getURL('bg.js')},resolve)===true)return;
      throw Error('listener missing');
    });
  },{support,script:!!script,state});
  };
  const blocked=await take(true);
  assert.equal(blocked.ok,false);assert.match(blocked.message,/辅助位/);
  const result=await take(false);
  assert.equal(result.ok,true,JSON.stringify(result));
  assert.deepEqual(await page.evaluate(()=>[saved633().pension.mons.length,saved633().pension.mons.filter(x=>x.sup).length]),[2,1]);
  if(v41){
    if(script){
      // Return from the userscript panel to the native screen before
      // checking the toolbar, toasts or handling a second batch.
      await page.locator('[data-pcp=tl]').first().click();
      await page.locator('iframe[data-pcp=panel]').waitFor({state:'detached'});
      await page.locator('[data-pcp=minbar]').waitFor({state:'visible'});
    }
    // Native 0.6.41: both support places occupied and no available shiny.
    // The normal Ditto must land in the laying place, leaving both helpers intact.
    await page.evaluate(()=>{
      const G=client633.Game,S=G.S;
      const aide=(id,uid)=>({mon:{id,uid,level:85,xp:0,rank:5,reg:'kanto'},sup:1,at:G.time(),candy:0});
      const p=S.pension;p.mons=[...p.mons.filter(r=>!r.sup),aide(113,'hatch'),aide(492,'fruit')];
      S.mons.unshift({id:385,uid:'wish',level:80,rank:2,xp:0,reg:'kanto'});
      ack734();
    });
    await page.waitForFunction(()=>document.querySelector('[data-pcp-pen-pair730]')?.textContent.includes('产蛋位可用')&&
      !document.querySelector('[data-pcp-pen-ditto678]')?.disabled,null,{timeout:5500});
    assert.match(await page.locator(hint).textContent(),/产蛋亲本 (普通|异色)/);
    assert.doesNotMatch(await page.locator(hint).textContent(),/产蛋位 (普通|异色)(?!百变怪)/);
    await shot('layEmpty');
    await page.locator(btn).click({timeout:2900});
    await page.waitForFunction(()=>saved633().pension.mons.find(x=>x.lay)?.mon.uid==='plain',null,{timeout:3900});
    await page.waitForFunction(()=>document.querySelector('[data-pcp-pen-status678]')?.textContent.includes('已放入百变怪'),null,{timeout:4200});
    const after=await page.evaluate(()=>[client633.Game.penLay()?.mon.uid,
      ...client633.Game.penSupports().map(x=>x.mon.uid),client633.Game.penGuests().length]);
    assert.deepEqual(after,['plain','hatch','fruit',1]);
    await shot('layFull');
    assert.equal(await page.locator(btn).isDisabled(),true);
  }
  assert.deepEqual(page.errors,[]);
  console.log('PASS PEN734',name,w,h);
 }catch(e){
   await shot('failure');
   console.log(await page.evaluate(()=>[document.querySelector('[data-pcp-pen-status678]')?.textContent,document.querySelector('[data-pcp-pen-pair730]')?.textContent,Array.from(document.querySelectorAll('#pen-res [data-uid]'),x=>[x.dataset.uid,x.querySelector('.pen-name')?.innerHTML?.slice(0,90),x.getClientRects().length,x.outerHTML.slice(0,90)])]));
   throw e;
 }finally{await page.close()}
}
// A disconnected browser can leave an unresolved promise with no live handles.
// Node then exits successfully without ever reaching a viewport assertion.
let finished=false;
process.once('beforeExit',()=>{
 if(!finished&&!process.exitCode){console.error('PEN734 incomplete browser run');process.exitCode=1}
});
(async()=>{for(const name of process.env.ENGINE407?[process.env.ENGINE407]:['chromium','firefox']){
 const b=await pw[name].launch({headless:true});
 try{for(const [w,h] of [[390,844],[820,1180],[1280,800]])await run(b,name,w,h)}finally{await b.close()}
}finished=true})().catch(e=>{console.error(e);process.exitCode=1});
