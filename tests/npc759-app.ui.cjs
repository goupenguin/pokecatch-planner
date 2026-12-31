'use strict';
// Verify plugin planner trade tab (chrome/app.js) preserves card nodes, controls,
// focus and open folds while updating live NPC order countdowns on saves & clock ticks.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),http=require('node:http');
const play=require(process.env.PCP_PLAYWRIGHT||'playwright');
const engine=process.env.ENGINE407||'chromium';
const measureOnly=process.env.MEASURE759==='1';

(async()=>{
  const dir=path.resolve('chrome');
  const server=http.createServer((req,res)=>{
    const p=new URL(req.url,'http://127.0.0.1').pathname;
    const file=path.join(dir,p==='/'?'planner.html':p.slice(1));
    if(!file.startsWith(dir)||!fs.existsSync(file)||fs.statSync(file).isDirectory()){res.writeHead(404);return res.end()}
    const ct=file.endsWith('.html')?'text/html;charset=utf-8':file.endsWith('.js')?'application/javascript;charset=utf-8':file.endsWith('.css')?'text/css;charset=utf-8':'application/json;charset=utf-8';
    res.setHeader('Content-Type',ct);
    res.end(fs.readFileSync(file));
  });
  await new Promise(r=>server.listen(0,'127.0.0.1',r));
  const browser=await play[engine].launch({headless:true});
  try{
    const page=await browser.newPage({viewport:{width:390,height:844}});
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    await page.route('**/*',r=>{
      const u=r.request().url();
      if(u.startsWith('http://127.0.0.1:'))return r.continue();
      if(/\.(png|gif|webp)$/.test(u))return r.fulfill({status:200,body:Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+ip1sAAAAASUVORK5CYII=','base64'),contentType:'image/png'});
      return r.abort();
    });
    await page.addInitScript(()=>{
      const store={};
      window.browser={
        runtime:{id:'simulation',getURL:x=>location.origin+'/'+x,getManifest:()=>({version:'6.5.80'}),sendMessage:async()=>({}),onMessage:{addListener(){}}},
        storage:{onChanged:{addListener(){}},local:{get:async k=>Object.fromEntries([].concat(k).map(x=>[x,store[x]])),set:async v=>Object.assign(store,v),remove:async()=>{}}}
      };
    });
    await page.goto('http://127.0.0.1:'+server.address().port+'/planner.html',{waitUntil:'domcontentloaded'});
    await page.waitForFunction(()=>window.PCP_APP&&window.PCP_APP.data?.()?.species?.sp);

    const baseSnap=await page.evaluate(()=>{
      const now=Date.now(),day=new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/Paris'}).format(now);
      const mons=Array.from({length:40},(_,i)=>({u:i+1,i:[1,4,7,25,130,149,47901][i%7],l:80,r:1,s:i%3===0,w:'box',fav:false,taste:{up:{}}}));
      return {
        seed:{id:759,since:100},trainer:{id:759,since:100,name:'Demo'},money:50000,battles:10,readAt:now,savedAt435:now,
        _sig:'sig-0',_calcSig:'calc-0',team:[1,2,3,4,5,6],mons,
        dexCaught:[1,4,7,25,130,149],dexNormal:[1,4,7,25,130,149],dexShiny:[1,4],
        story:{unlocked:101,badges:['Maître','Maître Johto']},travelTo:['johto','hoenn'],
        trade107:{
          day,used:[0,0,0],totalOffers:1,
          wishes:[{id:25,shiny:true},{id:47901,shiny:true},{id:7,shiny:false}],
          offers:[{id:1,want:4,dem:3,tt:120,at:now-60000,expires:now+179*60000,day,npc409:{state:'match',at:now+115000,expires:now+179*60000}}]
        }
      };
    });

    await page.evaluate(s=>{
      window.PCP_APP.setSnap(s,'live572');
      document.querySelector('[data-t="dex"]')?.click();
    },baseSnap);
    await page.locator('#tabs [data-t="trade"]').click();
    await page.locator('section.trade699').waitFor();
    await page.locator('[data-fold="trade107"] summary').click();

    await page.evaluate(()=>{
      const card=document.querySelector('#main > section.trade699');
      const fold=document.querySelector('#main > details[data-fold="trade107"]');
      window.__appRef759={card,fold,note:card.querySelector('p.sub,p.warn')};
      window.__appStat759={cardReplaced:0,foldReplaced:0,mainChildMutations:0};
      new MutationObserver(recs=>{
        for(const r of recs){
          if(r.target.id==='main'&&r.type==='childList'){
            window.__appStat759.mainChildMutations++;
            for(const n of r.removedNodes){
              if(n===window.__appRef759.card)window.__appStat759.cardReplaced++;
              if(n===window.__appRef759.fold)window.__appStat759.foldReplaced++;
            }
          }
        }
      }).observe(document.getElementById('main'),{childList:true});
    });

    const textBefore=await page.locator('section.trade699').innerText();
    // Simulate 4 quiet background saves (only battles/money/readAt/_sig change, _calcSig & trade107 unchanged) spaced 1.1s apart!
    for(let k=1;k<=4;k++){
      await page.waitForTimeout(1100);
      await page.evaluate(({base,k})=>{
        const next=structuredClone(base);
        next.battles+=k;next.money+=k*100;next.readAt=Date.now();next.savedAt435=Date.now();
        next._sig='sig-'+k;
        window.PCP_APP.setSnap(next,'live572');
      },{base:baseSnap,k});
    }
    await page.waitForTimeout(200);
    const textAfter=await page.locator('section.trade699').innerText();
    const res=await page.evaluate(()=>({
      stats:window.__appStat759,
      sameCard:document.querySelector('#main > section.trade699')===window.__appRef759.card,
      sameFold:document.querySelector('#main > details[data-fold="trade107"]')===window.__appRef759.fold,
      foldOpen:!!document.querySelector('#main > details[data-fold="trade107"]')?.open
    }));
    console.log('NPC759_APP_RESULT',engine,JSON.stringify({res,changedCountdown:textBefore!==textAfter}));
    assert.deepEqual(errors,[]);
    if(!measureOnly){
      assert.equal(res.sameCard,true,'trade699 card must not be replaced on quiet saves');
      assert.equal(res.sameFold,true,'trade107 fold must not be replaced on quiet saves');
      assert.equal(res.foldOpen,true,'trade107 open state must persist');
      assert.equal(res.stats.cardReplaced,0);
      assert.equal(res.stats.mainChildMutations,0);
      assert.equal(textBefore!==textAfter,true,'live countdown text must still update accurately');
      await page.evaluate(base=>{
        const next=structuredClone(base);
        next._sig='wish-change';
        next.trade107.wishes=[{id:25,shiny:false}];
        window.PCP_APP.setSnap(next,'live572');
      },baseSnap);
      const fold=page.locator('#main > details[data-fold="trade107"]');
      await page.waitForFunction(()=>document.querySelector('[data-fold="trade107"] summary')?.textContent.includes('异色 0/5'));
      assert.match(await fold.textContent(), /普通 1\/5/);
      await page.evaluate(base=>{
        const next=structuredClone(base);
        next.seed.id=next.trainer.id=760;
        next.trade107.offers=[];next.trade107.wishes=[];next.trade107.totalOffers=0;
        next._sig='wish-change';
        window.PCP_APP.setSnap(next,'live572');
      },baseSnap);
      await page.waitForFunction(()=>document.querySelector('[data-fold="trade107"] summary')?.textContent.includes('普通 0/5'));
      assert.equal(await page.locator('[data-trade-note759]').count(),0);
      assert.deepEqual(errors,[]);
    }
  }finally{await browser.close();server.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
