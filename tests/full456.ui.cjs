'use strict';
const assert=require('node:assert/strict');
const run=require('./page407.cjs');
const wanted=[31,9,11,13,7,8],before=[13,12,11,14,32,8];
async function scenario(mode){
 await run(async(page,errors)=>{
  await page.evaluate(async({before,wanted,mode})=>{
   window.target='candy';
   window.trace={opens:[],moves:[],battle:0,requests:0};
   mock.mons.push({uid:31,id:70061,level:100,rank:3},{uid:32,id:70031,level:100,rank:3});
   mock.eventTeams.candy=before.slice();
   store161();
   const snap=PCP.slim(mock),byUid=new Map(snap.mons.map(m=>[Number(m.u),m]));
   const legal=ids=>PCC.teamLegal(ids.map(u=>byUid.get(u)),PCC.BOSSRULE.plain);
   if(!legal(before)||!legal(wanted)||legal([31,32]))throw Error('Invalid Mega fixture');
   const res=candyResult654(snap,wanted);
   window.publish=async pending314=>browser.storage.local.set({pcpEvtPlan:{
    'last|candy|rock':{key:'test456'},test456:{at:Date.now(),res:pending314?{kind:'candy',type:'rock',team:wanted,eventSignature:res.eventSignature,pending314}:res}
   }});
   await browser.storage.local.set({pcpSnap:snap});
   if(mode!=='cold')await publish(mode==='pending');
   browser.runtime.sendMessage=async m=>{
    if(m.pcp!=='evtPlan'||m.kind!=='candy')return {};
    trace.requests++;
    return setup407.pcpEvtPlan?{ok:1,res:setup407.pcpEvtPlan.test456.res}:{};
   };
   document.body.insertAdjacentHTML('afterbegin','<section class="screen active" id="screen-raid"><div id="candy-root"><div class="cr"><div class="cr-hero"><span class="type" data-type="rock"></span></div><button data-cr-team>换队</button><button data-cr-go>出发</button></div></div></section>');
   picker.querySelector('#evt-pick-head').innerHTML='<h2>糖果工厂</h2><i class="type" data-type="rock"></i>';
   picker.querySelector('.evt-pick').insertAdjacentHTML('beforeend','<div id="evt-foot"><button id="evt-go">战斗</button></div>');
   const row=picker.querySelector('#evt-team'),grid=picker.querySelector('#evt-pc');
   const render=()=>{
    row.innerHTML=mock.eventTeams.candy.map(u=>'<div class="slot filled" data-uid="'+u+'">'+u+'</div>').join('');
    grid.innerHTML=mock.mons.filter(m=>!mock.eventTeams.candy.includes(m.uid)).map(m=>'<div class="pc-cell" data-uid="'+m.uid+'">'+m.uid+'</div>').join('');
   };
   document.querySelector('[data-cr-team]').onclick=e=>{
    trace.opens.push(e.isTrusted);render();picker.className='evt-pick-back open';
   };
   document.addEventListener('click',e=>{
    if(e.target.closest('#evt-go,[data-cr-go],[data-cr-start],[data-cr-run]'))trace.battle++;
   },true);
   // Handle both reordering and replacing before page407's box-only drop handler.
   let source;
   document.addEventListener('pointerdown',e=>{source=e.target.closest('.slot,.pc-cell')},true);
   document.addEventListener('pointerup',e=>{
    if(!source)return;
    e.stopPropagation();
    const uid=Number(source.dataset.uid),ids=mock.eventTeams.candy.slice();
    source=null;
    const hit=document.elementFromPoint(e.clientX,e.clientY);
    const from=ids.indexOf(uid),to=[...row.children].indexOf(hit?.closest('.slot'));
    if(to>=0){
     // The native picker inserts an existing member and shifts the others.
     if(from>=0){ids.splice(from,1);ids.splice(to,0,uid)}
     else ids[to]=uid;
    }else if(from>=0&&grid.contains(hit))ids.splice(from,1);
    else return;
    trace.moves.push([uid,from,to]);
    if(!legal(ids))return;
    mock.eventTeams.candy=ids;store161();render();
   },true);
  },{before,wanted,mode});
  await page.click('[data-cr-team]');
  if(mode!=='ready'){
   await page.waitForFunction(()=>trace.requests||document.querySelector('.pm-chip')?.innerText,null,{timeout:3500});
   await page.waitForTimeout(350);
   assert.deepEqual(await page.evaluate(()=>trace.moves),[]);
   await page.evaluate(()=>publish(false));
  }
  const matched=await page.waitForFunction(w=>JSON.stringify(mock.eventTeams.candy)===JSON.stringify(w),wanted,{timeout:6500}).then(()=>true,e=>{if(e.name!=='TimeoutError')throw e;return false});
  await page.waitForTimeout(450);
  const state=await page.evaluate(()=>({...trace,hud:document.querySelector('.pm-chip')?.innerText,
   slots:[...picker.querySelectorAll('#evt-team > .slot')].map(s=>Number(s.dataset.uid)),
   saved:JSON.parse(localStorage.getItem('gachamon-save-v1')).eventTeams}));
  console.log(mode,state,errors);
  assert.deepEqual(errors,[]);
  assert.deepEqual(state.opens,[true]);
  assert.equal(state.battle,0);
  assert.deepEqual(state.slots,wanted);
  assert.deepEqual(state.saved,{'under:0':[1,2,3],candy:wanted});
  assert.ok(matched&&state.moves.length);
 });
}
Promise.all(['ready','pending','cold'].map(d=>scenario(d).catch(e=>{console.error(e);process.exitCode=1})));
