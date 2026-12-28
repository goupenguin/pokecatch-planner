'use strict';
const assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs');
const play=require(process.env.PCP_PLAYWRIGHT||'playwright');
const D=Object.fromEntries('live endgame565 ug species xp taste whole403 dex story evo bloc moves boss'.split(' ').map(k=>[k,require('../chrome/data/'+k+'.json')]));
const dir=process.env.PCP_SHOTS641||'dist/qa641';
fs.mkdirSync(dir,{recursive:true});
async function test(browser,name,w,h){
 const page=await browser.newPage({viewport:{width:w,height:h},hasTouch:true});
 try{
  const errs=[];
  page.on('pageerror',err=>errs.push(err.message));
  await page.route('**/*',r=>r.request().isNavigationRequest()?r.fulfill({contentType:'text/html',body:'<!doctype html><meta charset="utf-8"><main id="main"><section id="hub" class="card"></section></main>'}):r.fulfill({contentType:'image/svg+xml',body:'<svg xmlns="http://www.w3.org/2000/svg"/>'}));
  await page.goto('https://planner.test/');
  await page.addStyleTag({path:'chrome/style.css'});
  for(const f of ['core','calc','planner-store569','vx570-ui','endgame-view565'])await page.addScriptTag({path:path.resolve('chrome',f+'.js')});
  await page.evaluate(d=>{
    PCC.setData(d);
    const entries=d.endgame565.cores.filter(t=>t[4]?.length&&PCC.gemTier(t[0])!=null).slice(0,4);
    const mons=entries.map(([i,s,plus],n)=>({u:'case-'+n,i,s,l:75,r:5,w:'box',x:0,taste:{up:{[plus]:25}}}));
    const snap={seed:{id:'qa-641',since:1},story:{unlocked:100,badges:['Maître Kalos']},travelTo:['kanto','johto','hoenn','sinnoh','unova','kalos'],mons,items:{'rare-candy':25},under:{gems:{}}};
    const opts={todayCandy:entries[1][4][0],name:id=>d.species.sp[id].n};
    window.orders645=[];opts.onQueue=order=>orders645.push(order);
    window.draw641=(s=snap)=>PCEndgameView565.render(document.querySelector('#hub'),s,d,opts);
    window.home641=()=>PCP_UI570.dailyCockpit(snap,d,opts);
    window.next641=()=>{
      const x=PCP_UI570.trainingQueue641(PCEndgameView565.summarize(snap,d,PCC,opts),snap).rows[0].x;
      draw641({...snap,mons:mons.map(m=>m.u===x.m.u?{...m,l:100}:m),items:{'rare-candy':0}});
    };
    draw641();
  },D);
  const card=page.locator('[data-roi570]'),first=card.locator('[data-slot641="1"]'),second=card.locator('[data-slot641="2"]');
  const label=box=>box.locator('[title]').first().getAttribute('title');
  const click=async (box,op)=>box.locator('[data-action641="'+op+'"]').first().click();
  const top=await label(first),alt=await label(second);
  assert.notEqual(top,alt);
  assert.match(await first.innerText(),/材料够/);
  assert.doesNotMatch(await second.innerText(),/材料够/);
  assert.match(await second.innerText(),/扣除前一只后/);
  await click(second,'pin');
  assert.equal(await label(first),alt);
  assert.match(await first.innerText(),/已置顶/);
  assert((await page.evaluate(()=>home641())).includes(alt.replace(/^(异色|普通) /,'')));
  await page.evaluate(()=>draw641());
  assert.equal(await label(first),alt);
  await click(first,'skip');
  assert.notEqual(await label(first),alt);
  await card.locator('[data-fold631="pending641"] summary').click();
  await click(card,'restore');
  assert.equal(await label(first),alt);
  await click(card,'pause');
  assert.equal(await card.locator('[data-slot641]').count(),0);
  assert.match(await page.evaluate(()=>home641()),/队列已暂停/);
  await click(card,'resume');
  await card.locator('[data-fold631="options641"] summary').click();
  assert.equal(await page.evaluate(()=>orders645.at(-1)),null);
  await click(card,'follow');
  assert.equal(await page.evaluate(()=>orders645.at(-1)?.targets?.length),2);
  const skipId=await page.evaluate(()=>orders645.at(-1).targets[0].id);
  await click(first,'skip');
  assert.deepEqual(await page.evaluate(()=>orders645.at(-1).skip),[skipId]);
  assert(!(await page.evaluate(()=>orders645.at(-1).targets.map(t=>t.id))).includes(skipId));
  const hidden=card.locator('[data-fold631="pending641"]');
  if(!await hidden.evaluate(n=>n.open))await hidden.locator('summary').click();
  await click(card,'restore');
  assert.deepEqual(await page.evaluate(()=>orders645.at(-1).skip),[]);
  assert.equal(await page.evaluate(()=>orders645.at(-1).targets[0].id),skipId);
  await click(card,'pause');
  assert.equal(await page.evaluate(()=>orders645.at(-1)),null);
  await click(card,'resume');
  assert.equal(await page.evaluate(()=>orders645.at(-1)?.targets?.length),2);
  await click(card,'one');
  assert.equal(await page.evaluate(()=>orders645.at(-1)?.targets?.length),1);
  await page.screenshot({path:path.join(dir,name+'-follow-'+w+'.png')});
  await click(card,'unfollow');
  assert.equal(await page.evaluate(()=>orders645.at(-1)),null);
  assert.equal(await second.count(),0);
  await click(card,'ug');
  assert.match(await card.innerText(),/地下优先/);
  assert.equal(await label(first),alt);
  await click(card,'two');
  await card.locator('[data-fold631="options641"] summary').click();
  assert.equal(await card.count(),1);
  const check=async()=>assert(await card.evaluate(n=>[document.documentElement,n,...n.querySelectorAll('button')].every(e=>!e.clientWidth||e.scrollWidth<=e.clientWidth+1)));
  await check();
  await page.evaluate(()=>window.scrollTo(0,0));
  await page.screenshot({path:path.join(dir,name+'-'+w+'.png')});
  await page.evaluate(()=>next641());
  assert.match(await card.innerText(),/已练好 1 \/ 2/);
  assert.equal(await second.count(),0);
  await check();
  assert.deepEqual(errs,[]);
  console.log('PASS queue controls, reserve, privacy, layout',name,w,h);
 }finally{await page.close()}
}
(async()=>{for(const name of ['chromium','firefox']){
 const browser=await play[name].launch({headless:true});
 try{for(const [w,h] of [[390,844],[820,1180],[1280,800]])await test(browser,name,w,h)}
 finally{await browser.close()}
}})().catch(e=>{console.error(e);process.exitCode=1});
