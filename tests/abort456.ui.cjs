'use strict';
// Offline only. A changed heading simulates DOM reuse, not a claim about live game behavior.
const assert = require('node:assert/strict');
const run = require('./page407.cjs');
const engine = process.env.ENGINE407 || 'chromium';
const before = [13,9,11,14,7,8];
async function scenario(economy, phase, reason) {
  const label = [engine,economy?'eco':'normal',phase,reason].join('/');
  const between = phase==='between';
  const wanted = between ? [13,9,11,12,6,8] : [13,9,11,12,7,8];
  await run(async (page, errors) => {
    await page.evaluate(async ({before,wanted,phase,reason}) => {
      window.target = 'candy';
      window.trace = {opens:[],downs:[],drops:[],cancel:[],battle:0,interrupt:0,requests:0};
      mock.eventTeams.candy = before.slice();
      store161();
      const snap = PCP.slim(mock);
      const res = {kind:'candy',type:'rock',team:wanted,avg:50,eventSignature:PCP.eventSignature(snap,'candy')};
      window.publish = () => browser.storage.local.set({pcpEvtPlan:{
        'last|candy|rock':{key:'abort456'},abort456:{at:Date.now(),res}
      }});
      await browser.storage.local.set({pcpSnap:snap});
      if(phase!=='wait') await publish();
      browser.runtime.sendMessage = async m => {
        if(m.pcp!=='evtPlan'||m.kind!=='candy')return {};
        trace.requests++;
        return setup407.pcpEvtPlan ? {ok:1,res} : {};
      };
      document.body.insertAdjacentHTML('afterbegin','<section class="screen active" id="screen-raid"><div id="candy-root"><div class="cr"><div class="cr-hero"><span class="type" data-type="rock"></span></div><button data-cr-team>换队</button><button data-cr-go>出发</button></div></div></section>');
      picker.querySelector('#evt-pick-head').innerHTML='<h2>糖果工厂</h2><i class="type" data-type="rock"></i>';
      picker.querySelector('.evt-pick').insertAdjacentHTML('beforeend','<div id="evt-foot"><button id="evt-go">战斗</button></div>');
      picker.querySelector('#evt-team').innerHTML=before.map(u=>'<div class="slot filled" data-uid="'+u+'">'+u+'</div>').join('');
      picker.querySelectorAll('.pc-cell').forEach(c=>{if(before.includes(+c.dataset.uid))c.remove()});
      document.querySelector('[data-cr-team]').onclick=e=>{
        trace.opens.push(e.isTrusted);
        picker.className='evt-pick-back open';
      };
      window.interrupt = () => {
        trace.interrupt++;
        if(reason==='owner'){mock.trainer.id++;store161()}
        if(reason==='day'){
          const now=Date.now,day=PCP.ugDate();
          Date.now=()=>now()+86400000;
          if(PCP.ugDate()===day)throw Error('day unchanged');
        }
        if(reason==='wild'){
          mock.adv.battle={kind:'wild',enemies:[{id:25,shiny:true}]};
          if(!PCP.wildShinyEnemy(mock.adv))throw Error('not wild');
          store161();
        }
        if(reason==='title')picker.querySelector('#evt-pick-head h2').textContent='限时挑战';
      };
      document.addEventListener('click',e=>{
        if(e.target.closest('#evt-go,[data-cr-go],[data-cr-start],[data-cr-run]'))trace.battle++;
      },true);
      document.addEventListener('keydown',e=>{
        if(e.isTrusted&&e.key==='Shift'&&reason==='manual')interrupt();
      },true);
      let active;
      document.addEventListener('pointerdown',e=>{
        const source=e.target.closest('.pc-cell,.slot');
        if(e.isTrusted||!source)return;
        active=e.pointerId;
        trace.downs.push(+source.dataset.uid);
        if(phase==='drag'&&!trace.interrupt)interrupt();
      },true);
      for(const type of ['pointerup','pointercancel'])document.addEventListener(type,e=>{
        if(e.pointerId!==active)return;
        active=null;
        const slot=document.elementFromPoint(e.clientX,e.clientY)?.closest('.slot');
        (type==='pointerup'?trace.drops:trace.cancel).push(slot?.dataset.uid||null);
        // Keep the second source unavailable until a trusted key reaches the picker.
        if(phase==='between'&&trace.drops.length===1){
          window.second=picker.querySelector('.pc-cell[data-uid="'+(trace.downs[0]===12?6:12)+'"]');
          second.remove();
        }
      },true);
    },{before,wanted,phase,reason});
    const inspect=()=>page.evaluate(()=>({...trace,
      slots:[...picker.querySelectorAll('#evt-team .slot')].map(s=>+s.dataset.uid),
      saved:JSON.parse(localStorage.getItem('gachamon-save-v1')).eventTeams,
      hud:document.querySelector('.pm-chip')?.innerText
    }));
    try {
      await page.click('[data-cr-team]');
      if(phase==='wait'){
        await page.waitForFunction(()=>trace.requests||document.querySelector('.pm-chip')?.innerText,null,{timeout:3500});
        await page.waitForTimeout(350);
        assert.deepEqual((await inspect()).downs,[]);
        if(reason==='manual')await page.keyboard.press('Shift');
        else if(reason!=='control')await page.evaluate(()=>interrupt());
        await page.evaluate(()=>publish());
      }else if(phase==='between'){
        await page.waitForFunction(()=>window.second,null,{timeout:4500});
        if(reason==='manual')await page.keyboard.press('Shift');
        await page.evaluate(()=>picker.querySelector('#evt-pc').append(second));
      }else await page.waitForFunction(()=>trace.interrupt,null,{timeout:4500});
      if(reason==='control')await page.waitForFunction(w=>w.every((u,i)=>mock.eventTeams.candy[i]===u),wanted,{timeout:4500});
      await page.waitForTimeout(1600);
      const t=await inspect();
      assert.deepEqual(errors,[]);
      assert.deepEqual(t.opens,[true]);
      assert.equal(t.battle,0);
      assert.equal(t.interrupt,reason==='control'?0:1);
      const expected=before.slice();
      if(reason==='control')expected.splice(0,6,...wanted);
      else if(between){
        assert.ok([12,6].includes(t.downs[0]));
        expected[wanted.indexOf(t.downs[0])]=t.downs[0];
      }
      assert.deepEqual(t.slots,expected);
      assert.deepEqual(t.saved,{'under:0':[1,2,3],candy:expected});
      assert.equal(t.downs.length,reason==='control'?(between?2:1):phase==='wait'?0:1);
      assert.equal(t.drops.length,phase==='drag'?0:t.downs.length);
      assert.deepEqual(t.cancel,phase==='drag'?[null]:[]);
      console.log(label,'PASS');
    } catch(e) {
      console.error(label,'FAIL',JSON.stringify(await inspect()),errors,e.message);
      throw e;
    }
  },{economy});
}
const jobs=[];
for(const eco of [false,true]){
  for(const reason of ['control','manual','owner','day','wild','title']){
    jobs.push([eco,'wait',reason]);
    jobs.push([eco,...(['control','manual'].includes(reason)?['between',reason]:['drag',reason])]);
  }
}
async function worker(){
  while(jobs.length){
    const job=jobs.shift();
    try{await scenario(...job)}catch(e){process.exitCode=1;console.error(job,e.stack.split('\n').slice(0,2).join(' '))}
  }
}
Promise.all(Array.from({length:3},worker));
