'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const play=require(process.env.PCP_PLAYWRIGHT||'playwright');
const engine=process.argv[2]||'chromium';

async function checkWidth(browser,width){
  const page=await browser.newPage({
    viewport:{width,height:width>600?1100:844},
    hasTouch:true,
    timezoneId:'Asia/Shanghai'
  });
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.setDefaultTimeout(9000);
  await page.route('**/*',r=>{
    const u=new URL(r.request().url());
    const file='chrome'+u.pathname;
    if(u.origin==='http://localhost'&&/^\/(?:data\/)?[\w.-]+$/.test(u.pathname)&&fs.existsSync(file)&&fs.statSync(file).isFile()){
      return r.fulfill({path:file});
    }
    return r.abort();
  });
  await page.addInitScript(version=>{
    const fixed=Date.parse('2026-12-25T21:40:00Z');
    Date.now=()=>fixed+Math.floor(performance.now());
    const store={};
    const subs=[];
    window.browser={
      runtime:{
        id:'test558',
        getURL:t=>location.origin+'/'+t,
        getManifest:()=>({version}),
        sendMessage:async()=>({}),
        onMessage:{addListener(){}}
      },
      storage:{
        local:{
          get:async()=>structuredClone(store),
          set:async m=>{
            Object.assign(store,structuredClone(m));
            for(const fn of subs)fn(Object.fromEntries(Object.entries(m).map(([k,v])=>[k,{newValue:v}])),'local');
          },
          remove:async()=>{}
        },
        onChanged:{addListener(fn){subs.push(fn)}}
      }
    };
  },require('../chrome/manifest.json').version);

  await page.goto('http://localhost/planner.html');
  await page.waitForFunction(()=>window.PCP_APP?.data()?.wild&&PCP_APP.data().moves);
  await page.addScriptTag({path:'chrome/view140.js'});

  await page.evaluate(async()=>{
    const now=Date.now(),day=PCP.ugDate(now);
    const mons=Array.from({length:18},(_,i)=>({uid:i+1,id:i+1,level:78,rank:3,shiny:i%4===0}));
    const s=PCP.slim({
      trainer:{id:558,since:99},
      updatedAt:now,
      adv:{chapter:2,unlocked:101,badges:['Maître Hoenn','Maître Kalos']},
      mons,
      team:[1,2,3,4,5,6],
      stats:{battles:10},
      candy:{played:day,runs:1,last:{day,at:now-1000,type:'fire',floor:87,team:['1','2','3','4','5','6']}},
      tower:{bestWeek:'2026-12-22',bestFloor:186},
      wildN:25
    });
    s.program8={day,candy:'fire',bloc:{boss:248,taste:'atk'}};
    s._sig='f558-1';s._calcSig='f558-1';
    const owner=PCP.ugOwner(s);
    localStorage.setItem('pcp7-history-'+owner,JSON.stringify({
      owner,
      samples:[],
      events:[
        {id:'c558',kind:'candy',t:now-5000,actualAt:now-1000,day,type:'fire',expected:91,actual:87,deltaFloor:-4,closed:'result'},
        {id:'tw558',kind:'tower',t:now-6000,actualAt:now-500,week:'2026-12-22',base:170,expected:182,range:[175,192],actual:186,deltaFloor:4,inBand:true,closed:'record'}
      ]
    }));
    await browser.storage.local.set({
      ['pcpUgAudit:'+owner]:{owner,items:[{done:true,end:now-2000,from:50,fixed:165,reach:165,geoDelta218:[0,0,0,0,0]}]}
    });
    PCP_APP.setSnap(s,'local');
  });

  // 1. Cross-mode outcomes520 includes all 6 modes + candy & tower deltas
  const checksFold=page.locator('details[data-fold="checks520"]');
  await checksFold.locator('>summary').tap();
  await checksFold.locator('details[data-receipt="candy"]').waitFor();
  await checksFold.locator('details[data-receipt="tower"]').waitFor();
  await checksFold.locator('details[data-receipt="candy"]>summary').tap();
  await checksFold.locator('details[data-receipt="candy"] [data-result]').first().waitFor();
  await checksFold.locator('details[data-receipt="tower"]>summary').tap();
  await checksFold.locator('details[data-receipt="tower"] [data-result]').first().waitFor();
  const checksTxt=await checksFold.innerText();
  assert.match(checksTxt,/糖果工厂.*偏差 1/);
  assert.match(checksTxt,/实得 87 层（比预报 -4 层）/);
  assert.match(checksTxt,/对战塔.*区间内 1\/1/);
  assert.match(checksTxt,/差值 \+4 层/);

  // 2. 7-day forecast drawer: confirmed vs unknown, Arceus delay, yellow line, friend gift reserve, survives setSnap
  const wfFold=page.locator('details[data-fold="forecast558"]');
  await wfFold.locator('>summary').scrollIntoViewIfNeeded();
  await wfFold.locator('>summary').tap();
  await wfFold.locator('[data-day-row558]').nth(6).waitFor();
  const wfTxt=await wfFold.innerText();
  assert.match(wfTxt,/已确认：.*火系（已同步）/);
  assert.match(wfTxt,/待公布 \/ 服务端：.*待官方当日公布/);
  assert.match(wfTxt,/阿尔宙斯.*(?:本期进度待同步|当期进度为准|第 \d+ 期)/);
  assert.match(wfTxt,/黄线 79 级/);
  assert.match(wfTxt,/每日最多可借 3 次/);

  // Trigger a live SNAP update and verify open forecast558 drawer stays open and overflow-free
  await page.evaluate(()=>{
    const now=Date.now(),day=PCP.ugDate(now);
    const mons=Array.from({length:18},(_,i)=>({uid:i+1,id:i+1,level:78,rank:3,shiny:i%4===0}));
    const s2=PCP.slim({
      trainer:{id:558,since:99},updatedAt:now+5000,
      adv:{chapter:2,unlocked:101,badges:['Maître Hoenn','Maître Kalos']},
      mons,team:[1,2,3,4,5,6],stats:{battles:12},wildN:27
    });
    s2.program8={day,candy:'fire',bloc:{boss:248,taste:'atk'}};
    s2._sig='f558-2';s2._calcSig='f558-1';
    PCP_APP.setSnap(s2,'local');
  });
  assert.equal(await wfFold.evaluate(el=>el.open&&el.scrollWidth<=el.clientWidth+2),true);

  // 3. Self-check & 94-item roadmap ledger in home-news
  const moreFold=page.locator('details[data-fold="more300"]');
  await moreFold.locator('>summary').scrollIntoViewIfNeeded();
  await moreFold.locator('>summary').tap();
  const newsFold=page.locator('details[data-fold="home-news"]');
  await newsFold.locator('>summary').scrollIntoViewIfNeeded();
  await newsFold.locator('>summary').tap();
  await newsFold.locator('[data-selfcheck-status558]').waitFor();
  const newsTxt=await newsFold.innerText();
  assert.match(newsTxt,/自检 8\/8 表 ✓ · 黄线 98–67 ✓/);
  assert.doesNotMatch(newsTxt,/1\.6\.8 交接清单共 42 项/);
  await newsFold.locator('[data-selfcheck558]').tap();
  assert.match(await newsFold.locator('[data-selfcheck-status558]').innerText(),/复核于 \d\d:\d\d/);

  // 4. view140 Top-10 positive-reward cap + trade-off isolation + Tower next-week theme note
  await page.evaluate(async()=>{
    const wrap=document.createElement('div');
    wrap.id='test-view140-558';
    const target=document.createElement('div');
    wrap.append(target);
    document.body.append(wrap);
    const mons=Array.from({length:15},(_,i)=>({u:String(i+1),i:i+1,l:70,r:3,s:i===0,w:'box'}));
    const rows=[
      ...Array.from({length:12},(_,i)=>({
        u:String(i+1),mean:205-i*0.5,gain:12-i*0.5,hits:9,score:100-i*5,
        delta:{bp:45-i},need:3,lack:0
      })),
      {u:'13',mean:197,gain:4,hits:5,score:10,delta:{bp:20},need:6,lack:1},
      {u:'14',mean:188,gain:-5,hits:4,score:0,delta:{},need:6,lack:0}
    ];
    const res={
      kind:'tower',record:180,paid:180,checked:14,total:14,
      next:{f:200,extra:{eggs:1,stepBP:200},before:7,n:11},
      base:{mean:193,values:[201,200,204,195,202,203,200,185,190,201,182],pay:{bp:1000}},
      rotation:{roster:mons.map(m=>m.u),eligible:10,entered:[['1',1],['2',45]]},
      rows
    };
    const snap={
      seed:{id:558,since:99},lastTick:Date.now(),
      story:{unlocked:101,badges:['Maître Hoenn']},
      mons,tower:{bestWeek:'2026-12-22',bestFloor:180,paid:{'2026-12-22':180}}
    };
    const fakeWorker=()=>{
      const w={postMessage(){setTimeout(()=>w.onmessage?.({data:{t:'done',res}}),10)},terminate(){}};
      return w;
    };
    const c=PCInvestView.controller(fakeWorker,x=>x,id=>'宝可梦'+id,null);
    c.mount(target,'tower',snap,{});
  });
  const vHost=page.locator('#test-view140-558');
  const vFold=vHost.locator('details[data-pcp="training-fold"]');
  if(await vFold.count())await vFold.locator('>summary').tap();
  await vHost.locator('[data-tradeoff558="short"]').waitFor({timeout:6000});
  const vTxt=await vHost.innerText();
  const vAll=await vHost.evaluate(el=>el.textContent||'');
  // First priority plus three alternatives and six in the collapsed top ten.
  assert.match(vTxt,/练这 1 只后预计 205 层/);
  assert.match(vTxt,/其他单练备选.*宝可梦2.*204\.5层 \(\+11\.5\).*宝可梦4.*203\.5层 \(\+10\.5\)/s);
  assert.match(vTxt,/另 6 只备选/);
  assert.doesNotMatch(vTxt,/宝可梦10\b/);
  assert.match(vAll,/宝可梦10.*200\.5层 \(\+7\.5\)/s);
  assert.match(vAll,/下周 2026-12-28 起（按现规则推算）/);
  const shortTf=vHost.locator('[data-tradeoff558="short"]');
  assert.equal(await shortTf.evaluate(el=>el.open),false);
  await shortTf.locator('>summary').scrollIntoViewIfNeeded();
  await shortTf.locator('>summary').tap();
  assert.match(await shortTf.innerText(),/宝可梦13.*平均增层但达标趟数下降/s);

  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth+2),true);
  assert.deepEqual(errors,[]);
  console.log('PASS forecast558',engine,width);
  await page.close();
}

(async()=>{
  const b=await play[engine].launch();
  try{
    for(const w of [390,820])await checkWidth(b,w);
  }finally{
    await b.close();
  }
})().catch(e=>{console.error(e);process.exitCode=1});
