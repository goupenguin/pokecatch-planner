'use strict';
// Same planner path and workers as 今日 → 糖果工厂. No account, game write or network.
const fs=require('node:fs'),assert=require('node:assert/strict'),pw=require(process.env.PCP_PLAYWRIGHT||'playwright');
const engine=process.env.ENGINE407||'chromium',width=Number(process.argv[2])||390,height=width===390?844:width===820?1180:800;
const depth=Number(process.argv[3])||12;
const compare=process.argv.includes('--compare');
const reserveOnly=process.argv.includes('--reserve-only');
const original=new Map();
if(compare)for(const file of ['chrome/evtworker.js','chrome/grad-view403.js']){
 original.set(file,require('node:child_process').execFileSync('git',['show','bad9529d:'+file],{windowsHide:true,maxBuffer:2e6}));
}
async function run(baseline){
 const shot=tag=>'dist/vx643-'+engine+'-'+width+(depth===32?'-32':'')+(baseline?'-base':'')+(reserveOnly?'-reserve':'')+'-'+tag+'.png';
 const browser=await pw[engine].launch({headless:true,timeout:18000});
 const page=await browser.newPage({viewport:{width,height},hasTouch:true,timezoneId:'Asia/Shanghai',serviceWorkers:'block'});
 const errors=[],tables=[];
 page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(35000);
 try{
  // The "no gain" case depends on the daily opponents in this fixture.
  if(reserveOnly)await page.clock.install({time:new Date('2026-12-28T16:56:00+08:00')});
  await page.context().route('**/*',r=>{
   const u=new URL(r.request().url()),file='chrome'+u.pathname;
   if(baseline&&original.has(file))return r.fulfill({body:original.get(file),contentType:'application/javascript'});
   if(/^\/data\/(?:species|evo|bloc|moves|live|taste|whole403|shortlist403|endgame565)\.json$/.test(u.pathname))tables.push(u.pathname);
   if(u.origin==='http://localhost'&&/^\/(?:data\/)?[\w.-]+$/.test(u.pathname)&&fs.existsSync(file))return r.fulfill({path:file});
   return r.abort();
  });
  await page.addInitScript(version=>{
   const callbacks=[],store={};
   window.browser={runtime:{id:'test643',getURL:p=>location.origin+'/'+p,getManifest:()=>({version}),sendMessage:async()=>({}),onMessage:{addListener(){}}},
    storage:{local:{get:async()=>({...store}),set:async d=>{Object.assign(store,d);for(const fn of callbacks)fn(Object.fromEntries(Object.entries(d).map(([k,v])=>[k,{newValue:v}])),'local')},remove:async()=>{}},onChanged:{addListener(fn){callbacks.push(fn)}}}};
   window.work643={search:0,road:0,replay:0,evt:0,lanes:0,live:0};
   window.trace644=[];
   window.Worker=class extends Worker{
    constructor(url,...args){
     super(url,...args);
     if(!/(?:evtworker|candy-worker)\.js/.test(url))return;
     this.tracked644=true;
     work643.live++;work643[String(url).includes('evtworker')?'evt':'lanes']++;
     this.addEventListener('message',({data})=>{
      if(!window.measure644||data.partial)return;
      if(data.t==='done')trace644.push(['search',data.res]);
      if(data.floors)trace644.push(['battle',this.team644,data.floors,data.receipts]);
     });
    }
    terminate(){
     if(this.tracked644){work643.live--;this.tracked644=false}
     return super.terminate();
    }
    postMessage(d,...args){
     if(d?.graduate403&&d.kind==='candy')work643[d.road441?'road':'search']++;
     if(d?.experiment){work643.replay++;this.team644=d.experiment.mons}
     return super.postMessage(d,...args);
    }
   };
  },require('../chrome/manifest.json').version);
  await page.goto('http://localhost/planner.html');
  await page.waitForFunction(()=>window.PCP_APP?.data()?.endgame565&&PCP_APP.data().moves);
  await page.evaluate(reserveOnly=>{
   const day=PCP.ugDate(),ids=[717,384,483,48701,250,382,644,150,6,9,3,149,248,376,445,635,706,94,144,145,146,248,381,380,254,384,150,445,260,94,38601,19];
   window.update643=(level,id=643)=>{
    const mons=ids.map((i,j)=>({uid:'m'+j,id:i,level:j===ids.length-1?level:j%4===0?100:55+j,rank:j===ids.length-1?0:j%4===0?5:2,shiny:j%3===0}));
    if(reserveOnly){
      // One unfinished candidate in an otherwise trained rock team.
      const {candy,tastes}=PCP_APP.data().endgame565;
      for(const [i,sh] of candy.rock)if(!mons.some(m=>m.id===i&&m.shiny===!!sh))
        mons.unshift({id:i,uid:'r'+i+'_'+sh,shiny:!!sh});
      for(const m of mons.slice(0,-1)){
        const [plus,minus]=tastes[m.id]||['atk','spa'];
        Object.assign(m,{level:m.id===484?99:100,rank:5,taste:{h:minus,up:{[plus]:25},sw:{},n:25}});
      }
    }
    const raw={trainer:{id,since:11},lastTick:Date.now(),autoSwitch:false,mons,team:mons.slice(0,6).map(m=>m.uid),
     adv:{chapter:83,unlocked:101,badges:['Maître Hoenn','Maître Kalos']},travel:{to:['johto','hoenn','sinnoh','unova','kalos']},
     candy:{played:day,runs:0},items:{'rare-candy':25,'exp-candy-big':45},under:{day,sent:0,used:{},slots:[],gems:{}},updatedAt:Date.now()};
    const s=PCP.slim(raw);
    s.program8={day,candy:'rock',bloc:{boss:71,taste:'atk'}};
    PCP_APP.setSnap(s,'manual');
   };
   update643(18);
  },reserveOnly);
  await page.locator('#tabs [data-t="candy"],[data-t="candy"]:visible').first().click();
  const road=page.locator('[data-road441]'),summary=road.locator(':scope > summary'),hint=page.locator('[data-reserve493]');
  await summary.waitFor();
  if(depth===32){
   await page.getByText('加算到 32 趟',{exact:true}).tap();
   await page.waitForFunction(()=>document.querySelector('[data-stage440="done"] [data-road441]')&&
    document.querySelector('[data-stage440="done"]').innerText.includes('32 趟'));
  }
  assert.equal(await page.locator('[data-switch635]').count(),1);
  await page.evaluate(()=>update643(19));
  await hint.waitFor({timeout:5000});
  const initial=await page.evaluate(()=>({...work643}));
  const done=async()=>{
   await page.waitForFunction(()=>document.querySelector('[data-road441][open] [data-round441]')||/这批组合没有多拿奖励|暂时没有可上场的培养对象|重试|队伍有变化|按新阵容重算/.test(document.querySelector('[data-road441][open]')?.innerText||''));
   assert.doesNotMatch(await road.innerText(),/重试|队伍有变化|按新阵容重算|已停止/);
  };
  tables.length=0;
  await road.evaluate(node=>{
   window.measure644=true;
   node.addEventListener('toggle',()=>{window.t644=performance.now()},{once:true});
   const observer=new MutationObserver(()=>{
    if(!node.querySelector('[data-round441]')&&!/没有多拿奖励|暂时没有可上场/.test(node.innerText))return;
    window.elapsed644=performance.now()-t644;observer.disconnect();
   });
   observer.observe(node,{childList:true,subtree:true});
  });
  await summary.tap();await done();
  const computed=await page.evaluate(()=>({...work643}));
  assert.equal(computed.search,initial.search);
  if(reserveOnly){
   const text=await page.locator('[data-stage440="done"]').first().innerText();
   assert.match(text,/今天先保留材料/);
   assert.match(text,/暂不推荐单练/);
   assert.match(await road.innerText(),/这批组合没有多拿奖励，先保留材料/);
  }
  assert(computed.road>initial.road);
  const calls=computed.road-initial.road,evt=computed.evt-initial.evt,lanes=computed.lanes-initial.lanes;
  const ms=await page.evaluate(()=>elapsed644),loads=tables.length;
  console.log(baseline?'baseline':'current',engine,width,depth,JSON.stringify({calls,evt,lanes,loads,ms,posts:computed.replay-initial.replay}));
  assert.equal(computed.live,0,'no worker retained at rest');
  assert.equal(evt,baseline?calls:1,'one search worker per open comparison');
  assert.equal(loads,evt*9,'one set of input tables per search worker');
  if(!baseline)assert(lanes<=2);
  const output=await road.evaluate(el=>({text:el.textContent,results:trace644.map(e=>JSON.stringify(e)).sort()}));
  assert.equal(output.results.length,calls+computed.replay-initial.replay);
  await summary.tap();await page.evaluate(()=>update643(20));await summary.tap();await done();
  assert.deepEqual(await page.evaluate(()=>({...work643})),computed);
  assert.equal(tables.length,loads);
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
  return {output,ms};
 }catch(e){
  console.log(errors.slice(-3),await page.locator('body').innerText().then(t=>t.slice(-580)));
  await page.screenshot({path:shot('failure')});throw e;
 }finally{await browser.close()}
}
(async()=>{
 const repeats=Number(process.env.REPEAT644)||1;
 for(let i=0;i<repeats;i++){
  if(!compare){await run(false);continue}
  const a=await run(!(i%2)),b=await run(!!(i%2));
  assert.deepEqual(a.output,b.output,'identical searches, per-team floors, receipts, training costs and display');
 }
})().catch(err=>{console.error(err);process.exitCode=1});
