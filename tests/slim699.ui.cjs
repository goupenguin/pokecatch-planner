'use strict';
// Offline planner. The same synthetic team and game clock drive both builds.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const play=require(process.env.PCP_PLAYWRIGHT||'playwright');
const engine=process.env.ENGINE407||'chromium',shots=process.env.PCP_SHOTS,baseline=!!process.env.PCP_BASE699;
const root=path.resolve(process.env.PCP_PANEL699||'chrome'),manifest=JSON.parse(fs.readFileSync(path.join(root,'manifest.json')));
const pages=(process.env.PCP_PAGES699||'mega dex home lv trade raids').split(' ');
async function run(browser,width,height){
  const page=await browser.newPage({viewport:{width,height},deviceScaleFactor:+process.env.PCP_SCALE699||1,hasTouch:width<1000,timezoneId:'Asia/Shanghai'});
  page.setDefaultTimeout(8000);
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.clock.setFixedTime(Date.UTC(2026,11,30,4,15));
  await page.route('**/*',r=>{
    const u=new URL(r.request().url()),file=path.join(root,u.pathname);
    if(u.origin==='http://localhost'&&/^\/(?:data\/)?[\w.-]+$/.test(u.pathname)&&fs.existsSync(file))return r.fulfill({path:file});
    if(process.env.PCP_ICONS699==='1'&&u.origin==='https://pokecatch-online.app'&&r.request().resourceType()==='image'&&!u.search&&
       /^\/assets\/(pokemon\/(shiny\/)?\d+|items\/[\w-]+)\.png$/.test(u.pathname))return r.continue();
    return r.abort();
  });
  await page.addInitScript(version=>{
    const store=window.testStore={};
    window.clicks699=[];document.addEventListener('click',e=>clicks699.push([e.target.tagName,e.target.className,e.clientY,scrollY]),true);
    const write=Storage.prototype.setItem;window.saveWrites=0;
    Storage.prototype.setItem=function(k,v){if(k==='gachamon-save-v1')throw new Error('attempted save write '+(++saveWrites));return write.call(this,k,v)};
    window.browser={runtime:{id:'offline',getManifest:()=>({version}),getURL:p=>location.origin+'/'+p,sendMessage:async()=>({}),onMessage:{addListener(){}}},
      storage:{local:{get:async()=>store,set:async m=>Object.assign(store,m),remove:async()=>{}},onChanged:{addListener(){}}}};
  },manifest.version);
  await page.goto('http://localhost/planner.html');
  await page.waitForFunction(()=>window.PCP_APP?.data()?.capture&&PCP_APP.data().endgame565);
  const fixture=scenario=>page.evaluate(scenario=>{
    const all=Object.keys(PCP_APP.data().species.sp).map(Number);
    const ids=[123,26,6,130,143,80,248,473,461,464,471,131,94,68,1,144,383,382,25,2,129,25,25,445,59,121,123,123,123,1,1,1];
    const s=PCP.slim({trainer:{since:42,id:'offline'},adv:{chapter:0,unlocked:101,node:0,nodes:[{type:'wild',name:'Route 1'}]},
      mons:Array.from({length:scenario==='empty'?0:155},(_,i)=>({id:ids[i]||i+1,level:i%4===0?100:60,rank:i%6,shiny:i%2===0||i>=25&&i<=31,uid:i+1,iv:0.7})),
      team:[1,2,3,4,5,6],wildN:5005,mega:{},elite:{}},{});
    Object.assign(s,{seed:{id:'offline',since:42},wildN:5005,wildGifts:{},buffs:{},dexCaught:[...new Set(s.mons.map(m=>m.i))],dexShiny:[...new Set(s.mons.filter(m=>m.s).map(m=>m.i))],
      items:{'rare-candy':30,'exp-candy-big':20,'mystery-candy':10,'taste-dry':15},rst:{ch:0,node:0,nodes:[{type:'wild',name:'Route 1'}]},
      under:{day:PCP.ugDate(),gems:{},slots:[],next:[],shown:[]},travelTo:['johto','hoenn','sinnoh','unova','kalos'],
      capture505:{on:true,shiny:true,open:Object.keys(PCP_APP.data().species.regions)}});
    s.story.unlocked=101;
    if(scenario==='full'){s.dexCaught=all;s.dexShiny=all}
    if(scenario==='empty')s.seed={id:'other',since:53};
    s.wildPace={owner:PCP.ugOwner(s),at:Date.now(),ms:2000,n:s.wildN};
    window.sample699=s;PCP_APP.setSnap(s,'manual');
  },scenario);
  const jump=async to=>{
    await page.evaluate(to=>postMessage({pcp:'jump',to},location.origin),to);
    await page.waitForFunction(t=>document.querySelector('main')?.dataset.page===t,to.split(':')[0]);
    await page.waitForTimeout(220);
    await page.evaluate(()=>window.scrollTo({top:0,behavior:'instant'}));await page.waitForTimeout(130);
  };
  const shot=async name=>{
    if(shots){fs.mkdirSync(shots,{recursive:true});await page.screenshot({path:path.join(shots,engine+'-'+width+'-'+name+'.png')})}
  };
  const inspect=()=>page.evaluate(()=>{
    const main=document.querySelector('main'),box=b=>b.getBoundingClientRect();
    const visible=b=>b.offsetWidth&&b.offsetHeight&&!b.parentElement.closest('details:not([open])')||
      b.matches('summary')&&b.offsetWidth&&b.offsetHeight&&!b.parentElement.parentElement.closest('details:not([open])');
    const controls=[...main.querySelectorAll('button,summary,select,input,a[href]')].filter(visible);
    const first=controls.filter(b=>box(b).bottom>0&&box(b).top<innerHeight);
    const pos=sel=>Math.round(main.querySelector(sel)?.getBoundingClientRect().top);
    const tags=[...main.children].map(n=>[n.className||n.id||n.tagName,Math.round(box(n).y),Math.round(box(n).height),n.innerText.trim().slice(0,28)]).slice(0,22);
    const rect=b=>{const r=box(b);return [r.x,r.y,r.width,r.height]};
    const nav=[...document.querySelectorAll('header button,header summary,#tabs button')].filter(visible);
    const bounds=nav.map(rect);
    const overlaps=bounds.some(([x,y,w,h],i)=>bounds.slice(i+1).some(([l,t,a,b])=>l<x+w-1&&l+a>x+1&&t<y+h-1&&t+b>y+1));
    return {loaded:[...main.querySelectorAll('img.spr')].filter(el=>el.naturalWidth).length,nav:Math.round(box(document.querySelector('#tabs')).bottom),overlaps,over:document.documentElement.scrollWidth-innerWidth,
      height:document.documentElement.scrollHeight,first:first.length,visible:controls.length,nodes:main.querySelectorAll('*').length,
      dex:pos('#dex-gaps'),tags,body:main.innerText.slice(0,1200)};
  });
  try{
    await fixture('normal');
    for(const key of pages){
      await jump(key);
      if(process.env.PCP_ICONS699)await page.waitForFunction(()=>[...document.images].every(i=>!i.isConnected||i.getBoundingClientRect().top>innerHeight||!i.offsetHeight||i.complete),null,{timeout:7500}).catch(()=>{});
      const stats=await inspect();await shot(key);
      const {tags,body,...numbers}=stats;
      console.log(JSON.stringify({engine,width,key,...numbers}));
      if(shots)fs.writeFileSync(path.join(shots,engine+'-'+width+'-'+key+'.json'),JSON.stringify(stats,null,2));
      assert.ok(stats.body.length>20,key+' empty');
      if(!baseline){assert.ok(stats.over<=1&&!stats.overlaps,key+' '+JSON.stringify(numbers))}
    }
    if(!baseline&&!process.env.PCP_LOOK699){
      const loc=s=>page.locator(s).first(),tap=async s=>{await loc(s)[width<1000?'tap':'click']();await page.waitForTimeout(205)};
      const expand=async key=>{
        const sel='[data-fold="'+key+'"]';
        if(!await loc(sel).evaluate(e=>e.open))await tap(sel+'>summary');
        await loc(sel+'[open]').waitFor();
      };
      if(pages.includes('dex')){
        await jump('dex');
        assert((await inspect()).dex<340,'dex controls visible');
        assert((await loc('.dex-row').boundingBox()).y<height*.7,'sources above fold');
        await tap('[data-dex-mode="shiny"]');await loc('[data-dex-mode="shiny"][aria-pressed=true]').waitFor();
        await tap('[data-dex-mode="both"]');await loc('#dexf').selectOption('spark');await loc('[data-dex-mode="spark"]').waitFor();
        await loc('#dexf').selectOption('held');await loc('[data-dex-mode="held"]').waitFor();
        await tap('[data-dex-mode="normal"]');await tap('[data-dex-done="1"]');
        const input=loc('#dex-find');await input.fill('#006');
        await page.waitForFunction(()=>document.querySelectorAll('.dex-row').length===1);
        assert.match(await loc('.dex-row').innerText(),/喷火龙/);
        await input.fill('');await page.waitForFunction(()=>document.querySelectorAll('.dex-row').length===36);
        await tap('[data-dex-done="0"]');await tap('[data-dex-step="1"]');
        await page.waitForFunction(()=>document.querySelector('.pcp-pager').innerText.includes('2 /'));
        await expand('dex-filter699');await loc('#dex-region').selectOption({index:1});await tap('#dex-priority');
        await loc('#dex-priority[aria-pressed=true]').waitFor();await expand('dex-check699');
        await tap('.check-grid [data-collection=shiny]');await loc('[data-dex-mode="shiny"][aria-pressed=true]').waitFor();
        await expand('dex-filter699');await expand('rotom699');await loc('#rotom-times .rotom-slot').waitFor();
        await expand('collection-advanced');await loc('[data-collection-lazy][data-ready]').waitFor();
        assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth),0);
        console.log('PASS',engine,width,'dex five modes, ID, paging, filters, goals, weather, tools');
      }
      if(pages.includes('mega')){
        await jump('mega');
        const main=await inspect();assert(main.first<=10&&main.height<=height+5,JSON.stringify(main.tags));
        assert.equal(await page.locator('.mgrid>.stc,.mq-pick,.mraid-card').count(),0);
        const target=await loc('.focus699 [data-st]').getAttribute('data-st');
        await tap('.focus699 [data-st]');await loc('.mdet').waitFor();
        assert.equal(await loc('.mdet').getAttribute('data-stone-detail'),target);
        await tap('[data-dclose="mega"]');await loc('.mdet').waitFor({state:'detached'});assert.equal(await page.locator('.mdet').count(),0);
        await expand('stone-time699');await tap('[data-view84="raid"]');
        await loc('[data-view84="raid"][aria-pressed="true"]').waitFor();
        await expand('more84-接下来');assert.ok(await page.locator('.stone-time699 .slot84').count()>2);
        await tap('[data-view84="need"]');await tap('[data-fold="stone-time699"]>summary');
        await expand('mq-add');let first=await loc('[data-mqadd]').getAttribute('data-mqadd');
        await tap('[data-mqadd]');await loc('[data-qk="'+first+'"]').waitFor();
        await tap('[data-mqadd]');assert.equal(await page.locator('[data-qk]').count(),2);
        await tap('[data-qk] [data-mq="dn"]');assert.notEqual(await loc('[data-qk]').getAttribute('data-qk'),first);
        await tap('[data-mq="rm"]');await tap('[data-mq="rm"]');assert.equal(await page.locator('[data-qk]').count(),0);
        await tap('[data-fold="mq-add"]>summary');
        await expand('stone-routes699');await loc('.v7-panel [data-pilot7],.v7-panel input,.v7-panel button').waitFor();
        await expand('stone-raids699');await loc('.mraid-card').waitFor();
        await expand('stone-grid699');assert.equal(await page.locator('.mgrid>.stc').count(),42);
        await jump('dex');await jump('mega:'+target);await loc('.mdet').waitFor();
        assert.equal(await loc('.mdet').getAttribute('data-stone-detail'),target);
        console.log('PASS',engine,width,'mega filters, all cards, queue, order, detail, links');
      }
    }
    assert.deepEqual(errors,[]);assert.equal(await page.evaluate(()=>saveWrites),0);
  }catch(e){console.error(errors,await page.evaluate(()=>clicks699.slice(-4)),(await page.locator('#main').innerText()).slice(0,180));await shot('failure');throw e}
  finally{await page.close()}
}
(async()=>{
  const browser=await play[engine].launch({headless:true});
  const sizes=process.env.PCP_WIDTH699==='320'?[[320,720]]:[[390,844],[820,1180],[1280,800]];
  try{for(const size of sizes)if(!process.env.PCP_WIDTH699||+process.env.PCP_WIDTH699===size[0])await run(browser,...size)}
  finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
