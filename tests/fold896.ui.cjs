'use strict';
// Feed staged results into the real panel. Inventory, extension storage
// and the worker receipts are deterministic local fixtures.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const pw=require(process.env.PCP_PLAYWRIGHT||'playwright');
const root=path.resolve(__dirname,'../chrome'),shots=process.env.PCP_SHOTS;
const code=fs.readFileSync(path.join(root,'app.js'),'utf8');
const fixture=`
window.foldTest896=(()=>{
 const realList=bossList;
 let score=0,listed,fail=false,paints=0;
 const draw=paintMain;
 paintMain=(...args)=>{paints++;return draw(...args)};
 const input=(owner=14,elite=0)=>{
   const mons=[248,473,461,464,471,131,409].map((id,i)=>({id,uid:'slot'+i,level:100,rank:4,shiny:true}));
   const s=PCP.slim({trainer:{id:owner,since:12},mons,team:[],
     adv:{chapter:83,unlocked:101,badges:['Forêt','Maître Kanto'],gifts:{}},
     under:{day:PCP.ugDate(),extra:3,sent:0,slots:[],used:{},next:[]}},
     {client640:true,client641:true});
   s.mons[0].w='pension';s.dexCaught=elite?[249]:[];s.dexShiny=[];
   s.elite=elite?{249:{r:{t:elite}}}:{};s.bossWeather={};
   s._sig=s._calcSig='fold'+owner+'-'+elite;
   setSnap(s,'manual');
   BOPEN='249';BSCROLL=false;listed=realList().filter(b=>[249,145].includes(b.bid));
   render();
   return listed.map(b=>[b.bid,b.title,b.cat,b.size]);
 };
 return {
   init(){
     TAB='bosses';MAINHTML=null;
     scheduleVisible=()=>{};
     bossList=()=>!listed?realList():listed.map(b=>{
       const team=SNAP.mons.slice(0,6),alt=SNAP.mons.slice(1,7);
       return {...b,plan:fail?null:{team,win:.71,dealt:.95,anyBusy:true,
        alt:{team:alt,win:.40+.1*score,dealt:.8},ups:score>1?[]:null}};
     });
     return input();
   },
   input,
   nextDay(){
     const prior=PCP.ugDate(),date=new Date(prior+'T00:00:00Z');
     date.setUTCDate(date.getUTCDate()+1);
     PCP.ugDate=()=>date.toISOString().slice(0,10);
     render();
   },
   switchTo(tab,id){TAB=tab;if(id)BOPEN=String(id);BSCROLL=false;render()},
   update(n,missing=false){
     score=n;fail=missing;
     for(let i=0;i<4;i++)renderAfterBossProgress588();
   },
   count(){return paints}
 };
})();
`;
const app=code.replace('window.PCP_APP={setSnap,',fixture+'window.PCP_APP={setSnap,');
assert.notEqual(app,code);
async function one(browser,width,height){
 const p=await browser.newPage({viewport:{width,height},hasTouch:true}),errors=[];
 const engine=browser.browserType().name();
 p.setDefaultTimeout(5500);
 p.on('pageerror',e=>{errors.push(e.message);console.error(e.message.slice(0,180))});
 await p.route('**/*',r=>{
   const u=new URL(r.request().url()),file=path.resolve(root,'.'+u.pathname);
   if(u.origin!=='http://localhost'||!file.startsWith(root+path.sep)||!fs.existsSync(file)||!fs.statSync(file).isFile())return r.abort();
   return u.pathname==='/app.js'?r.fulfill({contentType:'text/javascript',body:app}):r.fulfill({path:file});
 });
 await p.addInitScript(version=>{
   const memory={};
   window.browser={runtime:{id:'fixture',getURL:x=>location.origin+'/'+x,getManifest:()=>({version}),sendMessage:async()=>({}),onMessage:{addListener(){}}},
     storage:{local:{get:async()=>memory,set:async o=>Object.assign(memory,o),remove:async()=>{}},onChanged:{addListener(){}}}};
 },require('../chrome/manifest.json').version);
 const state=()=>p.evaluate(()=>{
    const d=document.querySelector('#bdetail'),t=d?.querySelector('.p2-full');
    return {open:t?.open,stage:d?.dataset.battle896,grid:!!t?.closest('.bgrid2'),card:!!d&&d===window.card896,summary:t?.firstElementChild===window.summary896,
      focus:document.activeElement===t?.firstElementChild,top:t?.getBoundingClientRect().top,
      y:scrollY,hit:d?.querySelector('.hero-mini .hm-t')?.innerText,paints:foldTest896.count(),
      spill:document.documentElement.scrollWidth-innerWidth};
 });
 const shot=async name=>{if(shots)await p.screenshot({path:path.join(shots,[engine,width,'fold896',name].join('-')+'.png')})};
 const summary=p.locator('#bdetail .p2-full>summary');
 const step=async (n,missing=false)=>{
   const count=await p.evaluate(()=>foldTest896.count());
   await p.evaluate(([n,missing])=>foldTest896.update(n,missing),[n,missing]);
   await p.waitForFunction(k=>foldTest896.count()>k,count);
   await p.waitForTimeout(240);
   const r=await state();
   assert.equal(r.paints-count,1,'repeated progress notifications should be coalesced');
   assert(r.spill<=2);
   return r;
 };
 const visit=async(tab,id)=>{
   await p.evaluate(([tab,id])=>foldTest896.switchTo(tab,id),[tab,id]);
   await p.waitForFunction(t=>document.getElementById('main').dataset.page===t,tab);
   await p.waitForTimeout(100);
 };
 try{
   await p.goto('http://localhost/planner.html');
   await p.waitForFunction(()=>window.PCP_APP?.data()?.endgame565);
   const bosses=await p.evaluate(()=>foldTest896.init());
   assert(bosses.find(b=>b[0]===249),JSON.stringify(bosses));
   await summary.waitFor();
   await summary.tap();
   await summary.evaluate(el=>{
     window.card896=el.closest('#bdetail');window.summary896=el;
     el.focus({preventScroll:true});el.scrollIntoView({block:'center',behavior:'instant'});
   });
   await p.waitForTimeout(250);
   const a=await state();
   assert(a.open);await shot('before');
   const b=await step(1);await shot('alt');
   const c=await step(2);await shot('ups');
   await visit('rem');await visit('bosses');
   const d=await state();await shot('return');
   console.log(engine,width,'stages',JSON.stringify([a,b,c,d]));
   assert.notEqual(a.hit,b.hit);assert.notEqual(b.hit,c.hit);
   for(const v of [b,c,d])assert.equal(v.open,true,'main lineup collapsed on refresh or return');
   for(const v of [b,c]){
     assert(v.card&&v.summary&&v.focus,'unrelated result replaced the open lineup or focus');
     assert(Math.abs(v.top-a.top)<3,'stage scroll position');
   }
   assert(Math.abs(d.top-a.top)<3,'return scroll position');
   await summary.tap();
   assert.equal((await step(3)).open,false);
   await summary.tap();
   assert.equal((await step(4,true)).open,undefined,'missing result must not show a stale lineup');
   assert.equal((await step(4)).open,true);
   if(bosses.find(b=>b[0]===145)){
     await visit('bosses',145);
     assert.notEqual((await state()).open,true,'another target inherited the lineup');
     await visit('bosses',249);
   }
   if(!(await state()).open)await summary.tap();
   await p.evaluate(()=>foldTest896.input(15));await p.waitForTimeout(400);
   assert.equal((await state()).open,false,'owner change');
   // Rebuild inside the lazy region list as well as the direct detail.
   const grid=p.locator('details[data-fold="boss-grid699"]');
   await grid.locator(':scope > summary').tap();
   await grid.locator('#bdetail .p2-full').waitFor();
   if(!(await state()).open)await summary.tap();
   await summary.evaluate(el=>{
     window.card896=el.closest('#bdetail');window.summary896=el;
     el.focus({preventScroll:true});el.scrollIntoView({block:'center',behavior:'instant'});
   });
   await p.waitForTimeout(250);
   const e=await step(3);
   assert(e.grid&&e.open&&e.card&&e.summary&&e.focus,JSON.stringify(e));
   await visit('rem');await visit('bosses');
   const f=await state();
   assert(f.open&&f.grid,JSON.stringify(f));
   assert(Math.abs(f.top-e.top)<3,JSON.stringify([e,f]));
   await grid.locator(':scope > summary').tap();
   await p.evaluate(()=>foldTest896.update(2));
   await p.waitForTimeout(380);
   await summary.waitFor();
   const g=await state();
   assert(g.open&&!g.grid,JSON.stringify(g));
   await p.evaluate(()=>foldTest896.input(15,2));
   await p.waitForTimeout(380);
   const h=await state();
   assert.notEqual(h.stage,g.stage,JSON.stringify(h));
   assert.equal(h.open,false,'another battle phase');
   await summary.tap();
   await p.evaluate(()=>foldTest896.nextDay());
   await p.waitForTimeout(400);
   const i=await state();
   assert.equal(i.open,false,'a new game day must not inherit a fold');
   assert.deepEqual(errors,[]);
   console.log('PASS',engine,width,'staged alternatives, upgrades, tab, explicit collapse, no data, target, owner, nested grid, phase, day');
 }catch(e){
   console.error('failure',JSON.stringify(await state().catch(()=>null)),await p.locator('#main').innerText().then(s=>s.slice(0,170)));throw e
 }finally{await p.close()}
}
(async()=>{
 const b=await pw[process.env.ENGINE407||'chromium'].launch({headless:true});
 try{for(const [w,h] of [[390,844],[820,1180],[1280,800]])if(!process.env.WIDTH896||w===+process.env.WIDTH896)await one(b,w,h)}
 finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
