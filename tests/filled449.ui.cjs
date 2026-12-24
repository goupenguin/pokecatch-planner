'use strict';
const assert=require('node:assert/strict');
const run=require('./page407.cjs');
async function scenario(bid,mode){
 await run(async(page,errors)=>{
  const strong=bid===71501?[19,20,16,17,26,28]:[9,11,13,16,7,8],weak=[31,32,33,34,35,36];
  const capture=mode==='capture',keep=mode==='keep',team=keep?weak:strong,current=keep?strong:weak,key='zone:'+bid;
  await page.evaluate(({bid,team,key,current,mode})=>{
   const mega=bid===71501;
   window.target=key;
   window.trace={edits:[],plans:[],battle:0,drops:[],starts:0};
   mock.mons.push(...[10,11,12,13,14,15].map((id,i)=>({uid:31+i,id,level:1,rank:0})));
   for(const m of mock.mons)if(m.uid>6&&m.uid<=30)Object.assign(m,{rank:5,shiny:true,ivs:{hp:31,atk:31,df:31,spa:31,spd:31,spe:31}});
   mock.eventTeams[key]=current;
   if(mode==='capture')mock.elite[bid]={mc:{caught:true},r:{t:5}};
   store161();
   window.Worker=class extends Worker{
    postMessage(m,...rest){
     if(m?.t==='compare91')this.addEventListener('message',({data})=>{
      if(data.t!=='prog')trace.duel=data;
     });
     return super.postMessage(m,...rest);
    }
   };
   document.addEventListener('pointerdown',e=>{
    if(!e.isTrusted&&e.target.closest('.pc-cell,.slot'))trace.starts++;
   },true);
   const grid=picker.querySelector('#evt-pc'),search=picker.querySelector('#evt-search');
   const render=()=>{grid.innerHTML=mock.mons.filter(m=>String(m.id)===search.value).map(m=>'<div class="pc-cell" data-uid="'+m.uid+'">'+m.uid+'</div>').join('')};
   grid.innerHTML='<div class="pc-cell" data-uid="1">1</div>';
   search.oninput=()=>{
    if(mode==='owner')mock.trainer.id++;
    if(mode==='wild')mock.adv.battle={kind:'wild',enemies:[{id:25,shiny:true,hp:10}]};
    if(mode==='owner'||mode==='wild')store161();
    if(mode==='manual')trace.pending=true;
    else render();
   };
   window.render=render;
   const host=document.createElement('section');
   host.className='screen active';
   host.id=mega?'screen-raid':'screen-map';
   host.innerHTML=mega?'<div id="raid-root"><button data-raid-drawer="mega">Mega</button></div>':
    '<div id="map-root"><button class="mp-row" data-ch="Z146">Map</button></div>';
   document.body.prepend(host);
   document.addEventListener('click',e=>{
    if(e.target.closest('[data-zone],[data-mr-go],#evt-go'))trace.battle++;
   },true);
   document.addEventListener('pointerup',e=>{if(!e.isTrusted){
    trace.drops.push(performance.now());
    // Native re-render replaces the slots after the drop.
    const row=picker.querySelector('#evt-team');
    row.replaceWith(row.cloneNode(true));
   }});
   browser.runtime.sendMessage=async m=>{
    if(m.pcp!=='bossPlan')return {};
    trace.plans.push([m.bid,m.mega]);
    return {ok:true,owner:m.owner,team,win:.9,dealt:1};
   };
   browser.storage.local.set({pcpRem:{mark:true},pcpSnap:PCP.slim(mock)});
   host.onclick=e=>{
    const b=e.target.closest('button');
    if(!b)return;
    if(b.dataset.raidDrawer)b.insertAdjacentHTML('afterend','<div class="rh-pn" data-pn="mega"><button data-mr-go>Fight</button><button data-mr-team="71501">Team</button></div>');
    else if(b.dataset.ch){
     b.classList.add('sel');
     b.insertAdjacentHTML('afterend','<button data-zone="146">Fight</button><button data-lz-team="245">Other</button><button data-lz-team="146">Team</button>');
    }else if(b.dataset.mrTeam||b.dataset.lzTeam){
     trace.edits.push(Number(b.dataset.mrTeam||b.dataset.lzTeam));
     picker.querySelector('#evt-pick-head').innerHTML='<h2>Team</h2><span class="evt-leg"><img data-id="'+bid+'"></span><button id="evt-go">Fight</button>';
     picker.querySelector('#evt-team').innerHTML=current.map(u=>'<div class="slot" data-uid="'+u+'"></div>').join('');
     picker.className='evt-pick-back open';
    }
   };
  },{bid,team,key,current,mode});
  const start=Date.now();await page.click(bid===146?'.mp-row':'[data-raid-drawer]');
  if(mode==='manual'){
   await page.waitForFunction(()=>trace.pending);
   await page.keyboard.press('ArrowLeft');
   await page.evaluate(()=>render());
  }
  const stop=!['upgrade','keep','capture'].includes(mode);
  await page.waitForFunction(stop=>{
   const hud=document.querySelector('.pm-chip')?.innerText||'';
   return stop?trace.pending||mock.trainer.id!==45||mock.adv.battle:/(已核对出战队伍|优势不足|保留当前队|换队暂停)/.test(hud);
  },stop,{timeout:18000}).catch(async error=>{
   console.log('timeout',bid,mode,await page.evaluate(()=>({trace,hud:document.querySelector('.pm-chip')?.innerText})),errors);
   throw error;
  });
  const elapsed=Date.now()-start;
  // Let a new save notification and a second paint settle before inspecting
  // the receipt. A duplicate request must not hide the successful edit.
  if(!stop)await page.evaluate(()=>browser.storage.local.set({pcpSnap:PCP.slim(mock)}));
  await page.waitForTimeout(1200);
  const state=await page.evaluate(()=>({...trace,slots:[...picker.querySelectorAll('.slot')].map(s=>Number(s.dataset.uid)),saved:JSON.parse(localStorage.getItem('gachamon-save-v1')).eventTeams,hud:document.querySelector('.pm-chip')?.innerText}));
  console.log('elapsed',elapsed,bid,mode,state.duel,state.starts,state.hud,'first-to-last drop ms',Math.round(state.drops.at(-1)-state.drops[0])||0,errors);
  assert.deepEqual(errors,[]);
  assert.equal(state.battle,0);
  assert.deepEqual(state.edits,[bid]);
  assert.deepEqual(state.plans,[[bid,bid===71501]]);
  const expected=keep||stop||capture?current:team;
  assert.equal(state.starts,keep||stop||capture?0:6);
  assert.equal(state.drops.length,state.starts);
  assert.deepEqual(state.slots,expected);
  assert.deepEqual(state.saved,{'under:0':[1,2,3],[key]:expected});
  assert.equal(state.duel?.result?.upgrade,capture?undefined:!keep);
  if(!stop){
   assert.match(state.hud,capture?/异色捕捉/:keep?/优势不足/:/已核对出战队伍/);
   if(capture)return;
   assert.doesNotMatch(state.hud,/胜率 90%/,'must display the replayed plan, not the screening estimate');
  }
  if(mode==='upgrade'&&process.env.PCP_SHOTS){
   for(const [width,height] of [[390,844],[820,1180],[1280,800]]){
    await page.setViewportSize({width,height});
    const chip=page.locator('.pm-chip');
    await page.waitForTimeout(150);
    const rect=await chip.boundingBox();
    assert.ok(rect&&rect.x>=-1&&rect.x+rect.width<=width+1&&rect.y>=-1&&rect.y+rect.height<=height+1);
    assert.match(await chip.innerText(),/已核对出战队伍/);
    await page.screenshot({path:require('node:path').join(process.env.PCP_SHOTS,`filled449-${process.env.ENGINE407||'chromium'}-${bid}-${width}.png`)});
   }
  }
 });
}
(async()=>{
 for(const mode of process.argv.slice(2).length?process.argv.slice(2):['upgrade','keep','capture','owner','manual','wild']){
  await Promise.all((mode==='capture'?[71501]:[146,71501]).map(bid=>scenario(bid,mode).catch(e=>{console.error(e);process.exitCode=1})));
 }
})();
