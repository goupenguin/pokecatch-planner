'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const play=require(process.env.PCP_PLAYWRIGHT||'playwright');
const engine=process.argv[2]||'chromium';
async function run(browser,width){
 const page=await browser.newPage({viewport:{width,height:width>600?1180:844},hasTouch:true,timezoneId:'Asia/Shanghai'});
 const errors=[];page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(8000);
 await page.route('**/*',r=>{
  const u=new URL(r.request().url()),file='chrome'+u.pathname;
  if(u.origin==='http://localhost'&&/^\/(?:data\/)?[\w.-]+$/.test(u.pathname)&&fs.existsSync(file))return r.fulfill({path:file});
  return r.abort();
 });
 await page.addInitScript(version=>{
   const t=Date.parse('2026-12-15T17:00Z');Date.now=()=>t+Math.floor(performance.now());
   const store={};
   window.browser={runtime:{id:'offline',getURL:t=>location.origin+'/'+t,getManifest:()=>({version}),sendMessage:async()=>({}),onMessage:{addListener(){}}},
     storage:{local:{get:async()=>store,set:async m=>Object.assign(store,m),remove:async()=>{}},onChanged:{addListener(){}}}};
 },require('../chrome/manifest.json').version);
 await page.goto('http://localhost/planner.html');
 await page.waitForFunction(()=>window.PCP_APP?.data()?.wild&&PCP_APP.data().moves);
 await page.evaluate(()=>{
   const day=PCP.ugDate(),id=73821;
   let seq=0;
   window.new542=(kind='live',who=542)=>{
    const mons=Array.from({length:16},(_,i)=>({uid:i+1,id:i+1,level:91,rank:1}));
    const s=PCP.slim({trainer:{id:who,since:123},adv:{chapter:2,unlocked:101},mons,team:[1,2,3,4,5,6],stats:{battles:seq},elite:{},mega:{},wildN:11,updatedAt:Date.now()});
    Object.assign(s,{program8:kind==='solo'?{day}:{day,mega:id},elite:{},eventTeams:{['zone:'+id]:[1,2,3,4,5,6]},
     under:{day,used:{},regionBlocked:[],extra:0,slots:[],next:['flooded'],sent:7},_sig:'fixture'+(++seq),_calcSig:'fixture'+seq});
    if(kind==='back')s.under.slots=[{bay:0,mons:[1,2,3],theme:'flooded',end:Date.now()-1000,from:1}];
    if(kind==='shiny')s.rst={...s.rst,battleShiny:true};
    PCP_APP.setSnap(s,'local');
    return s;
   };
   const s=new542();
   window.insert542=s=>{
    const tag='boss|'+id+'|6',roster=PCP.ugRoster(s,day);
    const row={b:'flooded',bay:0,wave:0,number:8,team:[7,8,9],start:51,floor:168.4,value:4.75,seconds:450};
    const data={ugday:{goal:PCP.ugGoal(s),plan:[row],route:[row],ugSig:roster.stamp()},
     [tag]:{team:[1,2,3,4,5,6],win:1,trial:{n:4000,wins:4000,meanWinSteps:41.2},
      bossStage:PCC.bossStage(tag,s),raidStamp440:PCC.raidStamp440(s,id),roster91:PCC.roster91(s),
      bossModel:PCC.BOSS_MODEL,bossNight:!!s.bossNight,bossWeather:null}};
    for(const [k,res] of Object.entries(data)){
     PCP_CACHE.byTag[k]='demo-'+k;
     PCP_CACHE.byKey['demo-'+k]={tag:k,res,at:Date.now()};
    }
    PCP_CACHE.rev++;PCP_APP.render();
   };
   insert542(s);
   window.sim542=0;window.calls542=0;
   const send=Worker.prototype.postMessage;
   Worker.prototype.postMessage=function(m,...args){if(['run','friends472','raid417','options521'].includes(m.t))sim542++;return send.call(this,m,...args)};
   for(const k of ['bossWin','ugBudget106','raidPlanner440','ugDepth']){
    const before=PCC[k];PCC[k]=(...args)=>{calls542++;return before(...args)};
   }
 });
 const card=page.locator('.home105'),rows=card.locator('.route106 button'),summary=card.locator('[data-fold=basis542]>summary');
 await card.waitFor();
 async function first(part){
  try{await page.waitForFunction(part=>document.querySelector('.home105 .route106 b')?.textContent.includes(part),part,{timeout:4800})}
  catch(e){throw Error(part+' not found '+(await card.innerText()).slice(0,340)+' errors='+errors.join(','))}
 }
 await first('普通捕获');
 assert.equal(await rows.count(),3);
 assert.match(await rows.nth(0).innerText(),/原队模拟全胜.*41\.2 次行动.*捕捉另算/);
 assert.equal(await card.locator('[data-fold=basis542][open]').count(),0);
 await summary.tap();
 const details=card.locator('[data-fold=basis542]');
 const notes=await details.innerText();assert.match(notes,/4,000 场模拟全胜/);assert.match(notes,/不代表捕捉率/);
 assert.match(notes,/从 51 层起.*168\.4 层/);assert.match(notes,/选队时再核对可借好友和剩余次数/);
 assert.equal(await card.evaluate(el=>[el,...el.querySelectorAll('.route106 button,.basis542')].every(x=>x.scrollWidth<=x.clientWidth+2)),true);
 if(process.env.PCP_SHOTS)await card.screenshot({path:path.join(process.env.PCP_SHOTS,'today542-'+engine+'-'+width+'.png')});
 await page.evaluate(async()=>{for(let i=0;i<6;i++){PCP_APP.render();await new Promise(r=>setTimeout(r,60))}});
 assert.equal(await details.evaluate(x=>x.open),true);
 const counters=await page.evaluate(()=>[sim542,calls542]);assert.deepEqual(counters,[0,0]);
 await summary.tap();
 await page.locator('[data-today2112]').first().tap();
 await page.locator('dialog [data-today-list] .route106').waitFor();
 assert.equal(await page.locator('dialog [data-today-list] button').count(),3);
 await page.locator('dialog [data-dismiss2112]').tap();
 await page.evaluate(()=>new542('shiny'));await first('先完成当前异色战');
 await page.evaluate(()=>new542('back'));await first('到时');
 assert.match(await rows.first().innerText(),/实际领取/);
 await page.evaluate(()=>{const s=new542('solo');insert542(s)});await first('51 层起');
 assert.match(await rows.first().innerText(),/自有队预计.*约 .*选队时再核对好友名额/);
 await page.evaluate(()=>{PCP_CACHE.byKey['demo-ugday'].stale=1;PCP_APP.render()});await first('比较地下队');
 await page.evaluate(()=>new542('live',299));await first('普通捕获');
 assert.doesNotMatch(await card.innerText(),/41\.2|168\.4|自有队预计|模拟全胜/);
 assert.equal(await details.count(),0);
 assert.deepEqual(errors,[]);
 console.log('PASS today542',engine,width,'priority, receipts, saved teams, cache, no repeat simulation');
 await page.close();
}
(async()=>{
 const b=await play[engine].launch();
 try{for(const w of [320,820])await run(b,w)}finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
