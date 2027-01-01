'use strict';
// Offline planner. The same synthetic team and game clock drive both builds.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const play=require(process.env.PCP_PLAYWRIGHT||'playwright');
const engine=process.env.ENGINE407||'chromium',shots=process.env.PCP_SHOTS,baseline=!!process.env.PCP_BASE699;
const folder=path.resolve(process.env.PCP_PANEL699||'chrome');
const pages=(process.env.PCP_PAGES699||'mega dex home lv trade raids bosses').split(' ');
async function prepare699(browser,width,height,root=folder,embedded=false,nativeTimer=false){
  const manifest=JSON.parse(fs.readFileSync(path.join(root,'manifest.json')));
  const page=await browser.newPage({viewport:{width,height},deviceScaleFactor:+process.env.PCP_SCALE699||1,hasTouch:width<1000,timezoneId:'Asia/Shanghai'});
  page.setDefaultTimeout(8000);
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  const clock=Date.UTC(2026,11,30,4,15);
  if(nativeTimer)await page.addInitScript(t=>{
    const NativeDate=Date;
    window.Date=class extends NativeDate{
      constructor(...args){super(...(args.length?args:[t]))}
      static now(){return t}
    };
  },clock);
  else await page.clock.setFixedTime(clock);
  await page.route('**/*',r=>{
    const u=new URL(r.request().url()),file=path.join(root,u.pathname);
    if(embedded&&u.href==='http://localhost/embed699')return r.fulfill({contentType:'text/html',body:'<!doctype html><meta charset="utf-8"><style>body{margin:0}iframe{width:100%;height:100vh;border:0;display:block}</style><iframe name="planner" src="planner.html?tk=offline"></iframe>'});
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
  let panel=page;
  const load=async()=>{
    await page.goto('http://localhost/'+(embedded?'embed699':'planner.html'));
    if(embedded)panel=page.frame({name:'planner'});
    await panel.waitForFunction(()=>window.PCP_APP?.data()?.capture&&PCP_APP.data().endgame565);
    return panel;
  };
  const fixture=scenario=>panel.evaluate(snapshot699,scenario);
  return {page,load,fixture,errors,version:manifest.version};
}
function snapshot699(scenario){
    const all=Object.keys(PCP_APP.data().species.sp).map(Number);
    const ids=[123,26,6,130,143,80,248,473,461,464,471,131,94,68,1,144,383,382,25,2,129,25,25,445,59,121,123,123,123,1,1,1];
    const s=PCP.slim({trainer:{since:42,id:'offline'},adv:{chapter:0,unlocked:101,node:0,nodes:[{type:'wild',name:'Route 1'}]},
      mons:Array.from({length:scenario==='empty'?0:scenario==='large'?1544:155},(_,i)=>({id:ids[i]||i%721+1,level:i%4===0?100:60,rank:i%6,shiny:i%2===0||i>=25&&i<=31,uid:i+1,iv:0.7})),
      team:[1,2,3,4,5,6],wildN:5005,mega:{},elite:{}},{});
    Object.assign(s,{seed:{id:'offline',since:42},wildN:5005,wildGifts:{},buffs:{},dexCaught:[...new Set(s.mons.map(m=>m.i))],dexShiny:[...new Set(s.mons.filter(m=>m.s).map(m=>m.i))],
      items:{'rare-candy':30,'exp-candy-big':20,'mystery-candy':10,'taste-dry':15},rst:{ch:0,node:0,nodes:[{type:'wild',name:'Route 1'}]},
      under:{day:PCP.ugDate(),gems:{},slots:[],next:[],shown:[]},travelTo:['johto','hoenn','sinnoh','unova','kalos'],
      capture505:{on:true,shiny:true,open:Object.keys(PCP_APP.data().species.regions)}});
    s.story.unlocked=101;
    if(scenario==='evolution'){
      s.mons=s.mons.filter(m=>m.i!==1&&m.i!==2);
      s.mons.push({i:1,u:801,s:1,l:35,w:'under0'},{i:1,u:802,s:0,l:21,w:'box'},
        {i:1,u:'f:guest:1',s:1,l:35,w:'box'},{i:2,u:804,s:1,l:30,borrowed:true},{i:2,u:805,s:0,l:20,lent:{}});
      s.dexCaught=s.dexCaught.filter(i=>i!==2);s.dexShiny=s.dexShiny.filter(i=>i!==2);
    }
    if(scenario==='full'){s.dexCaught=all;s.dexShiny=all}
    if(scenario==='empty'){s.seed={id:'other',since:53};s.team=[]}
    if(scenario==='early')s.story.unlocked=3;
    if(scenario==='urgent'){
      s.under=null;
      s.eggs=[{id:1,hatchAt:Date.now()-60000}];
      s.trade107={day:PCP.ugDate(),offers:[{id:25,want:10,dem:3,at:Date.now()-165*60000,expires:Date.now()+15*60000,day:PCP.ugDate()}],used:[0,0,0],wishes:[]};
    }
    if(scenario==='limited'){
      s.trade107={day:PCP.ugDate(),totalOffers:3,offers:[],used:[0,0,1],wishes:[{id:212,shiny:true}]};
    }
    if(['draw','done','rerolled','unconfirmed'].includes(scenario)){
      const day=PCP.ugDate();
      s.story.badges=['Maître Kalos','Maître Johto'];
      s.program8={day,seed:'daily',bosses:{kanto:25,johto:160,hoenn:260,sinnoh:392,unova:500,kalos:658}};
      s.raidDaily={day,open:true,draw:{day,reg:'kanto',regs:['kanto','johto']},done:scenario==='done'?['kanto']:[]};
      if(scenario==='rerolled')s.raidDaily.reroll={day,from:'kanto',to:'johto'};
      if(scenario==='unconfirmed')s.raidDaily.draw=null;
    }
    s.wildPace={owner:PCP.ugOwner(s),at:Date.now(),ms:2000,n:s.wildN};
    window.sample699=s;PCP_APP.setSnap(s,'manual');
}
async function run(browser,width,height){
  const {page,load,fixture,errors}=await prepare699(browser,width,height);
  await load();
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
      const noOverlap=async tag=>{
        const s=await inspect();
        assert.ok(!s.overlaps&&s.over<=1,tag+' '+JSON.stringify([s.over,s.overlaps]));
      };
      const fold631=async key=>{
        const dest='details[data-fold631="'+key+'"]';
        if(!await loc(dest).evaluate(el=>el.open))await tap(dest+'>summary');
      };
      if(pages.includes('home')){
        await jump('home');
        assert.equal(await page.locator('.route106').count(),1);
        assert.equal(await page.locator('.home105 [data-t=wild]:visible').count(),1);
        const tasks=await page.locator('.route106>button').count();
        assert.ok(tasks>0&&tasks<=3);
        assert.equal(await page.locator('[data-cockpit570]>.ck570-rows>.ck570-row').count(),1);
        await expand('daily699');
        assert.equal(await page.locator('[data-cockpit570] .ck570-row:visible').count(),5);
        await tap('[data-queue641]');await loc('[data-endgame-today565]').waitFor();
        await tap('header [data-pilot-jump105]');await loc('#main[data-page=home] .cockpit7').waitFor();
        await expand('guide96');await loc('[data-fold="guide96-1"]').waitFor();
        assert.equal(await page.locator('.cockpit7 [data-fold^="guide96-"]').count(),4);
        assert.equal(await page.locator('[data-pilot7],[data-fold="v7-pilot"]').count(),0);
        await expand('guide96-1');assert.match(await loc('[data-fold="guide96-1"]').innerText(),/预约会保留/);
        await tap('[data-fold="guide96"]>summary');
        await fixture('urgent');
        await page.waitForFunction(()=>document.querySelector('[data-cockpit570]')?.innerText.includes('30 分钟'));
        const urgent=await loc('[data-cockpit570]').innerText();
        assert.doesNotMatch(urgent,/还剩 [^。]*进行中/);
        await expand('daily699');
        assert.match(await loc('[data-cockpit570]').innerText(),/地下次数待同步/);
        await noOverlap('home alerts');
        await fixture('normal');
        console.log('PASS',engine,width,'today actionable list, folds, queue, quick links, expiring order, unknown underground');
      }
      if(pages.includes('lv')){
        await jump('lv');await loc('[data-action641="pause"]').waitFor();
        assert.equal(await page.locator('[data-slot641]').count(),2);
        assert.equal(await page.locator('[data-core-row565]').count(),0);
        await tap('[data-slot641="2"] [data-action641=pin]');
        await loc('[data-action641=unpin]').waitFor();
        await tap('[data-action641=unpin]');await tap('[data-action641=skip]');
        await fold631('pending641');await tap('[data-action641=restore]');
        await tap('[data-action641=pause]');
        assert.equal(await page.locator('[data-slot641]').count(),0);
        await tap('[data-action641=resume]');
        await fold631('options641');await tap('[data-action641=one]');
        assert.equal(await page.locator('[data-slot641]').count(),1);
        await tap('[data-action641=two]');
        await tap('[data-fold631=options641]>summary');await fold631('progress699');
        await tap('[data-eg-scope610=allMega]');await loc('[data-eg-scope610=allMega][aria-pressed=true]').waitFor();
        await tap('[data-eg-scope610=open]');
        const view=async txt=>{await page.locator('.eg565-tabs button').filter({hasText:txt}).first().click();await page.waitForTimeout(100)};
        await view('待练优先');await loc('[data-core-row565]').waitFor();
        await view('各玩法最强队');await loc('.eg565-team-grid').waitFor({state:'attached'});
        await view('收起列表');assert.equal(await page.locator('.eg565-team-grid').count(),0);
        await noOverlap('training');
        console.log('PASS',engine,width,'training two leads, priority, skip, restore, pause, scope, full lists');
      }
      if(pages.includes('trade')){
        await jump('trade');
        assert.equal(await page.locator('.tr-target699').count(),3);
        assert.equal(await page.locator('[data-trsel679],[data-trreg679]').count(),0);
        assert.doesNotMatch(await loc('main').innerText(),/必成|已扣 0/);
        await expand('trade-give699');await loc('[data-trsel679]').waitFor();
        const pick=loc('[data-trsel679][aria-pressed=false]'),choice=await pick.getAttribute('data-trsel679');
        await pick.click();await loc('[data-trsel679="'+choice+'"][aria-pressed=true]').waitFor();
        await tap('[data-fold=trade-give699]>summary');
        await expand('trade-target699');await loc('[data-trreg679]').selectOption('johto');
        await page.waitForFunction(()=>document.querySelector('[data-trreg679]')?.value==='johto');
        const ids=await page.locator('[data-fold=trade-target699] .ta570-item small').allTextContents();
        assert(ids.length>0&&ids.every(t=>{const id=Number(t.match(/#(\d+)/)?.[1]);return id>=152&&id<=251}));
        await tap('[data-fold=trade-target699]>summary');
        await expand('trade-protect699');await tap('[data-goal679=live2]');
        await loc('[data-goal679=live2][aria-pressed=true]').waitFor();
        await tap('[data-goal679=live1]');await loc('[data-trprot679]').selectOption('3');
        await tap('[data-trtaste699]');assert.equal(await loc('[data-trtaste699]').isChecked(),false);await tap('[data-trtaste699]');
        await loc('[data-trprot679]').selectOption('1');
        await expand('trade-stock699');await loc('[data-fold=trade-stock699] .ta570-item').waitFor();
        await fixture('limited');await page.waitForFunction(()=>document.querySelector('.trade699')?.innerText.includes('挂单位置已满'));
        assert.match(await loc('.tr-give699').innerText(),/备选/);
        await expand('trade107');assert.match(await loc('[data-fold=trade107]').innerText(),/巨钳螳螂/);
        await fixture('empty');
        await page.waitForFunction(()=>!document.querySelector('.tr-lead699'));
        assert.equal(await page.locator('[data-trsel679]').count(),0);
        await fixture('normal');await loc('.tr-lead699').waitFor();
        assert.equal(await page.locator('.trade699 details[open]').count(),0);
        await expand('trade-target699');assert.equal(await loc('[data-trreg679]').inputValue(),'all');
        await noOverlap('trade expanded');
        console.log('PASS',engine,width,'trade eligible list, region, retention, protected stock, blocked quota, owner change');
      }
      if(pages.includes('raids')){
        await jump('raids');
        const raid=loc('.boss-focus699 [data-bo]'),id=await raid.getAttribute('data-bo');
        assert.equal(await page.locator('.bmini').count(),0);
        assert.equal(await page.locator('#skills94 #foe94').count(),0);
        assert.ok((await raid.boundingBox()).y<375);
        await tap('.boss-focus699 [data-bo]');await loc('#bdetail').waitFor();
        assert.equal(await page.locator('#bdetail').count(),1);
        await tap('[data-dclose=boss]');await expand('chapter699');await loc('.bmini').waitFor();
        assert.equal(await page.locator('.bmini[data-bo="'+id+'"]').count(),1);
        await tap('[data-fold=chapter699]>summary');await expand('skills94');await expand('compare99');
        assert.ok(await page.locator('#foe94 option').count()>10);await noOverlap('skills');
        await tap('[data-fold=skills94]>summary');await expand('raidRules86');
        await loc('#foe304').selectOption('73831');await loc('[data-prep304]').waitFor();
        await fixture('unconfirmed');await loc('#dailydet>summary').filter({hasText:'首抽预计'}).waitFor();
        assert.doesNotMatch(await loc('#dailydet>summary').innerText(),/还能捕获/);
        await fixture('draw');await loc('#dailydet[data-daily-key$="|kanto|25|0"]').waitFor();
        assert.match(await loc('#dailydet>summary').innerText(),/今日还能捕获 1 只/);
        assert.equal(await loc('#dailydet').evaluate(d=>d.open),true);
        await expand('regions86');assert.equal(await page.locator('.dgrid .dmini').count(),6);
        await fixture('rerolled');await loc('#dailydet>summary').filter({hasText:'已重抽'}).waitFor();
        assert.match(await loc('#dailydet>summary').innerText(),/今日还能捕获 1 只.*大力鳄/);
        await fixture('done');await loc('#dailydet.done441').waitFor();
        assert.doesNotMatch(await loc('#dailydet>summary').innerText(),/还能捕获/);
        assert.equal(await loc('#dailydet').evaluate(d=>d.open),false);
        await fixture('early');await loc('#dailydet.done441').waitFor({state:'detached'});await loc('#raid440').waitFor();
        assert.equal(await page.locator('.boss-focus699 [data-raid90]').count(),0);
        await fixture('normal');
        await jump('bosses:target-144');await loc('#bdetail').waitFor();
        assert.match(await loc('#bdetail .dhead').innerText(),/急冻鸟/);
        assert.equal(await page.locator('#bdetail').count(),1);
        await tap('[data-dclose=boss]');await expand('boss-grid699');await loc('.bmini').waitFor();
        assert.ok(await page.locator('.bmini').count()>50);
        const regionOrder=()=>page.locator('[data-fold=boss-grid699] .bgen>h3').allTextContents();
        const regions=await regionOrder();
        await expand('card-order');await tap('.card-order [data-move="1"]');
        assert.deepEqual(await regionOrder(),[regions[1],regions[0],...regions.slice(2)]);
        await tap('.card-order [data-reset-order]');assert.deepEqual(await regionOrder(),regions);
        await tap('.bmini[data-bo="145"]');await loc('.bgrid2 #bdetail').waitFor();
        assert.equal(await page.locator('#bdetail').count(),1);
        await tap('[data-dclose=boss]');await expand('boss-order699');await loc('.legord').waitFor();
        await noOverlap('boss list');
        console.log('PASS',engine,width,'current raid, roster, skills, draw, finished, locked, target deep link, regions');
      }
      if(pages.includes('dex')){
        await jump('dex');
        assert((await inspect()).dex<340,'dex controls visible');
        assert((await loc('.dex-row').boundingBox()).y<height*.7,'sources above fold');
        await tap('[data-dex-mode="normal"]');
        await loc('#dex-find').fill('#214');
        await page.waitForFunction(()=>document.querySelectorAll('.dex-row').length===1);
        await loc('.dex-row [data-travel]').waitFor();
        assert.equal(await page.locator('.dex-row button').count(),1);
        await loc('#dex-find').fill('#244');
        await tap('[data-action302="story:roam-244"]');await loc('[data-roam219="244"][aria-pressed=true]').waitFor();
        await jump('dex');await loc('#dex-find').fill('#249');
        await tap('[data-action302="bosses:target-249"]');await loc('#bdetail').waitFor();
        assert.match(await loc('#bdetail .dhead').innerText(),/洛奇亚/);
        await tap('[data-dclose=boss]');
        await jump('box');await loc('#boxf').selectOption('used');await loc('#q').fill('006');
        await fixture('evolution');await jump('dex');await tap('[data-dex-mode="shiny"]');
        await loc('#dex-find').fill('#002');
        await tap('.dex-row [data-prev699="1"][data-shiny699="1"]');
        await loc('#boxg .bcard').waitFor();assert.equal(await page.locator('#boxg .bcard').count(),1);
        assert.match(await loc('#boxf option:checked').innerText(),/异色妙蛙种子/);
        assert.equal(await page.evaluate(()=>localStorage.getItem('pcp-boxf')),'used');
        await jump('dex');await tap('[data-dex-mode="both"]');
        await loc('#dex-find').fill('#002');await loc('.dex-row [data-prev699="1"]').waitFor();
        assert.match(await loc('.dex-row').innerText(),/两色都缺/);
        await loc('#dexf').selectOption('held');
        await tap('.dex-row [data-prev699="1"][data-shiny699="0"]');
        await loc('#boxg .bcard').waitFor();assert.equal(await page.locator('#boxg .bcard').count(),1);
        assert.match(await loc('#boxf option:checked').innerText(),/普通妙蛙种子/);
        await jump('home');await jump('box');
        assert.equal(await loc('#boxf').inputValue(),'used');assert.equal(await loc('#q').inputValue(),'006');
        await fixture('normal');await jump('dex');await loc('#dex-find').fill('');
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
        await noOverlap('Dex tools and multi-catch notice');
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
module.exports={prepare699,snapshot699};
if(require.main===module)(async()=>{
  const browser=await play[engine].launch({headless:true});
  const sizes=process.env.PCP_WIDTH699==='320'?[[320,720]]:[[390,844],[820,1180],[1280,800]];
  try{for(const size of sizes)if(!process.env.PCP_WIDTH699||+process.env.PCP_WIDTH699===size[0])await run(browser,...size)}
  finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
