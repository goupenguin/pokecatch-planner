'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const play=require(process.env.PCP_PLAYWRIGHT||'playwright');
const engine=process.argv[2]||process.env.ENGINE407||'chromium';
process.env.ENGINE407=engine;

(async()=>{
  const W=JSON.parse(fs.readFileSync('chrome/data/wild.json','utf8'));
  const SP=JSON.parse(fs.readFileSync('chrome/data/species.json','utf8'));
  global.self=global;require('../chrome/core.js');
  const R=global.PCP.mkRoll(W.key,651,498);
  const rate2x=global.PCP.wildRate(W.shinyRate,true,1);
  let deadAt=null;
  for(let at=200;at<200000;at++){
    if(R('wild',at,0)<rate2x&&global.PCP.wildOrdinalInfo556(R,at).need>=0.93){deadAt=at;break;}
  }
  assert.ok(deadAt,'found >=93% dead ordinal at 2x rate');
  const startWildN=deadAt-80;
  const allDex=Object.keys(SP.sp).map(Number).filter(id=>id<=721);
  // Complete shiny families for common early/mid wilds so dead ordinal definitely has reachable candy targets
  const completedMons=[];
  let uid=1;
  for(const id of allDex.slice(0,260)){
    completedMons.push({id,uid:uid++,level:id===16?12:100,rank:0,shiny:true});
    completedMons.push({id,uid:uid++,level:100,rank:0,shiny:true});
  }

  const browser=await play[engine].launch({headless:true});
  try{
    // 1. Planner「闪光狙击」dead-ordinal candy stop-loss rescue, dedicated tab & one-click booking
    const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,timezoneId:'Asia/Shanghai'});
    const errors=[];page.on('pageerror',e=>errors.push(e.message));
    await page.route('**/*',r=>{
      const u=new URL(r.request().url()),file='chrome'+u.pathname;
      if(u.origin==='http://localhost'&&/^\/(?:data\/)?[\w.-]+$/.test(u.pathname)&&fs.existsSync(file))return r.fulfill({path:file});
      return r.abort();
    });
    await page.addInitScript(()=>{
      const store={};
      window.browser={runtime:{id:'offline',getURL:t=>location.origin+'/'+t,getManifest:()=>({version:'4.0.89'}),sendMessage:async()=>({}),onMessage:{addListener(){}}},
        storage:{local:{get:async()=>store,set:async m=>Object.assign(store,m),remove:async()=>{}},onChanged:{addListener(){}}}};
    });
    await page.goto('http://localhost/planner.html');
    await page.waitForFunction(()=>window.PCP_APP?.data()?.wild&&window.PCP_APP?.data()?.capture);
    await page.evaluate(({startWildN,allDex,completedMons})=>{
      const now=Date.now();
      const dex={};
      for(const id of allDex)dex[id]={caught:1,shiny:id<=260};
      const s=PCP.slim({
        trainer:{since:651,id:498,name:'测试'},
        adv:{chapter:0,unlocked:101,node:0,nodes:[{type:'wild',name:'Route 1'}],badges:{'Maître Kalos':true}},
        dex,mons:completedMons,team:[1],wildN:startWildN,
        items:{'golden-razz-berry':5,'razz-berry':5},buffs:{},mega:{},elite:{},vivz:{z:'cn'}
      },{});
      s.wildPace={at:now,ms:2000,n:startWildN,owner:PCP.ugOwner(s)};
      s.capture505={on:true,shiny:true,target:'new',full:false};
      PCP_APP.setSnap(s,'离线测试');
    },{startWildN,allDex,completedMons});

    await page.locator('[data-t=wild]:visible').first().tap();
    const box=page.locator('#wild-results');
    await page.locator('.ws-empty').first().waitFor();
    assert.match(await page.locator('.ws-empty').first().innerText(),/抓不到.*巨人洞窟/s);
    assert.equal(await page.locator('[data-dead-candy561],[data-wcatch505=candy],[data-wq-add]').count(),0);
    await page.locator('.ws-empty [data-wcatch505=all]').first().tap();
    await box.locator('.wild-row').first().waitFor();
    assert.equal(await box.locator('[data-wq-add]').count(),0);
    assert.match(await box.innerText(),/抓不到/);
    const over=await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth);
    assert(over<=1,'no horizontal overflow: '+over);
    assert.deepEqual(errors,[]);
    await page.close();
    console.log('PASS planner shows unavailable rows without candy booking',engine);

    // 2. Native #screen-adventure card [data-pcp="wild-native-guide"] on dead ordinal
    const setup=require('./heat515.ui.cjs');
    await setup(browser,390,async npage=>{
      // HUD694 starts the team screen in clock mode. Enter the adventure
      // screen before waiting for the full bar and its wild forecast.
      await npage.evaluate(()=>{
        document.querySelectorAll('.screen.active').forEach(x=>x.classList.remove('active'));
        document.getElementById('screen-adventure').classList.add('active');
      });
      await npage.waitForFunction(()=>window.__pcpWild?.next&&document.querySelector('[data-pcp=wildmod] b'));
      await npage.evaluate(({deadAt,startWildN,allDex,completedMons})=>{
        const S=JSON.parse(localStorage.getItem('gachamon-save-v1')||'{}');
        S.trainer={...(S.trainer||{}),since:651,id:498};
        S.wildN=startWildN;
        S.adv={...(S.adv||{}),chapter:0,unlocked:101,capture:{on:true,shiny:true,target:'new'}};
        S.dex=S.dex||{};
        for(const id of allDex)S.dex[id]={caught:1,shiny:id<=260};
        S.mons=completedMons;
        localStorage.setItem('gachamon-save-v1',JSON.stringify(S));
        // Refresh snapshot & force dead ordinal on __pcpWild
        window.__pcpWild={...window.__pcpWild,ci:0,reg:'kanto',done:true,rate:1/1024,next:{at:deadAt,left:81},cur:{id:16,nm:'Route 1'}};
        if(typeof saveSnapshot!=='undefined'){
          saveSnapshot.seed={since:651,id:498};
          saveSnapshot.wildN=startWildN;
          saveSnapshot.dexCaught=allDex;
          saveSnapshot.dexShiny=allDex.slice(0,260);
          saveSnapshot.mons=completedMons.map(m=>({u:m.uid,i:m.id,l:m.level,r:m.rank,s:1}));
          saveSnapshot.capture505={on:true,shiny:true,target:'new',full:false};
          saveSnapshot.story={...(saveSnapshot.story||{}),unlocked:101};
        }
        window.__pcpPaintWildNative556?.();
      },{deadAt,startWildN,allDex,completedMons});
      await npage.waitForFunction(()=>document.querySelector('[data-pcp="wild-native-guide"]')?.textContent?.includes('金果也抓不到'));
      const nInfo=await npage.evaluate(deadAt=>{
        // The client timer may publish a newer countdown while the capture
        // data loads. Deliver both test frames in one task after it is ready.
        window.__pcpWild={...window.__pcpWild,next:{at:deadAt,left:81}};
        window.__pcpPaintWildNative556();
        const card=document.querySelector('[data-pcp="wild-native-guide"]');
        card.open=true;
        const summary=card.querySelector('summary');
        const leftNode=card.querySelector('[data-pcp-wleft]');
        const later=card.querySelector('[data-pcp-wleft2]'),before=Number(later?.textContent);
        window.__pcpWild={...window.__pcpWild,next:{...window.__pcpWild.next,left:80}};
        window.__pcpPaintWildNative556?.();
        return {
          sameSummary:summary===card.querySelector('summary'),open:card.open,
          left:leftNode?.textContent,delta:before-Number(later?.textContent),
          text:card.textContent,
          hasBtn:!!card.querySelector('[data-pcp-open-candy561]')
        };
      },deadAt);
      assert.equal(nInfo.open,true);
      assert.equal(nInfo.sameSummary,true,'countdown preserves summary DOM node');
      assert.equal(nInfo.left,'80');
      assert.equal(nInfo.delta,1,'second countdown advances with the first without a rescan');
      assert.doesNotMatch(nInfo.text,/30 糖/);
      assert.match(nInfo.text,/金果也抓不到.*继续练级/);
      assert.doesNotMatch(nInfo.text,/换同族经验糖|预约换糖/);
      assert.equal(nInfo.hasBtn,false,'no candy button on native card');
      console.log('PASS native #screen-adventure unavailable forecast without candy booking',engine);
    });
  }finally{
    await browser.close();
  }
})().catch(e=>{console.error(e);process.exitCode=1});
