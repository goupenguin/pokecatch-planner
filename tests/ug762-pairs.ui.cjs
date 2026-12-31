'use strict';
// The isolated page runs the real worker, native controls and itinerary.
const assert=require('node:assert/strict'),fs=require('node:fs');
const {ids,now}=require('./ug762-cases.cjs');
const width=+(process.argv[2]||390),height=width===390?844:width===820?1180:800;
async function prepare407(page){
  const worker=fs.readFileSync('chrome/worker.js','utf8');
  await page.route('**/worker.js',r=>r.fulfill({contentType:'text/javascript',body:'Date.now=()=>'+now+';\n'+worker}));
  await page.evaluate(({ids,now})=>{
    Date.now=()=>now;
    const script=document.createElement('script');
    script.type='application/json';script.src='/bundle/app.95b6422fe0.js';document.head.append(script);
    window.BUILD='facbf5cb7b';
    Object.assign(setup407,{pcpUgStart:150,pcpUgGoal:'mega'});
    mock.trainer={id:'synthetic',since:17};
    mock.mons=ids.map((id,i)=>({uid:i+1,id,level:100,rank:5,shiny:false,xp:0}));
    mock.team=[];mock.eventTeams={};
    Object.assign(mock.under,{day:'2026-12-31',n:92,best:392,extra:1,used:{},sent:7,slots:[],next:['flooded','industrial']});
    store161();
    const root=document.querySelector('#ug-root'),screen=document.createElement('section');
    screen.className='screen active';screen.id='screen-underground';document.body.prepend(screen);screen.append(root);
    root.innerHTML='<div data-ug-bays>'+[0,1].map(i=>'<div class="ug-bay idle" data-bay="'+i+'"><select data-ug-from="'+i+'"><option>1</option><option>150</option></select><button data-ug-go="'+i+'">出发</button></div>').join('')+'</div>';
    document.body.style.cssText='margin:10px;padding-top:90px;background:#141827;color:white';
    const log=window.testLog={clicks:0,results:[]};
    root.addEventListener('click',e=>{if(e.target.closest('[data-ug-go],[data-batch8=send],[data-batch8=quick]'))log.clicks++});
    const post=Worker.prototype.postMessage;
    Worker.prototype.postMessage=function(m,...rest){
      if(m?.jobs?.[0]?.job?.k==='ugday')this.addEventListener('message',({data:d})=>{
        if(d.t==='done')log.results.push({plan:d.res.plan.map(r=>r.team.join(',')),pairs:d.res.search?.pairs762?.tested,
          model:d.res.search?.model,count:d.res.search?.pairs762?.alternatives?.length});
      },{capture:true});
      return post.call(this,m,...rest);
    };
  },{ids,now});
}
require('./page407.cjs')(async(page,errors)=>{
  const toggle=page.locator('[data-pcp-ug-toggle]');
  await toggle.waitFor();
  if((await toggle.textContent())==='计算配队')await toggle.click();
  try{
    await page.waitForFunction(()=>testLog.results.length&&document.querySelector('[data-pcp-ug-toggle]')?.textContent==='路线详情');
    const r=await page.evaluate(()=>testLog.results.at(-1));
    assert(r.pairs>0&&r.count>0);
    const teams=page.locator('[data-ug-team]');
    const selection=()=>teams.evaluateAll(t=>t.map(el=>el.dataset.ugUids));
    assert.deepEqual(await selection(),r.plan);
    await toggle.click();
    const detail=page.locator('[data-ug-pairs762]');
    await detail.locator('summary').click();
    assert.equal(await detail.locator('section').count(),r.count);
    assert.equal(await detail.locator('button').count(),0);
    const words=await detail.innerText();
    assert.match(words,/直出传说/);assert.match(words,/150 →/);
    assert.match(words,/不会自动派出/);
    await detail.evaluate(el=>el.scrollIntoView({block:'center'}));
    const fits=await detail.evaluate(el=>[el,...el.querySelectorAll('section,summary')].every(d=>{
      const r=d.getBoundingClientRect();
      return r.left>=0&&r.right<=innerWidth+1&&d.scrollWidth<=d.clientWidth+1;
    }));
    assert(fits,'overflow at '+width);
    if(process.env.UG_QA_DIR)await page.screenshot({path:process.env.UG_QA_DIR+'/'+process.env.ENGINE407+'-'+width+'-pairs.png'});
    await detail.locator('summary').click();
    assert.deepEqual(await selection(),r.plan);
    assert.equal(await page.evaluate(()=>testLog.clicks),0);assert.deepEqual(errors,[]);
    console.log('PASS',width,r.model,r.pairs,r.count,'backups, same primary selection, no launch');
  }catch(e){console.error(await page.evaluate(()=>[testLog,document.querySelector('[data-ug-summary]')?.innerText]),errors);throw e}
},{width,height,mini:width<1200,economy:false,prepare407}).catch(e=>{console.error(e);process.exitCode=1});
