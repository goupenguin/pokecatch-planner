'use strict';
// The official local client runs in an isolated context with all requests intercepted.
// Only the test client saves synthetic fixtures. The extension must not save a game.
const assert=require('node:assert/strict');
const setup=require('./heat515.ui.cjs'),play=require(process.env.PCP_PLAYWRIGHT||'playwright');
const engine=process.env.ENGINE407||'chromium';
// A completed dex can keep an extra helper. In 0.6.401 the synthetic
// trainer has unlocked geodes, so Onix now outranks Scyther.
const modern=require('./client673.cjs').selected?.id==='0640';
const expected=modern?95:123;
const ids=Object.keys(require('../chrome/data/species.json').sp).map(Number);
process.env.BOX515='6';
(async()=>{
 const browser=await play[engine].launch({headless:true});
 try{
  await setup(browser,390,async page=>{
    await page.waitForFunction(()=>window.__pcpEventChapters?.()?.length);
    const get=()=>page.evaluate(()=>readQueue690());
    const pulse=()=>page.evaluate(()=>__pcpWildLockPulse());
    const expectSmart=()=>page.waitForFunction(()=>readQueue690()?.items?.[0]?.smart690);
    const setAuto=on=>page.evaluate(on=>{
      const queue=PCP.setAutoPref({items:[]},PCP.slim(real440.Game.S,{}),{autoPriority441:on});
      __pcpWildLockQueueSet(queue);__pcpWildLockPulse();
    },on);
    try{
      await setAuto(false);await pulse();assert.equal((await get()).items.length,0);
      await setAuto(true);await expectSmart();
      const [first]=(await get()).items;assert.equal(first.at,5034);assert.equal(first.formId,expected);
      if(modern)assert.equal(await page.evaluate(id=>real440.Game.supportKey(id),first.formId),'geode');
      assert(first.requireCatch505&&!first.candy561);
      await pulse();await pulse();assert.equal((await get()).items.length,1);
      assert.equal(await page.evaluate(()=>saved690===localStorage.getItem('gachamon-save-v1')),true);
      // Switching back to manual removes the unobserved temporary target
      // but retains a real later player booking, including its identity.
      const manual=await page.evaluate(()=>{
        const q=readQueue690(),s=PCP.slim(real440.Game.S,{}),item=q.items[0];
        // Next predicted Kalos encounter for this trainer, in Route 22.
        const later={ci:84,part:4,nm:'Route 22',reg:'kalos',rate:1/2048,id:129,formId:129,
          seed:item.seed,at:6021,uid:'later',requireCatch505:true};
        const queue=PCP.setAutoPref({...q,items:[item,later]},s,{autoPriority441:false});
        __pcpWildLockQueueSet(queue);__pcpWildLockPulse();
        return readQueue690()?.items.map(x=>[x.uid,x.at,!!x.smart690]);
      });
      assert.deepEqual(manual,[['later',6021,false]]);
      await setAuto(true);await expectSmart();
      await page.evaluate(()=>__pcpWildLockCancel());await pulse();
      const cancelled=await get();assert.equal(cancelled.items.length,0);assert.equal(cancelled.prefs[0].skipAt690,5034);
      await setAuto(true);await expectSmart();
      await page.evaluate(()=>saveFixture690(s=>{s.adv.capture.on=false}));
      await page.waitForFunction(()=>!readQueue690().items.length);
      await page.evaluate(()=>saveFixture690(s=>{s.adv.capture.on=true}));
      await expectSmart();
      // A missing receipt is not a catch. A matching shiny with that exact
      // encounter number in the next save is a real, independently checked receipt.
      await page.evaluate(()=>saveFixture690(s=>{
        const item=readQueue690().items[0];
        s.wildN=item.at+1;
        s.adv.chapter=item.ci;s.adv.node=0;s.adv.nodes=[{name:item.nm,type:'wild'}];
        s.adv.battle={kind:'wild',wk:item.at,enemies:[{id:item.formId,shiny:true}]};
      }));
      await page.waitForFunction(()=>readQueue690()?.items?.[0]?.seenBattleAt);
      const seen=await get();assert.equal(seen.items[0].seenEnemy,expected);
      await page.evaluate(()=>saveFixture690(s=>{
        const item=readQueue690().items[0];
        s.mons.push({...real440.Game.makeMon(item.formId,32,{shiny:true}),uid:11,wk:item.at,shiny:true});
        s.adv.battle=null;
      }));
      await page.waitForFunction(()=>!readQueue690().items.length);
      const result=await page.evaluate(()=>({
        notice:JSON.parse(localStorage.getItem('pcp-wild-lock-notice')||'null'),
        same:saved690===localStorage.getItem('gachamon-save-v1'),writes:gameWrites690
      }));
      assert.equal(result.notice.seed,'42:offline','game receipt belongs to the trainer who booked it');
      assert.match(result.notice.msg,modern?/已捕获 大岩蛇/:/已捕获 飞天螳螂/);
      assert(result.same);assert.equal(result.writes,0);
      console.log('PASS WILD690 runtime',engine,'automatic keep +1, manual booking retained, cancel, disabled capture, re-enable, observed, caught, no planner save writes');
    }catch(error){
      console.error(await page.evaluate(()=>{
        const s=PCP.slim(real440.Game.S,{}),q=readQueue690();
        return {count:q?.items?.length,mode:!!PCP.autoPref(q||{},s).autoPriority441,wildN:s.wildN,chapter:s.rst?.ch,why:s.rst?.why,
          lock:!!q?.items?.[0]?.smart690,at:q?.items?.[0]?.at,seen:!!q?.items?.[0]?.seenBattleAt,
          ready:!!window.__pcpFastSave?.(['adv'])?.adv,cap:s.huntCapture,dex:s.dexShiny.length,flags:window.gameWrites690};
      }));throw error;
    }
  },async page=>{
    await page.clock.setFixedTime(Date.UTC(2026,11,28,2));
    await page.evaluate(ids=>{
      const E=real440.Game,s=E.S;
      const get=()=>JSON.parse(localStorage.getItem('pcp-wild-lock-queue')||'null');
      window.readQueue690=get;
      window.gameWrites690=0;
      let fixture=false;
      const write=Storage.prototype.setItem;
      Storage.prototype.setItem=function(k,v){
        if(!fixture&&k==='gachamon-save-v1')window.gameWrites690++;
        return write.call(this,k,v);
      };
      window.saveFixture690=mutate=>{
        mutate(s);fixture=true;try{E.save()}finally{fixture=false}
        window.saved690=localStorage.getItem('gachamon-save-v1');
        window.dispatchEvent(new Event('focus'));
      };
      saveFixture690(s=>{
        s.trainer={since:42,id:'offline',name:'Test'};
        s.adv.capture={on:true,shiny:true,target:'new'};
        s.wildN=5005;s.buffs={};s.dex=Object.fromEntries(ids.map(id=>[id,{caught:1,shiny:true}]));
        s.mons.push({...E.makeMon(123,32,{shiny:true}),uid:10,shiny:true});
      });
    },ids);
  });
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
