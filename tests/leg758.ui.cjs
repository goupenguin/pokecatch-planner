'use strict';
process.env.PCP_CLIENT='0640';
const pw=require(process.env.PCP_PLAYWRIGHT||'playwright'),assert=require('node:assert/strict');
const {open,inject}=require('./vx633-all-teamswitch-matrix.test.cjs');
const {body}=require('./plan674-boss-list.ui.cjs');
const fs=require('node:fs'),path=require('node:path');
async function run(browser,width,height){
 const page=await open(browser,width,height);
 try{
 await page.evaluate(()=>{client633.Game.S.bossN=0;client633.Game.S.dexCaught=[];client633.Game.save()});
 await inject(page,src=>src.replace('window.test633={',`window.test633={
  setup758:async()=>{
    await ensure();
    const tag='boss|150|6',s=snapshot20();
    const team=[...PCC.bossRoster670(s,150).byUid.keys()].slice(0,6);
    const res={team,win:.5,trial:{wins:2000,n:4000,meanWinSteps:10},bossStage:PCC.bossStage(tag,s),
      bossModel:PCC.bossModel677(s),bossNight:!!s.bossNight,bossWeather:s.bossWeather?.[150]||null,
      side671:PCC.bossSideStamp671(s,150),battleStamp736:PCC.battleStamp736(s,150),roster91:PCC.roster91(s)};
    store633.pcpCalcCache026=CACHE={byKey:{one:{tag,res}},byTag:{[tag]:'one'}};
    return [team.length,PCP.client640(),s.client640,s.bossN,PCC.legendEta758(s,150,false,res)];
  },`));
 page.on('console',m=>{if(m.type()==='log')console.log(m.text().slice(0,240))});
 const info=await page.evaluate(async()=>{
   const a=await test633.setup758();
   document.querySelector('.screen.active')?.classList.remove('active');
   const m=document.querySelector('#screen-map');m.classList.add('active');
   window.screen633='map';window.__pcpSetMini?.(true);
   const game=client633;
   game.Screens.map.open(game.LegendZones.get(150).region,'Z150');
   game.Screens.map.render?.();

   return a;
 });
 console.log(width,info);
 const eta=page.locator('[data-pcp=legend-eta]');
 await page.waitForFunction(()=>document.querySelector('[data-pcp=legend-eta]')?.textContent.includes('4×'));
 assert.ok((await eta.innerText()).includes(info[4]));
 assert.ok(await eta.evaluate(e=>e.scrollWidth<=e.clientWidth+1&&e.getBoundingClientRect().top>=e.previousElementSibling.getBoundingClientRect().bottom-1));
 const guide=page.getByText('Compris',{exact:true}).first();
 if(await guide.isVisible())await guide.click();
 await page.waitForTimeout(450);
 await eta.evaluate(e=>e.scrollIntoView({block:'center',behavior:'instant'}));
 await page.waitForTimeout(200);await page.screenshot({path:'dist/map758-'+width+'.png'});
 assert.ok(await eta.evaluate(e=>{const b=e.getBoundingClientRect();return e.contains(document.elementFromPoint(b.x+b.width/2,b.y+b.height/2))}));
 assert.ok((await eta.innerText()).includes(info[4]));
 const checks=await page.evaluate(()=>{
   const {Game:G,Adventure:A}=client633;
   let count=0;
   for(const tries of [0,249,251,838])for(const mult of [1,1.25,1.5]){
     const s=structuredClone(G.S);s.adv.zone={id:150};s.adv.battle=null;s.legTries={150:tries};s.bossN=tries%27;s.buffs={};
     if(mult>1)s.buffs.capture={key:mult===1.5?'golden-razz-berry':'razz-berry',until:Date.now()+1e7};
     G.sandbox(s,()=>{
       // This table exercises ordinary legendary pity. The native factory
       // otherwise sometimes rolls a shiny, which is ineligible for pity.
       const mon=G.makeMon(150,100,{shiny:false}),f=PCP.bossForecast736({...s,client640:true},{tries,mult});
       if(mon.shiny!==false)throw Error('ordinary legendary fixture expected');
       if(A.catchProb({mon})!==f.rate)throw Error([tries,mult,A.catchProb({mon}),f.rate].join());for(let n=1;n<=f.first;n++){
         const r=A.tryCapture(mon,true);
         if(r.success!==(n===f.first))throw Error('throw mismatch '+tries+' '+mult+' '+n);
         s.legTries[150]++;count++;
       }
     });
   }
   return count;
 });
 console.log('official throws',checks);assert.ok(checks>12);
 await page.evaluate(()=>{const b=document.querySelector('[data-lz-team]');b.dataset.lzTier='2';b.replaceWith(b.cloneNode(true))});
 await eta.waitFor({state:'detached'});assert.deepEqual(page.errors,[]);
 }finally{await page.close()}
 const p=await browser.newPage({viewport:{width,height}});
 try{
 await p.route('**/*',r=>{
  const u=new URL(r.request().url()),item=u.pathname.slice(1);
  if(u.origin!=='https://planner.test'||!/^(?:data\/)?[\w.-]+$/.test(item)||!fs.existsSync('chrome/'+item))return r.abort();
  return item==='app.js'?r.fulfill({contentType:'text/javascript',body:body.replace('bossModel:C.BOSS_MODEL','bossModel:C.bossModel677(SNAP),battleStamp736:C.battleStamp736(SNAP,id),side671:C.bossSideStamp671(SNAP,id)').replace('SNAP=current;SH=', 'current.client640=true;current.bossN=0;SNAP=current;SH=')}):r.fulfill({path:path.resolve('chrome',item)});
 });
 await p.addInitScript(()=>{window.browser={runtime:{getURL:p=>location.origin+'/'+p,getManifest:()=>({version:'6.5.80'}),onMessage:{addListener(){}},sendMessage:async()=>({})},storage:{local:{get:async()=>({}),set:async()=>{},remove:async()=>{}},onChanged:{addListener(){}}}}});
 await p.goto('https://planner.test/planner.html');await p.waitForFunction(()=>window.PCP_APP?.data()?.moves);
 const row=await p.evaluate(()=>PCP_APP.fixture674());
 console.log(row.rare);assert.match(row.rare,/还需.*胜.*4×/);
 const target=p.locator('.bmini[data-bo="150"]');await target.scrollIntoViewIfNeeded();
 assert.ok(await target.evaluate(e=>e.scrollWidth<=e.clientWidth+1&&e.scrollHeight<=e.clientHeight+1));
 await p.screenshot({path:'dist/plan758-'+width+'.png'});
 }finally{await p.close()}
}
(async()=>{const browser=await pw[process.env.ENGINE407||'chromium'].launch();try{for(const [w,h] of [[390,844],[820,1180],[1280,800]])await run(browser,w,h)}finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1});
