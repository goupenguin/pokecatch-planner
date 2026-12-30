'use strict';
// Isolated extension-page storage, actual simulation workers. For a script
// package use its normal parent, iframe, storage and background messaging.
const assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs');
const pw=require(process.env.PCP_PLAYWRIGHT||'playwright');
const engine=process.env.ENGINE407||'chromium',script=process.env.PCP_USER721;
const dir=path.resolve(process.env.CHROME515||'chrome'),version=require(path.join(dir,'manifest.json')).version;
async function panel(browser,width){
 const height=width===390?844:width===820?1180:800,errors=[];
 const outer=await browser.newPage({viewport:{width,height},hasTouch:true,serviceWorkers:'block',timezoneId:'Asia/Shanghai'});
 outer.on('pageerror',err=>errors.push(err.message));outer.setDefaultTimeout(18000);
 const host='https://pokecatch-online.app/';
 await outer.route('**/*',r=>{
   const url=new URL(r.request().url());
   if(url.href===host)return r.fulfill({contentType:'text/html',body:'<!doctype html><meta charset="utf-8"><div id="app"></div>'});
   if(!script&&url.origin==='http://localhost'&&/^\/(?:data\/)?[\w.-]+$/.test(url.pathname)&&fs.existsSync(dir+url.pathname))
     return r.fulfill({path:dir+url.pathname});
   return r.abort();
 });
 await outer.addInitScript(({version,script})=>{
   const set=Storage.prototype.setItem;
   window.gameWrites721=0;
   Storage.prototype.setItem=function(k,v){
     if(k==='gachamon-save-v1')throw Error('unexpected game write '+(++gameWrites721));
     return set.call(this,k,v);
   };
   if(script)return;
   const store={},calls=[],sub=[];
   window.calls721=calls;
   window.browser={runtime:{id:'test721',getURL:x=>location.origin+'/'+x,getManifest:()=>({version}),onMessage:{addListener(){}},
     sendMessage:async m=>{
       if(m?.pcp!=='evtPlan'||m.kind!=='tower')return {};
       const snap=store.pcpSnap,key=PCT.key418(snap,m.week,version);
       calls.push(m.week);
       const res=await new Promise((resolve,reject)=>{
         const w=new Worker('evtworker.js');
         w.onmessage=({data})=>{if(data.t==='progress')return;w.terminate();if(data.err)reject(Error(data.err));else resolve(data.res)};
         w.onerror=e=>{w.terminate();reject(Error(e.message))};
         w.postMessage({t:'run',kind:m.kind,arg:m.week,deadline:m.deadline,snap});
       });
       await browser.storage.local.set({pcpEvtPlan:{...store.pcpEvtPlan,[key]:{res},['last|tower|'+m.week]:{key}}});
       return {ok:1,key,res};
     }},
     storage:{local:{get:async()=>({...store}),remove:async()=>{},set:async d=>{
       Object.assign(store,d);for(const fn of sub)fn(Object.fromEntries(Object.entries(d).map(([k,v])=>[k,{newValue:v}])),'local');
     }},onChanged:{addListener(fn){sub.push(fn)}}}};
 },{version,script:!!script});
 let p=outer;
 try{
   if(script){
     await outer.goto(host);await outer.addScriptTag({path:path.resolve(script)});
     await outer.locator('[data-pcp=btn]').evaluate(el=>el.click());
     p=await (await outer.waitForSelector('iframe[data-pcp=panel][data-health=ok]')).contentFrame();
   }else await outer.goto('http://localhost/planner.html');
   await p.waitForFunction(()=>window.PCP_APP?.data()?.endgame565&&PCP_APP.data().moves);
   const weeks=await p.evaluate(async()=>{
     const week=PCT.weekKey(),day=PCP.ugDate();
     const mons=[1,2,3,5,6,7,8,25,149,384,382,383].map((id,i)=>({id,uid:'m'+i,level:i<8?50:100,rank:i<8?2:5,shiny:i===1}));
     const now=Date.now(),raw={adv:{chapter:83,unlocked:101,badges:['Maître Hoenn']},lastTick:now,updatedAt:now,
       travel:{to:['johto','hoenn','sinnoh','unova','kalos']},autoSwitch:true,mons,team:mons.slice(0,6).map(m=>m.uid),
       tower:{best:{week,floor:14},paid:{[week]:14}},under:{day,sent:0,used:{},slots:[],gems:{}},items:{},dex:{2:{shiny:true,caught:1}}};
     window.fixture721=async(id=721,change=false)=>{
       const s=PCP.slim({...raw,trainer:{id,since:1},mons:change?mons.slice(1):mons});
       s.program8={day};
       await (globalThis.browser||globalThis.chrome).storage.local.set({pcpSnap:s});
       PCP_APP.setSnap(s,'manual');
     };
     await fixture721();return [0,1,2].map(i=>new Date(Date.parse(week)+604800000*i).toISOString().slice(0,10));
   });
   const loc=s=>p.locator(s).first(),button=i=>loc('[data-week721="'+weeks[i]+'"]');
   const block=loc('[data-fold=tower-weeks721]'),title=block.locator('summary'),field=loc('[data-tower-goal635]');
   await loc('[data-t=tower]:visible').tap();
   await field.waitFor();assert.equal(await field.inputValue(),'24');
   await loc('[data-evt-retry=tower]').tap();
   await loc('[data-target721]').waitFor();assert.match(await loc('[data-target721]').textContent(),/24 层.*\/11 趟达标/);
   await title.tap();await button(1).tap();
   await button(1).waitFor({state:'detached'});assert.ok(await block.evaluate(d=>d.open));
   await button(2).tap();await button(2).waitFor({state:'detached'});
   assert.equal(await block.locator('b').count(),2);
   await field.fill('101');await field.press('Enter');await p.waitForFunction(()=>document.querySelector('[data-target721]')?.textContent.includes('101 层'));
   assert.match(await title.textContent(),/101 层/);
   assert.equal(await block.locator('b').count(),2);
   if(!script)assert.deepEqual(await p.evaluate(()=>calls721),weeks);
   await block.evaluate(el=>el.scrollIntoView({block:'center'}));
   const shape=await block.evaluate(d=>[d.scrollWidth-d.clientWidth,d.getBoundingClientRect().right<=innerWidth+1]);
   assert.deepEqual(shape,[0,true]);
   await outer.screenshot({path:path.join(process.env.PCP_SHOTS||'dist',engine+'-'+width+'-weeks721.png')});
   const detail=loc('[data-fold=tower-sim]>summary'),roster=loc('[data-fold=tower-roster]>summary');
   const members=p.locator('[data-fold=tower-roster] [data-ug-member]');
   const before=await members.count();
   console.log('roster before opening',engine,width,before);
   assert.equal(before,0,'collapsed roster built member controls');
   assert.equal(await p.locator('aside.next105').filter({hasText:/趟达标/}).count(),0,'duplicate target');
   await detail.tap();assert.equal(await p.locator('[data-opening721] button').count(),6);
   assert.equal(await members.count(),0);
   await roster.tap();await members.first().waitFor();
   const labels=()=>members.evaluateAll(xs=>xs.map(x=>[x.dataset.ugMember,x.dataset.form,x.dataset.sh]));
   const expected=await labels();
   assert.equal(expected.length,12);assert.equal(new Set(expected.map(x=>x[0])).size,12);
   assert.ok(expected.some(x=>x[1]==='2'&&x[2]==='1'));
   await field.fill('103');await field.press('Enter');
   await p.waitForFunction(()=>document.querySelector('[data-target721]')?.textContent.includes('103 层'));
   await members.first().waitFor();assert.deepEqual(await labels(),expected);
   await detail.tap();await members.first().waitFor({state:'detached'});
   await detail.tap();await members.first().waitFor();assert.deepEqual(await labels(),expected);
   await roster.tap();await members.first().waitFor({state:'detached'});
   await roster.tap();await members.first().waitFor();assert.deepEqual(await labels(),expected);
   await p.evaluate(()=>fixture721(721,true));
   await loc('[data-target721]').waitFor({state:'detached'});assert.equal(await field.inputValue(),'103');
   assert.equal(await members.count(),0);
   await button(1).tap();await button(1).waitFor({state:'detached'});
   assert.equal(await p.locator('[data-week721]').count(),1);
   if(!script)assert.deepEqual(await p.evaluate(()=>calls721),[...weeks,weeks[1]]);
   await p.evaluate(()=>fixture721(723));
   await p.waitForFunction(()=>document.querySelector('[data-tower-goal635]')?.value==='24');
   assert.equal(await p.locator('[data-week721]').count(),2);
   assert.equal(await outer.evaluate(()=>gameWrites721),0);assert.deepEqual(errors,[]);
   console.log('PASS',engine,width,version,script?'userscript':'extension page','three weeks, target, changed member, account');
 }catch(e){
   console.log(errors.slice(0,4),await p.locator('#towercard').first().textContent({timeout:1000}).then(s=>s.slice(0,450)).catch(()=>''));throw e;
 }finally{await outer.close()}
}
(async()=>{
 const b=await pw[engine].launch({headless:true});
 try{for(const width of process.env.WIDTH721?[+process.env.WIDTH721]:[390,820,1280])await panel(b,width)}
 finally{await b.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
