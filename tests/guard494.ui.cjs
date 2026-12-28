'use strict';
// A forged final result with the current signature must never move a reserved slot.
const assert=require('node:assert/strict');
const run=require('./page407.cjs');
const before=[13,9,11,14,7,8],wanted=[13,9,11,12,7,8];
async function prepare407(page){
  await page.clock.install({time:new Date('2026-12-22T12:00:00Z')});
  await page.evaluate(before=>{
    const day='2026-12-22';
    mock.eventTeams['zone:71501']=[12];mock.elite[71501]={mcCaught:false};
    mock.eventTeams.candy=before.slice();mock.under.day=day;store161();
    localStorage.setItem('pokecatch.dayfile',JSON.stringify({v:1,day,candy:{day,type:'rock'},mega:{week:day,boss:71501}}));
  },before);
}
async function scenario(mode){
  await run(async(page,errors)=>{
    const held=await page.evaluate(async({before,wanted,mode})=>{
      window.target='candy';
      const day=PCP.ugDate(),program8=PCP.day8(JSON.parse(localStorage.getItem('pokecatch.dayfile')),day);
      const snap={...PCP.slim(mock),program8};
      const guard=PCP.raidGuard106(snap);
      const token=guard.token;
      if(mode!=='held')snap.release106=token;
      const res=mode==='unsigned'?{kind:'candy',type:'rock',team:wanted,avg:50,eventSignature:PCP.eventSignature(snap,'candy')}:candyResult654(snap,wanted);
      await browser.storage.local.set({pcpSnap:snap,pcpRaidRelease106:['released','unsigned'].includes(mode)?token:'',
        pcpEvtPlan:{'last|candy|rock':{key:'case494'},case494:{at:Date.now(),res}}});
      window.trace={moves:[],battle:0,requests:0};
      browser.runtime.sendMessage=async m=>{if(m.pcp==='evtPlan')trace.requests++;return {}};
      document.querySelector('#ug-root').remove();
      document.body.insertAdjacentHTML('afterbegin','<section class="screen active" id="screen-raid"><div id="candy-root"><div class="cr"><div class="cr-hero"><span class="type" data-type="rock"></span></div><button data-cr-team>换队</button><button data-cr-go>出发</button></div></div></section>');
      picker.querySelector('#evt-pick-head').innerHTML='<h2>糖果工厂</h2><i class="type" data-type="rock"></i>';
      picker.querySelector('.evt-pick').insertAdjacentHTML('beforeend','<div id="evt-foot"><button id="evt-go">战斗</button></div>');
      picker.querySelector('#evt-team').innerHTML=before.map(u=>'<div class="slot filled" data-uid="'+u+'">'+u+'</div>').join('');
      picker.querySelectorAll('.pc-cell').forEach(cell=>{if(before.includes(+cell.dataset.uid))cell.remove()});
      document.querySelector('[data-cr-team]').onclick=()=>picker.classList.add('open');
      document.addEventListener('click',e=>{if(e.target.closest('[data-cr-go],#evt-go'))trace.battle++},true);
      document.addEventListener('pointerdown',e=>{const cell=e.target.closest('.pc-cell,.slot');if(cell)trace.moves.push(+cell.dataset.uid)},true);
      return guard.held;
    },{mode,before,wanted});
    assert.deepEqual(held,['12']);
    await page.click('[data-cr-team]');
    await page.waitForFunction(()=>trace.requests||trace.moves.length||document.querySelector('.pm-chip')?.innerText,null,{timeout:5000});
    if(mode==='released')await page.waitForFunction(()=>mock.eventTeams.candy[3]==12,null,{timeout:6500});
    await page.waitForTimeout(800);
    const state=await page.evaluate(()=>({...trace,saved:mock.eventTeams.candy.map(Number),raid:mock.eventTeams['zone:71501']}));
    console.log(mode,state);
    assert.deepEqual(errors,[]);assert.equal(state.battle,0);
    assert.deepEqual(state.raid,[12]);
    assert.deepEqual(state.saved,mode==='released'?wanted:before);
    assert.deepEqual(state.moves,mode==='released'?[12]:[]);
  },{prepare407});
}
(async()=>{for(const mode of ['held','old','unsigned','released'])await scenario(mode)})().catch(e=>{console.error(e);process.exitCode=1});
