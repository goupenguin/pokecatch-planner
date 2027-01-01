'use strict';
// Use the offline game screen, its actual stylesheet and a generated collection.
const assert=require('node:assert/strict'),path=require('node:path');
const play=require(process.env.PCP_PLAYWRIGHT||'playwright');
const setup=require('./heat515.ui.cjs');
assert.ok(['06354','0640'].includes(require('./client673.cjs').selected?.id));
const script=process.env.PCP_USER718;
process.env.REF515=script?'off':'working';
const engine=process.env.ENGINE407||'chromium';
const section='[data-pcp=market72] [data-market-preview]';
const baseline=process.env.OLD718==='1';
async function seed(p){
  await p.evaluate(()=>{
    localStorage.setItem('pcpHudMini','1');
    document.querySelectorAll('.title-fx,#title-screen').forEach(n=>n.remove());
    document.body.classList.remove('titled');
    const {Game:g,Mega}=real440,s=g.S;
    s.seen={};s.dex={};s.seenShiny={};
    for(const m of s.mons){
      const d=s.dex[m.id]??={caught:0,n:0};
      d.caught++;s.seen[m.id]=true;
      if(m.shiny)d.shiny=s.seenShiny[m.id]=true;else d.n=1;
    }
    s.tradeWish=[{id:25,shiny:true},{id:7,shiny:false}];
    Mega.rankBack();g.save();
    const send=Worker.prototype.postMessage,get=browser.storage.local.get;
    window.stats718={minutes:[],reads:0,writes:0,actions:0};
    Worker.prototype.postMessage=function(m,...a){
      if(m?.raw&&Number.isFinite(m.minutes)){
        if(stats718.simulateFailure){
          stats718.simulateFailure=false;
          queueMicrotask(()=>this.dispatchEvent(new MessageEvent('message',{data:{error:'暂时无法计算'}})));
          return;
        }
        stats718.minutes.push(m.minutes);
      }
      return send.call(this,m,...a);
    };
    browser.storage.local.get=async function(key){
      if(key==='pcpMarket221Idle')stats718.reads++;
      return get.call(this,key);
    };
  });
}
async function run(browser,width){
  await setup(browser,width,async p=>{
    p.setDefaultTimeout(10000);
    if(script){
      // Exercise the unmodified export with its own IndexedDB and blob workers.
      await seed(p);
      await p.evaluate(()=>{delete window.browser});
      await p.addScriptTag({path:path.resolve(script)});
      await p.waitForFunction(()=>window.__PCP_USERSCRIPT_3015_STABLE__&&window.__pcpFastSave?.(['stats'])?.stats);
    }
    const panel=p.locator(section+' > div'),open=p.locator(section+' > button');
    const next=panel.locator('[data-preview-seg=next]'),back=panel.locator('[data-preview-seg=prev]');
    const q=panel.getByLabel('名字或图鉴编号'),color=panel.getByLabel('全部颜色',{exact:true});
    const shot=async label=>{
      if(process.env.PCP_SHOTS)await p.screenshot({path:path.join(process.env.PCP_SHOTS,[engine,width,'npc718',label].join('-')+'.png'),animations:'disabled'});
    };
    const hit=async loc=>loc.evaluate(n=>{
      const r=n.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2;
      const top=document.elementFromPoint(x,y);
      return {x,y,visible:r.width>0&&r.height>0&&r.left>=0&&r.right<=innerWidth+1&&
        r.top>=0&&r.bottom<=innerHeight+1&&n.contains(top),blocked:top?.closest('[data-pcp]')?.dataset.pcp||top?.tagName};
    });
    const tap=async loc=>{
      if(baseline)await loc.scrollIntoViewIfNeeded();
      const pos=await hit(loc);assert.ok(pos.visible,JSON.stringify(pos));await p.touchscreen.tap(pos.x,pos.y);
    };
    await p.evaluate(()=>visit515('trade'));
    const tab=p.locator('#trade-root [data-ot-tab="1"]').first();
    await tab.waitFor();await tab.click();await open.waitFor();
    await p.evaluate(()=>{
      const key=real440.CONFIG.SAVE_KEY,set=Storage.prototype.setItem;
      window.before718=localStorage.getItem(key);
      Storage.prototype.setItem=function(k,v){if(k===key)stats718.writes++;return set.call(this,k,v)};
      document.querySelector('#trade-root').addEventListener('click',()=>stats718.actions++);
    });
    await shot('collapsed');
    const first=await hit(open);
    if(!baseline)assert.ok(first.visible,JSON.stringify(first));
    await tap(open);await next.waitFor();await shot('open');
    assert.equal(await panel.evaluate(n=>n.scrollWidth<=n.clientWidth+1),true);
    assert.ok(await panel.locator('img[data-id]').count()<=15);
    await color.selectOption({index:1});await q.fill('25');
    await tap(next);await panel.getByText(/第 2\/16 段/).waitFor();
    assert.equal(await q.inputValue(),'25');
    await tap(back);await panel.getByText(/仅模拟 NPC/).waitFor();
    const times=[];
    for(let i=0;i<5;i++){
      await tap(open);await panel.waitFor({state:'hidden'});
      const elapsed=await p.evaluate(sel=>new Promise(res=>{
        const root=document.querySelector(sel),t=performance.now();
        const mo=new MutationObserver(()=>{
          if(!root.querySelector('[data-preview-seg=next]'))return;
          mo.disconnect();res(performance.now()-t);
        });
        mo.observe(root,{childList:true,subtree:true});
        root.querySelector('button').click();
      }),section);
      times.push(elapsed);
      if(baseline){await color.selectOption({index:1});await q.fill('25')}
      assert.equal(await q.inputValue(),'25');assert.equal(await color.evaluate(x=>x.selectedIndex),1);
    }
    await shot('reopen');
    if(!baseline){
      const jump=panel.getByLabel('跳到预报时段（北京时间）'),head=panel.locator('.pcp-npc-time');
      assert.equal(await jump.locator('option').count(),16);
      const anchor=await jump.evaluate(el=>el.options[0].textContent.slice(-5));
      const pos=await hit(jump);
      assert.ok(pos.visible,JSON.stringify(pos));
      await jump.evaluate(el=>el.click());
      await p.evaluate(()=>{stats718.simulateFailure=true});
      await jump.selectOption({index:8});
      const retry=panel.locator('[data-npc-status] button');
      await retry.waitFor();await shot('failure');
      assert.ok((await hit(retry)).visible);
      assert.equal(await jump.evaluate(el=>el.selectedIndex),8);
      for(const selector of ['.pcp-npc-time','.pcp-npc-list','.pcp-npc-watch','[data-market-paging]'])
        assert.ok(await panel.locator(selector).isHidden(),selector+' should not offer stale results');
      await jump.selectOption({index:0});
      await retry.waitFor({state:'hidden'});
      assert.ok(await panel.locator('.pcp-npc-watch').isVisible());
      assert.equal(await q.inputValue(),'25');
      await jump.selectOption({index:8});
      await head.filter({hasText:'第 9/16 段'}).waitFor();
      assert.equal(await jump.evaluate(el=>el.selectedOptions[0].textContent),'明天 '+anchor);
      assert.ok((await head.innerText()).includes(anchor));
      const alert=await panel.locator('[data-wish-next]').innerText();
      if(/ (?:上架|下架)$/.test(alert))assert.match(alert,/^(明天|后天) /);
      assert.equal(await q.inputValue(),'25');assert.equal(await color.evaluate(x=>x.selectedIndex),1);
      assert.equal(await panel.locator('[data-wish-scope]').getAttribute('data-wish-scope'),'wishes');
      assert.ok(await panel.evaluate(n=>n.scrollWidth<=n.clientWidth+1));
      assert.ok((await hit(jump)).visible);
      const measure=()=>panel.evaluate(el=>{
        const bar=el.querySelector('[data-market-paging]'),buttons=[...bar.querySelectorAll('button')];
        const box=el.closest('[data-pcp=market72]').getBoundingClientRect();
        const offer=el.querySelector('[data-npc-state]')?.getBoundingClientRect();
        return {line:new Set(buttons.map(b=>b.offsetTop)).size,first:offer?Math.round(box.bottom-offer.top):null,
          count:bar.querySelector('span').textContent,
          minHeight:Math.min(...buttons.map(b=>b.offsetHeight)),spill:bar.scrollWidth-bar.clientWidth};
      });
      const checkLayout=async label=>{
        const layout=await measure();
        console.log('NPC paging',width,label,JSON.stringify(layout));
        await shot(label);
        assert.equal(layout.line,1,JSON.stringify(layout));
        assert.ok(layout.spill<=1&&layout.minHeight>=32,JSON.stringify(layout));
        if(layout.first!=null)assert.ok(layout.first>=24,JSON.stringify(layout));
        return layout;
      };
      await checkLayout('tomorrow');
      const scope=panel.locator('[data-wish-scope]'),paging=panel.locator('[data-market-paging]');
      const jobs=await p.evaluate(()=>stats718.minutes.length);
      await q.fill('');await color.selectOption({index:0});await tap(scope);
      assert.equal(await scope.getAttribute('data-wish-scope'),'all');
      assert.match((await checkLayout('all')).count,/^全部 \d+ 条 · 1\/\d+/);
      await tap(paging.getByText('下页',{exact:true}));
      assert.match((await measure()).count,/ · 2\//);
      await tap(scope);
      assert.equal(await scope.getAttribute('data-wish-scope'),'wishes');
      assert.equal(await jump.evaluate(el=>el.selectedIndex),8);
      await color.selectOption({index:1});await q.fill('25');
      assert.equal(await p.evaluate(()=>stats718.minutes.length),jobs,'scope and pagination reuse the selected forecast');
      await jump.selectOption({index:15});
      await head.filter({hasText:'第 16/16 段'}).waitFor();
      assert.ok(await next.isDisabled());
      await jump.selectOption({index:0});
      await head.filter({hasNotText:'/16 段'}).waitFor();
      assert.ok(await back.isDisabled());
      assert.equal(await jump.evaluate(el=>el.selectedIndex),0);
      assert.equal(await q.inputValue(),'25');
    }
    const stats=await p.evaluate(()=>({...stats718,same:localStorage.getItem(real440.CONFIG.SAVE_KEY)===before718}));
    assert.equal(stats.writes,0);assert.equal(stats.actions,0);assert.ok(stats.same);
    assert.deepEqual(stats.minutes,Array(baseline?7:4).fill(180));
    assert.equal(stats.reads,script?0:baseline?6:1,'extension mock reads only');
    await tap(open);await p.evaluate(()=>visit515('team'));
    await open.waitFor({state:'detached'});
    console.log('PASS',engine,width,'NPC718',JSON.stringify(stats),'button center',Math.round(first.y),'reopen median ms',times.sort((a,b)=>a-b)[2].toFixed(2));
  },seed);
}
(async()=>{
  const browser=await play[engine].launch({headless:true});
  try{for(const w of process.env.WIDTH718?[+process.env.WIDTH718]:[390,820,1280])await run(browser,w)}
  finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
