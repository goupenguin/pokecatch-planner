const assert=require('node:assert/strict');
require('./native-fixture216.cjs')(async(page,errors)=>{
 const hud=page.locator('[data-pcp=hud-night]');
 const box=page.locator('[data-pcp=nightHud216]');
 const input=box.getByRole('searchbox');
 const result=id=>box.locator('[data-find216="'+id+'"]');
 const count=()=>page.evaluate(()=>visits.length);
 const alert=box.locator('.finder216 small');
 const navlog=()=>page.evaluate(()=>visits.slice());
 const save=()=>page.evaluate(()=>localStorage.getItem('gachamon-save-v1'));
 const before=await save();
 const show=async()=>{
   if(!await box.isVisible())await hud.click();
   try{await input.waitFor()}catch(e){console.error('HUD fail',await page.evaluate(()=>[window.logs,visits,scrollY,document.querySelector('#pcp-night216').open]));throw e}
 };
 const open=async(text,id)=>{
   await show();await input.fill(text);
   await result(id).click();
   try{await box.waitFor({state:'hidden'})}
   catch(e){console.error('missing',id,await alert.textContent(),await navlog());throw e}
   assert.equal(await page.locator('iframe').count(),0);
 };
 await page.waitForFunction(()=>document.querySelector('#screen-adventure.active [data-night-action=start]:enabled')&&window.__pcpWildLockQueueState?.()?.prefs?.[0]?.off);
 await page.evaluate(()=>scrollTo(0,320));
 await show();
 await box.locator('.finder216 button').first().click();
 const list=await box.locator('[data-find216]').evaluateAll(bs=>bs.map(b=>b.dataset.find216));
 assert.equal(new Set(list).size,57);assert.equal(list.length,57);
 const original=list.filter(id=>!id.startsWith('opt-')&&!id.startsWith('hud-')&&!id.startsWith('rem-')&&!['raid-team','improve','carry','gaps','training','balance','routes','dex-card','world-team','results','box','parents','story-fill','story','league','giant'].includes(id));
 assert.equal(original.length,18);
 assert.deepEqual(original,['shift','goal','passenger','level','egg','eta','wild','day','stone','under','route','slots','forecast','trade','raid','tower','candy','bloc']);
 for(const [id,text,attr] of [['dex-card','图鉴 排石','id="dex-last"'],['world-team','世界首领 护盾','data-wb-pick']]){
   await input.fill(text);await result(id).click();
   assert.match(await alert.innerText(),id==='dex-card'?/请打开游戏图鉴/:/请在世界首领开放时/);
   await page.evaluate(attr=>{
     const host=document.querySelector('#screen-adventure.active');
     host.insertAdjacentHTML('beforeend','<button '+attr+' class="find-target216">原生入口</button>');
     host.lastElementChild.onclick=()=>window.bad216=true;
   },attr);
   await result(id).click();try{await box.waitFor({state:'hidden'})}catch(e){console.error('entry',id,await alert.innerText(),await page.evaluate(()=>logs.slice(-6)));throw e}
   assert(await page.evaluate(()=>!window.bad216&&document.activeElement.classList.contains('find-target216')));
   await page.locator('.find-target216').evaluate(n=>n.remove());
   await page.evaluate(()=>scrollTo(0,320));await show();
 }
 await input.fill('XYZ 空白');assert.match(await alert.innerText(),/未找到/);
 await input.fill('轮班 继续');
 await result('shift').click();
 assert.equal(await page.evaluate(()=>document.activeElement.dataset.nightAction),'start');
 assert.equal(await page.evaluate(()=>sessionStorage.getItem('pcp-pilot-07')),null);
 await input.fill('目标');await result('goal').click();
 assert.equal(await page.evaluate(()=>document.activeElement.name),'goal216');
 assert.equal(await page.evaluate(()=>scrollY),320);
 await input.fill('锁闪');
 // A synthetic click, a modal and a locked game tab must all leave us here.
 await result('wild').evaluate(n=>n.click());
 assert.equal(await count(),0);
 await page.locator('#modal-root').evaluate(n=>{n.className='open';n.innerHTML='<div class="cl-modal cl-warn"></div>'});
 await result('wild').click();assert.match(await alert.innerText(),/两份存档/);
 await page.locator('#modal-root').evaluate(n=>{n.className='';n.replaceChildren()});
 const tab=page.locator('#tabs [data-screen=map]');
 await tab.evaluate(n=>n.className='locked');
 await result('wild').click();assert.match(await alert.innerText(),/游戏入口/);
 assert.equal(await count(),0);
 await tab.evaluate(n=>n.className='');
 await open('锁闪','wild');
 const map=page.locator('#screen-map.active [data-pcp=map216]');
 assert.equal(await map.locator('input').evaluate(n=>n===document.activeElement),true);
 assert.deepEqual(await navlog(),['map']);
 await open('潮汐','day');
 assert.equal(await map.locator('details[open][data-day216]').count(),1);
 assert.equal(await count(),1);
 await open('mega','stone');
 assert.equal(await page.locator('#screen-map.active [data-pcp=map-targets][open]').count(),1);
 await open('换乘客','passenger');
 const team=page.locator('#screen-team.active');
 assert.equal(await team.locator('[data-pcp=night216][open]').count(),1);
 const rotate=team.locator('[name=rotate]');
 await rotate.check();await show();
 assert(await box.locator('[name=rotate]').isChecked());
 await open('喂糖','level');
 assert.equal(await team.locator('details[open] [data-pcp=team-eta]').count(),1);
 assert.equal(await count(),2);
 for(const [width,height] of [[280,600],[760,360],[390,840]]){
   await page.setViewportSize({width,height});
   await open('孵蛋','egg');
   const pen=page.locator('#screen-pension.active');
   await pen.locator('[data-pcp=eggs171][open] [data-egg-sequence]').waitFor();
   await open('寄养','eta');
   assert.equal(await pen.locator('[data-pcp-pen-toggle]').getAttribute('aria-expanded'),'true');
   await show();
   await input.fill('队伍');
   assert(await box.evaluate(b=>b.scrollWidth<=b.clientWidth+1));
   await open('队伍 换乘客','passenger');
   assert(await rotate.isChecked());
   await team.evaluate(n=>n.querySelector('nav').remove());
   await team.locator('nav').waitFor();assert.equal(await team.locator('[data-pcp=night216]').count(),1);
   assert.equal(await page.locator('.finder216').count(),1);
 }
 await open('地下 资源','under');
 const ug=page.locator('#screen-underground.active');
 const pref=ug.locator('[data-pcp-maximize] select');
 await pref.selectOption('direct');
 await page.waitForFunction(async()=>(await browser.storage.local.get('pcpUgGoal')).pcpUgGoal==='direct');
 await open('派遣','route');
 assert.equal(await pref.inputValue(),'direct');
 assert.equal(await ug.locator('[data-pcp-ug-route]').count(),1);
 await open('游戏城 复投','slots');
 const screen=page.locator('#screen-casino.active');
 const mode=screen.locator('[data-mode225]');
 const policy=screen.locator('[data-policy213]');
 const balls=screen.locator('[data-auto222]');
 const loop=screen.locator('[data-loop224]');
 await mode.selectOption('full');
 for(const v of ['split','10','50','100','fast','optimal']){
   await policy.selectOption(v);assert.equal(await policy.inputValue(),v);
 }
 await balls.check();await loop.check();
 assert(await loop.isChecked());
 await balls.uncheck();assert(await loop.isDisabled());assert(!await loop.isChecked());
 await balls.check();assert(await loop.isChecked());
 await screen.locator('[data-pct166]').click();
 assert.match(await screen.locator('[data-pct166]').innerText(),/10%/);
 assert.match(await screen.locator('[data-sugar225]').innerText(),/糖/);
 assert.match(await screen.locator('[data-time222]').innerText(),/秒|分/);
 await open('收益预测','forecast');
 await open('地下','under');assert.equal(await pref.inputValue(),'direct');
 await open('老虎机 停止','slots');
 assert.equal(await mode.inputValue(),'full');assert(await loop.isChecked());
 assert.match(await screen.locator('[data-pct166]').innerText(),/10%/);
 assert.equal(await screen.locator('[data-strip166]').count(),1);
 // A real start and stop against an isolated host. Withhold the first
 // synthetic receipt across multiple ticks. The action must not be repeated.
 assert.equal(await page.evaluate(()=>resources),0);
 const fast=screen.locator('[data-fast166]');
 const status=screen.locator('[data-result166]');
 await fast.click();
 assert.match(await fast.innerText(),/停止/,await status.innerText());
 assert(await mode.isDisabled());
 await page.waitForFunction(()=>bets===1);
 await page.waitForTimeout(1800);
 assert.equal(await page.evaluate(()=>bets),1);
 await fast.click();
 assert.match(await status.innerText(),/已停止.*已确认 0 把/);
 assert(!await mode.isDisabled());
 await page.waitForTimeout(950);
 assert.equal(await page.evaluate(()=>bets),1);
 await open('NPC','trade');
 const market=page.locator('#screen-trade.active [data-pcp=market72] details[open]');
 assert.match(await market.innerText(),/今日额度安排/);
 assert.equal(await market.locator('button[data-trade],button[data-wish]').count(),0);
 await open('糖厂','candy');
 const raid=page.locator('#screen-raid.active #raid-root');
 const train=raid.locator('[data-pcp=training-fold]');
 assert(await train.evaluate(n=>n.open));
 assert.equal(await train.locator('[data-pcp=training140]').count(),1);
 await train.evaluate(n=>n.open=false);
 // A missing native card gets an explanation, never a planner or a retry click.
 await open('市场','trade');await show();await input.fill('爬塔');const n=await count();
 await result('tower').click();await alert.getByText(/请先打开对战塔/).waitFor();
 assert.equal(await count(),n+1);assert.equal(await page.locator('iframe').count(),0);
 await input.fill('方块');await result('bloc').click();
 await page.evaluate(()=>document.querySelector('#screen-raid').classList.remove('active'));
 await alert.getByText(/页面或账号已变化/).waitFor();
 assert.equal(await count(),n+1);
 await page.evaluate(()=>{document.querySelector('#screen-raid').classList.add('active')});
 const replace=async html=>{
   await raid.evaluate((r,html)=>{
     r.innerHTML=html;
     for(const b of r.querySelectorAll('button'))b.onclick=()=>resources++;
     window.dispatchEvent(new Event('pcp-save-ready'));
   },html);
 };
 await replace('<div id="bloc-root"><div class="bb-body"><div class="bb-boss"></div><button data-bb-team>队伍</button></div></div>');
 await open('十人队','bloc');
 assert(await raid.locator('#bloc-root [data-pcp=training-fold]').evaluate(n=>n.open));
 await replace('<div id="tower-root"><div class="tw-body"><div class="tw-card"></div></div></div>');
 await open('爬塔','tower');
 const tower=raid.locator('#tower-root [data-pcp=tower-advice]');
 await tower.locator('button[data-tower216=start]').waitFor();
 await tower.locator('[data-tower-pair216] button').waitFor();
 assert.equal(await tower.locator('button').count(),2);
 assert.match(await tower.locator('[data-tower-pair216] button').innerText(),/对比换人/);
 await replace('<div class="rh-hbw"><button data-raid-draw>抽取</button></div>');
 await open('团战','raid');
 assert.match(await raid.locator('[data-pcp=raid8]').innerText(),/今日|团|同步|异色|可抓|重抽|预告|抽取/);
 assert.equal(await count(),n+1);
 assert.equal(await page.evaluate(()=>resources),0);assert.equal(await page.evaluate(()=>bets),1);assert.equal(await save(),before);
 assert.equal(await page.evaluate(()=>sessionStorage.getItem('pcp-pilot-07')),null);
 assert.deepEqual(errors,[]);
 console.log('PASS 57 HUD results, 18 original destinations and two native entry points, lock/conflict, missing/replaced page, rotate, UG preference, casino settings, unconfirmed spin never repeated, manual stop, no save changes');
},async()=>{
 const prefs=[{owner:JSON.stringify({since:123,id:45}),off:true,skip:[]}];
 const queue={v:1,updatedAt:1,edit31:1,items:[],wishes:[],prefs};
 localStorage.setItem('pcp-wild-lock-queue',JSON.stringify(queue));
 await browser.storage.local.set({pcpWildLockQueue:queue});
 window.visits=[];window.resources=0;window.logs=[];
 for(const ev of ['pointerdown','pointerup','click'])addEventListener(ev,e=>logs.push([ev,e.target.tagName,e.target.dataset.pcp,e.clientX,e.clientY]),true);
 const s=JSON.parse(localStorage.getItem('gachamon-save-v1'));
 s.money=250000;s.casino={n:{sq:{}}};s.items={coin:11};
 s.pension={laid:24,open:{eggs:2},eggs:[{uid:6,id:172,k:23,sp:2,hatchAt:Date.now()+600000}]};
 s.under={day:JSON.parse(localStorage.getItem('pokecatch.dayfile')).day,extra:3,best:150,used:{},sent:4,next:['flooded','ancient','dark','galleries'],slots:[]};
 localStorage.setItem('gachamon-save-v1',JSON.stringify(s));
 document.body.insertAdjacentHTML('afterbegin','<style>body{min-height:2000px;margin:0}div[id^=screen-]:not(.active){display:none}</style>'+
   '<nav id="tabs"></nav><div id="screen-map"><div class="mp-act"><button class="mp-go" data-go="0">前往</button></div></div>'+
   '<div id="screen-pension"><div class="pen-panel"><div class="pen-top">饲育屋</div><div id="pen-eggs"><button class="pen-egg" data-egg="6"></button></div></div></div>'+
   '<div id="screen-underground"><div id="ug-root"><div data-ug-bays>'+[0,1,2,3].map(b=>'<div class="ug-bay idle" data-bay="'+b+'"><div class="ug-theme">'+['水淹','远古','幽暗','坑道'][b]+'</div><button data-ug-slot="'+b+'.0">空位</button><select data-ug-from="'+b+'"><option>1</option><option>25</option><option>50</option><option>75</option><option>100</option><option selected>150</option></select><button data-ug-go="'+b+'">出发</button></div>').join('')+'</div></div></div>');
 document.querySelector('#screen-team').innerHTML='<div id="team-slots">'+s.team.map(u=>'<div class="slot" data-uid="'+u+'"></div>').join('')+'</div>';
 const casino=document.querySelector('#screen-casino');
 casino.dataset.tab='slots';casino.innerHTML='<div id="cs-root"><div class="cs-tabs"></div><div class="cs-slots"><button class="cs-mult">×1</button><button class="cs-start"><span class="cs-betv">2500</span></button></div></div>';
 window.bets=0;
 const mult=casino.querySelector('.cs-mult'),amount=casino.querySelector('.cs-betv'),steps=[1,5,10,50,100,250];
 let i=0;
 mult.onclick=()=>{i=(i+1)%steps.length;mult.textContent='×'+steps[i];amount.textContent=2500*steps[i]};
 casino.querySelector('.cs-start').onclick=()=>bets++;
 for(const btn of document.querySelectorAll('.mp-go,.pen-egg,[data-cr-team],[data-ug-go],[data-ug-slot]'))btn.onclick=()=>resources++;
 for(const screen of document.querySelectorAll('div[id^=screen-]')){
   const id=screen.id.slice(7),b=document.createElement('button');
   b.dataset.screen=id;b.textContent=id;
   b.onclick=()=>{visits.push(id);document.querySelector('div.active')?.classList.remove('active');screen.classList.add('active')};
   document.querySelector('#tabs').append(b);
 }
}).catch(e=>{console.error(e);process.exitCode=1});
