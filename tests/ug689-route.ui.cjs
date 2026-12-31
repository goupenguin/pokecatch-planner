'use strict';
// A changing adventure save must not starve the ten-trip route. Run the
// actual game overlay and worker, with only the browser storage simulated.
const assert=require('node:assert/strict');
const width=+(process.argv[2]||390),height=width===390?844:width===820?1180:800;
const modern=process.env.PCP_CLIENT==='0640';
const prepare407=async page=>page.evaluate(modern=>{
  const marker=document.createElement('script');
  marker.type='application/json';marker.src=modern?'/bundle/app.89f6c77a6f.js':'/bundle/app.a1d85fb417.js';document.head.append(marker);
  window.BUILD=modern?'4e68b45bee':'94ea9c5723';
  Object.assign(setup407,{pcpUgStart:150,pcpUgGoal:'mega'});
  mock.mons=Array.from({length:1544},(_,i)=>({uid:i+1,id:1+i*317%721,level:i<90?100:45+i%55,rank:i<60?5:i%5,shiny:i%3===0,xp:0}));
  mock.mons[417]={uid:418,id:10,level:2,rank:0,xp:0};
  if(modern)for(let i=0;i<5;i++)Object.assign(mock.mons[i+6],{id:i?49300+i:493,shiny:false});
  mock.team=[1,2,3,4,5,418];mock.eventTeams={};
  Object.assign(mock.under,{n:123,best:392,extra:3,used:{},sent:0,next:['ossuary','meteor','flooded','ancient']});
  store161();
  const root=document.querySelector('#ug-root'),screen=document.createElement('section');
  screen.className='screen active';screen.id='screen-underground';document.body.prepend(screen);screen.append(root);
  root.innerHTML='<div data-ug-bays>'+mock.under.next.map((_,i)=>'<div class="ug-bay idle" data-bay="'+i+'"><select data-ug-from="'+i+'"><option>1</option><option>150</option></select><button data-ug-go="'+i+'">出发</button></div>').join('')+'</div>';
  document.body.style.cssText='margin:10px;padding-top:96px;background:#141827;color:white';
  const previous=document.createElement('div');
  previous.className='pcp-native-slot';previous.dataset.pcpSlot='underground';
  previous.innerHTML='<div class="pcp-slot-head"><span class="pcp-slot-title">⛏️ 地下最优解</span></div><div>正在计算含好友借出的地下最优三元组…</div><div>石板收集进度 10/17</div>';
  root.before(previous);
  const log=window.routeLog={runs:0,done:0,canceled:0,progress:[],stages:[],updates:0,dispatch:0};
  root.addEventListener('click',e=>{if(e.target.closest('[data-ug-go],[data-batch8=send],[data-batch8=quick]'))log.dispatch++});
  window.addEventListener('pcp-save-ready',()=>log.updates++);
  const post=Worker.prototype.postMessage,stop=Worker.prototype.terminate;
  Worker.prototype.postMessage=function(m,...rest){
    if(m?.jobs?.[0]?.job?.k==='ugday'){
      log.runs++;log.fixed=m.jobs[0].job.fixed252;log.start=m.snap.ugStart;log.goal=m.snap.ugGoal;
      log.modern=!!m.snap.client640&&!!m.snap.under.rules640;
      log.forms=m.snap.god736?.faces?.length;
      this.routeActive=true;
      this.addEventListener('message',({data:d})=>{
        if(d.t==='done'){
          log.done++;log.length=d.res?.route?.length;this.routeActive=false;
          log.gods=d.res?.route?.flatMap(r=>r.team).filter(u=>[7,8,9,10,11].includes(+u)).length;
        }
        if(d.t==='prog')log.stages.push(d.route?.label||'');
      },{capture:true});
    }
    return post.call(this,m,...rest);
  };
  Worker.prototype.terminate=function(){
    // Chromium can run the overlay's onmessage before our capture listener.
    // Count a termination only when no result arrived in this same event.
    if(this.routeActive)setTimeout(()=>{if(this.routeActive)log.canceled++},0);
    return stop.call(this);
  };
  new MutationObserver(()=>{
    const bar=root.querySelector('progress');
    if(!bar||!bar.closest('[data-ug-progress]'))return;
    const status=bar.parentNode.textContent;
    if(log.progress.at(-1)?.status!==status)log.progress.push({value:bar.value,max:bar.max,status});
  }).observe(root,{childList:true,subtree:true,attributes:true,attributeFilter:['value']});
  window.changeSave=()=>{
    mock.mons[417].xp++;mock.stats.battles++;mock.money=(mock.money||0)+30;store161();
    const bay=root.querySelector('.ug-bay');
    bay.classList.toggle('refreshed');
  };
},modern);
require('./page407.cjs')(async(page,errors)=>{
  const toggle=page.locator('[data-pcp-ug-toggle]'),box=page.locator('[data-pcp-ug-route]');
  const stat=()=>page.evaluate(()=>routeLog);
  const finish=()=>page.waitForFunction(()=>routeLog.done&&document.querySelector('[data-pcp-ug-toggle]')?.textContent==='路线详情',null,{timeout:26000});
  await toggle.waitFor({state:'visible'});await toggle.click();
  await page.waitForFunction(()=>routeLog.runs>0);
  const image=tag=>process.env.UG_QA_DIR?page.screenshot({path:process.env.UG_QA_DIR+'/'+process.env.ENGINE407+'-'+width+'-'+tag+'.png'}):null;
  await page.evaluate(()=>{for(let i=1;i<=8;i++)setTimeout(changeSave,i*115)});
  await page.waitForFunction(()=>routeLog.stages.length>0);
  await image('progress');
  await page.waitForTimeout(1150);
  const print=async()=>{
    const {progress,stages,...r}=await stat();
    console.log({width,...r,progress:progress.length,first:progress[0],last:progress.at(-1),stages:[...new Set(stages)]});
  };
  try{await finish()}catch(e){await print();throw e}
  await page.waitForTimeout(400);
  await print();
  const a=await stat();
  assert.equal(a.modern,modern);
  if(modern){assert(a.forms>=5);assert(a.gods<=1)}
  assert(a.updates>=4);assert.equal(a.start,150);assert.equal(a.goal,'mega');assert(a.fixed);
  assert.equal(a.runs,1,'XP drift outside the simulated pool must leave the worker running');
  assert.equal(a.done,1);assert.equal(a.canceled,0);assert.equal(a.length,10);
  assert(a.stages.includes('比较出发顺序')&&a.stages.includes('核对路线'));
  assert(a.progress.length>3);
  a.progress.forEach((p,i)=>{
    assert(i===0||p.value>=a.progress[i-1].value,JSON.stringify(p));
    assert(p.value<p.max&&!p.status.includes('约剩'),p.status);
  });
  assert.equal(await box.locator('progress').count(),0);
  const old=page.locator('[data-pcp-slot="underground"]');
  assert.match(await old.innerText(),/10\/17/);
  assert.doesNotMatch(await old.innerText(),/正在计算/);
  await image('result');
  assert(await box.evaluate(n=>n.scrollWidth<=n.clientWidth+1));
  await page.evaluate(()=>{changeSave();document.querySelector('#ug-root').replaceChildren(document.querySelector('[data-ug-bays]'))});
  await toggle.waitFor({state:'visible'});await page.waitForTimeout(450);
  assert.equal((await stat()).runs,1);
  await page.locator('[data-ug-start602]').selectOption('100');
  await page.waitForFunction(()=>routeLog.runs===2);
  await toggle.click();await page.evaluate(()=>changeSave());await page.waitForTimeout(450);
  assert.equal((await stat()).runs,2);
  assert.equal(await toggle.innerText(),'计算配队');
  assert.equal((await stat()).dispatch,0);assert.deepEqual(errors,[]);
  console.log('PASS',width,'one route, monotone steps, cached redraw, start change, cancellation');
},{width,height,mini:width<1200,economy:false,prepare407}).catch(e=>{console.error(e);process.exitCode=1});
