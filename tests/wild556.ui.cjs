'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const play=require(process.env.PCP_PLAYWRIGHT||'playwright');
const engine=process.argv[2]||process.env.ENGINE407||'chromium';
process.env.ENGINE407=engine;

const runCandy=require('./candy514.ui.cjs');

async function verifyLiveBattleFeed(){
  // Case A: Exact 5502.jpg reproduction — Victini Lv.36 rank 3 in party & buddy,
  // Game.S gained +511 XP right before modal opened (unflushed <3s localStorage lag),
  // exp candies insufficient to reach Lv.79 yellow line, 246 rare candies must NOT be touched!
  await runCandy('unflushed556',{
    prepare(){
      const a=real440,E=a.Game,s=E.S,m=E.getMon(2);
      m.id=494;m.shiny=true;m.rank=3;m.level=36;m.xp=100646;
      s.adv.chapter=50;s.adv.unlocked=101;
      s.travel={to:['johto','hoenn','sinnoh','unova','kalos']};
      s.items={'exp-candy-s':10,'exp-candy-m':8,'exp-candy-xl':8,'exp-candy-big':14,'rare-candy':246};
      s.buddy={uid:m.uid,ko:12};
      E.save();
      // Simulate live adventure battle (+511 family/battle XP in Game.S BEFORE 3s periodic Re.save flushes localStorage!)
      m.xp=101157;
      a.Screens.team.render();
      const use=E.useItem;window.taken556=[];
      E.useItem=(...args)=>{
        const ok=use(...args);
        if(ok)taken556.push([args[1],m.level,m.xp]);
        return ok;
      };
    },
    async probe(page){
      const btn=page.locator('[data-pcp=feed503]'),row=page.locator('[data-pcp=feed514]');
      assert.match(await row.innerText(),/经验糖不足 · 不用神奇糖/);
      assert.ok(await btn.isEnabled());
      await btn.tap();
      await page.waitForFunction(()=>document.querySelector('[data-pcp=feed503]').textContent!=='取消喂糖'&&window.taken556.length>0,null,{timeout:30000});
      const res=await page.evaluate(()=>({
        msg:document.querySelector('[data-pcp=feed514]')?.innerText||'',
        lv:real440.Game.getMon(2).level,
        rare:real440.Game.S.items['rare-candy'],
        big:real440.Game.S.items['exp-candy-big']||0,
        xl:real440.Game.S.items['exp-candy-xl']||0,
        m:real440.Game.S.items['exp-candy-m']||0,
        s:real440.Game.S.items['exp-candy-s']||0,
        count:taken556.length
      }));
      assert.doesNotMatch(res.msg,/未同步|不符|失败/);
      assert.equal(res.rare,246,'rare-candy must remain untouched below yellow line 79');
      assert.equal(res.big+res.xl+res.m+res.s,0,'all available exp candies fed cleanly from big to small');
      assert.ok(res.lv>36&&res.lv<79);
      console.log('PASS 5502.jpg unflushed Game.S battle XP feed',engine,'Lv36->Lv'+res.lv,'clicks='+res.count);
    }
  });

  // Case B: localStorage flushed newer battle XP AFTER modal opened (save > frozen modal DOM)
  // PLUS ongoing wild battle XP ticks DURING feeding!
  await runCandy('livebattle556',{
    prepare(){
      const a=real440,E=a.Game,s=E.S,m=E.getMon(2);
      s.adv.chapter=50;s.adv.unlocked=101;
      s.travel={to:['johto','hoenn','sinnoh','unova','kalos']};
      m.rank=3;m.level=78;m.xp=E.xpForNext(78,m)-(810000*2+12150*2+810*3);
      s.items={'exp-candy-big':10,'exp-candy-xl':10,'exp-candy-m':10,'exp-candy-s':20,'rare-candy':25};
      E.save();a.Screens.team.render();
      const use=E.useItem;window.taken556=[];
      E.useItem=(...args)=>{
        const ok=use(...args);
        if(ok)taken556.push([args[1],m.level,m.xp]);
        return ok;
      };
    },
    async probe(page){
      const btn=page.locator('[data-pcp=feed503]'),row=page.locator('[data-pcp=feed514]');
      // Modal is now open and frozen! Simulate background battle flushing localStorage ahead of frozen modal DOM,
      // plus ongoing battle XP ticks every 90ms while feeding!
      await page.evaluate(()=>{
        const E=real440.Game,m=E.getMon(2);
        E.gainXp(m,1500);E.save(); // localStorage is now AHEAD of frozen .xpbar > span!
        window.__battleTimer556=setInterval(()=>{
          if(m.level<79)E.gainXp(m,900); // ongoing unflushed Game.S battle XP mid-feed!
        },90);
      });
      await btn.tap();
      await page.waitForFunction(()=>document.querySelector('[data-pcp=feed503]').textContent!=='取消喂糖'&&window.taken556.length>0,null,{timeout:15000});
      const res=await page.evaluate(()=>{
        clearInterval(window.__battleTimer556);
        return {
          msg:document.querySelector('[data-pcp=feed514]')?.innerText||'',
          lv:real440.Game.getMon(2).level,
          rare:real440.Game.S.items['rare-candy'],
          seq:taken556.map(x=>x[0])
        };
      });
      assert.doesNotMatch(res.msg,/未同步|不符|失败|变化/);
      assert.equal(res.lv,100,'reaches Lv.100 cleanly despite background battle XP drift');
      assert.equal(res.rare,4,'uses exact 21 rare candies from yellow line 79 to 100');
      console.log('PASS live background battle drift + mid-feed dynamic replan',engine,'Lv->'+res.lv,'rareLeft='+res.rare);
    }
  });
}

async function verifyNativeAndPlannerWildUI(){
  const browser=await play[engine].launch({headless:true});
  try{
    // 1. Native #screen-adventure [data-pcp="wild-native-guide"] & HUD [data-pcp=wildmod] via heat515 fixture
    const setup=require('./heat515.ui.cjs');
    await setup(browser,390,async page=>{
      // HUD694 starts the team screen in clock mode. Enter the adventure
      // screen before waiting for the full bar and its wild forecast.
      await page.evaluate(()=>{
        document.querySelectorAll('.screen.active').forEach(x=>x.classList.remove('active'));
        document.getElementById('screen-adventure').classList.add('active');
      });
      await page.waitForFunction(()=>window.__pcpWild?.next&&document.querySelector('[data-pcp=wildmod] b'));
      await page.evaluate(()=>{
        window.__pcpPaintWildNative556?.();
      });
      await page.waitForFunction(()=>document.querySelector('[data-pcp="wild-native-guide"]'));
      const info=await page.evaluate(()=>{
        const card=document.querySelector('[data-pcp="wild-native-guide"]');
        const summary=card.querySelector('summary');
        const leftNode=card.querySelector('[data-pcp-wleft]');
        // Updating only next.left must update [data-pcp-wleft] in place without replacing summary!
        const w=window.__pcpWild={...window.__pcpWild,next:{...window.__pcpWild.next,left:window.__pcpWild.next.left-1}};
        window.__pcpPaintWildNative556();
        return {
          sameSummary:summary===card.querySelector('summary'),
          leftText:leftNode?.textContent,
          expectedLeft:String(w.next.left),
          text:card.textContent,
          hudHead:document.querySelector('[data-pcp=wildmod] b')?.textContent||''
        };
      });
      assert.equal(info.sameSummary,true,'countdown must not rebuild native wild guide DOM');
      assert.equal(info.leftText,info.expectedLeft);
      assert.match(info.text,/门槛 \d+\.\d+%/);
      assert.match(info.text,/等天气有用吗？/);
      assert.match(info.hudHead,/门槛 \d+\.\d+%/);
      console.log('PASS native #screen-adventure wild threshold guide & HUD',engine);
    });

    // 2. Planner 闪光狙击 UI (5499.jpg: active Starf hitting 2x-only >=90% dead ordinal with queued dot)
    const W=JSON.parse(fs.readFileSync('chrome/data/wild.json','utf8'));
    global.self=global;require('../chrome/core.js');
    const R=global.PCP.mkRoll(W.key,651,498);
    const baseRate=global.PCP.wildRate(W.shinyRate,false,1),starfRate=global.PCP.wildRate(W.shinyRate,false,2);
    let startWildN=null,deadAt=null,rescueAt=null;
    const hits=[];
    for(let at=1;at<400000&&hits.length<400;at++){
      const v=R('wild',at,0);
      if(v<starfRate)hits.push({at,is1x:v<baseRate,need:global.PCP.wildOrdinalInfo556(R,at).need});
    }
    for(let i=0;i+1<hits.length;i++){
      const a=hits[i],b=hits[i+1],minSt=i>0?hits[i-1].at+1:1,st=Math.max(minSt,a.at-35);
      if(!a.is1x&&a.need>=0.92&&b.is1x&&b.need<0.55&&a.at-st+1>12){
        startWildN=st;deadAt=a.at;rescueAt=b.at;break;
      }
    }
    assert.ok(startWildN!=null);

    const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,timezoneId:'Asia/Shanghai'});
    const errors=[];page.on('pageerror',e=>errors.push(e.message));
    await page.route('**/*',r=>{
      const u=new URL(r.request().url()),file='chrome'+u.pathname;
      if(u.origin==='http://localhost'&&/^\/(?:data\/)?[\w.-]+$/.test(u.pathname)&&fs.existsSync(file))return r.fulfill({path:file});
      return r.abort();
    });
    await page.addInitScript(({deadAt})=>{
      const store={
        pcpWildLockQueue:{v:1,updatedAt:Date.now(),items:[{uid:'qdead',seed:'651:498',ci:0,reg:'kanto',label:'关都第1章',nm:'Route 1',part:1,id:16,formId:16,at:deadAt}]}
      };
      window.browser={runtime:{id:'offline',getURL:t=>location.origin+'/'+t,getManifest:()=>({version:'4.0.85'}),sendMessage:async()=>({}),onMessage:{addListener(){}}},
        storage:{local:{get:async()=>store,set:async m=>Object.assign(store,m),remove:async()=>{}},onChanged:{addListener(){}}}};
    },{deadAt});
    await page.goto('http://localhost/planner.html');
    await page.waitForFunction(()=>window.PCP_APP?.data()?.wild&&window.PCP_APP?.data()?.capture);
    await page.evaluate(({startWildN})=>{
      const now=Date.now();
      const s=PCP.slim({
        trainer:{since:651,id:498,name:'测试'},
        adv:{chapter:0,unlocked:12,node:0,nodes:[{type:'wild',name:'Route 1'}]},
        mons:[{id:1,uid:1,level:20}],team:[1],wildN:startWildN,
        items:{'golden-razz-berry':3,'razz-berry':3},
        buffs:{shiny:{key:'starf-berry',until:now+25*60000}},
        mega:{},elite:{},vivz:{z:'cn'}
      },{});
      s.wildPace={at:now,ms:2000,n:startWildN,owner:PCP.ugOwner(s)};
      s.capture505={on:true,shiny:true,target:'new',full:false};
      PCP_APP.setSnap(s,'离线测试');
    },{startWildN});
    await page.locator('#tabs .main-tabs [data-t=dex]').tap();
    await page.locator('#tabs .subtabs [data-t=wild]').tap();
    const box=page.locator('#wild-results');
    await box.locator('[data-wild-explain556]').waitFor();
    await box.locator('[data-wild-explain556]>summary').tap();
    await box.locator('[data-fold="ws-rescue"]>summary').tap();
    const txt=await box.innerText();
    assert.match(txt,new RegExp('#'+deadAt+' 门槛 \\d+\\.\\d+%'));
    assert.match(txt,/隐藏 \d+ 处抓不到或无法入包的路线/);
    assert.match(txt,/预约 #\d+ 必逃/);
    assert.match(txt,/停刷，等星桃果到期后再找下一只/);
    assert.match(txt,new RegExp('#'+rescueAt));
    assert.match(txt,/下一期可抓的异色/);
    // Tap 查看全部及原因 -> verify per-row shake index & threshold comparison
    await box.locator('[data-wcatch505="all"]').tap();
    await box.locator('.wild-row').first().waitFor();
    const rowTxt=await box.locator('.wild-row').first().innerText();
    assert.match(rowTxt,/预计会挣脱（第 [1-4] 摇开） · 单球 \d+(?:\.\d+)?% ≤ 门槛 \d+\.\d+%/);
    const over=await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth);
    assert(over<=1,'no horizontal overflow: '+over);
    assert.deepEqual(errors,[]);
    await page.close();
    console.log('PASS planner 5499.jpg explain556, starf_expire, queuedWarn, nextCatchable & per-row shakes',engine);
  }finally{
    await browser.close();
  }
}

(async()=>{
  await verifyLiveBattleFeed();
  await verifyNativeAndPlannerWildUI();
})().catch(e=>{console.error(e);process.exitCode=1});
