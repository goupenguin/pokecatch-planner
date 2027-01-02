'use strict';
// Real worker and DOM. Browser uses only an offline synthetic snapshot.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const pw=require(process.env.PCP_PLAYWRIGHT||'playwright');
const {observe,roster,visit,frozen}=require('./planner879.bench.cjs');
const root=path.resolve(process.env.PCP_PANEL879||'chrome');
const version=JSON.parse(fs.readFileSync(path.join(root,'manifest.json'),'utf8')).version;
async function run(engine,blocked){
  const browser=await pw[engine].launch({headless:true});
  const errors=[];
  try{
    const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,timezoneId:'Asia/Shanghai'});
    page.setDefaultTimeout(15000);
    page.on('pageerror',e=>errors.push(e.message));
    await page.route('**/*',r=>{
      const url=new URL(r.request().url()),file=path.join(root,url.pathname);
      if(url.origin==='http://localhost'&&/^\/(?:data\/)?[\w.-]+$/.test(url.pathname)&&fs.existsSync(file))return r.fulfill({path:file});
      return r.abort();
    });
    await page.addInitScript(observe,frozen);
    await page.addInitScript(({snap,version,blocked})=>{
      window.snap879=snap;
      window.browser={runtime:{id:'offline',getURL:x=>location.origin+'/'+x,getManifest:()=>({version}),sendMessage:async()=>({}),onMessage:{addListener(){}}},
        storage:{local:{get:async()=>({pcpSnap:structuredClone(snap)}),set:async()=>{},remove:async()=>{}},onChanged:{addListener(){}}}};
      const NativeWorker=window.Worker;
      window.started879=0;window.stopped879=0;window.delivered879=[];
      window.failed879=0;
      window.Worker=class extends NativeWorker{
        constructor(...args){if(blocked)throw Error('worker unavailable');super(...args)}
        postMessage(m,...rest){if(m.t==='megaGuide879'){
          this.guide=true;started879++;
          this.addEventListener('message',({data})=>{
            if(data?.t!==m.t)return;
            if(data.plan)delivered879.push(data.plan);else failed879++;
          });
        }
        return super.postMessage(m,...rest)}
        terminate(){if(this.guide){this.guide=false;stopped879++}return super.terminate()}
      };
    },{snap:roster(480),version,blocked});
    await page.goto('http://localhost/planner.html');
    await page.waitForFunction(()=>window.boot879?.frame);
    await page.evaluate(visit,'raids');
    const click=await page.evaluate(visit,'megashiny630');
    const state=()=>page.evaluate(()=>({running:started879-stopped879,starts:started879,
      busy:!!document.querySelector('.msg630-guide [aria-busy=true]'),selected:document.querySelector('[data-msg630][aria-pressed=true]')?.dataset.msg630}));
    const wait=()=>page.locator('.msg630-calc').waitFor();
    const choose=id=>page.evaluate(id=>document.querySelector('[data-msg630="'+id+'"]').click(),id);
    const compare=async()=>{
      const values=await page.evaluate(blocked=>{
        const id=+document.querySelector('[data-msg630][aria-pressed=true]').dataset.msg630;
        const dummy=document.createElement('div');
        // Use a distinct dataset identity to force a fresh synchronous solve.
        const expected=PCMegaShinyGuide630.render(dummy,structuredClone(snap879),{...PCP_APP.data()},PCC,{selectedBid:id});
        const plan=document.querySelector('#megashiny630-root')._guide630.plans.get(id);
        if(!blocked&&plan!==delivered879.at(-1))throw Error('missing worker result');
        const actual=document.querySelector('.msg630-guide article');
        return [actual.textContent,dummy.querySelector('article').textContent,actual.querySelectorAll('.msg630-team img').length,plan,expected,failed879];
      },blocked);
      assert.deepEqual(values[3],values[4]);assert.equal(values[5],0);
      assert.equal(values[0],values[1]);assert.equal(values[2],6);
    };
    if(!blocked){
      const initial=await state();
      assert.equal(initial.starts,1,'first trial must run in a worker');
      assert.equal(initial.busy,true);
      // Change target before delivery. A result for the previous selection
      // must never overwrite the active one.
      await choose(71501);
      await page.locator('[data-msg630="73821"]').focus();
      await page.keyboard.press('Enter');
      const switching=await state();
      assert.equal(switching.running,1);assert.equal(switching.selected,'73821');
      await wait();await compare();
      const ready=await state();assert.equal(ready.running,0);
      assert.equal(await page.evaluate(()=>document.activeElement.dataset.msg630),'73821');
      await page.evaluate(()=>{
        snap879.money=12345;
        PCP_APP.setSnap(structuredClone(snap879),'manual');
        PCP_APP.render();
      });
      await page.waitForTimeout(200);
      assert.deepEqual(await state(),ready,'wallet changes must not restart the job');
      await choose(73821);await wait();assert.deepEqual(await state(),ready);
      await page.evaluate(()=>{
        snap879.mons[0].l=100;
        snap879.mons[0].r=5;
        PCP_APP.setSnap(structuredClone(snap879),'manual');
      });
      await page.waitForFunction(n=>window.started879>n,ready.starts);
      await wait();await compare();
      await choose(77191);await page.evaluate(visit,'rem');
      assert.equal((await state()).running,0);
      await page.evaluate(visit,'home');await page.evaluate(visit,'raids');
      await page.evaluate(visit,'megashiny630');await wait();
      await page.evaluate(()=>{
        snap879.seed={id:601,since:700};snap879.mons=snap879.mons.slice(0,60);
        PCP_APP.setSnap(structuredClone(snap879),'manual');
      });
      await page.waitForFunction(()=>document.querySelector('.msg630-guide [aria-busy=true]'));
      await wait();await compare();
    }else{await wait();await compare()}
    await page.locator('.msg630-calc').click();
    await page.waitForFunction(()=>document.querySelector('#main[data-page=bosscalc] #bc584-root'));
    assert.equal((await state()).running,0);
    assert.equal(await page.evaluate(()=>saveWrites879),0);
    assert.deepEqual(errors,[]);
    console.log('PASS',engine,blocked?'blocked fallback':'switch, result equality, new roster, cancellation and trainer change','first interactive',click.toFixed(1),'ms');
  }finally{await browser.close()}
}
(async()=>{for(const engine of process.argv.slice(2).length?process.argv.slice(2):['chromium','firefox']){
  await run(engine,false);await run(engine,true);
}})().catch(e=>{console.error(e);process.exitCode=1});
