'use strict';
const assert=require('node:assert/strict');
const setup=require('./heat515.ui.cjs');
const play=require(process.env.PCP_PLAYWRIGHT||'playwright');

async function verifyEngine(engine){
  const browser=await play[engine].launch();
  try{
    await setup(browser,390,async page=>{
      // On a tall team page the first box row can start below the viewport.
      // Scores are deliberately lazy. Give the browser a visible native cell.
      await page.locator('[data-qtab679=train]').waitFor();
      await page.locator('#pc-grid .pc-cell[data-uid]').first().evaluate(el=>el.scrollIntoView({block:'center'}));
      // Initial intersection callbacks can arrive in multiple batches. The
      // first scored row does not mean the post-scroll viewport is ready.
      await page.waitForFunction(()=>{
        const cells=[...document.querySelectorAll('#pc-grid .pc-cell[data-uid]')].filter(el=>{
          const r=el.getBoundingClientRect();
          return r.width>0&&r.bottom>0&&r.top<innerHeight;
        });
        return window.score557>0&&cells.length>0&&cells.every(el=>el.dataset.pcpNativeScore);
      });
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
        const teamEl=document.getElementById('screen-team');
        const hasEtaAttr=teamEl?.hasAttribute('data-pcp-has-eta');
        const firstScore=window.score557;
        const E=real440.Game;
        for(let i=0;i<4;i++){
          E.S.money+=10;E.S.stats.battles=(E.S.stats.battles||0)+1;E.save();
          await sleep(120);
        }
        // The worker exposes the battle counter in its small acknowledgement.
        // Money is available on the snapshot but not in __pcpFastSave.
        const applied=()=>window.__pcpFastSave?.(['stats'])?.stats?.battles===E.S.stats.battles;
        for(let i=0;i<60&&!applied();i++)await sleep(100);
        if(!applied())throw Error('last wallet save was not applied');
        await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
        const scoreCalls=window.score557-firstScore;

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
        const scopedRules={badge:0,adventure:0,casino:0,raid:0,emptySide:0};
        for(const sheet of document.styleSheets){
          try{
            const walk=list=>{
              for(const r of list||[]){
                const sel=r.selectorText||'';
                if(sel.startsWith('body[data-pcp-bs557'))scopedRules.badge++;
                if(sel.startsWith('#app[data-pcp-adv557]'))scopedRules.adventure++;
                if(sel.startsWith('.cs-scene[data-pcp-mk557]'))scopedRules.casino++;
                if(sel.startsWith('#raid-root > .rh-pn ~ :not(.rh-pn)'))scopedRules.raid++;
                if(sel.includes('.adv-side[data-pcp-advside-empty579]'))scopedRules.emptySide++;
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
      assert.equal(res.scoreCalls,0,'wallet-only saves trigger 0 repeated visible scores');
      assert.equal(res.pichuAttrOn,true,'data-pichu540 set when #pcp-pichu active');
      assert.equal(res.pichuHidden,true,'minbar hidden when #pcp-pichu active');
      assert.equal(res.pichuAttrOff,true,'data-pichu540 cleared on leaving pension');
      assert.equal(res.liteOn,true,'lite mode active on mobile viewport');
      assert.equal(res.fxHidden,true,'decorative cs-fx canvas hidden in lite mode');
      assert.equal(res.raysHidden,true,'decorative cs-rays canvas hidden in lite mode');
      const rules=res.scopedRules;
      if(require('./client673.cjs').selected){
        // 0.6.351 removed three #app layout rules and the old raid panel
        // selector. Check the actual selectors, including both adventure sides.
        assert.deepEqual(rules,{badge:3,adventure:1,casino:1,raid:0,emptySide:2});
      }else{
        assert.ok(rules.badge+rules.adventure+rules.casino+rules.raid>=7,JSON.stringify(rules));
      }
      console.log('PASS perf557-ui '+engine+' scoped :has('+JSON.stringify(rules)+'), pichu540, team-eta & decorative canvas lite');
    },page=>page.evaluate(()=>{
      // Install before game.js creates the cached index. A late wrapper can
      // miss every later score computation, or count first paint as a save.
      window.score557=0;
      const create=window.PCC.scoreIndex;
      window.PCC.scoreIndex=(...a)=>{
        const score=create(...a);
        return (...b)=>{window.score557++;return score(...b)};
      };
    }));
  }finally{
    await browser.close();
  }
}

(async()=>{
  const targets=process.argv[2]?[process.argv[2]]:['chromium','firefox'];
  for(const eng of targets)await verifyEngine(eng);
})().catch(e=>{console.error(e);process.exitCode=1});
