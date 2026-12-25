'use strict';
// Exercise both sides of the receipt channel with only synthetic local saves.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const play=require(process.env.PCP_PLAYWRIGHT||'playwright');
const engine=process.argv[2]||'chromium';
process.env.ENGINE407=engine;
async function observe(){
 await require('./page407.cjs')(async(page,errors)=>{
   await page.evaluate(()=>{
     const at=Date.now();
     mock.pension={mons:[],eggs:[{id:25,uid:'egg-private',k:8,laidAt:at-1000,sp:2,bx:1}],laid:9};
     mock.stats.hatched=0;
     mock.worldOuts=[{id:'npc-private',world:true,mon:{id:25,uid:'mon-private'},at:at-60000,want:7,ready:at+1000,expires:at+600000}];
     window.k520=PCP.outcomes520.storeKey(PCP.ugOwner(PCP.slim(mock)));
     store161();
   });
   await page.waitForFunction(()=>setup407[k520]?.rows?.length===2,null,{timeout:6000});
   await page.evaluate(()=>{
     const r=setup407[k520].rows.find(r=>r.kind==='egg');
     mock.mons.push({uid:50,id:25,level:5,egg:true,ek:8,esp:2,ebx:1,shiny:r.expect});
     mock.pension.eggs=[];mock.stats.hatched++;
     mock.tradeLog=[{at:Date.now(),step:'world-back',tid:'npc-private',id:25,err:'secret'}];
     mock.worldOuts=[];
     store161();
   });
   await page.waitForFunction(()=>setup407[k520].rows.every(r=>r.end),null,{timeout:6000});
   const data=await page.evaluate(()=>({rows:PCP.outcomes520.rowsFor(setup407,PCP.ugOwner(PCP.slim(mock))),state:setup407[k520]}));
   assert.equal(data.rows.find(r=>r.kind==='npc').result,false);
   assert.equal(data.rows.find(r=>r.kind==='egg').result,true);
   assert.doesNotMatch(JSON.stringify(data.state),/secret|private|since|seed|tid/);
   assert.deepEqual(errors,[]);
 },{economy:false});
 console.log('PASS '+engine+' observed egg and NPC via save events');
}
async function view(browser,width){
 const page=await browser.newPage({viewport:{width,height:844},hasTouch:true});
 const errors=[];page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(6500);
 await page.route('**/*',r=>{
   const u=new URL(r.request().url()),file='chrome'+u.pathname;
   if(u.origin!=='http://localhost'||!/^\/[\w./-]+$/.test(u.pathname)||!fs.existsSync(file)||!fs.statSync(file).isFile())return r.abort();
   return r.fulfill({path:file});
 });
 await page.addInitScript(version=>{
   const m={},listeners=[];window.reads520=0;
   const get=async keys=>{
     if(Array.isArray(keys)&&keys.some(k=>k.startsWith('pcpChecks520_'))){
       reads520++;if(window.delay520)await new Promise(res=>window.unlock520=res);
     }
     return structuredClone(m);
   };
   window.browser={runtime:{id:'test',getURL:x=>location.origin+'/'+x,getManifest:()=>({version}),sendMessage:async()=>({}),onMessage:{addListener(){}}},
     storage:{local:{get,set:async data=>{
       Object.assign(m,data);
       for(const f of listeners)f(Object.fromEntries(Object.entries(data).map(([k,v])=>[k,{newValue:v}])),'local');
     },remove:async()=>{}},onChanged:{addListener:f=>listeners.push(f)}}};
 },require('../chrome/manifest.json').version);
 await page.goto('http://localhost/planner.html');
 await page.waitForFunction(()=>window.PCP_APP?.data()?.moves);
 await page.evaluate(()=>{
   window.make520=(id=5,n=0)=>{
     const s=PCP.slim({trainer:{id,since:1},mons:Array.from({length:8},(_,i)=>({uid:i+1,id:i+1,level:55})),
       team:[1,2,3,4,5,6],stats:{battles:n},wildN:9+n,adv:{chapter:2,unlocked:4},updatedAt:Date.now()});
     s._sig=id+'-'+n;s._calcSig=String(id);
     PCP_APP.setSnap(s,'local');
     return PCP.ugOwner(s);
   };
   const owner=make520(),now=Date.now();
   window.deposit520=count=>browser.storage.local.set({['pcpSnipeLog_'+owner]:Array.from({length:count},(_,i)=>({
     id:25,at:90+i,when:now-i,status:i===2?'pending':i===4?'escaped':'caught',report:{sighted:now-1,actualId:25,shakes:4}})),
     ['pcpUgAudit:'+owner]:{owner,items:[{done:true,end:now,from:1,fixed:42,reach:41,firstDiff:30}]},
     ['pcpChecks520_'+owner]:{owner,v:1,rows:[{kind:'egg',k:3,id:26,seen:now,expect:false},
       {kind:'npc',id:1,seen:now,step:'cap',state:'cap',end:now}]}});
   return deposit520(7);
 });
 const fold=page.locator('details[data-fold=checks520]'),summary=fold.locator('>summary');
 await summary.waitFor();
 assert.equal(await page.evaluate(()=>reads520),0);
 await summary.tap();
 const groups=fold.locator('[data-checks520]>details');
 await groups.nth(3).waitFor({state:'attached'});
 assert.equal(await fold.locator('[data-result]').count(),0);
 await groups.nth(0).locator('summary').tap();
 const entries=fold.locator('[data-result]');
 await entries.nth(4).waitFor();
 assert.match(await entries.first().innerText(),/偏差.*#25/);
 await fold.getByText('再看 5 条').first().tap();
 assert.equal(await entries.count(),7);
 await page.evaluate(()=>make520(5,1));
 assert.equal(await entries.count(),7);
 await page.evaluate(()=>deposit520(8));
 await groups.first().getByText(/一致 6\/7/).waitFor();
 await entries.nth(7).waitFor();
 assert.equal(await fold.evaluate(el=>el.scrollWidth<=el.clientWidth+1),true);
 if(process.env.PCP_SHOTS)await fold.screenshot({path:path.join(process.env.PCP_SHOTS,'checks520-'+width+'-'+engine+'.png')});
 await summary.tap();
 await page.waitForFunction(()=>document.querySelector('[data-checks520]').childElementCount===0);
 await page.evaluate(()=>window.delay520=true);
 await summary.tap();await page.waitForFunction(()=>!!window.unlock520);
 await page.evaluate(()=>{make520(7);window.delay520=false;unlock520()});
 await page.waitForFunction(()=>!document.querySelector('[data-fold=checks520]')?.open);
 await summary.tap();
 await fold.getByText('野闪 · 暂无记录').waitFor();
 assert.doesNotMatch(await fold.innerText(),/#25|偏差|一致 6/);
 assert.deepEqual(errors,[]);
 await page.close();
 console.log('PASS '+engine+' receipt panel '+width+' fold, live updates, owner switch');
}
(async()=>{
 await observe();
 const b=await play[engine].launch({headless:true});
 try{for(const width of [320,820])await view(b,width)}finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
