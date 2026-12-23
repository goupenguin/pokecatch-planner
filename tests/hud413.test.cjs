'use strict';
const assert=require('node:assert/strict');
const width=+(process.argv[2]||390),height=width===390?844:width===820?1180:800,mode=process.argv[3]||'cover';
require('./page407.cjs')(async(page,errors)=>{
 await page.evaluate(mode=>{
  const host=document.createElement('section');host.id='screen-map';host.className='screen active';
  host.innerHTML='<button data-lz-team="717">选队</button>';
  document.body.prepend(host);
  const wrap=document.createElement('section');wrap.id='pick-wrap';picker.before(wrap);wrap.append(picker);
  const modal=document.createElement('div');modal.id='modal-root';document.body.append(modal);
  const head=picker.querySelector('#evt-pick-head'),slots=picker.querySelector('#evt-team');
  const boss=()=>{head.innerHTML='<h2>精英 ✦ 对 伊裴尔塔尔</h2><div class="evt-leg"><img data-id="717"></div><span class="evt-legends">传说 1/1</span>';
    slots.innerHTML=mock.team.map(u=>'<div class="slot" data-uid="'+u+'">格</div>').join('')};
  mock.team=[4,5,9,11,13,16];window.target='zone:717';mock.eventTeams['zone:717']=mock.team.slice();store161();
  const b=host.firstChild;
  window.n413=0;window.moves413=0;
  window.addEventListener('pointerdown',e=>{if(!e.isTrusted)moves413++},true);
  browser.runtime.sendMessage=async m=>{
   if(m.pcp!=='bossPlan')return {};
   n413++;await new Promise(resolve=>setTimeout(resolve,mode==='late'?450:20));
   return {ok:1,owner:m.owner,team:mock.team.slice(),win:.875,dealt:.9}
  };
  b.onclick=()=>{boss();picker.classList.add('open')};
  picker.insertAdjacentHTML('beforeend','<button data-evt-close="1">×</button>');
  picker.lastChild.onclick=()=>picker.classList.remove('open');
  window.cover413=()=>{modal.className='open';modal.innerHTML='<div class="modal mon-modal"><div class="mon-card"><div class="dc-sec dc-xp"><div class="dc-candies"><button class="dc-candy">经验糖</button></div></div></div></div>';};
  window.close413=()=>{modal.classList.remove('open');modal.replaceChildren()};
  const s=PCP.slim(mock),tag='boss|717|6|e';
  const res={team:mock.team.slice(),win:.875,dealt:.9,bossModel:5,bossNight:!!s.bossNight,bossWeather:s.bossWeather?.[717]||null,bossStage:PCC.bossStage(tag,s)};
  const cache=mode==='late'?{}:{byTag:{[tag]:'known'},byKey:{known:{res}}};
  browser.storage.local.set({pcpRem:{mark:true,bossTip:true},pcpSnap:s,pcpCalcCache026:cache});
 },mode);
 const read=()=>page.evaluate(()=>{const chip=document.querySelector('.pm-chip'),r=chip?.getBoundingClientRect(),visible=e=>e.getClientRects().length&&getComputedStyle(e).visibility!=='hidden';
 return {msg:chip?.innerText?.slice(0,98),n:[...document.querySelectorAll('.pm-chip,.pm-box,[data-pcp=bosstip]')].filter(visible).length,pos:r&&[Math.round(r.x),Math.round(r.y),Math.round(r.right),Math.round(r.bottom)],calls:n413,actions:moves413}});
 const tap=async selector=>page.locator(selector)[width<1200?'tap':'click']({timeout:2400});
 try{
 await tap('[data-lz-team]');
 if(mode==='late'){
   await page.waitForFunction(()=>n413>0,null,{timeout:3500});
   await page.evaluate(()=>{picker.classList.remove('open');cover413()});await page.waitForTimeout(1450);
   assert.equal((await read()).n,0);
 }else{
   await page.waitForFunction(()=>document.querySelector('.pm-chip')?.innerText.includes('%'),null,{timeout:5700});
   await page.waitForFunction(()=>!document.querySelector('.pm-chip')?.innerText.includes('正在逐格核对'),null,{timeout:4300});await page.waitForTimeout(380);
   const before=await read();assert(before.n>=1);assert.equal(before.actions,0);assert.match(before.msg,/87.5%/);assert(before.pos[0]>=0&&before.pos[2]<=width);
   if(process.env.PCP_SHOTS)await page.screenshot({path:process.env.PCP_SHOTS+'/hud414-'+(process.env.ENGINE407||'chromium')+'-'+width+'.png'});
   if(mode==='background'){
     await page.evaluate(()=>{Object.defineProperty(document,'hidden',{value:true,configurable:true});document.dispatchEvent(new Event('visibilitychange'))});
     await page.waitForTimeout(180);assert.equal((await read()).n,0);
     await page.evaluate(()=>{delete document.hidden;document.dispatchEvent(new Event('visibilitychange'))});
     await page.waitForFunction(()=>document.querySelector('.pm-chip')?.innerText.includes('87.5%'),null,{timeout:2200});
     const after=await read();assert.match(after.msg||'',/87.5%/,'missing estimate after returning to picker');assert.equal(after.actions,0);assert.equal(after.calls,before.calls);
     await tap('[data-evt-close]');
   }else if(mode==='card'){
     await page.evaluate(()=>{picker.querySelector('.evt-pick').hidden=true;cover413()});
     await page.waitForTimeout(200);assert.equal((await read()).n,0);
     await page.evaluate(()=>close413());await page.waitForTimeout(450);
     assert.equal((await read()).n,0,'hidden team dialog must not restore the overlay after feeding');
     await page.evaluate(()=>{picker.querySelector('.evt-pick').hidden=false});
     await page.waitForTimeout(480);assert.match((await read()).msg||'',/87.5%/);
     await tap('[data-evt-close]');
   }else if(mode==='ancestor'){
     await page.evaluate(()=>{document.querySelector('#pick-wrap').style.display='none'});
     await page.waitForTimeout(180);assert.equal((await read()).n,0,'overlay survived hidden picker parent');
     await page.evaluate(()=>{document.querySelector('#pick-wrap').style.display=''});
     await page.waitForTimeout(480);assert.match((await read()).msg||'',/87.5%/);
     await tap('[data-evt-close]');
   }else if(mode==='other'){
     await tap('#evt-search');await page.evaluate(()=>cover413());await page.waitForTimeout(180);
     await page.evaluate(()=>{picker.querySelector('.evt-leg img').dataset.id='716';close413()});
     await page.waitForTimeout(480);assert.equal((await read()).n,0,'old odds on another boss');
     await tap('[data-evt-close]');
   }else if(mode==='order'){
     await tap('#evt-search');
     await page.evaluate(()=>{const row=picker.querySelector('#evt-team');row.prepend(row.lastElementChild)});
     await page.waitForTimeout(440);
     assert.match((await read()).msg||'',/推荐队胜率/);assert.equal((await read()).actions,0);
     await tap('[data-evt-close]');
   }else if(mode==='takeover'){
     await tap('#evt-search');
     await page.evaluate(()=>cover413());await page.waitForTimeout(200);assert.equal((await read()).n,0);
     await page.evaluate(()=>close413());await page.waitForTimeout(500);
     assert.match((await read()).msg||'',/87.5%/,'manual picker must restore in read-only mode');
     assert.equal((await read()).actions,0);await tap('[data-evt-close]');
   }else if(mode==='cover'){
     await page.evaluate(()=>cover413());await page.waitForTimeout(240);
     assert.equal((await read()).n,0,'team HUD still above candy modal');
     await page.evaluate(()=>{picker.classList.remove('open');close413()});
   }else if(mode==='hide'){
     await page.evaluate(()=>picker.style.display='none');await page.waitForTimeout(210);
     assert.equal((await read()).n,0,'team HUD on hidden picker');
   }else if(mode==='rotate'){
     await page.setViewportSize({width:390,height:844});await page.waitForTimeout(450);
     const a=await read();assert(a.n>=1&&a.pos[0]>=0&&a.pos[2]<=390,'off screen after rotation');assert.equal(a.calls,before.calls);
     await tap('[data-evt-close]');
   }else if(mode==='manual'){
     await tap('.pm-chip [data-pcp-min]');await page.waitForTimeout(180);
     assert.equal(await page.locator('.pm-chip [data-pcp-min]').innerText(),'展开');
     await tap('[data-evt-close]');
   }else await tap('[data-evt-close]');
   await page.waitForTimeout(480);
   const after=await read();assert.equal(after.n,0);assert.equal(after.actions,before.actions);
 }
 assert.deepEqual(errors,[]);console.log('PASS',width,mode);
 }catch(e){console.log('FAIL',width,mode,e.message.slice(0,125),JSON.stringify(await read()),errors.slice(0,1));throw e}
},{width,height,mini:width<1200}).catch(e=>{console.error(e.message.slice(0,180));process.exitCode=1});

