'use strict';
const assert=require('node:assert/strict'),path=require('node:path');
const pw=require(process.env.PCP_PLAYWRIGHT||'playwright'),setup=require('./heat515.ui.cjs');
const engine=process.env.ENGINE407||'chromium',script=process.env.PCP_USER721;
process.env.REF515=script?'off':'working';
assert.ok(['06354','0640'].includes(require('./client673.cjs').selected?.id),'pinned tower client required');
async function prepare(p){
  await p.evaluate(()=>{
    document.querySelectorAll('.title-fx,#title-screen').forEach(n=>n.remove());
    document.body.classList.remove('titled');
    localStorage.setItem('pcpHudMini','1');
    const {Game:g,Tower:t}=real440,s=g.S;
    s.mons=[1,2,3,5,6,7,8].map((id,j)=>({...g.makeMon(id,50,{shiny:false}),uid:'m'+j}));
    s.team=s.mons.slice(0,6).map(m=>m.uid);s.lastTick=Date.now();
    s.adv.badges.push('Maître Hoenn');
    t.newRun();g.save();
    const post=Worker.prototype.postMessage;
    window.obs721={queries:0,answers:0,actions:0,leak:false};
    const watched=new WeakSet();
    Worker.prototype.postMessage=function(m,...args){
      if(m?.type==='tower721'){
        obs721.queries++;
        if(!watched.has(this)){
          watched.add(this);
          this.addEventListener('message',({data})=>{
            if(data.type!=='tower721')return;
            obs721.answers++;
            if(/"(?:uid|src|seed|trainer|mons|save|dexShiny)":/.test(JSON.stringify(data)))obs721.leak=true;
          });
        }
      }
      return post.call(this,m,...args);
    };
    document.addEventListener('click',e=>{if(e.target.closest('[data-tw-go],[data-tw-quit],[data-tw-follow]'))obs721.actions++},true);
  });
}
async function test(browser,width){
  await setup(browser,width,async p=>{
    p.setDefaultTimeout(8500);
    if(script){
      await prepare(p);await p.evaluate(()=>{delete window.browser});await p.addScriptTag({path:path.resolve(script)});
      await p.waitForFunction(()=>window.__PCP_USERSCRIPT_3015_STABLE__&&window.__pcpFastSave?.(['stats'])?.stats);
    }
    const shot=async label=>p.screenshot({path:path.join(process.env.PCP_SHOTS||'dist',[engine,width,'tower721',label].join('-')+'.png'),animations:'disabled'});
    const host=p.locator('[data-pcp=tower-advice]'),fold=host.locator('[data-floor721]'),head=fold.locator('summary');
    const save=()=>p.evaluate(()=>localStorage.getItem(real440.CONFIG.SAVE_KEY));
    const names=()=>fold.locator('div img').evaluateAll(nodes=>nodes.map(n=>Number(n.src.match(/(\d+)\.png$/)[1])));
    const expected=()=>p.evaluate(()=>real440.Tower.team().map(uid=>real440.Tower.runMon(uid).id));
    const tap=async loc=>{
      const pos=await loc.evaluate(n=>{
        const r=n.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2,el=document.elementFromPoint(x,y);
        return {x,y,ok:r.left>=0&&r.right<=innerWidth+1&&r.top>=0&&r.bottom<=innerHeight&&n.contains(el),block:el?.tagName};
      });
      assert.ok(pos.ok,JSON.stringify(pos));await p.touchscreen.tap(pos.x,pos.y);
    };
    try{
      await p.evaluate(()=>{
        const a=real440;
        a.Screens.team.leave?.();window.current515='tower';
        a.App.refresh=()=>a.Screens.tower.render();
        document.querySelectorAll('.screen').forEach(n=>n.classList.toggle('active',n.id==='screen-tower'));
        a.Screens.tower.init?.();a.Screens.tower.enter?.();a.Screens.tower.render();
      });
      await head.waitFor();await p.waitForTimeout(400);await shot('closed');
      const before=await save();
      assert.equal(await p.evaluate(()=>obs721.queries),0);
      await tap(head);
      await fold.locator('img').first().waitFor();
      assert.deepEqual(await names(),[...await expected(),7]);
      assert.match(await head.textContent(),/可上场 6 只 · 后备 1 只/);
      assert.equal(await host.evaluate(n=>n.scrollWidth<=n.clientWidth+1),true);
      await shot('open');assert.equal(await save(),before);
      await tap(head);await tap(head);
      assert.equal(await p.evaluate(()=>obs721.queries),1,'reopening must not unpack again');
      await p.evaluate(()=>{
        const {Tower:t,Game:g}=real440;t.runMon(t.team()[0]).hp=0;g.save();
      });
      await p.waitForFunction(()=>document.querySelector('[data-floor721] summary')?.textContent.includes('后备 0 只'));
      assert.deepEqual(await names(),await expected());assert.equal((await names()).at(-1),7);
      assert.match(await fold.innerText(),/已倒下 1 只/);await shot('knockout');
      await p.evaluate(()=>{const {Tower:t,Game:g}=real440;t.run().floor=35;g.save()});
      await p.waitForFunction(()=>document.querySelector('[data-floor721] summary')?.textContent.includes('可上场 0 只'));
      assert.equal((await names()).length,0);assert.match(await fold.innerText(),/低于/);
      await p.evaluate(()=>{const {Game:g}=real440;g.S.tower.run=null;g.save();real440.Screens.tower.render()});
      await fold.waitFor({state:'detached'});
      const obs=await p.evaluate(()=>obs721);assert.equal(obs.actions,0);assert.equal(obs.leak,false);assert.equal(obs.answers,obs.queries);
      await p.evaluate(()=>visit515('team'));await host.waitFor({state:'detached'});
      console.log('PASS',engine,width,JSON.stringify(obs));
    }catch(e){console.log(await p.evaluate(()=>[obs721,document.querySelector('#tower-root')?.innerText.slice(0,620)]));await shot('error');throw e}
  },prepare);
}
(async()=>{
 const browser=await pw[engine].launch({headless:true});
 try{for(const width of process.env.WIDTH721?[+process.env.WIDTH721]:[390,820,1280])await test(browser,width)}
 finally{await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
