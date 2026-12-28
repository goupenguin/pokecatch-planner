'use strict';
// Same planner path and workers as 今日 → 糖果工厂. No account, game write or network.
const fs=require('node:fs'),assert=require('node:assert/strict'),pw=require(process.env.PCP_PLAYWRIGHT||'playwright');
const engine=process.env.ENGINE407||'chromium',width=Number(process.argv[2])||390,height=width===390?844:width===820?1180:800;
const shot=tag=>'dist/vx643-'+engine+'-'+width+'-'+tag+'.png';
(async()=>{
 const browser=await pw[engine].launch({headless:true,timeout:18000});
 const page=await browser.newPage({viewport:{width,height},hasTouch:true,timezoneId:'Asia/Shanghai',serviceWorkers:'block'});
 const errors=[];
 page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(35000);
 try{
  await page.context().route('**/*',r=>{
   const u=new URL(r.request().url()),file='chrome'+u.pathname;
   if(u.origin==='http://localhost'&&/^\/(?:data\/)?[\w.-]+$/.test(u.pathname)&&fs.existsSync(file))return r.fulfill({path:file});
   return r.abort();
  });
  await page.addInitScript(version=>{
   const callbacks=[],store={};
   window.browser={runtime:{id:'test643',getURL:p=>location.origin+'/'+p,getManifest:()=>({version}),sendMessage:async()=>({}),onMessage:{addListener(){}}},
    storage:{local:{get:async()=>({...store}),set:async d=>{Object.assign(store,d);for(const fn of callbacks)fn(Object.fromEntries(Object.entries(d).map(([k,v])=>[k,{newValue:v}])),'local')},remove:async()=>{}},onChanged:{addListener(fn){callbacks.push(fn)}}}};
   window.work643={search:0,road:0,replay:0};
   window.Worker=class extends Worker{
    postMessage(d,...args){
     if(d?.graduate403&&d.kind==='candy')work643[d.road441?'road':'search']++;
     if(d?.experiment)work643.replay++;
     return super.postMessage(d,...args);
    }
   };
  },require('../chrome/manifest.json').version);
  await page.goto('http://localhost/planner.html');
  await page.waitForFunction(()=>window.PCP_APP?.data()?.endgame565&&PCP_APP.data().moves);
  await page.evaluate(()=>{
   const day=PCP.ugDate(),ids=[717,384,483,48701,250,382,644,150,6,9,3,149,248,376,445,635,706,94,144,145,146,248,381,380,254,384,150,445,260,94,38601,19];
   window.update643=(level,id=643)=>{
    const mons=ids.map((i,j)=>({uid:'m'+j,id:i,level:j===ids.length-1?level:j%4===0?100:55+j,rank:j===ids.length-1?0:j%4===0?5:2,shiny:j%3===0}));
    const raw={trainer:{id,since:11},lastTick:Date.now(),autoSwitch:false,mons,team:mons.slice(0,6).map(m=>m.uid),
     adv:{chapter:83,unlocked:101,badges:['Maître Hoenn','Maître Kalos']},travel:{to:['johto','hoenn','sinnoh','unova','kalos']},
     candy:{played:day,runs:0},items:{'rare-candy':25,'exp-candy-big':45},under:{day,sent:0,used:{},slots:[],gems:{}},updatedAt:Date.now()};
    const s=PCP.slim(raw);
    s.program8={day,candy:'rock',bloc:{boss:71,taste:'atk'}};
    PCP_APP.setSnap(s,'manual');
   };
   update643(18);
  });
  await page.locator('#tabs [data-t="candy"],[data-t="candy"]:visible').first().click();
  const road=page.locator('[data-road441]'),summary=road.locator(':scope > summary'),hint=page.locator('[data-reserve493]');
  await summary.waitFor();
  assert.equal(await page.locator('[data-switch635]').count(),1);
  await page.evaluate(()=>update643(19));
  await hint.waitFor({timeout:5000});
  const initial=await page.evaluate(()=>({...work643}));
  const done=async()=>{
   await page.waitForFunction(()=>document.querySelector('[data-road441][open] [data-round441]')||/这批组合没有多拿奖励|暂时没有可上场的培养对象|重试|队伍有变化|按新阵容重算/.test(document.querySelector('[data-road441][open]')?.innerText||''));
   assert.doesNotMatch(await road.innerText(),/重试|队伍有变化|按新阵容重算|已停止/);
  };
  await summary.tap();await done();
  const computed=await page.evaluate(()=>({...work643}));
  assert.equal(computed.search,initial.search);assert(computed.road>initial.road);
  await summary.tap();await page.evaluate(()=>update643(20));await summary.tap();await done();
  assert.deepEqual(await page.evaluate(()=>({...work643})),computed);
  // The planner uses CSS zoom. Firefox reports unscaled scroll widths with
  // separate rounding, so check the actual visible boxes on both sides.
  const outside=await road.evaluate(e=>{
   const bounds=e.getBoundingClientRect();
   return [e,...e.querySelectorAll('*')].filter(x=>{
    const r=x.getBoundingClientRect();
    return r.width>0&&(r.left<Math.max(0,bounds.left)-1||r.right>Math.min(innerWidth,bounds.right)+1);
   }).map(x=>[x.tagName,x.innerText?.slice(0,12)]);
  });
  assert.deepEqual(outside,[]);
  await summary.evaluate(e=>e.scrollIntoView({block:'center'}));
  assert(await summary.evaluate(e=>{const r=e.getBoundingClientRect();return e.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))}));
  await page.screenshot({path:shot('result')});
  assert.deepEqual(errors,[]);
  console.log('PASS',engine,width,'reserve, road, cached reopen',JSON.stringify({initial,computed}));
 }catch(e){
  console.log(errors.slice(-3),await page.locator('body').innerText().then(t=>t.slice(-580)));
  await page.screenshot({path:shot('failure')});throw e;
 }finally{await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
