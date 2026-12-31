'use strict';
// Offline public client. Read the native exchange and change only a generated profile.
const assert=require('node:assert/strict'),path=require('node:path');
const pw=require(process.env.PCP_PLAYWRIGHT||'playwright');
const setup=require('./heat515.ui.cjs'),engine=process.env.ENGINE407||'chromium';
const script=process.env.PCP_USER733,old=process.env.OLD733==='1';
const client=require('./client673.cjs').selected;
assert.ok(['06354','0640'].includes(client?.id));
process.env.REF515=script?'off':'working';
const mark='#trade-root [data-pcp-hard]',groups='#ot-offers .ot-sp[data-k]';
async function seed(page){
  await page.evaluate(old=>{
    const a=real440,g=a.Game,s=g.S;
    // Use one instant for native generated offers. The real timers, save
    // worker and planner clocks still run, including expiry during edits.
    const offerTime=g.time();
    g.time=()=>offerTime;
    if(old)localStorage.setItem('pcpHudMini','1');
    document.body.classList.remove('titled');
    document.querySelectorAll('.title-fx,#title-screen').forEach(n=>n.remove());
    s.seen={};s.dex={};s.seenShiny={};
    for(let id=1;id<=721;id++){s.dex[id]={n:1,caught:1};s.seen[id]=true}
    s.tradeWish=[];s.mons[11].fav=true;
    a.Mega.rankBack();g.save();
    window.stats733={reports:0,writes:0,actions:0};
    const post=Worker.prototype.postMessage;
    Worker.prototype.postMessage=function(m,...args){
      if(m?.t==='market72')stats733.reports++;
      return post.call(this,m,...args);
    };
    const set=Storage.prototype.setItem;
    Storage.prototype.setItem=function(k,v){
      if(k===a.CONFIG.SAVE_KEY)stats733.writes++;
      return set.call(this,k,v);
    };
    document.addEventListener('click',e=>{
      if(e.target.closest('.ot-tile,[data-oid],.ot-box.add,.ot-wish-t,.ot-sp')&&!e.isTrusted)stats733.actions++;
    },true);
  },old);
}
async function run(browser,width){
  await setup(browser,width,async p=>{
    p.setDefaultTimeout(12000);
    if(script){
      await seed(p);await p.evaluate(()=>{delete window.browser});
      await p.addScriptTag({path:path.resolve(script)});
      await p.waitForFunction(()=>window.__PCP_USERSCRIPT_3015_STABLE__&&window.__pcpFastSave?.(['stats'])?.stats);
    }
    const shot=async tag=>{
      if(process.env.PCP_SHOTS)await p.screenshot({path:path.join(process.env.PCP_SHOTS,[engine,width,'trade733',tag].join('-')+'.png'),animations:'disabled'});
    };
    const tab=async value=>p.locator('.ot-tabs [data-ot-tab="'+value+'"]').click();
    const inspect=async()=>p.locator(mark).evaluateAll(nodes=>nodes.map(x=>[x.dataset.k,x.dataset.pcpHard]));
    const unobstructed=async()=>{
      const check=await p.evaluate(()=>{
        const hud=document.querySelector('[data-pcp=minbar]'),h=hud.getBoundingClientRect();
        const blocked=[];
        const selectors='#trade-root .ot-tabs [data-ot-tab],#trade-root .info-tip,#trade-root [data-market-preview]>button,#topbar #trainer-btn,#topbar .tb-acts,#trade-root [data-wish]';
        for(const n of document.querySelectorAll(selectors)){
          const r=n.getBoundingClientRect();
          if(r.width&&r.height&&r.left<h.right&&r.right>h.left&&r.top<h.bottom&&r.bottom>h.top)
            blocked.push([n.className||n.id||n.tagName,n.textContent.slice(0,18),r.left,r.top,r.width,r.height]);
        }
        return {blocked,mini:hud.classList.contains('mini'),saved:localStorage.getItem('pcpHudMini')};
      });
      assert.deepEqual(check,{blocked:[],mini:true,saved:null});
    };
    async function check(keys,why){
      try{
        await p.waitForFunction(({keys,mark})=>{
          const list=[...document.querySelectorAll(mark)].map(n=>n.dataset.k).sort();
          return JSON.stringify(list)===JSON.stringify(keys);
        },{keys:keys.slice().sort(),mark},{timeout:8500});
      }catch(e){throw Error(why+': wanted '+keys+', got '+JSON.stringify((await inspect()).slice(0,8)))}
    }
    const overview=p.locator('[data-pcp=market72] summary');
    const active=()=>p.locator(groups).evaluateAll(nodes=>nodes.filter(n=>+n.dataset.n>0&&+n.dataset.k.split(':')[0]>0).map(n=>n.dataset.k));
    await p.evaluate(()=>visit515('trade'));
    await p.locator(groups).first().waitFor();
    const normal=await active();assert.ok(normal.length>1);
    const id=+normal[0].split(':')[0];
    const wish=async (ids,reset=false)=>p.evaluate(({ids,reset})=>{
      const g=real440.Game,s=g.S;
      if(reset){s.trainer={...s.trainer,id:s.trainer.id+1,since:s.trainer.since+1}}
      s.tradeWish=ids.map(([id,shiny])=>({id,shiny}));g.save();
      real440.Screens.trade.render();
    },{ids,reset});
    await wish([[id,false]]);
    if(!old){
      await check([id+':0'],'normal only');
      await unobstructed();
      assert.equal(await overview.count(),0);
      assert.equal(await p.evaluate(()=>stats733.reports),0,'normal must not start the shiny planner');
      await shot('normal');
      await wish([[id,true]]);
      await check([],'wrong color');
      await wish([[id,false]]);
      await check([id+':0'],'restored');
      // Actual game drawer edits the native list. No simulated trade actions.
      const btn=p.locator(groups+'[data-k="'+id+':0"]');
      await btn.click();
      const heart=p.locator('.ot-dr .ot-wish-t');
      assert.equal(await heart.getAttribute('aria-pressed'),'true');
      await heart.click();
      await check([],'native wish removed');
      await heart.click();
      await check([id+':0'],'native wish added');
      await p.locator('.ot-dr .dc-x').click();
    }
    await tab('1');await overview.waitFor();
    const shiny=await active();assert.ok(shiny.length>1);
    const sid=+shiny[0].split(':')[0];
    if(old){
      const all=await inspect();
      console.log('OLD',engine,width,'normal wishes 1, shiny wishes 0, groups',shiny.length,'highlighted',all.length);
      assert.ok(all.length>1,'baseline should reproduce non-wish highlights');return;
    }
    await check([],'normal wish cannot match shiny');
    await wish([[id,false],[sid,true]]);await check([sid+':1'],'shiny only');
    await overview.filter({hasText:'1 种心愿有报价 · 心愿 1/5'}).waitFor();
    await shot('shiny');
    await check([sid+':1'],'after native board refresh');
    await unobstructed();
    const counted=await p.evaluate(()=>({
      saved:localStorage.getItem(real440.CONFIG.SAVE_KEY),writes:stats733.writes,
      ids:[...document.querySelectorAll('#ot-offers .ot-sp')].map(n=>n.dataset.k)
    }));
    const positions=await p.evaluate(async mark=>{
      const item=document.querySelector(mark);
      item.scrollIntoView({block:'center',behavior:'instant'});
      // Observe the visible card once the native scroll/entrance transition
      // has ended. Test changes on the same mounted card separately.
      await Promise.all(item.getAnimations().filter(a=>a.effect?.getTiming().iterations===1).map(a=>a.finished.catch(()=>{})));
      const sample=[];
      for(let i=0;i<6;i++){
        await new Promise(requestAnimationFrame);
        const r=item.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2;
        sample.push([r.x,r.y,r.width,r.height,item.contains(document.elementFromPoint(x,y)),r.left>=0&&r.right<=innerWidth+1]);
      }
      return sample;
    },mark);
    assert.ok(positions.every(s=>s[4]&&s[5]),JSON.stringify(positions));
    await shot('hit');
    assert.ok(positions.every(s=>s.slice(0,4).every((value,i)=>Math.abs(value-positions[0][i])<0.5)),JSON.stringify(positions));
    await unobstructed();
    assert.deepEqual(await p.evaluate(()=>({
      saved:localStorage.getItem(real440.CONFIG.SAVE_KEY),writes:stats733.writes,
      ids:[...document.querySelectorAll('#ot-offers .ot-sp')].map(n=>n.dataset.k)
    })),counted,'marking leaves save and native order alone');
    await tab('mine');await check([],'my offers');await tab('1');await check([sid+':1'],'back');
    await wish([],true);await check([],'changed trainer');
    await wish([[sid,true]]);await check([sid+':1'],'new trainer');
    if(!script){
      await p.evaluate(()=>browser.storage.local.set({pcpTradeAnno:false}));
      await check([],'disabled');
      await p.evaluate(()=>browser.storage.local.set({pcpTradeAnno:true}));
      await check([sid+':1'],'reenabled');
    }
    await p.evaluate(()=>visit515('team'));await check([],'leave');
    assert.equal(await p.evaluate(()=>stats733.actions),0);
    console.log('PASS',client.version,engine,width,'native',normal.length,shiny.length,'offers, exact wish colors, drawer, controls, unchanged order, no automatic clicks');
  },seed);
}
(async()=>{
  const browser=await pw[engine].launch({headless:true});
  try{
    for(const w of process.env.WIDTH733?[+process.env.WIDTH733]:[390,820,1280])await run(browser,w);
    if(!script&&!old&&!process.env.WIDTH733)await setup(browser,390,async p=>{
      await p.evaluate(()=>visit515('trade'));
      await p.locator('.ot-tabs').waitFor();
      const line=p.locator('[data-pcp=minbar]');
      for(const t of ['1','mine','']){
        await p.locator('.ot-tabs [data-ot-tab="'+t+'"]').click();
        const {x,y}=await line.boundingBox();
        assert.deepEqual([x,y],[24,320]);
        assert.equal(await p.evaluate(()=>document.body.hasAttribute('data-pcp-dock694')),false);
      }
      console.log('PASS',engine,'preserved manual clock position');
    },p=>p.evaluate(()=>{
      document.body.classList.remove('titled');
      document.querySelectorAll('.title-fx,#title-screen').forEach(n=>n.remove());
      localStorage.setItem('pcpHudMini','1');
      return browser.storage.local.set({pcpToastPos:{x:24,y:320}});
    }));
  }
  finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
