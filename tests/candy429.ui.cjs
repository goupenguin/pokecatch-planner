'use strict';
const assert=require('node:assert/strict');
const width=Number(process.argv[2])||390;
require('./page407.cjs')(async(page,errors)=>{
 const fold='[data-pcp="team-eta-fold"]',q='[data-pcp="candy-green"]';
 await page.evaluate(()=>{
   const s=mock;
   s.candyRare=true;s.team=[1,2,3];s.buddy={uid:2};s.items={'rare-candy':1};
   for(let i=0;i<3;i++)Object.assign(s.mons[i],{id:94,rank:3,level:99,xp:0,shiny:i===2});
   s.travelTo=['johto','hoenn','sinnoh','unova','kalos'];
   const screen=document.createElement('section');screen.className='screen active';screen.id='screen-team';
   screen.innerHTML='<div id="team-slots">'+s.team.map(u=>'<div class="slot filled" data-uid="'+u+'"><div class="name">耿鬼</div></div>').join('')+'</div>';
   document.body.prepend(screen);store161();
   window.owner429=PCP.ugOwner(PCP.slim(mock,{}));
   const modal=document.createElement('div');modal.id='modal-root';document.body.append(modal);
   window.rareClicks429=0;
   modal.addEventListener('click',e=>{if(e.target.closest('button.dc-candy:has(img[src*="rare-candy"])'))rareClicks429++});
   window.detail429=(i,stock)=>{
     document.querySelector('#team-slots [data-uid="'+i+'"]').click();
     modal.className='open';modal.innerHTML='<div class="modal mon-modal"><div class="mon-card"><div class="dc-head"><h2>耿鬼</h2>'+(i===3?'<span class="shiny-mk">✨</span>':'')+'</div><div class="dc-hero"><img class="art" src="/art/94.png"><span class="rk-n">III</span></div><div class="dc-facts"><span class="lvl">Lv.99</span></div><div class="dc-sec dc-xp"><div class="xpbar"><span>0 / 11,724,270</span></div><div class="dc-candies">'+['big','xl','m','s'].map(k=>'<button class="dc-candy" disabled><img src="/items/exp-candy-'+k+'.png"><i>0</i></button>').join('')+'<button class="dc-candy"><img src="/items/rare-candy.png"><i>'+stock+'</i></button><button class="dc-candy dc-candy-max">最大</button></div></div></div></div>';
   };
   window.close429=()=>{modal.replaceChildren();modal.className=''};
 });
 await page.waitForFunction(()=>document.querySelector('#team-slots [data-uid="3"]')?.dataset.pcpNativeEta==='可以喂糖',null,{timeout:6000});
 const before=await page.evaluate(()=>localStorage.getItem('gachamon-save-v1'));
 const states=()=>page.locator(fold+' summary b').allTextContents();
 assert.equal((await states()).length,2);
 assert.equal(await page.locator('[data-uid="1"][data-pcp-native-eta]').count(),0);
 assert.match((await states())[1],/可喂/);
 assert.doesNotMatch((await states())[0],/可喂/);
 await page.locator(fold+' summary').click({force:true});
 await page.waitForFunction(q=>document.querySelector(q)?.open&&document.querySelector(q+' [data-pcp="team-eta"] > div'),fold,{timeout:3000});
 assert.equal(await page.locator(fold+' [data-pcp="team-eta"] > div').count(),2);
 await page.evaluate(()=>detail429(3,1));
 const waitText=txt=>page.waitForFunction(([q,t])=>document.querySelector('.dc-head h2 + '+q)?.textContent===t,[q,txt],{timeout:3900});
 const action=page.locator('[data-pcp=feed514] [data-pcp=feed503]');
 const result=async text=>{
   await action.click({timeout:3000});
   await page.waitForFunction(t=>document.querySelector('[data-pcp=feed514] [role=status]')?.textContent.includes(t),text,{timeout:4600});
 };
 await waitText('黄线 79 级');
 assert.equal(await action.textContent(),'一键喂糖');
 for(const mode of ['yellow','red','yellow']){
   await page.evaluate(mode=>browser.storage.local.set({['pcpCandyMode441-'+owner429]:mode}),mode);
   await page.waitForTimeout(80);await waitText('黄线 79 级');
 }
 await page.evaluate(()=>browser.storage.local.set({['pcpReserve429-other']:1,['pcpCandyMode441-other']:'red'}));
 await page.waitForTimeout(130);await waitText('黄线 79 级');
 assert.match((await states())[1],/可喂/);
 await page.evaluate(()=>browser.storage.local.set({['pcpReserve429-'+owner429]:1}));
 const reserveStatus='[data-pcp=feed514] [role=status]';
 await page.waitForFunction(sel=>document.querySelector(sel)?.textContent.includes('已预留'),reserveStatus,{timeout:4600});
 assert(await action.isDisabled(),'the last reserved candy must not be available');
 await action.scrollIntoViewIfNeeded();
 const rect=await action.boundingBox();assert(rect&&rect.width&&rect.height);
 const x=rect.x+rect.width/2,y=rect.y+rect.height/2;
 assert(await action.evaluate((b,[x,y])=>b.contains(document.elementFromPoint(x,y)),[x,y]));
 await page.mouse.click(x,y);
 assert.match(await page.locator(reserveStatus).innerText(),/已预留/);
 assert.equal(await page.evaluate(()=>rareClicks429),0);
 assert(!(await states()).some(t=>t.includes('可喂')));
 await page.evaluate(()=>browser.storage.local.set({['pcpReserve429-'+owner429]:0}));
 await page.waitForFunction(f=>document.querySelectorAll(f+' summary b')[1]?.textContent.includes('可喂'),fold,{timeout:3000});
 assert.match((await states())[1],/可喂/);
 // No save receipt in this fixture. One native click must stop without retrying.
 await result('未确认');
 assert.equal(await page.evaluate(()=>rareClicks429),1);
 await page.evaluate(()=>{close429();detail429(3,0)});
 await waitText('黄线 79 级');
 await result('未同步');
 assert.equal(await page.evaluate(()=>rareClicks429),1);
 await waitText('黄线 79 级');
 for(const i of [1,2]){
   await page.evaluate(i=>{close429();detail429(i,1)},i);
   await waitText('黄线 79 级');
   assert.equal(await page.locator('#team-slots [data-uid="1"][data-pcp-native-eta]').count(),0);
   assert.doesNotMatch((await states())[0],/可喂/);
   assert.equal(await page.evaluate(()=>rareClicks429),1);
 }
 await page.evaluate(()=>{close429();document.querySelector('#team-slots').replaceWith(document.querySelector('#team-slots').cloneNode(true))});
 await page.waitForTimeout(330);
 assert.equal(await page.locator(fold).count(),1);
 assert.equal(await page.locator(q).count(),0);
 assert.equal(await page.evaluate(()=>localStorage.getItem('gachamon-save-v1')),before);
 await page.evaluate(()=>{document.getElementById('screen-team').classList.remove('active')});
 await page.waitForTimeout(200);assert.equal(await page.locator(fold).count(),0);
 assert.deepEqual(errors,[]);
 console.log('PASS live team',width,'shared last candy, normal and shiny, reserve by account, stock, remount, no writes');
},{width,height:width<500?844:width<1000?1180:800,mini:true}).catch(e=>{console.log('FAIL',e.stack?.slice(0,530));process.exitCode=1});
