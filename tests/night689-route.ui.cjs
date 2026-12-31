'use strict';
// Run the production queue jobs through their browser worker and verify the
// same tab consumes the result after the mock game advances the clock.
const assert=require('node:assert/strict'),page407=require('./page407.cjs');
const engine=process.env.ENGINE407||'chromium',width=+(process.argv[2]||390);
const height=width===390?844:width===820?1180:800;
async function prepare407(page){
  await page.evaluate(modern=>{
    const tag=document.createElement('script');tag.type='application/json';tag.src='/bundle/app.'+(modern?'279cf4dacc':'a1d85fb417')+'.js';document.head.append(tag);
    window.BUILD=modern?'4e68b45bee':'94ea9c5723';
    const rec=window.night689={modern,runs:0,tower:0,boxes:0,dispatch:0};
    Object.defineProperty(window,'PCPIdle416',{configurable:true,set(api){
      const create=api.create;
      api.create=opts=>{rec.queue=opts;return create(opts)};
      Object.defineProperty(window,'PCPIdle416',{value:api,configurable:true,writable:true});
    }});
    const post=Worker.prototype.postMessage;
    Worker.prototype.postMessage=function(m,...rest){
      if(m?.jobs?.[0]?.job?.k==='ugday'){
        rec.runs++;
        this.addEventListener('message',({data})=>{
          if(data.t==='done')Object.assign(rec,{elapsed:data.elapsed,waited:data.waited689,shared:data.th});
        });
      }
      if(m?.kind==='tower'&&!m.invest||m?.t==='towerStep689'){
        rec.tower++;
        if(m.snap?.mons?.length)rec.boxes++;
      }
      return post.call(this,m,...rest);
    };
    Object.assign(setup407,{pcpUgStart:150,pcpUgGoal:'mega'});
    mock.lastTick=Date.now();mock.tower={top:84};
    mock.mons=Array.from({length:58},(_,i)=>({uid:i+1,id:1+i*317%721,level:90+i%10,rank:3+i%3,shiny:i%3===0,xp:0}));
    mock.eventTeams={};mock.team=[1,2,3,4,5,6];
    Object.assign(mock.under,{n:102,best:330,extra:3,used:{7:1,16:1},sent:10,next:['dark','ancient','flooded','volcanic']});
    store161();
    const root=document.getElementById('ug-root'),screen=document.createElement('section');
    screen.className='screen active';screen.id='screen-underground';document.body.prepend(screen);screen.append(root);
    root.innerHTML='<div data-ug-bays>'+mock.under.next.map((_,i)=>'<div class="ug-bay idle" data-bay="'+i+'"><select data-ug-from="'+i+'"><option>1</option><option>150</option></select><button data-ug-go="'+i+'">出发</button></div>').join('')+'</div>';
    root.addEventListener('click',e=>{if(e.target.closest('[data-ug-go],[data-batch8=send],[data-batch8=quick]'))rec.dispatch++});
    document.body.style.cssText='margin:10px;padding-top:96px;background:#141827;color:white';
  },process.argv.includes('--640'));
}
let finished=false;
process.on('beforeExit',()=>{if(!finished&&!process.exitCode)process.exitCode=1});
page407(async(page,errors)=>{
  await page.waitForFunction(()=>setup407.pcpSnap?.tower&&night689.queue&&document.querySelector('[data-pcp-ug-toggle]'));
  const result=await page.evaluate(async()=>{
    const rec=night689,q=rec.queue;
    const raw=localStorage.getItem('gachamon-save-v1');
    const state={...q.snapshot(16*60000),nightReady:true,towerReady:true};
    if(!!state.snap.client640!==rec.modern)throw Error('client mismatch');
    for(const kind of ['next-under','next-tower']){
      const job=q.jobs.find(j=>j.kind===kind),item=job?.prepare(state);
      if(!item)throw Error(kind+' missing');
      const c=new AbortController();
      await job.run(item,c.signal,()=>true);
      const hit=await job.run(item,c.signal,()=>true);
      if(hit!=='hit')throw Error('repeated '+kind);
      if(kind==='next-under')rec.ug=item.reset;
      else rec.t=item.reset;
    }
    const {runs,tower,boxes,elapsed,waited,shared}=rec;
    return {runs,tower,boxes,elapsed,waited,shared,untouched:raw===localStorage.getItem('gachamon-save-v1'),
      day:setup407.pcpMorningUg026?.day,trips:setup407.pcpMorningUg026?.entry?.res?.route.length,
      samples:setup407.pcpTower418?.next?.res?.samples};
  });
  console.log(engine,width,result);
  assert.equal(result.runs,1);assert.equal(result.trips,10);assert.equal(result.samples,11);assert(result.untouched);
  assert.equal(result.tower,11);assert.equal(result.boxes,1);
  if(result.shared)assert(result.waited>result.elapsed*.7);
  await page.evaluate(()=>{
    const time=Date.now,shift=Math.max(night689.ug,night689.t)+2000-time();
    // Move both dates forward as the game does. Just after 08:00 Beijing
    // the new Paris game day must also be present.
    Date.now=()=>time()+shift;
    mock.lastTick=Date.now();mock.under.day=PCP.ugDate();mock.under.used={};mock.under.sent=0;
    store161();night689.morning=localStorage.getItem('gachamon-save-v1');
    document.querySelector('.ug-bay').classList.toggle('refreshed');
    window.dispatchEvent(new Event('focus'));
  });
  const button=page.locator('[data-pcp-ug-toggle]');
  await page.waitForFunction(()=>document.querySelector('[data-pcp-ug-toggle]')?.textContent==='路线详情',null,{timeout:8000}).catch(async e=>{
    console.error(await page.evaluate(()=>({day:PCP.ugDate(),today:night689.queue.snapshot(0)?.snap.under.day,loaded:setup407.pcpMorningUg026?.day,
      text:document.querySelector('[data-ug-summary]')?.textContent,runs:night689.runs,button:document.querySelector('[data-pcp-ug-toggle]')?.textContent})));throw e;
  });
  await button.click();
  const out=await page.evaluate(()=>{
    const {runs,tower,dispatch,queue}=night689;
    const s=queue.snapshot(0).snap,w=PCT.weekKey();
    const r=PCT.report418(s,w,browser.runtime.getManifest().version,null,setup407.pcpTower418);
    const box=document.querySelector('[data-pcp-ug-route]');
    return {runs,tower,dispatch,samples:r?.samples,untouched:localStorage.getItem('gachamon-save-v1')===night689.morning,
      overflow:box.scrollWidth-box.clientWidth};
  });
  if(process.env.UG_QA_DIR)await page.screenshot({path:process.env.UG_QA_DIR+'/next-'+engine+'-'+width+'.png'});
  assert.equal(out.runs,1);assert.equal(out.tower,11);assert.equal(out.samples,11);assert.equal(out.dispatch,0);assert(out.untouched);assert(out.overflow<=2);
  assert.deepEqual(errors,[]);
  console.log('PASS',engine,width,'10 trips, 11 tower seeds, same-tab rollover, no new job or dispatch');
  finished=true;
},{prepare407,width,height,economy:false}).catch(e=>{console.error(e);process.exitCode=1});
