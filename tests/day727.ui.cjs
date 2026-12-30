'use strict';
// Offline planner only. The roster, date, inventory and manual wish are fixtures.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const play=require(process.env.PCP_PLAYWRIGHT||'playwright');
const {prepare699}=require('./slim699.ui.cjs');
const engine=process.env.ENGINE407||'chromium',shots=process.env.PCP_SHOTS,base=!!process.env.DAY727_BASE;
async function run(browser,width,height){
  const {page,load,fixture,errors}=await prepare699(browser,width,height);
  const p=await load();
  page.on('console',msg=>{if(msg.type()==='error'&&/TypeError|ReferenceError/.test(msg.text()))errors.push(msg.text().slice(0,360))});
  const click=async sel=>p.locator(sel).first()[width<1000?'tap':'click']();
  const render=async name=>{
    await p.waitForFunction(name=>document.querySelector('main')?.dataset.page===name&&!document.querySelector('main').inert||
      document.querySelector('main>.warn')?.innerText.includes('出错了'),name);
    assert.equal(await p.locator('main>.warn').filter({hasText:'出错了'}).count(),0);
    await p.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))));
  };
  const shot=async name=>{
    if(!shots)return;
    fs.mkdirSync(shots,{recursive:true});
    await page.screenshot({path:path.join(shots,[engine,width,'day727',name].join('-')+'.png')});
  };
  const open=async()=>{
    await click('header [data-today2112]');
    await p.locator('dialog[open] [data-today-list]').waitFor();
    const layout=await p.evaluate(()=>{
      const host=document.querySelector('dialog[open]'),b=host.getBoundingClientRect();
      const rows=Array.from(host.querySelectorAll('.route106 button'),el=>el.getBoundingClientRect());
      return b.left>=-1&&b.right<=innerWidth+1&&b.bottom<=innerHeight+1&&b.top>=-1&&
        host.scrollWidth<=host.clientWidth+1&&rows.every((r,i)=>r.height>=40&&(!i||rows[i-1].bottom<=r.top+1));
    });
    assert(layout,'reminder overflow');
  };
  const choose=async tab=>{await click('dialog[open] [data-today-list] [data-t="'+tab+'"]');await render(tab)};
  const go=async tab=>{await click('#tabs [data-t="'+tab+'"]');await render(tab)};
  const read=()=>p.evaluate(()=>({region:document.querySelector('#dex-region')?.value,
    mode:document.querySelector('[data-dex-mode][aria-pressed=true]')?.dataset.dexMode,
    query:document.querySelector('#dex-find')?.value,y:scrollY,rows:document.querySelector('.dex-list')?.textContent.trim().slice(0,55)}));
  const visible=sel=>p.evaluate(sel=>{
    const b=document.querySelector(sel)?.getBoundingClientRect(),nav=document.querySelector('#tabs').getBoundingClientRect();
    return !!b&&b.top>=Math.min(innerHeight,nav.bottom)-2&&b.top<innerHeight-15&&b.width>0;
  },sel);
  try{
    await fixture('normal');await render('home');
    await p.evaluate(base727=>{
      window.cases727=(opt={})=>{
        const s=window.sample699,day=PCP.ugDate();
        const next={...s,under:null,story:{...s.story,badges:[],unlocked:3},raidDaily:null,program8:base727?{day,bosses:{}}:{day},
          mega:{g:{},s:{}},candy:{played:day,runs:2},bloc:{played:day,runs:2},eggs:[],...opt};
        PCP_APP.setSnap(next,'manual');
      };
      cases727({eggs:[{id:1,hatchAt:Date.now()-5000},{id:4,hatchAt:Date.now()+100000}]});
    },base);
    await go('dex');
    await click('[data-dex-mode=normal]');
    await click('.dex-filter699>summary');
    await p.selectOption('#dex-region','johto');
    await p.waitForFunction(()=>document.querySelector('#dex-region').value==='johto');
    await p.waitForTimeout(150);
    if(await p.locator('.dex-filter699').evaluate(n=>n.open))await click('.dex-filter699>summary');
    await p.evaluate(()=>scrollTo({top:770,behavior:'instant'}));await p.waitForTimeout(200);
    const before=await read();
    assert(before.y>200,JSON.stringify(before));
    await open();await shot('list');await choose('breed');
    const egg=await visible('[data-egg-end]');
    await shot('eggs');await go('dex');
    const after=await read();
    console.log('return',engine,width,JSON.stringify({before,after,egg}));
    if(!base){assert(egg);assert(Math.abs(after.y-before.y)<=3);assert.deepEqual({...after,y:before.y},before)}
    await shot('back');
    await p.evaluate(()=>cases727());await open();await choose('dex');
    const gap=await read();
    console.log('direct dex',width,JSON.stringify(gap));
    if(!base){
      assert.equal(gap.mode,'shiny');assert.equal(gap.region,'');assert.equal(gap.query,'');
      assert(await visible('#dex-gaps'));await shot('dex');
      await go('dex');const original=await read();console.log('same tab',original);assert.deepEqual({...original,y:before.y},before);assert(Math.abs(original.y-before.y)<=3);
    }
    await fixture('full');await p.evaluate(()=>cases727());await open();
    const completed=await p.locator('dialog[open] [data-t=dex]').count();
    console.log('completed dex prompts',width,completed);
    if(!base)assert.equal(completed,0);
    await click('dialog[open] [data-dismiss2112]');
    await click('header [data-find218]');
    await p.locator('dialog[open] input[type=search]').fill('老虎机');
    await click('dialog[open] .groupGrid2112 button');await render('casino');
    await p.locator('[data-game2111]').waitFor();
    if(!base){
      await fixture('draw');await open();await choose('raids');
      await p.locator('#dailydet[open]').waitFor();
      assert.match(await p.locator('#dailydet>summary').innerText(),/今日还能捕获 1 只/);
      assert(await visible('#dailydet>summary'));await shot('daily');
      await fixture('done');await open();assert.equal(await p.locator('dialog[open] [data-todo727=daily]').count(),0);
      await click('dialog[open] [data-dismiss2112]');
      await fixture('normal');await p.evaluate(()=>cases727());
      await go('dex');
      await p.evaluate(()=>scrollTo(0,700));await p.waitForTimeout(180);
      await open();await choose('dex');await fixture('empty');await go('dex');
      assert.equal((await read()).y,0,'a different trainer cannot restore the previous scroll');
    }
    assert.equal(await p.evaluate(()=>saveWrites),0);assert.deepEqual(errors,[]);
    console.log('PASS',engine,width,base?'baseline':'day727');
  }catch(err){
    console.error(await p.evaluate(()=>[document.querySelector('main')?.dataset.page,document.querySelector('main')?.inert,
      document.querySelector('main')?.innerText.slice(0,150),document.querySelector('dialog[open]')?.innerText.slice(0,95),
      window.clicks699?.slice(-3),scrollY]),errors);throw err
  }finally{await page.close()}
}
(async()=>{
  const browser=await play[engine].launch({headless:true});
  try{for(const [w,h] of [[390,844],[820,1180],[1280,800]])if(!process.env.DAY727_WIDTH||+process.env.DAY727_WIDTH===w)await run(browser,w,h)}
  finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
