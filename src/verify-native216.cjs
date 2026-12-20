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
  await panel.getByLabel('模拟目标').selectOption({index:2},{timeout:15000});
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
};
