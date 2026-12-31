'use strict';
// Run installed content scripts against the native, offline tower and underground.
// The hashed script element supplies the bundle URL seen by the extension at boot.
const assert=require('node:assert/strict'),path=require('node:path');
const setup=require('./heat515.ui.cjs'),pw=require(process.env.PCP_PLAYWRIGHT||'playwright');
const {selected}=require('./client673.cjs');
assert(selected,'Set PCP_CLIENT to an audited local game fixture');
async function run(b,width){
 await setup(b,width,async p=>{
  const info=async sel=>p.locator(sel).evaluate(el=>[el.open,el.scrollWidth<=el.clientWidth+1,el.isConnected]);
  const save=async (sel,title,tag)=>{
   const card=p.locator(sel);
   await card.locator('summary').filter({hasText:'展开预演'}).waitFor();
   assert.equal(await card.count(),1);
   await card.locator('summary').click({position:{x:12,y:12}});
   await card.getByText(title).first().waitFor();
   assert.deepEqual(await info(sel),[true,true,true]);
   // As on a phone, scroll past the fixed game navigation, then check the
   // inner scroller can also reach the very last line without obstruction.
   await card.evaluate(el=>el.scrollIntoView({block:'center',behavior:'instant'}));
   await p.evaluate(()=>new Promise(ok=>requestAnimationFrame(()=>requestAnimationFrame(ok))));
   const read=await card.evaluate(el=>{
    const body=el.lastElementChild;
    function visible(node){
     const r=node.getBoundingClientRect();
     return node.contains(document.elementFromPoint(r.left+r.width/2,r.top+r.height/2));
    }
    const title=visible(el.firstElementChild);
    body.scrollTop=body.scrollHeight;
    const last=visible(body.lastElementChild);
    body.scrollTop=0;
    return [title,last];
   });
   assert.deepEqual(read,[true,true],sel+' title and last row');
   if(process.env.PCP_SHOTS)await card.screenshot({path:path.join(process.env.PCP_SHOTS,b.browserType().name()+'-'+selected.id+'-'+tag+'-'+width+'.png')});
  };
  await p.evaluate(hash=>{
   const el=document.createElement('script');
   el.src='/bundle/app.'+hash+'.js';el.type='application/json';document.head.append(el);
   const a=real440,s=a.Game.S;
   // With a pending egg the native view immediately opens a full-screen hatch.
   // Check queued egg receipts in plan653, and leave the preview clickable here.
   s.tower={eggs:[]};
   a.Game.save();visit515('underground');window.dispatchEvent(new Event('pcp-save-ready'));
  },selected.hash.slice(0,10));
   await save('#screen-underground [data-pcp=rewards174]',selected.id==='0640'?/化石闪光.*城镇兑换和地下领奖共用顺序/:/化石闪光.*按领取顺序/,'ug');
  const expected=await p.evaluate(()=>{
   const a=real440,E=a.Game;
   a.Screens.underground.leave?.();
   document.querySelectorAll('.screen.active').forEach(x=>x.classList.remove('active'));
   window.current515='tower';
   document.querySelector('#screen-tower').classList.add('active');
   a.App.refresh=()=>a.Screens.tower.render();
   a.Screens.tower.render();E.save();
   window.dispatchEvent(new Event('pcp-save-ready'));
   const w=PCT.weekKey(Date.now()),f=80,pool=a.Tower.eggList();
   return pool[Math.floor(E.fixedRoll('tower',w+':'+f)*pool.length)];
  });
  // Native entry normalizes the deliberately incomplete progression fixture.
  // Start tower checks when both the game and the loaded save reflect that edit.
  await p.waitForFunction(()=>{
   const v=window.__pcpFastSave(['adv'])?.adv,s=real440.Game.S.adv;
   return v&&s.badges.length>3&&v.unlocked===s.unlocked&&v.badges.length===s.badges.length;
  },null,{timeout:15000});
  const tower='#screen-tower [data-pcp=rewards174]';
  await save(tower,/未来奖励.*80 层/,'tower');
  assert((await p.locator(tower+' summary').innerText()).includes(require('../chrome/data/species.json').sp[expected].n),'native tower result');
  assert.equal(await p.locator(tower).evaluate(el=>el.nextElementSibling.dataset.pcp),'tower-advice');
  await p.evaluate(()=>{for(let i=0;i<4;i++)real440.Screens.tower.render()});
  await p.locator(tower+' summary').filter({hasText:'未来奖励'}).waitFor({timeout:5000});
  assert.equal(await p.locator(tower).count(),1);
  assert.deepEqual(await info(tower),[true,true,true]);
  console.log('PASS',selected.version,b.browserType().name(),width,'native underground, tower, predicted ID and re-entry');
 });
}
(async()=>{
 for(const engine of ['chromium','firefox']){
  const b=await pw[engine].launch({headless:true});
  try{for(const w of [390,820,1280])await run(b,w)}finally{await b.close()}
 }
})().catch(e=>{console.error(e);process.exitCode=1});
