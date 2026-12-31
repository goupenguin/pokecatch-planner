'use strict';
const assert=require('node:assert/strict');
const run=require('./page407.cjs');
async function scenario(bid,rebuild=false){
 await run(async(page,errors)=>{
  const team=bid===71501&&!rebuild?[19,20,16,17,26,28]:[9,11,13,16,7,8],key='zone:'+bid;
  await page.evaluate(({bid,team,key})=>{
   const mega=bid===71501;
   window.target=key;
   window.trace448={edits:[],plans:[],battle:0,drops:0};
   // Our proposed team violates the legendary Mega rule. Observe the real fallback worker.
   window.Worker=class extends Worker{
    postMessage(m,...rest){
     if(m?.jobs?.some(j=>j.job?.k==='boss'&&j.job.bid===bid)){
      this.addEventListener('message',({data})=>{
       if(data.t==='done')trace448.rebuilt=data.res?.team;
      });
     }
     return super.postMessage(m,...rest);
    }
   };
   const host=document.createElement('section');
   host.className='screen active';
   host.id=mega?'screen-raid':'screen-map';
   host.innerHTML=mega?'<div id="raid-root"><button data-raid-drawer="mega">Mega</button></div>':
    '<div id="map-root"><button class="mp-row" data-ch="Z146">Map</button></div>';
   document.body.prepend(host);
   document.addEventListener('click',e=>{
    if(e.target.closest('[data-zone],[data-mr-go],#evt-go'))trace448.battle++;
   },true);
   let down448=null;
   document.addEventListener('pointerdown',e=>{
    const cell=e.target.closest('.pc-cell');
    down448=cell?{uid:cell.dataset.uid,x:e.clientX,y:e.clientY}:null;
   },true);
   document.addEventListener('pointerup',e=>{
    if(!e.isTrusted)trace448.drops++;
    const d=down448;down448=null;
    if(!d||Math.hypot(e.clientX-d.x,e.clientY-d.y)>=8)return;
    const slots=[...picker.querySelectorAll('#evt-team .slot')];
    if(slots.some(s=>s.dataset.uid===d.uid))return;
    const empty=slots.find(s=>!s.dataset.uid);
    if(!empty)return;
    empty.dataset.uid=d.uid;
    mock.eventTeams[window.target]=slots.map(s=>s.dataset.uid).filter(Boolean).map(Number);
    store161();
   });
   browser.runtime.sendMessage=async m=>{
    if(m.pcp!=='bossPlan')return {};
    trace448.plans.push([m.bid,m.mega]);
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
     trace448.edits.push(Number(b.dataset.mrTeam||b.dataset.lzTeam));
     picker.querySelector('#evt-pick-head').innerHTML='<h2>Team</h2><span class="evt-leg"><img data-id="'+bid+'"></span><button id="evt-go">Fight</button>';
     picker.querySelector('#evt-team').innerHTML='<div class="slot"></div>'.repeat(6);
     picker.className='evt-pick-back open';
    }
   };
  },{bid,team,key});
  await page.click(bid===146?'.mp-row':'[data-raid-drawer]');
  await page.waitForFunction(key=>JSON.parse(localStorage.getItem('gachamon-save-v1')).eventTeams[key]?.length===6,key,{timeout:6500}).catch(()=>{});
  await page.waitForFunction(()=>document.querySelector('.pm-chip')?.innerText.includes('已核对出战队伍'),null,{timeout:3500}).catch(()=>{});
  const state=await page.evaluate(()=>({...trace448,slots:[...picker.querySelectorAll('.slot')].map(s=>Number(s.dataset.uid)),saved:JSON.parse(localStorage.getItem('gachamon-save-v1')).eventTeams,hud:document.querySelector('.pm-chip')?.innerText}),null);
  console.log(bid,state,errors);
  assert.deepEqual(errors,[]);
  assert.equal(state.battle,0); assert.equal(state.drops,6);
  assert.deepEqual(state.edits,[bid]);
  assert.deepEqual(state.plans[0],[bid,bid===71501]);
  const expected=rebuild?state.rebuilt:team;
  assert.equal(new Set(expected).size,6);
  assert.deepEqual(state.slots,expected);
  assert.match(state.hud,/\u5df2\u6838\u5bf9\u51fa\u6218\u961f\u4f0d/);
  assert.deepEqual(state.saved,{'under:0':[1,2,3],[key]:expected});
 });
}
Promise.allSettled([scenario(146),scenario(71501),scenario(71501,true)]).then(results=>{
 for(const r of results)if(r.status==='rejected'){console.error(r.reason);process.exitCode=1}
});
