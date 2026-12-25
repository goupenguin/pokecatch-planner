'use strict';
const assert=require('node:assert/strict');
const setup=require('./heat515.ui.cjs');
const play=require(process.env.PCP_PLAYWRIGHT||'playwright');

async function verifyEngine(engine){
  const browser=await play[engine].launch();
  try{
    await setup(browser,390,async page=>{
      const res=await page.evaluate(async()=>{
        const sleep=ms=>new Promise(r=>setTimeout(r,ms));
        // 1. Verify zero html:has(...) or #screen-team:not(:has(...)) in planner styles
        const plannerHas=[];
        for(const st of document.querySelectorAll('style')){
          const txt=st.textContent||'';
          if(txt.includes('html:has(#screen-pension')||txt.includes('#screen-team:not(:has(')){
            plannerHas.push(txt.slice(0,80));
          }
        }
        // 2. Verify #screen-team has data-pcp-has-eta and [data-local2113] is visible,
        //    and 4 wallet-only saves do 0 extra PCC.scoreIndex calls
        await sleep(300);
        const teamEl=document.getElementById('screen-team');
        const hasEtaAttr=teamEl?.hasAttribute('data-pcp-has-eta');
        let scoreCalls=0;
        const origScore=window.PCC?.scoreIndex;
        if(origScore){
          window.PCC.scoreIndex=(...a)=>{
            const fn=origScore(...a);
            return (...b)=>{scoreCalls++;return fn(...b)};
          };
        }
        const E=real440.Game;
        for(let i=0;i<4;i++){
          E.S.money+=10;E.S.stats.battles=(E.S.stats.battles||0)+1;E.save();
          await sleep(120);
        }

        // 3. Verify pension #pcp-pichu hides minbar via data-pichu540 and restores on exit
        const minbar=document.querySelector('[data-pcp="minbar"]');
        document.querySelectorAll('.screen.active').forEach(x=>x.classList.remove('active'));
        const pen=document.getElementById('screen-pension');
        pen.classList.add('active');
        let pichu=document.getElementById('pcp-pichu');
        let injectedPichu=false;
        if(!pichu){
          pichu=document.createElement('div');
          pichu.id='pcp-pichu';
          pen.appendChild(pichu);
          injectedPichu=true;
        }
        await sleep(80);
        const pichuAttrOn=minbar?.hasAttribute('data-pichu540');
        const pichuHidden=minbar?getComputedStyle(minbar).display==='none':false;
        if(injectedPichu)pichu.remove();
        pen.classList.remove('active');
        teamEl.classList.add('active');
        await sleep(80);
        const pichuAttrOff=!minbar?.hasAttribute('data-pichu540');

        // 4. Verify casino decorative canvases hidden in lite mode & scoped :has(> .mk-spot)
        visit515('casino');
        document.querySelector('[data-cs-tab=slots]')?.click();
        await sleep(250);
        const liteOn=document.documentElement.hasAttribute('data-pcp-lite');
        const fxEl=document.querySelector('canvas.cs-fx');
        const raysEl=document.querySelector('canvas.cs-rays');
        const fxHidden=fxEl?getComputedStyle(fxEl).display==='none':false;
        const raysHidden=raysEl?getComputedStyle(raysEl).display==='none':false;
        let scopedRules=0;
        for(const sheet of document.styleSheets){
          try{
            const walk=list=>{
              for(const r of list||[]){
                if(r.selectorText&&(/#app\[data-pcp-adv557\]|body\[data-pcp-bs557|\.cs-scene\[data-pcp-mk557\]|#raid-root > \.rh-pn ~ :not\(\.rh-pn\)/.test(r.selectorText)))scopedRules++;
                if(r.cssRules)walk(r.cssRules);
              }
            };
            walk(sheet.cssRules);
          }catch(_){}
        }
        return {plannerHas,hasEtaAttr,scoreCalls,pichuAttrOn,pichuHidden,pichuAttrOff,liteOn,fxHidden,raysHidden,scopedRules};
      });
      assert.deepEqual(res.plannerHas,[],'no html:has(#screen-pension) or #screen-team:not(:has)');
      assert.equal(res.hasEtaAttr,true,'#screen-team sets data-pcp-has-eta');
      assert.equal(res.scoreCalls,0,'wallet-only saves trigger 0 new scoreIndex factories');
      assert.equal(res.pichuAttrOn,true,'data-pichu540 set when #pcp-pichu active');
      assert.equal(res.pichuHidden,true,'minbar hidden when #pcp-pichu active');
      assert.equal(res.pichuAttrOff,true,'data-pichu540 cleared on leaving pension');
      assert.equal(res.liteOn,true,'lite mode active on mobile viewport');
      assert.equal(res.fxHidden,true,'decorative cs-fx canvas hidden in lite mode');
      assert.equal(res.raysHidden,true,'decorative cs-rays canvas hidden in lite mode');
      assert.ok(res.scopedRules>=7,'all ancestor :has() rules scoped in lite mode, got '+res.scopedRules);
      console.log('PASS perf557-ui '+engine+' scoped :has('+res.scopedRules+'), pichu540, team-eta & decorative canvas lite');
    });
  }finally{
    await browser.close();
  }
}

(async()=>{
  const targets=process.argv[2]?[process.argv[2]]:['chromium','firefox'];
  for(const eng of targets)await verifyEngine(eng);
})().catch(e=>{console.error(e);process.exitCode=1});
