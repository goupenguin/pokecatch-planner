'use strict';
// Called only in verify-firefox201's temporary browser context. Never
// contact a game server or install a mock WebExtension API in the page.
const assert=require('node:assert/strict');
module.exports=async function verifyNative216(p){
  const url='https://pokecatch-online.app/';
  const ids=[1,4,7,12,15,25,64602,6,9,3,149,150];
  const save={trainer:{id:45,since:123},adv:{chapter:0,badges:['Maître Hoenn','Maître Kalos'],unlocked:101,
    nodes:[{name:'Route 1',type:'wild'}],node:0},stats:{battles:9},mega:{},wildN:100,elite:{},
    mons:ids.map((id,i)=>({uid:id,id,level:i<6?10:100,rank:i<6?1:5,shiny:true})),team:ids.slice(0,6)};
  const body='<!DOCTYPE html><html><head><meta charset="utf-8"><style>body{margin:0;min-height:2100px}'+
    '[id^=screen-]:not(.active){display:none}#team-slots{display:flex}.slot{width:15%;height:40px}.pc-cell{display:inline-block;width:55px;height:35px}</style></head>'+
    '<body><div id="screen-map"></div><nav id="tabs"><button data-screen="map">地图</button><button data-screen="team">队伍</button></nav><div id="screen-adventure" class="active"></div>'+
    '<div id="screen-team"><div id="team-slots"></div><input id="pc-search" value="原筛选"><div id="pc-grid"></div></div>'+
    '<div id="modal-root"></div><script>sessionStorage.clear();localStorage.setItem("gachamon-save-v1",JSON.stringify('+JSON.stringify(save)+'))</script></body></html>';
  let fulfilled=0;
  await p.route('**/*',r=>{
    if(r.request().url()!==url||r.request().resourceType()!=='document')return r.abort();
    fulfilled++;
    return r.fulfill({contentType:'text/html',body});
  });
  await p.goto(url);
  assert.equal(fulfilled,1);
  await p.evaluate(()=>{
    const key='gachamon-save-v1',s=JSON.parse(localStorage.getItem(key));
    const slots=document.querySelector('#team-slots'),grid=document.querySelector('#pc-grid');
    const draw=()=>{
      slots.innerHTML=s.team.map(u=>'<div class="slot" data-uid="'+u+'">'+u+'</div>').join('');
      grid.innerHTML=s.mons.filter(m=>!s.team.includes(m.uid)).map(m=>'<div class="pc-cell" data-uid="'+m.uid+'">'+m.uid+'</div>').join('');
    };
    draw();window.drops=[];
    for(const b of document.querySelectorAll('#tabs button'))b.onclick=()=>{
      document.querySelector('[id^=screen-].active').className='';
      document.querySelector('#screen-'+b.dataset.screen).className='active';
    };
    let uid;
    document.addEventListener('pointerdown',e=>{if(!e.isTrusted)uid=+e.target.dataset.uid});
    document.addEventListener('pointercancel',()=>uid=null);
    document.addEventListener('pointerup',e=>{
      if(!uid||e.isTrusted)return;
      const i=Array.from(slots.children).indexOf(document.elementFromPoint(e.clientX,e.clientY)?.closest('.slot'));
      if(i<0)return;
      const from=s.team.indexOf(uid);
      if(from>=0)s.team[from]=s.team[i];
      drops.push([uid,i]);s.team[i]=uid;uid=null;
      localStorage.setItem(key,JSON.stringify(s));draw();dispatchEvent(new Event('storage'));
    });
  });
  const row=p.locator('[data-pcp=minbar] [data-pcp=shift216]');
  const btn=k=>row.locator('[data-quick216='+k+']');
  const state=()=>p.evaluate(()=>JSON.parse(sessionStorage.getItem('pcp-pilot-07')));
  const getSave=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('gachamon-save-v1')));
  await p.setViewportSize({width:280,height:740});
  await btn('start').click({timeout:15000});
  await btn('pause').waitFor({timeout:15000});
  const start=await state();
  assert(start.on&&start.saved216);assert.equal(start.end-start.start,28800000);
  await btn('pause').click();
  assert((await state()).interrupted);
  await p.setViewportSize({width:760,height:360});
  // Browser transport failure, not just a stubbed navigator.onLine value.
  const context=p.context();
  await context.setOffline(true);
  try{
    await p.waitForFunction(()=>!navigator.onLine,null,{timeout:5000});
    await btn('resume').click();
    assert.match(await row.innerText(),/恢复前台同步/);
    const offline=await state();
    assert(offline.interrupted&&!offline.on&&offline.end===start.end);
    assert.deepEqual(await getSave(),save);
    assert.equal(await p.evaluate(()=>drops.length),0);
  }finally{await context.setOffline(false)}
  await p.waitForFunction(()=>navigator.onLine,null,{timeout:5000});
  const modal=p.locator('#modal-root');
  await modal.evaluate(n=>{
    n.className='open';
    n.innerHTML='<div class="cl-modal"><div class="cl-saves"><button>甲</button><button>乙</button></div></div>';
    window.choices216=0;n.onclick=()=>choices216++;
  });
  await row.waitFor({state:'hidden',timeout:5000});
  await p.waitForTimeout(1100);
  assert.equal(await p.evaluate(()=>choices216),0);
  assert(!(await state()).on);assert.deepEqual(await getSave(),save);
  await modal.evaluate(n=>{n.className='';n.replaceChildren();n.onclick=null});
  await btn('resume').waitFor({timeout:5000});
  assert((await state()).interrupted);
  console.log('PASS installed XPI offline resume refused, reconnect and save choice did not auto-resume');
  await btn('resume').click();
  assert((await state()).on);assert.equal((await state()).end,start.end);
  await btn('stop').click();
  assert(!(await state()).on&&!(await state()).interrupted);
  assert.deepEqual(await getSave(),save);
  console.log('PASS installed XPI HUD 8h, pause, rotate, resume, stop');
  await p.setViewportSize({width:320,height:740});
  // Default automatic hunts reserve the foreground even after a manual
  // shift stop. Use the visible map preference before changing the lead.
  await p.locator('#tabs [data-screen=map]').click();
  await p.locator('#screen-map.active [data-route2113="wild:hunt"]').click();
  const auto=p.locator('[data-map216=auto]');
  await auto.waitFor();
  assert.equal(await auto.getAttribute('aria-pressed'),'true');
  await auto.click();
  await p.locator('[data-map216=auto][aria-pressed=false]').waitFor({timeout:15000});
  assert.deepEqual(await getSave(),save);
  console.log('PASS installed XPI disabled automatic hunt through map');
  await p.locator('[data-pcp=hud-night]').click();
  const drawer=p.locator('#pcp-night216');
  await drawer.getByRole('searchbox').fill('主线 六人');
  await drawer.locator('[data-find216=story-fill]').click();
  const panel=p.locator('#screen-team.active [data-pcp=review216]');
  try{
    await panel.getByLabel('模拟目标').selectOption({index:2},{timeout:15000});
  }catch(error){
    // Synthetic page only. Retain the failed state without clicking again.
    console.error('story-fill navigation',await p.evaluate(()=>({
      team:!!document.querySelector('#screen-team.active'),
      drawer:document.querySelector('#pcp-night216')?.open,
      message:document.querySelector('#pcp-night216 .finder216 small')?.textContent,
      expanded:document.querySelector('#screen-team [data-review216=story]')?.getAttribute('aria-expanded'),
      options:document.querySelectorAll('#screen-team [data-pcp=review216] select:first-of-type option').length,
      visible:!document.hidden,online:navigator.onLine
    })));
    throw error;
  }
  await panel.getByText('试算',{exact:true}).click();
  const apply=panel.getByText('放入主线队');
  try{
    await apply.waitFor({timeout:29000});
    assert.equal(await panel.locator('li').count(),6);
    await apply.click();
    await panel.locator('[aria-live]').filter({hasText:/已核对 6 只主线队员及出战顺序/}).waitFor({timeout:15000});
  }catch(e){console.error(await panel.locator('[aria-live]').textContent());throw e}
  const team=(await getSave()).team;
  assert.equal(new Set(team).size,6);
  assert.notEqual(team[0],save.team[0]);
  assert.deepEqual(await p.locator('#team-slots .slot').evaluateAll(nodes=>nodes.map(n=>+n.dataset.uid)),team);
  assert((await p.evaluate(()=>drops.length))>0);
  assert.equal(await p.locator('#pc-search').inputValue(),'原筛选');
  assert.equal(await p.locator('iframe').count(),0);
  console.log('PASS installed XPI HUD search, native worker, party lead and saved order');
  const snapshot=await getSave(),writes=await p.evaluate(()=>drops.length);
  await p.locator('#tabs [data-screen=map]').click();
  const nav=p.locator('#screen-map.active [data-pcp=routes169]');
  await nav.waitFor();
  for(const [width,height] of [[280,720],[760,360],[320,740]]){
    await p.setViewportSize({width,height});
    const y=await p.evaluate(()=>{
      window.scrollTo(0,401);
      const before=window.scrollY;
      const host=document.querySelector('#screen-map');
      host.replaceWith(host.cloneNode(false));
      return before;
    });
    assert.equal(y,401);
    await nav.waitFor();
    assert.equal(await nav.count(),1);
    assert.equal(await row.count(),1);
    assert.equal(await p.evaluate(()=>window.scrollY),y);
    await nav.locator('[data-route2113="wild:hunt"]').click();
    await nav.locator('[data-map216=auto][aria-pressed=false]').waitFor();
    assert.equal(await nav.locator('[data-map216=auto]').count(),1);
    assert.equal(await p.evaluate(()=>drops.length),writes);
    assert.deepEqual(await getSave(),snapshot);
    assert.equal(await p.locator('iframe').count(),0);
  }
  console.log('PASS installed XPI three replacement hosts, rotation, scroll 401, retained hunt preference, no duplicate action');
  // Exercise the actual installed extension's local settings bridge. Page
  // code can only observe rendered values, not WebExtension storage.
  const search=async(text,id)=>{
    await p.locator('[data-pcp=hud-night]').click();
    await drawer.getByRole('searchbox').fill(text);
    await drawer.locator('[data-find216='+id+']').click();
  };
  await search('喂糖','level');
  const teamPage=p.locator('#screen-team.active');
  const eta=teamPage.locator('details[open] [data-pcp=team-eta]');
  await eta.waitFor();
  assert.equal(await eta.locator(':scope > div').count(),6);
  assert.equal(await teamPage.locator('[data-pcp-native-eta]').count(),6);
  assert.match(await eta.innerText(),/到喂糖线.*到 100 级/s);
  await search('换乘客','passenger');
  const edit=teamPage.locator('[data-pcp=night216][open]');
  await edit.locator('[data-training216]').click();
  const form=edit.locator('.training216');
  await form.locator('select:enabled').waitFor();
  const read=panel=>Promise.all([panel.locator('[name=feed216]').inputValue(),panel.locator('[name=cost216]').inputValue()]);
  const original=await read(form);
  const values=[original[0]==='77'?'80':'77','34.5'];
  await form.locator('select').selectOption(values[0]);
  await form.locator('[name=cost216]').fill(values[1]);
  await form.locator('[data-apply216]').click();
  await form.locator('[aria-live]').filter({hasText:/已应用/}).waitFor();
  assert.deepEqual(await read(form),values);
  assert.equal(await p.evaluate(()=>drops.length),writes);
  assert.deepEqual(await getSave(),snapshot);
  assert.equal(await p.locator('iframe').count(),0);
  await p.setViewportSize({width:760,height:360});
  await search('五阶 切换成本','training');
  const saved=drawer.locator('.training216');
  if(!await saved.isVisible())await drawer.locator('[data-training216]').click();
  await saved.locator('select:enabled').waitFor();
  assert.deepEqual(await read(saved),values);
  await saved.locator('[data-inherit216]').click();
  await saved.locator('select:enabled').waitFor();
  assert.deepEqual(await read(saved),original);
  assert.equal(await p.evaluate(()=>drops.length),writes);
  assert.deepEqual(await getSave(),snapshot);
  assert.equal(await p.locator('iframe').count(),0);
  assert(!(await state()).on);
  console.log('PASS installed XPI team six training rows, edit on team page, restore via landscape HUD, no game writes');
  await drawer.press('Escape');
  await drawer.waitFor({state:'hidden'});
  // A second real extension instance shares the synthetic origin. Never
  // overwrite the first page's save or bypass the tab lock for this test.
  const other=await context.newPage(),failures=[];
  other.on('pageerror',e=>failures.push(e.message));
  let views=0;
  try{
    await other.route('**/*',r=>{
      if(r.request().url()!==url||r.request().resourceType()!=='document')return r.abort();
      views++;
      return r.fulfill({contentType:'text/html',body:body.slice(0,body.indexOf('<script>'))+'</body></html>'});
    });
    await other.goto(url);
    const secondary=other.locator('[data-pcp=shift216]');
    const begin=secondary.locator('[data-quick216=start]:enabled');
    await begin.waitFor({timeout:15000});
    assert.equal(views,1);
    // Page Web Locks do not enumerate locks from extension contexts. Check
    // the owner identity in the shared lease and the actual start result.
    const owns=tab=>tab.evaluate(()=>JSON.parse(localStorage.getItem('pcp.actions.1'))?.id===document.documentElement.dataset.pcpInst);
    const visible=await p.evaluate(()=>!document.hidden);
    if(visible){
      await other.locator('html[data-pcp-waiting]').waitFor({state:'attached',timeout:5000});
      assert(await owns(p));assert(!await owns(other));
      await btn('start').click();await btn('pause').waitFor({timeout:5000});
      await begin.click();
      assert.match(await secondary.innerText(),/其他标签页/);
      assert((await state()).on);
      await btn('stop').click();
      assert.equal(await other.evaluate(()=>sessionStorage.getItem('pcp-pilot-07')),null);
      console.log('PASS installed XPI concurrent second tab blocked before start');
    }else{
      // A browser that hides the old tab should transfer its lease, never
      // launch a second session automatically on visibility changes.
      await other.locator('html:not([data-pcp-waiting])').waitFor({state:'attached',timeout:5000});
      assert.equal(await other.evaluate(()=>sessionStorage.getItem('pcp-pilot-07')),null);
      assert(await owns(other));assert(!await owns(p));
      console.log('PASS installed XPI hidden old tab, exclusive lease moved without starting a second session');
    }
    assert.deepEqual(await getSave(),snapshot);
    assert.equal(await other.locator('iframe').count(),0);
    assert.deepEqual(failures,[]);
  }finally{await other.close()}
  await p.bringToFront();
  await p.waitForFunction(()=>!document.hidden&&!document.documentElement.hasAttribute('data-pcp-waiting'),null,{timeout:5000});
  assert(!(await state()).on);assert.equal(await p.evaluate(()=>drops.length),writes);
  assert.deepEqual(await getSave(),snapshot);assert.equal(await row.count(),1);
  // Hot-mount the pension in this same extension instance, with a real
  // content-script boundary. No page-side PCP hooks or extension mocks.
  const {mountPension,checkSlots}=require('./test-hatch216.cjs');
  p.setDefaultTimeout(5000);
  await p.evaluate(mountPension);
  await p.evaluate(()=>dispatchEvent(new Event('storage')));
  await checkSlots(p,failures);
  assert.equal(await p.evaluate(()=>drops.length),writes);
  assert.equal(fulfilled,1);
  console.log('PASS installed XPI native pension after tab contention');
};
