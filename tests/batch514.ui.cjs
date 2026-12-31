// From repo root: node tests/batch514.ui.cjs
'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const read=f=>fs.readFileSync(path.join(process.env.PCP_OFFICIAL440||process.env.PCP_OFFICIAL||'dist/official453',f),'utf8');
async function setup(browser,width,kind){
 const errors=[],n=({one:1,three:3,four:4,stop:4,slow:4,failed:3})[kind]||2;
 const page=await browser.newPage({viewport:{width,height:width<460?844:width<1000?1180:800},hasTouch:true,serviceWorkers:"block"});
 page.setDefaultTimeout(7000);
 const boot=read('fetch440-boot.js'),a=boot.indexOf('d='+String.fromCharCode(96)+'\n  <div id="app">')+3,html=boot.slice(a,boot.indexOf(String.fromCharCode(96),a));
 page.on('pageerror',e=>errors.push(e.message));
 await page.route('**/*',r=>{let p=new URL(r.request().url()).pathname;
 if(r.request().url()==='https://pokecatch-online.app/')return r.fulfill({contentType:'text/html',body:'<!doctype html><html lang="zh-Hans" class="px"><head><meta charset="utf-8"></head><body>'+html+'</body></html>'});
 if(/^blob:|^data:/.test(r.request().url()))return r.continue();if(/^\/(?:data\/)?[\w.-]+\.(js|css|json)$/.test(p)&&fs.existsSync('chrome'+p))return r.fulfill({path:'chrome'+p});
 if(/\.(png|gif|webp)$/.test(p))return r.fulfill({status:200,body:Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+ip1sAAAAASUVORK5CYII=','base64'),contentType:'image/png'});
 return r.abort();
 });
 await page.addInitScript(({day,version})=>{
 localStorage.setItem('pokecatch.dayfile',day);
 // All requests are intercepted offline. Simulate the native online flag.
 Object.defineProperty(navigator,'onLine',{get:()=>true});
 window.ONLINE=1;window.BUILD='9e78ef7b17';window.LANG_PICK={pref:'zh-Hans',lang:'zh-Hans',LANGS:['zh-Hans','fr']};window.Theme={on(){},get(){return 'dark'},pref:'dark',apply(){}};
 const sub=[],store=window.receipts520={};window.browser={runtime:{id:'simulation',getURL:x=>location.origin+'/'+x,getManifest:()=>({version}),sendMessage:async()=>({}),onMessage:{addListener(){}}},storage:{onChanged:{addListener(f){sub.push(f)}},local:{get:async k=>Object.fromEntries([].concat(k).map(key=>[key,store[key]])),set:async values=>{Object.assign(store,values);for(const f of sub)f(Object.fromEntries(Object.entries(values).map(([k,v])=>[k,{newValue:v}])),'local')},remove:async()=>{}}}};

 window.blocked=[];
 for(const type of ['pointerdown','click'])document.addEventListener(type,e=>{
  if(e.target.closest('#evt-go,[data-go425]')){
   blocked.push(type);e.preventDefault();e.stopImmediatePropagation();
  }
 },true);
 },{version:require("../chrome/manifest.json").version,day:JSON.stringify({day:new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/Paris'}).format(Date.now())})});
 await page.goto('https://pokecatch-online.app/');
 await page.addStyleTag({content:read('game440.css')});
 await page.addScriptTag({content:read('zh440.js')});
 await page.addScriptTag({content:fs.readFileSync(process.env.PCP_PUBLIC_APP||'dist/public509-app.js','utf8').replace(',qt()}()})();',',window.real440=a}()})();')});
 const init=await page.evaluate(({kind,n})=>{
 const a=window.real440,E=a.Game;E.load(); const S=E.S;
 const day=new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/Paris'}).format(E.time());

 Object.assign(S,{trainer:{id:498,since:651,name:'Demo'},team:[],mons:[],adv:{chapter:0,unlocked:101,badges:['Forêt','Ma\u00eetre Kanto','Ma\u00eetre Sinnoh'],nodes:[{name:'Route 1',type:'wild'}],node:0,gifts:{}}});
 S.fl={day,under:{},used:{},copies:{}};S.eventTeams={};S.under={day,best:150,extra:n-1,used:{},slots:[],sent:0,n:1,next:(kind==='quota'?['volcanic','dark']:['flooded','ancient','crystal','volcanic']).slice(0,n)};
 S.mons=[1,4,7,65,130,149,3,6,9,74,111,112,93,94,56,55].slice(0,3*n+3).map((id,i)=>({uid:'u'+i,id,level:65,rank:1,xp:0,shiny:false}));
 const list=kind==='empty'?[]:[{name:'测试',uid:'demo',since:123,pts:10000,status:'accepted',lend:[{u:'a',id:149,level:100,rank:5,shiny:true},{u:'x',id:373,level:100,rank:5,shiny:true},{u:'z',id:6,level:96,rank:4}]}];
 if(kind.startsWith('prior')){
   // The picker hides its own guest. No window.Cloud bridge in Chrome.
   const m=list[0].lend.find(m=>m.u==='z'),key='f:demo:z';
   S.fl.copies[key]={...m,uid:key,shiny:false,xp:0,lent:{from:'demo',u:'z'}};
   S.eventTeams['under:0']=['u0','u2'];
   S.eventTeams['under:0'].splice(+kind.at(-1)||0,0,key);
 }
 if(kind==='partial')S.eventTeams={'under:0':['u0'],'under:1':['u3','u4']};
 if(kind==='quota')S.fl.used={'f:demo:b':1,'f:demo:c':1};
 if(n>2)list.push({name:'样本',uid:'two',since:456,pts:10000,status:'accepted',lend:[{u:'b',id:376,level:100,rank:5,shiny:true},{u:'y',id:248,level:100,rank:5,shiny:true}]});
 a.Cloud={...a.Cloud,eggServer:false,friends:{...a.Cloud.friends,list,loaded:true,isTest:true}};
 Object.defineProperty(a.App,'current',{get:()=>'underground'});
 a.App.refresh=()=>a.Screens.underground.render();
 document.querySelectorAll('.screen.active').forEach(x=>x.classList.remove('active'));
 document.querySelector('#screen-underground').classList.add('active');
 a.Screens.underground.enter();a.Screens.underground.render();E.save();
 window.times514=[];
 // Observe the real comparison and both native passes. Simulate changes
 // exactly after the last probe, before the first slot may move.
 window.probe535={edits:0,opened:[],sent:[],leaked:false,scored:[]};
 const trace=probe535,open=a.EventTeam.open,post=Worker.prototype.postMessage;
 Worker.prototype.postMessage=function(x,...args){
   const lendJobs=(x.jobs||[]).filter(item=>item?.job?.lend440);
   if(lendJobs.length){
     if(/f:demo:|f:two:|测试|样本/.test(JSON.stringify(x)))trace.leaked=true;
     const byTag=new Map();
     for(const item of lendJobs){
       trace.sent.push(item.job.bay);
       if(kind==='quota')(trace.origins??={})[JSON.stringify(item.job.lend440.base)]=item.job.bay;
       byTag.set(item.tag,item.job.bay);
     }
     if(!trace.faulted&&n>1&&trace.sent.length>=n){
       trace.faulted=true;
       if(kind==='priorGone')a.Cloud.friends.list[0].lend=a.Cloud.friends.list[0].lend.filter(m=>m.u!=='z');
       if(kind==='priorChanged')a.Cloud.friends.list[0].lend.find(m=>m.u==='z').level--;
       if(kind==='reorder')a.Cloud.friends.list[0].lend.reverse();
       if(kind==='withdraw')a.Cloud.friends.list[0].lend=[];
       if(kind==='limit'){S.fl.used['f:demo:removed']=1;E.save()}
       if(kind==='switch'){S.trainer.id++;E.save()}
       if(kind==='manual')window.dispatchEvent(new Event('pcp-interrupt200'));
       if(kind==='wild'){S.adv.battle={kind:'wild',enemies:[{uid:'wild',id:19,shiny:true}]};E.save()}
       if(kind==='level'){S.mons[0].level--;E.save()}
     }
     this.addEventListener('message',({data:d})=>{
       if(d.t!=='done')return;
       const bay=byTag.get(d.tag);
       const b=d.res?.borrow440;
       if(bay!=null&&b)trace.scored.push([bay,b.after.value-b.planned.value]);
     });
   }
   return post.call(this,x,...args);
 };
 a.EventTeam.open=(id,opt)=>{
   trace.opened.push({target:opt.key,edits:trace.edits,selected:Object.values(S.eventTeams).flat().length});
   return open(id,opt);
 };
 document.addEventListener('pointerdown',e=>{if(!e.isTrusted&&e.target.closest('#evt-pick'))trace.edits++},true);
 window.slow776={sentAt:0,countAtThird:-1};
 if(kind==='stop'){
   window.holdStop776=true;
   const lock=()=>window.holdStop776&&S.under.sent===1&&document.querySelectorAll('#ug-root [data-ug-go]').forEach(b=>{b.disabled=true});
   new MutationObserver(lock).observe(document.querySelector('#ug-root'),{childList:true,subtree:true});
 }
 document.addEventListener('click',e=>{
   const go=e.target.closest('[data-ug-go]');if(!go||go.dataset.continue514)return;
   window.times514.push(performance.now());
   if(kind==='failed'&&window.times514.length===2){e.preventDefault();e.stopImmediatePropagation()}
   if(kind==='slow'&&window.times514.length===2){
     e.preventDefault();e.stopImmediatePropagation();
     setTimeout(()=>{go.dataset.continue514='1';go.click();window.slow776.sentAt=performance.now()},1850);
   }
   if(kind==='slow'&&window.times514.length===3)window.slow776.countAtThird=S.under.sent;
 },true);
 return a.Underground.unlocked();
 },{kind,n});
 assert.equal(init,true);
 for(const f of require('../chrome/manifest.json').content_scripts[0].js)await page.addScriptTag({path:'chrome/'+f});
 if(kind==='quota')await page.evaluate(()=>{
   const original=PCP.jointDepartures689;
   PCP.jointDepartures689=function(probes,used,opts){
     probe535.quota={bases:opts.bases689,used,pools:probes.map(p=>p.choices.map(x=>({
       team:x.team.map(String),gain:x.gain,floors:x.floors,loot:x.loot,group:x.group,transfer:!!x.cmp?.transfer689,owned:!!x.owned689
     })))};
     return original.apply(this,arguments);
   };
 });
 await page.locator('[data-pcp-ug-toggle]').waitFor({state:'visible'});
 const q=s=>page.locator(s).first(),toggle=q('[data-pcp-ug-toggle]'),goal=q('[data-pcp-maximize] select');
 const done=()=>page.waitForFunction(()=>/路线详情|收起详情/.test(document.querySelector('[data-pcp-ug-toggle]')?.innerText),null,{timeout:15000});

 await goal.selectOption(kind==='default'?'legend':'money');await toggle.tap();await done();
 const prepare=q('[data-batch8=prepare]'),send=q('[data-batch8=send]');
 const state=()=>page.evaluate(()=>{
  const s=real440.Game.S;
  return {txt:document.querySelector('[data-pcp-batch8]')?.innerText,selected:s.eventTeams,
    count:s.under.sent,offers:real440.FriendLend.offers().length,
    slots:s.under.slots.map(b=>({bay:b.bay,ids:b.mons.map(m=>m.uid),fb:b.fb})),picker:!!document.querySelector('#evt-pick.open'),
    blocked};
 });
 const start=Date.now();await prepare.tap();
 try{
 if(['withdraw','limit','switch','manual','wild','level','priorGone','priorChanged'].includes(kind)){
   await page.waitForFunction(()=>probe535.faulted,{timeout:16000});
   await page.locator('[data-batch8=cancel]').waitFor({state:'hidden',timeout:7000});
   const trace=await page.evaluate(()=>probe535),s=await state();
   assert.equal(trace.edits,0);assert.equal(trace.leaked,false);
   if(kind.startsWith('prior'))assert.deepEqual(Object.values(s.selected).flat(),['f:demo:z','u0','u2']);
   else assert.equal(Object.values(s.selected).flat().length,0);
   assert.equal(s.count,0);assert.equal(await send.count(),0);assert.deepEqual(errors,[]);
   await page.close();console.log('PASS joint guard',kind);return;
 }
 await send.waitFor({state:'visible',timeout:17500});
 const before=await state();console.log('prepared',width,kind,Date.now()-start);assert.equal(before.count,0);
 const wanted=kind==='empty'?0:kind==='quota'?1:n;
 const trace=await page.evaluate(()=>probe535);
 assert.equal(trace.leaked,false);
 const prior=kind.startsWith('prior');
 assert.equal(trace.opened.length,n,'Turbo VX566 opens each bay at most once');
 assert.equal(trace.opened[0].edits,0);
 assert.equal(trace.opened[0].selected,prior||kind==='partial'?3:0);
 if(prior){
   assert.equal(before.picker,false);
   assert(!Object.values(before.selected).flat().includes('f:demo:z'));
   assert.deepEqual(await page.evaluate(()=>Object.keys(real440.Game.S.fl.used)),[]);
 }
 assert.deepEqual(trace.sent.slice().sort(),kind==='empty'?[]:Array.from({length:n},(_,i)=>i));
 if(n>1)assert.match(before.txt,new RegExp('本批 '+n+' 队 · 借 '+wanted+' 只'));
 if(kind==='quota'){
   // Exhaust this fixture's *pairs*, independently of the production search.
   // A loan frees an owned card for the other bay, so neither bay's isolated
   // gain is an upper bound on the improvement to the whole batch.
   const {pools,bases,used}=trace.quota;
   assert.equal(pools.length,2);assert.deepEqual(Object.values(used),[2]);
   const bays=bases.map(team=>trace.origins[JSON.stringify(team)]);
   assert.deepEqual(bays.slice().sort(),[0,1]);
   const legal=[];
   for(const a of pools[0])for(const b of pools[1]){
     const pair=[a,b],ids=pair.flatMap(p=>p.team);
     if(new Set(ids).size!==6)continue;
     const loans=pair.filter(p=>p.group);
     if(loans.some(p=>used[p.group]!==2)||loans.length>1)continue;
     const uses=pair.map((p,i)=>p.team.some(u=>bases[1-i].includes(u)));
     if(uses[0]&&uses[1])continue;
     const gain=a.gain+b.gain;
     if(pair.some((p,i)=>p.transfer&&(!uses[1-i]||!pair[1-i].owned||gain<=0)))continue;
     legal.push({pair,gain});
   }
   const optimum=Math.max(...legal.map(p=>p.gain));
   const matches=legal.filter(({pair})=>pair.every((p,i)=>JSON.stringify(p.team)===JSON.stringify(before.selected['under:'+bays[i]])));
   assert(matches.length&&matches.every(row=>Math.abs(row.gain-optimum)<1e-7),'prepared pair must attain the best legal total');
   assert.equal(trace.scored.length,2);
   assert(optimum>Math.max(...trace.scored.map(row=>row[1])),'the fixture must reward an actual cross-bay transfer');
   const donor=matches[0].pair.findIndex(p=>p.group);
   assert(donor>=0&&matches[0].pair[1-donor].owned);
   assert(matches[0].pair[1-donor].team.some(u=>bases[donor].includes(u)));
   assert.equal(trace.opened[0].target,'under:'+bays[donor]);
   assert(before.txt.includes(Math.round(optimum).toLocaleString('zh-CN')));
   console.log('PASS joint quota, legal pairs',legal.length,'best total',Math.round(optimum));
 }
 const ids=Object.entries(before.selected).filter(x=>x[0].startsWith('under:')).flatMap(x=>x[1]);
 assert.equal(ids.length,3*n);assert.equal(new Set(ids).size,3*n);
 assert.equal(ids.filter(u=>String(u).startsWith('f:')).length,wanted,'valid friends in prepared trios');
 if(wanted){
  assert.match(before.txt,/好友.*15%/);assert.match(before.txt,/层.*金币/);
  await q('[data-pcp-batch8] summary').tap();assert.match((await state()).txt,/碎片/);
 }
 assert.ok(await page.locator('[data-pcp-batch8]').evaluate(e=>e.scrollWidth<=e.clientWidth+1));
 assert.deepEqual(errors,[]);
 if(kind==='retain'||kind==='retired'){
  await q('[data-batch8=cancel]').tap();
  await page.waitForTimeout(450);
  if(!await prepare.isVisible())await toggle.tap();
  await prepare.tap();await send.waitFor({state:'visible',timeout:15500});
  assert.deepEqual((await state()).selected,before.selected);
  assert.equal(await page.evaluate(()=>probe535.edits),trace.edits);
  assert.equal((await state()).count,0);
  if(kind==='retired'){
    await page.evaluate(()=>{real440.Cloud.friends.list[0].lend=real440.Cloud.friends.list[0].lend.filter(l=>l.u!=='a')});
    await send.tap();
    await page.locator('[data-batch8=cancel]').waitFor({state:'hidden',timeout:6000});
    const after=await state();
    assert.deepEqual(after.selected,before.selected);assert.equal(after.count,0);
    assert.equal(await page.evaluate(()=>times514.length),0);assert.match(after.txt,/借宠.*变化/);
    assert.deepEqual(errors,[]);await page.close();console.log('PASS withdrawn after reselect');return;
  }
 }
 if(kind==='cancel'){
  await q('[data-batch8=cancel]').tap();assert.equal((await state()).count,0);
  assert.deepEqual(errors,[]);await page.close();console.log('PASS',kind);return;
 }
 if(kind==='gone'){
  await page.evaluate(()=>{real440.Cloud.friends.list[0].lend=[]});await send.tap();
  await page.locator('[data-batch8=cancel]').waitFor({state:'hidden',timeout:6500});
  assert.equal((await state()).count,0);assert.equal(await page.evaluate(()=>times514.length),0);
  assert.deepEqual(errors,[]);await page.close();console.log('PASS withdrawn before dispatch');return;
 }
 if(kind==='changed')await page.evaluate(()=>{const f=document.querySelector('[data-ug-from]');f.value=[...f.options].find(o=>!o.selected).value});
 if(kind==='used')await page.evaluate(()=>{
  const s=real440.Game.S,u=Object.values(s.eventTeams).flat().find(u=>u.startsWith('f:'));s.fl.used[u]=1;real440.Game.save();
 });
 await send.tap();
 if(kind==='stop'){
  await page.waitForFunction(()=>real440.Game.S.under.sent===1);
  await q('[data-batch8=cancel]').tap();
 }
 if(['failed','stop','changed','used'].includes(kind)){
  await page.locator('[data-batch8=cancel]').waitFor({state:'hidden',timeout:kind==='stop'?5000:25500});
  if(kind==='stop'){
   await page.evaluate(()=>{window.holdStop776=false;real440.Screens.underground.render()});
   await page.waitForTimeout(150);
   assert.match((await state()).txt,/已确认派出 1 队.*中断/);
  }
  const clicks=await page.evaluate(()=>window.times514.length);
  assert.equal((await state()).count,kind==='failed'||kind==='stop'?1:0);
  assert.equal(clicks,kind==='failed'?2:kind==='stop'?1:0);
  assert.deepEqual(errors,[]);await page.close();console.log('PASS',kind);return;
 }
 await page.waitForFunction(n=>real440.Game.S.under.sent===n,n,{timeout:24000});
 await page.waitForFunction(n=>document.querySelector('[data-pcp-batch8]')?.textContent.includes('已派出 '+n+' 队'),n);
 if(kind==='slow'){
  const {times,slow}=await page.evaluate(()=>({times:window.times514,slow:window.slow776}));
  assert.equal(times.length,n);
  assert.equal(slow.countAtThird,2);
  assert.ok(slow.sentAt>0&&times[2]>=slow.sentAt&&times[2]-times[1]>=1800,JSON.stringify({times,slow}));
 }
 const after=await state();
 if(kind==='quota')for(const {bay,ids} of after.slots)assert.deepEqual(ids,before.selected['under:'+bay],'departed lineup must match the optimum');
 assert.equal(after.slots.filter(x=>x.fb===.15).length,wanted);
 assert.equal(after.slots.filter(x=>x.ids.some(i=>i.startsWith('f:'))).length,wanted);
 assert.deepEqual(after.blocked,[]);assert.deepEqual(errors,[]);
 await page.waitForFunction(()=>real440.Game.S.under.slots.every(s=>receipts520['pcpUgPending'+s.bay]?.start===s.start),null,{timeout:5000});
 const receipts=await page.evaluate(()=>real440.Game.S.under.slots.map(s=>{
   const p=receipts520['pcpUgPending'+s.bay];
   return {bay:s.bay,friend:p?.loanBonus520,range:p?.range,checked:p?.start===s.start&&p?.end===s.end,
     valid:!p?.unverifiedOrder&&!p?.done&&p?.expectedSeconds>0&&p?.reach>=s.from};
 }));
 assert.equal(receipts.length,n);
 assert.ok(receipts.every(r=>r.range?.length===2&&r.checked&&r.valid),JSON.stringify(receipts));
 assert.equal(receipts.filter(r=>r.friend===15).length,wanted);
 console.log('PASS batch',width,kind,after.slots.map(x=>x.fb||0));
 }catch(e){console.log('error',JSON.stringify(await state()),errors.slice(0,4));throw e}
 await page.close();
}
(async()=>{
 const play=require(process.env.PCP_PLAYWRIGHT||'playwright');
 const selected=process.argv[2]||process.env.ENGINE407;
 if(selected)assert.ok(['chromium','firefox'].includes(selected));
 for(const engine of (selected?[selected]:['chromium','firefox'])){
  const browser=await play[engine].launch();
  try{for(const kind of (process.env.CASE514?process.env.CASE514.split(','):['normal','quota','empty','default','used','cancel','changed','four','slow','failed','stop','withdraw','limit','switch','manual','wild','level','retain','retired','gone','prior0','prior1','prior2','priorGone','priorChanged','partial','reorder']))await setup(browser,kind==='normal'?390:kind==='four'?320:820,kind)}finally{await browser.close()}
 }
})().catch(e=>{console.error(e);process.exitCode=1});
