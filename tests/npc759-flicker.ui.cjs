'use strict';
// Offline official 0.6.401 trade flicker reproduction & before/after benchmark.
// Synthetic profile only; zero real saves, zero online requests, zero auto-trades.
const assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs');
const play=require(process.env.PCP_PLAYWRIGHT||'playwright');
const setup=require('./heat515.ui.cjs');
const engine=process.env.ENGINE407||'chromium';
const measureOnly=process.env.MEASURE759==='1';
const widths=(process.env.WIDTH759||'390,820,1280').split(',').map(Number).filter(Boolean);
assert.ok(['06354','0640'].includes(require('./client673.cjs').selected?.id),'requires pinned offline client');
process.env.REF515='working';

async function seed(page){
  await page.evaluate(()=>{
    const realNow=Date.now.bind(Date);
    // Anchor at +2m inside a safe hour window so tests never flake near :59.
    const t0=realNow(),anchor=(t0%3600000>2100000?Math.ceil(t0/3600000):Math.floor(t0/3600000))*3600000+120000;
    window.__offset759=anchor-t0;
    Date.now=()=>realNow()+window.__offset759;
    window.advance759=ms=>{window.__offset759+=ms};

    localStorage.setItem('pcpHudMini','1');
    document.querySelectorAll('.title-fx,#title-screen').forEach(n=>n.remove());
    document.body.classList.remove('titled');

    const {Game:g,Mega}=real440,s=g.S;
    s.seen={};s.dex={};s.seenShiny={};
    for(let id=1;id<=721;id++){s.dex[id]={caught:1,n:1};s.seen[id]=true}
    for(const m of s.mons){
      const d=s.dex[m.id]??={caught:0,n:0};
      d.caught++;s.seen[m.id]=true;
      if(m.shiny)d.shiny=s.seenShiny[m.id]=true;else d.n=1;
    }
    // Separate normal vs shiny & distinct alternate form wishes.
    s.tradeWish=[{id:25,shiny:true},{id:47901,shiny:true},{id:7,shiny:false}];
    // Active shiny world offer so both [data-pcp="npc409"] and tradeNotes221 countdown are live.
    const at=Date.now(),baseT=Math.max(at,realNow()),expires=baseT+180*60000;
    s.worldOuts=[{world:true,mon:{id:1,shiny:true,level:50},id:'npc759-order1',want:4,at,ready:baseT+90*60000,expires}];
    Mega.rankBack();
    g.save();

    window.__holdSave759=false;
    window.__releaseSave759=null;
    window.__saveInFlight759=false;
    const origPost=Worker.prototype.postMessage;
    window.__jobs759={market72:0,preview:0,save:0};
    Worker.prototype.postMessage=function(data,...args){
      if(data?.t==='market72')window.__jobs759.market72++;
      else if(data?.raw&&Number.isFinite(data.minutes))window.__jobs759.preview++;
      else if(data?.type==='save'){
        window.__jobs759.save++;
        if(window.__holdSave759){
          window.__holdSave759=false;
          window.__saveInFlight759=true;
          const prevOn=this.onmessage;
          this.onmessage=ev=>{
            this.onmessage=prevOn;
            window.__releaseSave759=()=>{const fn=prevOn;window.__releaseSave759=null;window.__saveInFlight759=false;fn?.call(this,ev)};
          };
        }
      }
      return origPost.call(this,data,...args);
    };
    window.__actions759=0;
    document.addEventListener('click',e=>{
      if(e.target.closest('.ot-tile,[data-oid],.ot-box.add,.ot-wish-t,.ot-sp')&&!e.isTrusted)window.__actions759++;
    },true);
  });
}

async function runWidth(browser,width){
  let summary=null;
  await setup(browser,width,async page=>{
    page.setDefaultTimeout(14000);
    const shot=async label=>{
      if(!process.env.PCP_SHOTS)return;
      fs.mkdirSync(process.env.PCP_SHOTS,{recursive:true});
      await page.screenshot({path:path.join(process.env.PCP_SHOTS,`npc759-${engine}-${width}-${label}.png`),animations:'disabled'});
    };
    await page.evaluate(()=>{
      visit515('trade');
      // Add deterministic wished + non-wished shiny offers via native board + active link box.
      const g=real440.Game;
      const origRender=real440.Screens.trade.render;
      window.__renderNative759=()=>{
        origRender();
        const root=document.getElementById('trade-root');
        if(!root)return;
        const tabShiny=root.querySelector('.ot-tabs [data-ot-tab="1"]')?.classList.contains('on');
        // Ensure active order box with [data-wd] is visible for npc409 countdown testing.
        if(!root.querySelector('[data-wd="npc759-order1"]')){
          const anchor=root.querySelector('.ot-linkbox')||root.querySelector('.ot-tabs');
          if(anchor){
            const wrap=document.createElement('div');
            wrap.className='ot-link on mini';
            wrap.innerHTML='<div class="ot-link-row"><div class="ot-end">妙蛙种子 ✨</div><div class="ot-cable"><i></i><span class="ot-pill">等人接单</span></div><div class="ot-end">小火龙 ✨</div></div><div class="ot-link-act"><span class="ot-exp">3 小时后到期</span><button type="button" class="btn outline" data-wd="npc759-order1">撤回</button></div>';
            if(anchor.classList.contains('ot-linkbox'))anchor.append(wrap);
            else anchor.after(wrap);
          }
        }
        const offers=root.querySelector('#ot-offers');
        if(offers&&tabShiny){
          offers.classList.add('ot-spgrid');
          const mk=(id,shiny,n)=>{
            const b=document.createElement('button');
            b.type='button';b.className='ot-sp ot-cell';
            b.dataset.k=id+':'+(shiny?1:0);b.dataset.n=String(n);
            b.innerHTML=real440.Screens.trade.monBox(id,shiny,'get',72);
            return b;
          };
          offers.replaceChildren(
            mk(25,true,window.__quoteN759||1),
            mk(47901,true,1),
            mk(479,true,1),
            mk(47902,true,1),
            mk(7,true,1),
            mk(1,true,2)
          );
        }
      };
      window.__quoteN759=1;
    });

    const shinyTab=page.locator('#trade-root [data-ot-tab="1"]').first();
    await shinyTab.waitFor();
    await shinyTab.click();
    await page.evaluate(()=>window.__renderNative759());

    const host=page.locator('[data-pcp="market72"]');
    const section=host.locator('[data-market-preview]');
    const openBtn=section.locator(':scope > button');
    const panel=section.locator(':scope > div');
    await openBtn.waitFor();
    await page.waitForFunction(()=>document.querySelectorAll('#ot-offers [data-pcp-hard]').length===2);
    await page.waitForFunction(()=>document.querySelectorAll('[data-pcp="npc409"]').length===1);

    // Check strict wish-only highlighting (form + colour separated).
    const initialHard=await page.locator('#ot-offers [data-pcp-hard]').evaluateAll(ns=>ns.map(n=>n.dataset.k).sort());
    assert.deepEqual(initialHard,['25:1','47901:1'],'only shiny wished forms should be highlighted');

    await shot('collapsed');

    // Install instrumentation for flicker/redraw counting.
    await page.evaluate(()=>{
      window.__m759={
        hostChildMutations:0,
        detailsReplaced:0,
        summaryReplaced:0,
        sectionDetached:0,
        panelChildMutations:0,
        panelWipedToText:0,
        controlReplaced:0,
        listChildMutations:0,
        imgRecreated:0,
        hardAttrRemovals:0,
        hardDropsOnFrame:0,
        npc409DropsOnFrame:0,
        scrollDrops:0
      };
      const hostEl=document.querySelector('[data-pcp="market72"]');
      window.__refs759={
        host:hostEl,
        details:hostEl.querySelector('details'),
        summary:hostEl.querySelector('summary'),
        section:hostEl.querySelector('[data-market-preview]')
      };
      new MutationObserver(recs=>{
        for(const r of recs){
          if(r.target===hostEl&&r.type==='childList'){
            window.__m759.hostChildMutations++;
            for(const n of r.removedNodes){
              if(n===window.__refs759.details)window.__m759.detailsReplaced++;
              if(n===window.__refs759.section)window.__m759.sectionDetached++;
            }
          }
          if(r.target===window.__refs759.details&&r.type==='childList'){
            for(const n of r.removedNodes)if(n===window.__refs759.summary)window.__m759.summaryReplaced++;
          }
        }
      }).observe(hostEl,{childList:true,subtree:true});
    });

    // === SCENARIO 1: Collapsed preview + background catch + quote updates + native redraw ===
    await page.evaluate(()=>{
      const g=real440.Game,s=g.S;
      window.__saveBefore759=localStorage.getItem(real440.CONFIG.SAVE_KEY);
      // Background catch changes mons.length -> marketStamp578 changes!
      s.mons.push({...s.mons[1],uid:s.mons.length+100,id:19});
      g.save();window.__pcpFastSave(['stats']);
    });
    await page.waitForTimeout(4800);
    await host.locator('details summary').waitFor();
    await page.evaluate(()=>{
      window.__quoteN759=2;
      window.__renderNative759();
    });
    await page.waitForTimeout(300);

    const s1=await page.evaluate(()=>{
      const hostEl=document.querySelector('[data-pcp="market72"]');
      const sameDetails=hostEl.querySelector('details')===window.__refs759.details;
      const sameSummary=hostEl.querySelector('summary')===window.__refs759.summary;
      const sameSection=hostEl.querySelector('[data-market-preview]')===window.__refs759.section;
      // Reset details/section refs in case baseline destroyed them so later scenarios can still measure.
      window.__refs759.details=hostEl.querySelector('details');
      window.__refs759.summary=hostEl.querySelector('summary');
      window.__refs759.section=hostEl.querySelector('[data-market-preview]');
      return {sameDetails,sameSummary,sameSection,hostChildMutations:window.__m759.hostChildMutations,detailsReplaced:window.__m759.detailsReplaced,sectionDetached:window.__m759.sectionDetached};
    });

    // === SCENARIO 2: Open preview -> track panel, controls, list rows, imgs ===
    await openBtn.click();
    await panel.locator('[data-preview-seg="next"]').waitFor();
    await shot('open-wishes');

    // Verify wish-only scope & form/colour accuracy
    assert.equal(await panel.locator('[data-wish-scope]').getAttribute('data-wish-scope'),'wishes');
    const badImgs=await panel.locator('.pcp-npc-list img').evaluateAll(imgs=>imgs.filter(img=>{
      const shiny=img.src.includes('/shiny/');
      return !((shiny&&(img.dataset.id==='25'||img.dataset.id==='47901'))||(!shiny&&img.dataset.id==='7'));
    }).map(img=>img.src));
    assert.deepEqual(badImgs,[],'preview must only show wished form+colour offers');

    // Attach observers on panel & list & native hard marks, and save control refs.
    await page.evaluate(()=>{
      const panelEl=document.querySelector('[data-market-preview] > div');
      const listEl=panelEl.querySelector('.pcp-npc-list');
      window.__ctrl759={
        toggle:panelEl.querySelector('[data-wish-scope]'),
        search:panelEl.querySelector('input[type="search"]'),
        nextSeg:panelEl.querySelector('[data-preview-seg="next"]'),
        list:listEl,
        imgs:[...listEl.querySelectorAll('img')]
      };
      new MutationObserver(recs=>{
        for(const r of recs){
          if(r.target===panelEl&&r.type==='childList'){
            window.__m759.panelChildMutations++;
            if(!panelEl.querySelector('[data-wish-scope]'))window.__m759.panelWipedToText++;
          }
          if(r.target===window.__ctrl759.list&&r.type==='childList'){
            window.__m759.listChildMutations++;
            for(const n of r.addedNodes){
              if(n.nodeType===1&&(n.tagName==='IMG'||n.querySelector?.('img')))window.__m759.imgRecreated++;
            }
          }
        }
      }).observe(panelEl,{childList:true,subtree:true});

      new MutationObserver(recs=>{
        for(const r of recs){
          if(r.type==='attributes'&&r.attributeName==='data-pcp-hard'&&!r.target.hasAttribute('data-pcp-hard')){
            if((r.target.dataset?.k==='25:1'||r.target.dataset?.k==='47901:1')&&r.target.isConnected&&r.target.getClientRects().length){
              window.__m759.hardAttrRemovals++;
            }
          }
        }
      }).observe(document.getElementById('trade-root'),{attributes:true,attributeFilter:['data-pcp-hard'],subtree:true});
    });

    // === SCENARIO 3: Clock advance crossing live/delisting boundary + active order 1s ticks ===
    const rowTimes=await page.evaluate(()=>{
      const rows=[...document.querySelectorAll('.pcp-npc-list [data-npc-state]')];
      return rows.map(r=>({state:r.dataset.npcState,txt:r.innerText.replace(/\s+/g,' ')}));
    });
    const beforeTotals=await panel.locator('[data-wish-totals]').innerText();
    const beforeNext=await panel.locator('[data-wish-next]').innerText();

    // Advance clock in 2s steps (active order countdown changes every second) + jump +25 min to cross listing/delisting transitions.
    for(let i=0;i<3;i++){
      await page.evaluate(i=>{
        advance759(2000);
        // Simulate periodic native quote n update on wished card + clock tick.
        const card=document.querySelector('#ot-offers .ot-sp[data-k="25:1"]');
        if(card)card.dataset.n=String(3+i);
        dispatchEvent(new Event('pcp-save-ready'));
      },i);
      await page.waitForTimeout(240);
    }
    // Jump clock +10m then +10m inside this hour (keeping activity fresh so 30m AFK sleep doesn't fire)
    // to cross actual listing (upcoming->live) and delisting (live->expired) boundaries.
    for(const step of [10*60000,10*60000]){
      await page.evaluate(ms=>{
        advance759(ms);
        document.body.dispatchEvent(new Event('pointerdown',{bubbles:true}));
        dispatchEvent(new Event('pcp-save-ready'));
      },step);
      await page.waitForTimeout(550);
    }
    const afterTotals=await panel.locator('[data-wish-totals]').innerText();
    const afterNext=await panel.locator('[data-wish-next]').innerText();
    // Record clock-tick / quote-update list mutations (MUST be 0: in-place status update only!).
    const clockTickList=await page.evaluate(()=>({
      listChildMutations:window.__m759.listChildMutations,
      imgRecreated:window.__m759.imgRecreated
    }));

    // === SCENARIO 4: Native #trade-root redraw WHILE save-worker is in-flight + focus & scroll ===
    await page.evaluate(()=>{
      const hostEl=document.querySelector('[data-pcp="market72"]');
      hostEl.scrollTop=60;
      window.__scrollTarget759=hostEl.scrollTop;
      const inp=document.querySelector('[data-market-preview] input[type="search"]');
      inp?.focus();
    });
    await page.evaluate(()=>{
      window.__holdSave759=true;
      const g=real440.Game;
      g.S.stats.battles=(g.S.stats.battles||0)+1;
      g.S.money=(g.S.money||0)+50;
      g.save();window.__pcpFastSave(['stats']);
    });
    await page.waitForFunction(()=>!!window.__releaseSave759);
    const frameCheck=await page.evaluate(()=>new Promise(resolve=>{
      // Save worker is genuinely in flight right now; trigger native redraw + 2s clock tick!
      advance759(2000);
      window.__renderNative759();
      requestAnimationFrame(()=>{
        const hardCount=document.querySelectorAll('#ot-offers [data-pcp-hard]').length;
        const npcCount=document.querySelectorAll('[data-pcp="npc409"]').length;
        const hostEl=document.querySelector('[data-pcp="market72"]');
        const scrollTop=hostEl?hostEl.scrollTop:-1;
        const focusKept=document.activeElement===document.querySelector('[data-market-preview] input[type="search"]');
        if(hardCount<2)window.__m759.hardDropsOnFrame++;
        if(npcCount<1)window.__m759.npc409DropsOnFrame++;
        if(window.__scrollTarget759>0&&scrollTop===0)window.__m759.scrollDrops++;
        window.__releaseSave759?.();
        resolve({hardCount,npcCount,scrollTop,targetScroll:window.__scrollTarget759,focusKept});
      });
    }));
    await page.waitForTimeout(550);

    // === SCENARIO 5: Background catch while preview is open ===
    await page.evaluate(()=>{
      const g=real440.Game,s=g.S;
      s.mons.push({...s.mons[1],uid:s.mons.length+200,id:16});
      g.save();window.__pcpFastSave(['stats']);
    });
    await page.waitForTimeout(5200);
    await panel.locator('[data-preview-seg="next"]').waitFor();

    // Record post-catch list mutations (only genuinely newly-entering offers in shifted window may be inserted).
    const steadyList=await page.evaluate(()=>({
      listChildMutations:window.__m759.listChildMutations,
      imgRecreated:window.__m759.imgRecreated
    }));

    // === SCENARIO 6: Segment switch + manual browse all + back to wishes ===
    let segClickBlocked=false;
    try{
      await panel.locator('[data-preview-seg="next"]').click({timeout:measureOnly?4000:10000});
      await panel.getByText(/第 2\/16 段/).waitFor({timeout:measureOnly?4000:10000});
      await panel.locator('[data-wish-scope]').click({timeout:measureOnly?4000:10000});
      await page.waitForFunction(()=>document.querySelector('[data-wish-scope]')?.dataset.wishScope==='all');
      await shot('open-all');
      await panel.locator('[data-wish-scope]').click({timeout:measureOnly?4000:10000});
      await page.waitForFunction(()=>document.querySelector('[data-wish-scope]')?.dataset.wishScope==='wishes');
    }catch(e){
      if(!measureOnly)throw e;
      segClickBlocked=String(e.message).split('\n')[0];
    }

    // Collect final metrics & check layout/controls/safety.
    const finalStats=await page.evaluate(()=>{
      const hostEl=document.querySelector('[data-pcp="market72"]');
      const panelEl=document.querySelector('[data-market-preview] > div');
      const ctrlSame={
        toggle:panelEl?.querySelector('[data-wish-scope]')===window.__ctrl759.toggle,
        search:panelEl?.querySelector('input[type="search"]')===window.__ctrl759.search,
        nextSeg:panelEl?.querySelector('[data-preview-seg="next"]')===window.__ctrl759.nextSeg,
        list:panelEl?.querySelector('.pcp-npc-list')===window.__ctrl759.list
      };
      if(!ctrlSame.toggle)window.__m759.controlReplaced++;
      if(!ctrlSame.search)window.__m759.controlReplaced++;
      if(!ctrlSame.nextSeg)window.__m759.controlReplaced++;
      const overflow=hostEl.scrollWidth>hostEl.clientWidth+1||panelEl.scrollWidth>panelEl.clientWidth+1;
      const hud=document.querySelector('[data-pcp="minbar"]');
      const hRect=hud?.getBoundingClientRect();
      const blocked=[];
      if(hRect&&hRect.width&&hRect.height){
        for(const b of document.querySelectorAll('#trade-root .ot-tabs [data-ot-tab], #trade-root [data-market-preview] > button, #trade-root [data-wish-scope]')){
          const r=b.getBoundingClientRect();
          if(r.width&&r.height&&r.left<hRect.right&&r.right>hRect.left&&r.top<hRect.bottom&&r.bottom>hRect.top)
            blocked.push(b.textContent.trim().slice(0,20));
        }
      }
      return {
        m:window.__m759,
        ctrlSame,
        overflow,
        blocked,
        actions:window.__actions759,
        jobs:window.__jobs759,
        hardKeys:[...document.querySelectorAll('#ot-offers [data-pcp-hard]')].map(n=>n.dataset.k).sort(),
        npc409Count:document.querySelectorAll('[data-pcp="npc409"]').length
      };
    });

    summary={engine,width,s1,frameCheck,beforeTotals,afterTotals,beforeNext,afterNext,rowsInitial:rowTimes.length,clockTickList,steadyList,segClickBlocked,finalStats};
    console.log('NPC759_RESULT',JSON.stringify(summary));

    assert.equal(finalStats.actions,0,'zero automatic trades');
    assert.equal(finalStats.overflow,false,'no horizontal overflow');
    assert.deepEqual(finalStats.blocked,[],'HUD must not cover trade buttons');
    assert.ok(finalStats.hardKeys.every(k=>['25:1','47901:1'].includes(k)),'only shiny wished forms may be highlighted');
    assert.equal(finalStats.npc409Count,1,'npc409 forecast stays attached');

    if(!measureOnly){
      assert.equal(s1.sameDetails,true,'collapsed catch must not destroy <details>');
      assert.equal(s1.sameSummary,true,'collapsed catch must not destroy <summary>');
      assert.equal(s1.sameSection,true,'collapsed catch must not detach [data-market-preview]');
      assert.equal(finalStats.m.detailsReplaced,0,'<details> must never be replaced');
      assert.equal(finalStats.m.sectionDetached,0,'[data-market-preview] must never be detached by draw72');
      assert.equal(finalStats.m.panelWipedToText,0,'open panel controls must never be wiped to bare text');
      assert.equal(clockTickList.listChildMutations,0,'clock listing/delisting & native redraw must not recreate list rows');
      assert.equal(clockTickList.imgRecreated,0,'clock listing/delisting & native redraw must not recreate sprite images');
      assert.ok(steadyList.imgRecreated<rowTimes.length,'catch refresh must reuse surviving rows/images');
      assert.equal(finalStats.ctrlSame.toggle,true,'toggle button node must be preserved');
      assert.equal(finalStats.ctrlSame.search,true,'search input node must be preserved');
      assert.equal(finalStats.ctrlSame.nextSeg,true,'segment button node must be preserved');
      assert.equal(finalStats.ctrlSame.list,true,'list container node must be preserved');
      assert.equal(finalStats.m.hardAttrRemovals,0,'wished card highlight must not blink off');
      assert.equal(finalStats.m.hardDropsOnFrame,0,'wished card highlight must be present on the very next paint frame after native redraw');
      assert.equal(finalStats.m.npc409DropsOnFrame,0,'npc409 countdown must be present on the very next paint frame after native redraw');
      assert.equal(finalStats.m.scrollDrops,0,'scroll position must not jump to 0');
      assert.equal(frameCheck.focusKept,true,'focused search input survives native redraw');
    }
  },seed);
  return summary;
}

(async()=>{
  const browser=await play[engine].launch({headless:true});
  try{
    for(const w of widths)await runWidth(browser,w);
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
