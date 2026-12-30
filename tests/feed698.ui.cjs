'use strict';
// Offline 0.6.354. Keep the game's item, detail, rank, animation and save handlers.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const play = require(process.env.PCP_PLAYWRIGHT || 'playwright');
const {bootRealPage} = require('./frontend-e2e680.ui.cjs');
const uid = 'm2a2b3c4d5', button = '[data-pcp=feed503]';
const existing = process.env.FEED698_SOURCE && fs.readFileSync(process.env.FEED698_SOURCE, 'utf8');
const size = Number(process.argv[2] || 390);
const cases = process.argv.slice(3);
const heights = {390:844,820:1180,1280:800};
const out = path.resolve(__dirname, '../dist/feed698');
fs.mkdirSync(out,{recursive:true});

async function check(browser, engine, kind) {
  const adventure = kind === 'adventure', boxed = kind === 'box';
  const large = kind === 'large';
  const opts = {
    engine, reward:true, width:size, height:heights[size], hasTouch:true,
    stalledRank:!large, boxed, boxCount:large ? 1544 : 28, slowCpu:large ? 4 : 0,
    screen:adventure ? 'screen-adventure' : 'screen-team',
    slot1Lv:large ? 50 : kind === 'manual' ? 99 : 78, slot1Rank:large ? 4 : 3
  };
  const {page, errors} = await bootRealPage(browser,opts,existing);
  const action = page.locator(button);
  const state = () => page.evaluate(uid=>{
    const E=real440.Game, m=E.getMon(uid), b=document.querySelector('.mon-modal .rk-btn'), r=b?.getBoundingClientRect();
    const act=document.querySelector('[data-pcp=feed503]');
    return {lv:m.level,rank:m.rank,team:[...E.S.team],rare:E.S.items['rare-candy'],n:__doses680.length,
      same:__doses680.every(x=>x[1]===uid),illegal:__illegalSaveWrites,opened:window.open698,recap:!!document.querySelector('.oc-modal'),
      rankVisible:!!r&&r.top>=0&&r.bottom<=innerHeight&&!!document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)?.closest('.rk-btn'),
      confirm:!!document.querySelector('.rk-modal'),text:act?.textContent,info:document.querySelector('[data-pcp=feed514]')?.innerText,
      maxBatch:window.batch698,frames:window.frames698?.length,maxGap:Math.max(0,...window.frames698||[]),
      duration:Math.round((__doses680.at(-1)?.[0]||0)-(__doses680[0]?.[0]||0))};
  },uid);
  try {
    await page.evaluate(()=>{
      window.open698=0;
      const original=real440.UI.monDetail;
      real440.UI.monDetail=(...args)=>{open698++;return original(...args)};
    });
    if (adventure) await page.locator('#team-rail .tr-row').nth(1).click({button:'right'});
    else if (boxed) await page.locator('#pc-grid .pc-cell[data-uid="'+uid+'"]').click();
    else await page.locator('#team-slots > .slot').nth(1).tap();
    await page.locator(button+':enabled').waitFor();
    const before = await state();
    if(kind==='holdCover'){
      const small=page.locator('.dc-candy:has(> img[src*="exp-candy-s"])');
      await small.scrollIntoViewIfNeeded();
      const r=await small.boundingBox();
      await page.mouse.move(r.x+r.width/2,r.y+r.height/2);
      await page.mouse.down();
      try{
        await page.waitForFunction(()=>__doses680.length>0);
        const held=await page.evaluate(()=>{
          const cover=document.createElement('div');
          cover.className='modal dexcard-modal oc-modal';
          document.getElementById('modal-root').appendChild(cover);
          return __doses680.length;
        });
        await page.waitForTimeout(850);
        const after=await state();
        assert.equal(after.recap,true);
        assert.equal(after.n,held,'native hold must end when settlement opens');
        assert.deepEqual(after.illegal,[]);
      }finally{await page.mouse.up()}
      return;
    }
    await page.evaluate(kind=>{
      let last=0, prev=performance.now();
      const raf=window.requestAnimationFrame.bind(window), cancel=window.cancelAnimationFrame.bind(window);
      window.frames698=[];window.batch698=0;
      const frame=()=>{
        const n=__doses680.length,now=performance.now();
        if(n>last){
          batch698=Math.max(batch698,n-last);frames698.push(Math.round(now-prev));
        }
        last=n;prev=now;
        raf(frame);
      };
      raf(frame);
      if(kind==='frozen'){
        // Stop delivering frames after the first use. The page remains visible
        // and timers still run. Release all remaining callbacks on demand.
        const pending=new Map();let seq=-1;
        window.requestAnimationFrame=fn=>{
          if(!__doses680.length)return raf(fn);
          pending.set(--seq,fn);return seq;
        };
        window.cancelAnimationFrame=id=>pending.delete(id)||cancel(id);
        window.resume698=()=>{
          window.requestAnimationFrame=raf;window.cancelAnimationFrame=cancel;
          for(const fn of pending.values())raf(fn);
          pending.clear();
        };
      }
      if(kind==='recap'){
        const use=real440.Game.useItem;
        real440.Game.useItem=(...args)=>{
          const result=use(...args);
          if(__doses680.length===3){
            const cover=document.createElement('div');
            cover.className='modal dexcard-modal oc-modal';
            document.getElementById('modal-root').appendChild(cover);
          }
          return result;
        };
      }
    },kind);
    if(kind==='manual') await page.locator('.dc-candy:has(> img[src*="rare-candy"])').tap();
    else if(kind==='workshop'){
      await page.locator('[data-pcp=workshop679] summary').click();
      await page.locator('[data-ws679=feed]').click();
    }else await action.tap();
    await page.waitForFunction(()=>__doses680.length>0,null,{polling:40});
    if(kind==='frozen'||kind==='recap'){
      await page.waitForTimeout(1600);
      const held=await state();
      console.log('STOP',engine,kind,JSON.stringify(held));
      if(kind==='recap'){
        assert.equal(held.recap,true);
        assert.equal(held.n,3,'do not feed under the offline summary');
        await page.evaluate(()=>document.querySelector('.oc-modal').remove());
      }else{
        assert(held.n>=1&&held.n<=6,'missing frame must stop further bursts');
        await page.evaluate(()=>resume698());
      }
      await page.waitForTimeout(280);
      assert.equal((await state()).n,held.n,'no automatic restart');
      assert.equal((await state()).text,'一键喂糖');
      await action.tap();
    }
    await page.waitForFunction(()=>__doses680.length&&real440.Game.getMon('m2a2b3c4d5').level===100,null,{timeout:30000});
    if(kind==='focus'||kind==='blur'){
      await page.waitForFunction(()=>document.querySelector('[data-pcp=feed503]')?.textContent==='升阶');
      await page.evaluate(kind=>{
        // Repainting the workshop removes its focused button. Only a blur
        // of the window itself means the player left this page.
        const target=kind==='focus'?document.querySelector('[data-pcp=feed503]'):window;
        target.dispatchEvent(new FocusEvent('blur'));
      },kind);
      if(kind==='blur'){
        await page.waitForTimeout(1600);
        const after=await state();
        assert.equal(after.opened,1);assert.equal(after.confirm,false);
        assert.equal(after.rank,before.rank);assert.deepEqual(after.illegal,[]);
        return;
      }
    }
    if(['owner','close','replace','explicit','interrupt','rankCover'].includes(kind)){
      await page.waitForFunction(()=>document.querySelector('[data-pcp=feed503]')?.textContent==='升阶');
      if(kind==='explicit')await action.tap();
      else{
        await page.evaluate(kind=>{
          if(kind==='owner'){real440.Game.S.trainer.id++;real440.Game.save()}
          if(kind==='replace')document.querySelector('.mon-card').dataset.uid='changed';
          if(kind==='interrupt')window.dispatchEvent(new Event('offline'));
          if(kind==='rankCover'){
            const cover=document.createElement('div');
            cover.className='modal dexcard-modal oc-modal';
            document.getElementById('modal-root').appendChild(cover);
            setTimeout(()=>cover.remove(),250);
          }
          if(kind==='close')document.querySelector('.mon-card .dc-x').click();
        },kind);
        await page.waitForTimeout(1800);
        const after=await state();
        assert.equal(after.opened,1);assert.equal(after.confirm,false);
        assert.equal(after.rank,before.rank);assert.deepEqual(after.illegal,[]);
        return;
      }
    }
    await page.waitForFunction(()=>{
      const b=document.querySelector('.mon-modal .rk-btn'),r=b?.getBoundingClientRect();
      return r&&r.top>=0&&r.bottom<=innerHeight&&document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)?.closest('.rk-btn');
    },null,{timeout:3200}).catch(()=>{});
    const after=await state();
    console.log('RESULT',engine,kind,JSON.stringify(after));
    assert.equal(after.lv,100);
    assert.equal(after.rank,before.rank);
    assert.deepEqual(after.team,before.team);
    assert.equal(after.confirm,false,'never confirm or spend gems on its own');
    assert.equal(after.same,true);assert.deepEqual(after.illegal,[]);
    assert.equal(after.text,'升阶');
    assert.equal(after.rankVisible,true,'official rank must be visible and reachable without a second tap');
    assert.equal(after.opened,large ? 1 : 2,'reopen once only if the native refresh stalls');
    if(large)assert(after.maxBatch<=6,'too many native writes within a single frame');
    if(kind==='manual')assert.equal(after.n,1);
    else if(!large)assert.equal(after.rare,before.rare-21);
    if(['team','box','adventure','large'].includes(kind)){
      // The incoming card accepts a hit even during the native fade-in.
      // Verify the settled state too, before taking the screenshot.
      await page.waitForTimeout(450);
      const settled=await state();
      assert(settled.rankVisible);
      assert.equal(settled.opened,after.opened);
      assert.equal(settled.n,after.n);
      await page.screenshot({path:path.join(out,engine+'-'+size+'-'+kind+'.png')});
      await page.locator('.mon-modal .rk-btn').click();
      await page.locator('.rk-modal').waitFor();
      assert.equal((await state()).rank,before.rank);
      await page.locator('.rk-modal button').first().click();
      await page.locator('.mon-modal .rk-btn:enabled').waitFor();
      assert.equal((await state()).rank,before.rank);
      assert.equal((await state()).n,after.n);
    }
  } finally {
    await page.close();
    assert.deepEqual(errors,[]);
  }
}
(async()=>{
  const list=cases.length?cases:['team','box','adventure','manual','workshop','large','frozen','recap','explicit','owner','replace','interrupt','close','focus','blur','holdCover','rankCover'];
  for(const engine of (process.env.ENGINE407?[process.env.ENGINE407]:['chromium','firefox'])){
    const browser=await play[engine].launch({headless:true});
    try{
      for(const kind of list){
        try{await check(browser,engine,kind);console.log('PASS',engine,size,kind)}
        catch(e){console.error('FAIL',engine,size,kind,e);process.exitCode=1}
      }
    }finally{await browser.close()}
  }
})().catch(e=>{console.error(e);process.exitCode=1});
