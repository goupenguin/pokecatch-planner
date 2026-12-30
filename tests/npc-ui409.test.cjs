'use strict';
const run=require('./page407.cjs'),assert=require('node:assert/strict'),fs=require('node:fs');
const engine=process.env.ENGINE407||'chromium';
async function test(page,errors){
 const w=page.viewportSize().width;
 const css=process.env.PCP_DIST633&&process.env.PCP_CLIENT?
   require('node:path').join(process.env.PCP_DIST633,'public-'+process.env.PCP_CLIENT+'.css'):'dist/official/live.css';
 assert.ok(fs.existsSync(css),'native exchange layout requires the offline client stylesheet');
 await page.addStyleTag({path:css});
 await page.addStyleTag({content:'body{background:#142332;color:#fff;margin:0} #screen-trade{display:block!important;position:relative;width:100%;max-width:960px;margin:42px auto 0} #trade-root{background:#202939} #trade-root .ot-end{font-size:14px;min-width:64px;text-align:center} #trade-root .ot-link{border-bottom:1px solid #43506a} #trade-root .ot-cable{text-align:center} #evt-pick,#ug-root{display:none!important}'});
 const original=await page.evaluate(()=>{
   const at=Date.now(),expires=at+180*60000;
   mock.adv.badges=[];mock.worldOuts=[
    {world:true,mon:{id:1},id:'ex-demo1',want:4,at,ready:at+110000,expires},
    {world:true,mon:{id:7,shiny:true},id:'ex-demo2',want:4,at,ready:0,expires,tx:8,tp:0,tf:0,t0:1}];
   store161();
   const s=document.createElement('div');s.id='screen-trade';s.className='active';
   const box=document.createElement('div');box.id='trade-root';
   const card=(k,name)=>'<div class="ot-link on mini"><div class="ot-link-row"><div class="ot-end">小火龙</div><div class="ot-cable"><i></i><span class="ot-pill">等人接单</span><span class="ot-sub">3 小时后到期</span></div><div class="ot-end">'+name+'</div></div><div class="ot-link-act"><span class="ot-exp">3 小时后到期</span><button class="btn outline" data-wd="'+k+'">撤回</button></div></div>';
   box.innerHTML='<div class="seg cs-tabs ot-tabs three"><button data-ot-tab="">普通</button><button data-ot-tab="1">异色</button><button data-ot-tab="mine" class="on">我的挂单</button></div><div class="orders">'+card('ex-demo1','妙蛙种子')+card('ex-demo2','杰尼龟 ✨')+'</div>';
   s.append(box);document.body.append(s);
   window.callbacks=0;box.onclick=()=>window.callbacks++;
   window.__pcpFastSave(['npc409']);
   return localStorage.getItem('gachamon-save-v1');
 });
 const tags=page.locator('[data-pcp="npc409"]');
 await page.waitForFunction(()=>document.querySelectorAll('[data-pcp="npc409"]').length===2);
 const labels=await tags.allTextContents();
 assert.equal(await page.locator('[data-pcp="hours409"] [data-mood]').count(),6);
 assert.equal(await page.locator('[data-pcp="hours409"]').evaluate(n=>n.scrollWidth<=n.clientWidth+1),true);
 assert.match(labels[0],/预计.*接单.*分 .*秒/);assert.match(labels[1],/不会有 NPC/);
 assert.equal(await page.locator('[data-pcp=market72]').count(),0);
 assert.equal(await page.evaluate(()=>localStorage.getItem('gachamon-save-v1')),original);
 assert.equal(await page.evaluate(()=>window.callbacks),0);
 assert.equal(await tags.evaluateAll(nodes=>nodes.every(n=>{
   const r=n.getBoundingClientRect(),b=n.nextElementSibling.getBoundingClientRect();
   return r.width>50&&r.left>=0&&r.right<=innerWidth+1&&r.bottom<=b.top+1&&b.right<=innerWidth+1;
 })),true);
 if(process.env.PCPQA)await page.screenshot({path:process.env.PCPQA+'/full409-'+engine+'-'+w+'.png'});
 const covered=await page.locator('#trade-root [data-wd]').evaluateAll(nodes=>nodes.map(b=>{
  const r=b.getBoundingClientRect(),el=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);
  return b.contains(el)?null:el?.closest('[data-pcp]')?.dataset.pcp||el?.className||el?.tagName||'missing';
 }));
 assert.deepEqual(covered,[null,null],'HUD covers a native button');
 if(process.env.PCPQA)await page.locator('#trade-root').screenshot({path:process.env.PCPQA+'/orders409-'+engine+'-'+w+'.png',animations:'disabled'});
 await page.evaluate(()=>{
   const line=document.querySelector('.orders');line.replaceChildren(...[...line.children].reverse().map(el=>{
     const clone=el.cloneNode(true);clone.querySelector('[data-pcp]')?.remove();return clone;
   }));
 });
 await page.waitForFunction(()=>document.querySelectorAll('[data-pcp="npc409"]').length===2);
 assert.match((await tags.allTextContents())[0],/不会有 NPC/);
 await page.evaluate(()=>{mock.worldOuts.shift();store161();window.__pcpFastSave(['npc409'])});
 await page.waitForFunction(()=>document.querySelectorAll('[data-pcp="npc409"]').length===1);
 await page.evaluate(()=>{document.getElementById('screen-trade').classList.remove('active')});
 await page.waitForFunction(()=>!document.querySelector('[data-pcp="npc409"]'));
 assert.deepEqual(errors,[]);
 console.log(engine,w,'PASS native forecasts, redraw, withdrawal, leave, no game writes');
}
(async()=>{for(const [width,height] of [[390,844],[820,1180],[1280,800]])await run(test,{width,height})})().catch(e=>{console.error(e);process.exitCode=1});
