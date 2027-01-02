'use strict';
// Offline real EventTeam and worker. One test injects only an error receipt to
// check the UI and the input signature when the comparison cannot be completed.
process.env.PCP_CLIENT||='0640';
const assert=require('node:assert/strict'),path=require('node:path');
const pw=require(process.env.PCP_PLAYWRIGHT||'playwright');
const {open,inject,scene,close}=require('./vx633-all-teamswitch-matrix.test.cjs');
const zone={key:'zone:145',attr:'lz-team',value:'145',id:145,size:6,loans:['f:guest0:p0'],real:true,trusted:'tap'};
const ids=Array.from({length:6},(_,i)=>'m'+i);
async function run(browser,width,height,mode){
 const p=await open(browser,width,height),engine=browser.browserType().name();
 const report=()=>p.evaluate(()=>({
   status:test633.status(),t:trace894,
   slots:[...document.querySelectorAll('#evt-team>.slot[data-uid]')].map(el=>el.dataset.uid).filter(Boolean),
   saved:saved633().eventTeams['zone:145'],message:document.querySelector('.pm-chip')?.innerText,
   retry:document.querySelector('[data-pcp-resume="1"]')?.innerText,
   marks:[...document.querySelectorAll('.pm-box')].filter(e=>e.offsetHeight>0).length,
   spill:document.documentElement.scrollWidth-innerWidth
 }));
 const settled=async()=>{
   await p.waitForFunction(()=>test633.status().done&&!test633.status().running,null,{timeout:25500});
   await p.waitForTimeout(260);
   const state=await report();
   assert.deepEqual(state.slots,state.saved);assert.equal(state.t.starts,0);
   assert.equal(state.t.leak,false);assert(state.spill<=2);
   return state;
 };
 try{
   await p.evaluate(mode=>{
     const a=client633,g=a.Game,s=g.S;
     const list=Cloud.friends.list;
     list.splice(2);
     list[0].lend=[{u:'p0',id:['tie','cycles'].includes(mode)?131:409,level:100,rank:5,shiny:false}];
     list[1].lend=[{u:'p0',id:131,level:100,rank:5,shiny:false}];
     if(a.Cloud.friends.test)a.Cloud.friends.test(list);else a.Cloud.friends.list=list;
     s.mons=[248,473,461,464,471,131].map((id,i)=>({...g.makeMon(id,100,{shiny:false}),rank:5,reg:'kanto',uid:'m'+i}));
     s.team=s.mons.map(m=>m.uid);
     s.eventTeams={'zone:145':s.team.slice()};
     g.save();
     const t=window.trace894={jobs:[],starts:0,drops:0,leak:false,responses:[]};
     document.addEventListener('click',e=>{
       if(e.target.closest('[data-lz-go],[data-raid-go],#evt-go,[data-evt-go],[data-mr-go]')){
         e.stopImmediatePropagation();e.preventDefault();t.starts++;
       }
     },true);
     document.addEventListener('pointerdown',e=>{if(!e.isTrusted&&e.target.closest('#evt-pick'))t.drops++},true);
     const post=Worker.prototype.postMessage;
     Worker.prototype.postMessage=function(m,...args){
       if(m.t==='friends472'&&m.kind==='boss'){
         const current=new Set(m.current);
         t.jobs.push({count:m.offers.length,slots:m.current.length,held:m.offers.filter(x=>x.selected).length,
           locked:m.locked.filter(x=>current.has(x)).length,only:m.priorityFriends?.mode==='only',
           dom:[...document.querySelectorAll('#evt-pc [data-uid]')].filter(e=>current.has(e.dataset.uid)).length});
         t.leak||=/LocalName|f:guest/.test(JSON.stringify(m));
         this.addEventListener('message',e=>{
           if(e.data?.reqId582===m.reqId582&&e.data?.result){
             const r=e.data.result;
             t.responses.push({win:r.win,retained:r.retained,current:r.currentTrial?.n,n:r.trial?.n});
           }
         });
         if(mode==='error'&&t.jobs.length===1){
           const data={reqId582:m.reqId582,reason:'short-team',error:'fixture unsafe diagnostic'};
           setTimeout(()=>this.dispatchEvent(new MessageEvent('message',{data})),30);
           return;
         }
       }
       return post.call(this,m,...args);
     };
   },mode);
   await inject(p,source=>mode!=='error'?source:source.replace('function recOf(f,eligible){',
     'function recOf(f,eligible){if(f.k==="boss"&&!f.waiting)return {team:["m0","m1","m2","m3","m4","m5"],win:1};'));
   await scene(p,zone);
   let r=await settled();
   assert.equal(r.t.jobs.length,1);
   assert.equal(r.t.jobs[0].slots,6);assert.equal(r.t.jobs[0].locked,0);
   assert.equal(r.t.jobs[0].dom,0,'the native PC list omits the current slots');
   if(mode==='error'){
     assert.equal(r.t.drops,0);assert.deepEqual(r.slots,ids);
     assert.match(r.message,/不足 6 人/);assert.doesNotMatch(r.message,/fixture|正在/);
     assert(r.marks>0,'keep the existing recommendation visible');
     assert.equal(r.retry,'重新读取好友');
     await p.locator('[data-pcp-resume="1"]').tap();
     await p.waitForTimeout(610);
     r=await settled();assert.equal(r.t.jobs.length,1,'no identical worker resubmission');assert.equal(r.t.drops,0);
     await p.evaluate(async()=>{
       const group=PCP.inputHash('guest0');
       await browser.storage.local.set({pcpPriorityFriends633:{groups:[group],mode:'only'}});
     });
     await p.locator('[data-pcp-resume="1"]').tap();
     await p.waitForFunction(()=>trace894.jobs.length===2);
     r=await settled();assert.equal(r.t.jobs.length,2);assert.equal(r.status.confirmed,true);
   }else{
     assert.equal(r.status.confirmed,true,JSON.stringify(r));
     assert.equal(r.t.responses[0].current,4000);assert.equal(r.t.responses[0].n,4000);
     if(mode==='tie'||mode==='cycles'){
       assert.equal(r.t.drops,0);assert.deepEqual(r.saved,ids);
       if(mode==='cycles')for(let i=0;i<5;i++){
         const remove=p.locator('#evt-team > .slot[data-uid="m5"]');
         await remove.tap();
         await p.waitForFunction(()=>saved633().eventTeams['zone:145'].length===5);
         const resume=p.locator('[data-pcp-resume="1"]');
         await resume.waitFor({timeout:6500});
         const before=await report();
         assert.deepEqual(before.slots,r.slots.filter(u=>u!=='m5'));
         assert.deepEqual(before.saved,before.slots);
         assert.equal(before.status.cancelled,true);
         assert.doesNotMatch(before.message,/合排未完成|队员不足/);
         if(i%2){
           await p.locator('#evt-pc .pc-cell[data-uid="m5"]').tap();
           await p.waitForFunction(()=>saved633().eventTeams['zone:145'].length===6);
           await p.waitForTimeout(250);
           assert.deepEqual((await report()).slots,[...before.slots,'m5']);
           await remove.tap();
           await resume.waitFor({timeout:6500});
         }
         await resume.tap();
         await p.waitForFunction(()=>saved633().eventTeams['zone:145'].length===6,null,{timeout:12000});
         r=await settled();
         assert.equal(r.status.confirmed,true,JSON.stringify(r.status));
         assert.doesNotMatch(r.message,/重新读取好友|合排未完成|队员不足/);
         assert.deepEqual(new Set(r.slots),new Set(ids));
         assert.equal(r.t.responses.at(-1).n,4000);
       }
     }else{
       assert.equal(r.saved.filter(x=>x.startsWith('f:')).length,1);
       const saved=r.saved,drops=r.t.drops;
       await close(p);
       await p.evaluate(async mode=>{
         const g=client633.Game;
         if(mode==='five'){
           const current=new Set(g.S.eventTeams['zone:145']);
           g.S.mons=g.S.mons.filter(m=>current.has(m.uid));
           g.S.team=g.S.mons.map(m=>m.uid);
           g.save();test633.refresh();
         }
         const group=PCP.inputHash(mode==='five'?'unlisted':'guest1');
         await browser.storage.local.set({pcpPriorityFriends633:{mode:'only',groups:[group]}});
       },mode);
       await p.waitForFunction(()=>test633.ready());
       await scene(p,zone);
       r=await settled();
       assert.equal(r.t.jobs.length,2,JSON.stringify(r));assert.equal(r.t.jobs[1].only,true);
       assert.equal(r.t.jobs[1].held,1);assert.equal(r.t.responses[1]?.current,4000);
       assert.equal(r.t.responses[1]?.retained,true);assert.equal(r.status.confirmed,true,JSON.stringify(r));
       assert.deepEqual(r.saved,saved);assert.equal(r.t.drops,drops);
     }
   }
   assert.deepEqual(p.errors,[]);
   if(process.env.PCP_SHOTS)await p.screenshot({path:path.join(process.env.PCP_SHOTS,[engine,width,'friend894',mode].join('-')+'.png')});
   console.log('PASS',engine,width,mode,JSON.stringify(r.t),r.status.friend);
 }catch(err){console.error('STATE',mode,JSON.stringify(await report()));throw err}
 finally{await p.close()}
}
(async()=>{
 const engine=process.env.ENGINE407||'chromium',b=await pw[engine].launch({headless:true});
 try{
   for(const [w,h] of [[390,844],[820,1180],[1280,800]]){
     if(process.env.WIDTH894&&w!==+process.env.WIDTH894)continue;
     for(const mode of (process.env.ONLY894||'tie,held,five,error,cycles').split(','))await run(b,w,h,mode);
   }
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
