'use strict';
// Offline planner with the real workers, disposable synthetic players and isolated storage.
const fs=require('node:fs'),assert=require('node:assert/strict'),pw=require(process.env.PCP_PLAYWRIGHT||'playwright');
const engine=process.env.ENGINE407||'chromium',width=Number(process.argv[2])||390,height=width===390?844:width===820?1180:800;
const shot=tag=>'dist/vx635-'+engine+'-'+width+'-'+tag+'.png';
async function check(){
  const browser=await pw[engine].launch({headless:true});
  const page=await browser.newPage({viewport:{width,height},hasTouch:true,timezoneId:'Asia/Shanghai'});
  const errors=[];
  page.on('pageerror',err=>errors.push(err.message));
  page.setDefaultTimeout(14000);
  try{
    await page.context().route('**/*',r=>{
      const u=new URL(r.request().url()),file='chrome'+u.pathname;
      if(u.origin==='http://localhost'&&/^\/(?:data\/)?[\w.-]+$/.test(u.pathname)&&fs.existsSync(file))return r.fulfill({path:file});
      return r.abort();
    });
    await page.addInitScript(version=>{
      const callbacks=[],store=window.saved635={};
      window.browser={runtime:{id:'vx635',getURL:p=>location.origin+'/'+p,getManifest:()=>({version}),sendMessage:async()=>({}),onMessage:{addListener(){}}},
        storage:{local:{get:async()=>({...store}),set:async d=>{Object.assign(store,d);for(const fn of callbacks)fn(Object.fromEntries(Object.entries(d).map(([k,v])=>[k,{newValue:v}])),'local')},remove:async()=>{}},onChanged:{addListener(fn){callbacks.push(fn)}}}};
      window.jobs635=[];
      window.Worker=class extends Worker{
        constructor(...args){super(...args);
          this.addEventListener('error',ev=>console.error('worker',args[0],ev.message));
          this.addEventListener('message',ev=>{if(ev.data?.t==='fail')console.error('worker failure',ev.data.err)});
        }
        postMessage(d,...args){
        if(d?.kind==='tower'&&d.invest)jobs635.push([d.target635,!!d.reuse635]);
        return super.postMessage(d,...args);
      }};
    },require('../chrome/manifest.json').version);
    await page.goto('http://localhost/planner.html');
    await page.waitForFunction(()=>window.PCP_APP?.data()?.endgame565&&PCP_APP.data().moves);
    await page.evaluate(()=>{
      const week=PCT.weekKey(),day=PCP.ugDate();
      const ids=[717,384,483,48701,250,382,644,150,6,9,3,149,248,376,445,635,706,94,144,145,146,248,381,380,254,384,150,445,260,94];
      const mons=ids.map((id,j)=>({uid:'a'+j,id,level:j%4===0?100:55+j,rank:j%4===0?5:2,shiny:j%3===0}));
      const raw={trainer:{id:635,since:11},lastTick:Date.now(),autoSwitch:false,mons,team:mons.slice(0,6).map(m=>m.uid),
        adv:{chapter:83,unlocked:101,badges:['Maître Hoenn','Maître Kalos']},travel:{to:['johto','hoenn','sinnoh','unova','kalos']},
        tower:{top:219,best:{week,floor:12},paid:{[week]:12}},candy:{played:day,runs:1},items:{'rare-candy':25,'exp-candy-big':45},
        under:{day,sent:0,used:{},slots:[],gems:{}},updatedAt:Date.now()};
      window.update635=(id=635,autoSwitch=false,record=12)=>{
        const s=PCP.slim({...raw,autoSwitch,trainer:{id,since:11},tower:{...raw.tower,best:{week,floor:record}}});
        s.program8={day,candy:'ghost',bloc:{boss:71,taste:'atk'}};
        PCP_APP.setSnap(s,'manual');
      };
      update635();
    });
    const tab=async name=>{
      const target=page.locator('#tabs [data-t="'+name+'"],[data-t="'+name+'"]:visible').first();
      await target.waitFor({state:'visible',timeout:3000});await target.click();
    };
    await tab('tower');
    const input=page.locator('[data-tower-goal635]'),warn=page.locator('[data-switch635]'),go=page.locator('[data-apply-goal635]');
    page.on('console',m=>{if(m.text().startsWith('worker'))console.log(m.text())});
    const goal=async n=>{
      await page.waitForFunction(t=>{let v=document.querySelector('[data-pcp=training140]')?.textContent;return v?.includes('冲击 '+t+' 层')||v?.includes('本轮未算完')},n);
      assert.ok((await page.locator('[data-pcp=training140]').textContent()).includes('冲击 '+n+' 层'));
    };
    await goal(22);assert.equal(await input.inputValue(),'22');
    assert.equal(await warn.count(),1);assert.match(await warn.textContent(),/自动替换/);
    await input.fill('0');await go.click();assert.match(await page.locator('[data-pcp=goals635]').innerText(),/整数/);
    await input.fill('105');await go.click();await goal(105);
    await page.waitForTimeout(240);
    assert.equal(await input.inputValue(),'105');
    const jobs=await page.evaluate(()=>jobs635);
    assert.deepEqual(jobs,[[22,false],[105,true]]);
    const shape=await page.evaluate(()=>{
      const n=document.querySelector('[data-pcp=goals635]'),targets=[...n.querySelectorAll('input,button')].map(x=>x.getBoundingClientRect());
      return {overflow:n.scrollWidth-n.clientWidth,visible:targets.every(r=>r.x>=0&&r.width>25&&r.right<=innerWidth+1&&r.bottom<=innerHeight),
        matches:targets.every((r,i)=>targets.every((q,j)=>i===j||r.bottom<=q.y||r.y>=q.bottom||r.right<=q.x||r.x>=q.right))};
    });
    assert.deepEqual(shape,{overflow:0,visible:true,matches:true});
    await page.screenshot({path:shot('tower')});
    await page.getByLabel('目标增加十层').click();await goal(115);
    await page.getByLabel('目标减少十层').click();await goal(105);
    assert.equal((await page.evaluate(()=>jobs635)).length,3,'returning to the same goal must hit cache');
    await page.evaluate(()=>update635(635,true));await warn.waitFor({state:'detached'});await goal(105);
    await tab('candy');await page.locator('[data-graduate403]').first().waitFor({state:'attached'});
    assert.equal(await warn.count(),0);
    await page.evaluate(()=>update635());await warn.waitFor();assert.equal(await warn.count(),1);
    await page.screenshot({path:shot('candy')});
    await tab('bloc');await page.waitForFunction(()=>document.querySelector('#main')?.dataset.page==='bloc');assert.equal(await warn.count(),0);
    await tab('tower');await goal(105);
    await page.locator('[data-reset-goal635]').click();await goal(22);
    await page.evaluate(()=>update635(635,false,13));await goal(23);
    await input.fill('121');await input.press('Enter');await goal(121);
    await page.evaluate(()=>update635(636,false,16));await goal(26);
    assert.equal(await input.inputValue(),'26');assert.equal(await page.locator('[data-pcp=goals635]').count(),1);
    assert.deepEqual(errors,[]);
    console.log('PASS',engine,width,'goal, rerank, reuse, enter, reset, record change, switch, scope and owner');
  }catch(e){
    console.error(errors.slice(-3),await page.locator('body').innerText().then(t=>t.slice(0,600)));
    await page.screenshot({path:shot('failed')});throw e;
  }finally{await browser.close()}
}
check().catch(e=>{console.error(e);process.exitCode=1});
