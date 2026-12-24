'use strict';
// Offline page407 fixture. One substitution makes duplicate gestures observable.
const assert = require('node:assert/strict');
const run = require('./page407.cjs');
const before = [13,9,11,14,7,8], wanted = [13,9,11,12,7,8];
const resume = '[data-pcp-resume="factory"]';
async function scenario(mode) {
  await run(async (page, errors) => {
    await page.evaluate(async ({mode,before,wanted}) => {
      window.target = 'candy';
      window.trace = {opens:[],moves:[],battle:0,confirmedEarly:false};
      mock.eventTeams.candy = before.slice();
      store161();
      const snap = PCP.slim(mock);
      window.publish = async () => {
        const res = {kind:'candy',type:'rock',team:wanted,avg:50,eventSignature:PCP.eventSignature(snap,'candy')};
        await browser.storage.local.set({pcpEvtPlan:{
          'last|candy|rock':{key:'late456'},late456:{at:Date.now(),res}
        }});
      };
      await browser.storage.local.set({pcpSnap:snap});
      if(mode!=='redraw') await publish();
      browser.runtime.sendMessage = async m => m.pcp==='evtPlan' && m.kind==='candy' && setup407.pcpEvtPlan ?
        {ok:1,res:setup407.pcpEvtPlan.late456.res} : {};
      document.body.insertAdjacentHTML('afterbegin','<section class="screen active" id="screen-raid"><div id="candy-root"><div class="cr"><div class="cr-hero"><span class="type" data-type="rock"></span></div><button data-cr-team>换队</button><button data-cr-go>出发</button></div></div></section>');
      const template = picker.innerHTML;
      window.populate = () => {
        picker.innerHTML = template;
        picker.querySelector('#evt-pick-head').innerHTML = '<h2>糖果工厂</h2><i class="type" data-type="rock"></i>';
        picker.querySelector('.evt-pick').insertAdjacentHTML('beforeend','<div id="evt-foot"><button id="evt-go">战斗</button></div>');
        picker.querySelector('#evt-team').innerHTML = before.map(u=>'<div class="slot filled" data-uid="'+u+'">'+u+'</div>').join('');
        picker.querySelectorAll('.pc-cell').forEach(cell=>{if(before.includes(+cell.dataset.uid))cell.remove()});
      };
      document.querySelector('[data-cr-team]').onclick = e => {
        trace.opens.push(e.isTrusted);
        picker.innerHTML = '<div class="evt-pick"></div>';
        picker.className = 'evt-pick-back open';
        if(mode==='redraw') populate();
      };
      document.addEventListener('click',e=>{
        if(e.target.closest('#evt-go,[data-cr-go],[data-cr-start],[data-cr-run]')) trace.battle++;
      },true);
      document.addEventListener('pointerdown',e=>{
        const source = e.target.closest('.pc-cell,.slot');
        if(source) trace.moves.push(+source.dataset.uid);
      },true);
      // Hold back the native persistence step while page407 updates its visible slots.
      const save = window.store161;
      window.releaseSave = () => { window.store161 = save; save() };
      if(mode==='shell') {
        window.store161 = () => {};
        new MutationObserver(()=>{
          if(window.store161!==save && document.querySelector('.pm-chip')?.innerText.includes('已核对出战队伍'))
            trace.confirmedEarly = true;
        }).observe(document.body,{subtree:true,childList:true,characterData:true});
      }
    },{mode,before,wanted});
    const inspect = () => page.evaluate(()=>({...trace,
      hud:document.querySelector('.pm-chip')?.innerText,
      slots:[...picker.querySelectorAll('#evt-team .slot')].map(s=>+s.dataset.uid),
      saved:JSON.parse(localStorage.getItem('gachamon-save-v1')).eventTeams
    }));
    try {
      await page.click('[data-cr-team]');
      await page.waitForTimeout(450);
      assert.deepEqual((await inspect()).moves,[]);
      if(mode==='redraw') {
        await page.evaluate(async ()=>{
          const host = document.querySelector('#candy-root');
          host.replaceWith(host.cloneNode(true));
          await publish();
        });
      } else if(mode==='replace') {
        // A new dialog must not inherit the old shell's click authority.
        await page.evaluate(()=>{
          const old = picker;
          window.picker = old.cloneNode(false);
          old.replaceWith(picker);
          populate();
        });
        await page.waitForSelector(resume,{timeout:4000});
        await page.locator(resume).evaluate(b=>b.click());
        await page.waitForTimeout(400);
        assert.deepEqual((await inspect()).moves,[]);
        await page.click(resume,{timeout:3000});
      } else {
        await page.evaluate(()=>populate());
        await page.waitForFunction(()=>mock.eventTeams.candy[3]===12,null,{timeout:4500});
        await page.waitForTimeout(850);
        assert.deepEqual((await inspect()).saved.candy,before);
        await page.evaluate(()=>releaseSave());
      }
      await page.waitForFunction(()=>document.querySelector('.pm-chip')?.innerText.includes('已核对出战队伍'),null,{timeout:5500});
      await page.waitForTimeout(350);
      const state = await inspect();
      assert.deepEqual(errors,[]);
      assert.deepEqual(state.opens,[true]);
      assert.deepEqual(state.moves,[12]);
      assert.equal(state.battle,0);
      assert.equal(state.confirmedEarly,false);
      assert.deepEqual(state.slots,wanted);
      assert.deepEqual(state.saved,{'under:0':[1,2,3],candy:wanted});
      assert.equal(await page.locator(resume).count(),0);
      console.log(process.env.ENGINE407||'chromium',mode,'PASS');
    } catch(e) {
      console.error(process.env.ENGINE407||'chromium',mode,await inspect(),errors);
      throw e;
    }
  // Set PCP_REPLACE_ECONOMY=1 to probe resume visibility after losing the original picker in AFK mode.
  },{economy:mode!=='replace'||process.env.PCP_REPLACE_ECONOMY==='1'});
}
Promise.all(['shell','replace','redraw'].map(mode=>scenario(mode).catch(e=>{console.error(e);process.exitCode=1})));
