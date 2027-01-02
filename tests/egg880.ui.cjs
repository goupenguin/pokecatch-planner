'use strict';
// Offline public client and synthetic trainer in a fresh, ephemeral browser context.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const pw=require(process.env.PCP_PLAYWRIGHT||'playwright');
process.env.PCP_CLIENT||='0640';
const {open}=require('./vx633-all-teamswitch-matrix.test.cjs');
const {setupPension710}=require('./pen710-feed.ui.cjs');
const ext=path.resolve(process.env.EXT517||'chrome'),user=process.env.PCP_USER728,out=process.env.PCP_SHOTS;
const sizes=[[390,844],[820,1180],[1280,800]];
async function inject(p){
 if(user){
   await p.evaluate(()=>{delete window.browser});
   return p.addScriptTag({path:path.resolve(user)});
 }
 await p.evaluate(()=>{
   const api=browser.storage.local,{get,set}=api;
   api.getKeys=async()=>Object.keys(store633);
   api.get=async k=>structuredClone(k==null?store633:await get(k));
   api.set=v=>set(structuredClone(v));
 });
 const body=fs.readFileSync(path.join(ext,'planner.html'),'utf8').replace('<head>','<head><script>window.browser=parent.browser;</script>');
 await p.route('**/planner.html*',r=>r.fulfill({contentType:'text/html',body}));
 for(const f of require(path.join(ext,'manifest.json')).content_scripts[0].js)await p.addScriptTag({path:path.join(ext,f)});
}
async function run(b,engine,w,h){
 const p=await open(b,w,h);
 const photo=async tag=>{if(out)await p.screenshot({path:path.join(out,'egg880-'+(user?'user':'ext')+'-'+engine+'-'+w+'-'+tag+'.png'),scale:'css'})};
 let frame;
 try{
  await p.evaluate(setupPension710);
  const first=await p.evaluate(()=>{
   const {Game:G,STORY,Perf,CONFIG,Screens}=client633,S=G.S;
   if(typeof G.penLay!=='function')throw Error('missing native egg slot');
   Perf.set('preset','eco');STORY.REGIONS[1].open=true;
   S.travel={to:['johto']};S.trainer={...S.trainer,since:1701000000000,id:'test-egg-880'};
   let k=0;
   for(;k<100000;k++){
    if(G.fixedRoll('egg',k,2)<.01&&G.fixedRoll('egg',k,1)>.5&&G.fixedRoll('egg',k)>=1/8&&G.fixedRoll('egg',k)<1.25/8)break;
   }
   if(k===100000)throw Error('missing fixture');
   const mon=(id,shiny=true)=>({mon:{id,rank:5,level:85,uid:'pen'+id,reg:'kanto',xp:0,shiny},candy:0});
   window.step880=(mode)=>{
     const rows=[mon(26)];
     if(mode==='mixed')rows.push(mon(1,false));
     if(mode==='reverse')rows.unshift(mon(1,false));
     const ditto={...mon(132),sup:1};
     if(mode==='lay')ditto.lay=1;
     else ditto.at=G.time();
     rows.push(ditto);
     S.pension={pts:44000,lvSeen:8,supIn:1,mons:rows,eggs:[],laid:k,tick:G.time(),egg:60*60000,bx:mode==='active'?1:0};
     G.save();Screens.pension.render();
     window.base880=localStorage.getItem(CONFIG.SAVE_KEY);
   };
   step880('helper');
   return k+1;
  });
  await inject(p);
  const stable=async()=>assert(await p.evaluate(()=>base880===localStorage.getItem(client633.CONFIG.SAVE_KEY)),'game save changed');
  const transfer=require('./client673.cjs').selected.transfer;
  const inspect=async(root,mode,screen)=>{
   const d=root.locator('[data-rare303]');
   await d.waitFor({state:'attached',timeout:12000});
   if(!await d.evaluate(e=>e.open))await d.locator(':scope > summary').click();
   const helper=d.locator('[data-spiky880]');
   await helper.waitFor({timeout:8000});
   const chosen=d.locator('[data-spiky457]').first();
   const needs=mode==='helper'||mode==='reverse';
   if(needs)await chosen.filter({hasText:'产蛋前用靛莓果'}).waitFor();
   if(mode==='active')await d.locator('[data-spiky457=active]').first().waitFor();
   if(mode==='lay')await helper.filter({hasText:'产蛋位'}).waitFor();
   if(mode==='mixed')await d.locator('[data-alt880]').waitFor({state:'attached'});
   const info=await d.evaluate(el=>{
     const txt=sel=>el.querySelector(sel)?.textContent;
     const row=el.querySelector('[data-spiky457]'),r=row.getBoundingClientRect();
     return {msg:txt('[data-spiky880]'),k:Number(txt('[data-spiky457]')?.match(/#(\d+)/)?.[1]),
       kind:row.dataset.spiky457,alternate:txt('[data-alt880]'),comparison:txt('[data-ditto880]'),wide:el.scrollWidth-el.clientWidth,
       left:r.left,right:r.right,width:innerWidth,helpers:el.querySelectorAll('[data-spiky880]').length};
   });
   assert.equal(info.helpers,1);
   assert(info.wide<=2&&info.left>=-1&&info.right<=info.width+1,JSON.stringify(info));
   if(mode==='lay'){assert.match(info.msg,/产蛋位不加成/);assert(info.k>first)}
   else assert.match(info.msg,/×1\.25/);
   if(mode!=='mixed'){
     assert.match(info.comparison,new RegExp('提前到 #'+first+'，少等 [1-9]'));
     assert.match(info.comparison,mode==='lay'?/加入异色百变怪辅助（×1\.25）/:/当前辅助/);
     assert.match(info.comparison,mode==='active'?/已含靛莓果/:/要用靛莓果/);
   }
   if(mode==='mixed'){
     assert(info.k>first);assert(info.alternate.includes('#'+first+' '));
   }else if(mode!=='lay'){
     assert.equal(info.k,first);assert.equal(info.kind,needs?'needed':'active');
     assert.equal(!!info.alternate,mode==='reverse','only mixed rosters offer a second projection');
   }
   if(mode==='helper'||mode==='mixed'||mode==='lay'){
    await helper.evaluate(e=>e.scrollIntoView({block:'center',behavior:'instant'}));
    await p.waitForTimeout(130);
    await photo(screen+'-'+mode);
   }
  };
  const native=p.locator('[data-pcp=eggs171]');
  await native.locator(':scope > summary').filter({hasText:'靛莓果可闪'}).waitFor({timeout:12000});
  if(!await native.evaluate(e=>e.open))await native.locator(':scope > summary').click();
  await inspect(native,'helper','native');await stable();
  const go=p.locator('#screen-pension [data-route2113="breed"]').first();
  await go.evaluate(el=>el.scrollIntoView({block:'center',behavior:'instant'}));
  await go.click();
  frame=await (await p.waitForSelector('iframe[data-pcp=panel][data-health=ok]',{timeout:15000})).contentFrame();
  const panel=frame.locator('[data-breed-lazy=eggs]');
  for(const [i,input] of ['helper','active','lay','mixed','reverse','helper'].entries()){
    if(i)await p.evaluate(mode=>step880(mode),input);
    const mode=transfer&&input==='lay'?'helper':input;
    if(input!==mode)await frame.locator('.pen-now767').filter({hasText:'异色百变怪将转到辅助位'}).waitFor();
    const target=mode==='lay'?'产蛋位不加成':'×1.25';
    await frame.locator('.pen-now767').filter({hasText:mode==='lay'?'此位置不加成':target}).waitFor({timeout:14000});
    await frame.locator('.pen-level767').filter({hasText:'寄养 '+(['mixed','reverse'].includes(mode)?2:1)+'/'}).waitFor();
    const text=mode==='mixed'?'其他亲本':mode==='lay'?'预计普通':mode==='active'?'预计闪光':'靛莓果可闪';
    await frame.locator('[data-fold=breed-predictions] > summary').filter({hasText:text}).waitFor({timeout:13000});
    const guard=p.locator('dialog[data-pcp=guard305]');
    if(mode==='mixed'){
      await guard.waitFor({state:'visible'});
      assert.match(await guard.textContent(),/其他亲本/);
      await photo('mixed-warning');
    }
    if(mode==='reverse'||mode==='helper')await guard.waitFor({state:'hidden',timeout:2200});
    await inspect(panel,mode,'panel');await stable();
  }
  await p.evaluate(()=>step880('mixed'));
  const notice=p.locator('dialog[data-pcp=guard305]');
  await notice.getByText('知道了，去调整').click();
  await notice.waitFor({state:'hidden'});
  await frame.locator('[data-fold=breed-predictions] > summary').filter({hasText:'其他亲本'}).waitFor();
  await inspect(panel,'mixed','panel');await stable();
  assert.deepEqual(p.errors,[]);
  console.log('PASS EGG880',engine,user?'script':'extension',w,h,'live helper, active berry, lay, mixed, reordered, restored');
 }catch(e){
   await photo('failure').catch(()=>{});
   console.log('native',await p.locator('[data-pcp=eggs171]').textContent({timeout:1000}).then(x=>x.slice(0,240)).catch(()=>null));
   if(frame)console.log('panel',await frame.evaluate(()=>document.body.innerText.slice(0,520)).catch(()=>null));
   throw e;
 }finally{await p.close()}
}
let finished=false;
process.once('beforeExit',()=>{if(!finished&&!process.exitCode){console.error('Incomplete EGG880 run');process.exitCode=1}});
(async()=>{
 for(const engine of process.env.ENGINE407?[process.env.ENGINE407]:['chromium','firefox']){
  const b=await pw[engine].launch({headless:true});
  try{for(const [w,h] of sizes)await run(b,engine,w,h)}finally{await b.close()}
 }
 finished=true;
})().catch(e=>{console.error(e);process.exitCode=1});
