'use strict';
const assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs');
const pw=require(process.env.PCP_PLAYWRIGHT||'playwright'),open=require('./wild690.ui.cjs');
const engine=process.env.ENGINE407||'chromium',shots=process.env.PCP_SHOTS;
async function check(browser,width,height){
 const {page,loc,fixture,errors,tap}=await open(browser,width,height);
 const query=t=>page.fill('#wild-search',t),wait=s=>loc(s).waitFor(),text=s=>loc(s).innerText();
 const items=()=>page.evaluate(()=>testStore.pcpWildLockQueue?.items||[]);
 async function inspect(tag){
   async function read(){
     return page.evaluate(()=>{
       const root=document.querySelector('#wildcard'),els=[...root.querySelectorAll('.ws-match842,.ws-tools,.ws-lead,.ws-board,.wild-grid,.ws-empty')].filter(e=>e.offsetHeight);
       const rects=els.map(e=>{const {x,y,width,height}=e.getBoundingClientRect();return [x,y,width,height]});
       const overlap=rects.some(([x,y,w,h],i)=>rects.slice(i+1).some(([l,t,a,b])=>l<x+w-1&&l+a>x+1&&t<y+h-1&&t+b>y+1));
       const overflow=Math.max(document.documentElement.scrollWidth-innerWidth,root.scrollWidth-root.clientWidth,...els.map(e=>e.scrollWidth-e.clientWidth));
       const btn=root.querySelector('[data-book842]'),r=btn?.getBoundingClientRect();
       return {overlap,overflow,rects,visible:!btn||r.bottom<=innerHeight&&btn.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))};
     });
   }
   await page.waitForTimeout(140);const before=await read();
   if(shots){fs.mkdirSync(shots,{recursive:true});await page.screenshot({path:path.join(shots,'wild842-'+engine+'-'+width+'-'+tag+'.png')})}
   assert(before.visible&&!before.overlap&&before.overflow<=1,tag+JSON.stringify(before));
   await page.waitForTimeout(220);assert.deepEqual(await read(),before,tag+' shift');
 }
 try{
   await fixture('new');await tap('[data-t=wild]:visible');await wait('.ws-lead');
   await page.evaluate(()=>{
     const post=Worker.prototype.postMessage,normalize=String.prototype.normalize;
     window.findWork870={requests:0,normalized:0};
     Worker.prototype.postMessage=function(msg,...args){
       if(msg?.t==='wildFind842')findWork870.requests++;
       return post.call(this,msg,...args);
     };
     String.prototype.normalize=function(...args){findWork870.normalized++;return normalize.apply(this,args)};
   });
   const work=()=>page.evaluate(()=>({...findWork870}));
   const lead=await loc('.ws-lead').getAttribute('data-wid');
   assert.match(await text('.ws-lead'),/家族首闪|稀有形态/);await inspect('start');
   const result='#wild-nearest842 [data-result842="322"]';
   await query('呆火驼');await wait(result);assert.match(await text(result),/直接捕获.*北京时间 10:01:00.*还差 30 只/s);
   assert.equal(await page.evaluate(()=>document.activeElement.id),'wild-search');await inspect('numel');
   await query('喷火驼');await wait(result);assert.match(await text(result),/呆火驼 → 进化成 喷火驼/);
   assert.doesNotMatch(await text('#wildcard'),/没有符合搜索条件且能抓到的目标|没有能直接抓到的匹配目标|0 处匹配且预计可抓/);
   assert.equal(await page.locator('[data-book842]:visible').count(),1);
   assert.equal(await page.locator('#wild-results [data-wcatch505=all]:visible').count(),0,'no unrelated failed routes');
   const ready=await work();
   assert.equal(ready.requests,2);
   await page.locator('#wild-search').press('Enter');
   await page.waitForTimeout(120);await wait(result);
   assert.deepEqual(await work(),ready,'fresh result must not launch another scan or rebuild the species index');
   await tap(result+' [data-find842]');await wait(result);
   assert.equal((await work()).requests,3,'an explicit refresh still runs');
   await page.locator('#wild-search').focus();
   assert.deepEqual(await items(),[]);await inspect('camerupt');
   await page.evaluate(()=>{
     const s=structuredClone(current690);s.wildN++;s.wildPace.n=s.wildN;
     PCP_APP.setSnap(s,'manual');
   });
   await page.waitForFunction(()=>document.querySelector('#wild-nearest842')?.innerText.includes('还差 29 只'));
   assert.deepEqual(await items(),[],'reading a live update must not book a target');
   await tap('[data-book842]');await wait('.wq-row.active');const [reserved]=await items();
   assert.equal(reserved.at,5034);assert.equal(reserved.startN,5006);assert.equal(reserved.formId,322);assert(reserved.requireCatch505&&!reserved.candy561);
   assert.equal(await page.locator('[data-wq-toast]').count(),0,'active reservation is already displayed');
   await query('大钳蟹');await wait('[data-result842]');
   assert.equal((await items()).length,1,'searching ahead preserves the active booking');
   await inspect('next');
   await query('未知图腾');await wait('[data-find842="20101"]');
   assert.equal(await page.locator('#wild-nearest842 [data-find842]').count(),5);
   const beforeForms=await work();
   await query('XYZ');await wait('[data-empty842]');
   assert.match(await text('[data-empty842]'),/名称|编号/);
   assert.equal(await page.locator('#wild-results [data-wcatch505=all]:visible').count(),0,'no action without a matching route');
   assert.equal(await page.locator('#wild-nearest842 button').count(),0);
   await query('未知图腾');await wait('[data-find842="20101"]');
   const afterForms=await work();
   assert.equal(afterForms.requests,beforeForms.requests);
   assert(afterForms.normalized-beforeForms.normalized<100,'static names must not be normalized again on each query');
   console.log('SEARCH',engine,width,'cached enter kept',ready.requests,'two more queries',afterForms.normalized-beforeForms.normalized);
   await query('322');await wait('.ws-match842');assert.equal((await items())[0].uid,reserved.uid);
   assert.equal(await page.locator('[data-book842="5034"]').count(),0);
   await query('');await tap('[data-wq-del]');await wait('.ws-lead');
   await query('＃３２２');await wait(result);assert.match(await text(result),/直接捕获/);
   await query('');await wait('.ws-lead');
   await tap('[data-wperiod="0"]');await wait('.wild-grid');await wait('#ws-sort');
   const grid='.wild-grid .wild-row';
   assert.equal(await loc(grid).getAttribute('data-wid'),lead);
   assert(await page.locator(grid).evaluateAll(rs=>rs.every(r=>r.querySelector('[data-catch505]'))));
   await inspect('list');
   await tap('[data-ws-home]');await wait('.ws-lead');
   await query('呆火驼');await wait(result);await fixture('full');await loc('[data-book842]').waitFor({state:'detached'});
   await query('喷火驼');await wait('.ws-match842');assert.match(await text('.ws-match842'),/仓库已满/);
   await fixture('other');await loc('[data-result842]').waitFor({state:'detached'});
   assert.equal(await loc('#wild-search').inputValue(),'');
   await fixture('candy');await wait('.ws-empty');assert.match(await text('.ws-empty'),/抓不到.*巨人洞窟/s);
   assert.equal(await page.locator('[data-dead-candy561],[data-wcatch505=candy]').count(),0);
   await tap('.ws-empty [data-wcatch505=all]');await wait('.wild-grid');await inspect('blocked');
   assert(await page.locator(grid).evaluateAll(rs=>rs.length>0&&rs.every(r=>/抓不到/.test(r.innerText)&&!r.querySelector('[data-wq-add]'))));
   assert.equal(await page.evaluate(()=>saveWrites),0);assert.deepEqual(errors,[]);
   console.log('PASS',engine,width,height,lead,'exact, predecessor, reservation, full, switch, cave');
 }catch(err){console.error(errors,await text('#wild-nearest842').catch(()=>''),(await text('#wildcard')).slice(0,430));throw err}
 finally{await page.close()}
}
(async()=>{const b=await pw[engine].launch({headless:true});try{for(const [w,h] of [[357,556],[390,844],[820,1180],[1280,800]])await check(b,w,h)}finally{await b.close()}})().catch(e=>{console.error(e);process.exitCode=1});
