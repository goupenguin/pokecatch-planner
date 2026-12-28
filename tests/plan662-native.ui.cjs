'use strict';
// Public client on an isolated origin. The old synthetic window.Cloud is
// deliberately absent. Only native friend rows and the open picker are visible.
const assert=require('node:assert/strict');
const {open,inject}=require('./vx633-all-teamswitch-matrix.test.cjs');
const play=require(process.env.PCP_PLAYWRIGHT||'playwright');
(async()=>{
  for(const engine of ['chromium','firefox']){
    const browser=await play[engine].launch({headless:true});
    try{
      const page=await open(browser,390,844);
      await page.evaluate(()=>{
        delete window.Cloud;
        const client=window.client633;
        const messages=new Set();
        browser.runtime.onMessage={addListener:f=>messages.add(f),removeListener:f=>messages.delete(f)};
        window.readList662=(kind,owner=PCP.ugOwner(test633.snapshot()))=>{
          let result=null;
          for(const fn of messages)fn({pcp:'pageFriends662',owner,kind},{id:browser.runtime.id},r=>result=r);
          return result;
        };
        document.querySelector('#screen-raid').classList.remove('active');
        document.querySelector('#screen-friends').classList.add('active');
        client.Screens.friends.render();
      });
      await inject(page);
      await page.waitForSelector('#friends-root [data-fr-open]',{state:'attached'});
      const dir=await page.evaluate(()=>{
        const root=document.querySelector('#friends-root'),old=root.innerHTML,save=localStorage.getItem('gachamon-save-v1');
        const result=readList662('directory'),wrong=readList662('directory','wrong'),card=readList662('cards');
        return {result,wrong,card,untouched:old===root.innerHTML&&localStorage.getItem('gachamon-save-v1')===save,
          group:PCP.inputHash('guest1'),globals:[!!window.Cloud,!!window.Game]};
      });
      assert.deepEqual(dir.globals,[false,false]);assert(dir.untouched);
      assert(dir.result?.ok,'native friend directory not read');
      assert.equal(dir.wrong.ok,false);assert.equal(dir.card.ok,false);
      assert.equal(dir.result.friends.length,28);
      const row=dir.result.friends.find(f=>f.group===dir.group);
      assert.equal(row.name,'LocalName1');assert.equal(row.tier,4);assert.equal(row.lendCount,null);
      assert.doesNotMatch(JSON.stringify(dir.result),/guest\d|private|trainer|uid|since|token/);
      await page.evaluate(()=>{
        document.querySelector('#screen-friends').classList.remove('active');
        document.querySelector('#screen-raid').classList.add('active');
        daily633();
      });
      await page.locator('#evt-pick.open [data-tab="lend"]').click();
      await page.waitForSelector('#evt-lend:not([hidden]) .evt-lend-grid [data-uid]');
      const cards=await page.evaluate(()=>{
        const el=document.querySelector('#evt-lend'),old=el.innerHTML,save=localStorage.getItem('gachamon-save-v1');
        const r=readList662('cards');
        const unchanged=old===el.innerHTML&&localStorage.getItem('gachamon-save-v1')===save;
        const blocked=el.querySelector('.evt-lend-grid .pc-cell[data-uid]');
        blocked.classList.add('evt-lock');
        const n=readList662('cards')?.cards?.length;
        el.hidden=true;
        return {r,unchanged,n,hidden:readList662('cards')?.ok};
      });
      assert(cards.unchanged);assert(cards.r?.ok,'native loan picker not read');
      assert.equal(cards.r.visibleOnly,true);
      assert.equal(cards.r.cards.length,84);assert.equal(cards.n,83);assert.equal(cards.hidden,false);
      assert.equal(cards.r.cards.filter(c=>c.group===dir.group).length,3);
      assert.equal(cards.r.cards.find(c=>c.i===229).bonus,15);
      assert.doesNotMatch(JSON.stringify(cards.r),/guest\d|LocalName|private|trainer|uid|since|token/);
      assert.deepEqual(page.errors,[]);
      console.log('PASS '+engine+' original friend list 28 and open picker 84, locked 83, no global data, no changes');
      await page.close();
    }finally{await browser.close()}
  }
})().catch(e=>{console.error(e);process.exitCode=1});
