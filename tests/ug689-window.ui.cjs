'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs');
const width=+(process.argv[2]||390),height=width===390?844:width===820?1180:800;
const end=Date.parse('2026-12-31T07:00:00+08:00');
const prepare407=async (page,four)=>{
  // Both the panel and each real worker see the same simulated game clock.
  const worker=fs.readFileSync('chrome/worker.js','utf8');
  await page.route('**/worker.js',async r=>{
    const clock=`addEventListener('message',({data})=>{
      if(!data.testClock)return;
      const start=performance.now();
      Date.now=()=>data.testClock+Math.floor(performance.now()-start);
    },true);\n`;
    await r.fulfill({contentType:'text/javascript',body:clock+worker});
  });
  await page.evaluate(([end,four])=>{
    window.testClock=end-18*3600000;Date.now=()=>testClock;
    const script=document.createElement('script');
    script.type='application/json';script.src='/bundle/app.95b6422fe0.js';document.head.append(script);
    window.BUILD='facbf5cb7b';
    Object.assign(setup407,{pcpUgStart:150,pcpUgGoal:'mega'});
    Object.assign(mock.under,{day:'2026-12-30',n:123,best:392,extra:0,used:{},sent:5,slots:[],next:['ossuary']});
    if(four){
      window.testClock=end-60000;
      Object.assign(mock.under,{sent:6,extra:3,next:['ossuary','meteor','flooded','ancient']});
    }
    mock.eventTeams={};store161();
    const root=document.querySelector('#ug-root'),screen=document.createElement('section');
    screen.className='screen active';screen.id='screen-underground';document.body.prepend(screen);screen.append(root);
    root.innerHTML='<div data-ug-bays><div class="ug-bay idle" data-bay="0"><select data-ug-from="0"><option>1</option><option>150</option></select><button data-ug-go="0">出发</button></div></div>';
    if(four){
      const grid=root.firstElementChild;
      for(let i=1;i<4;i++){
        const copy=grid.firstElementChild.cloneNode(true);
        copy.dataset.bay=i;
        copy.querySelector('select').dataset.ugFrom=i;
        copy.querySelector('button').dataset.ugGo=i;
        grid.append(copy);
      }
    }
    document.body.style.cssText='margin:10px;padding-top:96px;background:#141827;color:white';
    const log=window.testLog={runs:0,results:[],clicks:0};
    root.addEventListener('click',e=>{if(e.target.closest('[data-ug-go],[data-batch8=send],[data-batch8=quick]'))log.clicks++});
    const post=Worker.prototype.postMessage;
    Worker.prototype.postMessage=function(m,...rest){
      if(m?.jobs?.[0]?.job?.k==='ugday'){
        log.runs++;m.testClock=testClock;
        this.addEventListener('message',({data:d})=>{
          if(d.t==='done')log.results.push({count:d.res.search?.reset?.count,length:d.res.route?.length,fixed:!!d.res.fixedPlan252});
        },{capture:true});
      }
      return post.call(this,m,...rest);
    };
  },[end,four]);
};
const check=four=>require('./page407.cjs')(async(page,errors)=>{
  const toggle=page.locator('[data-pcp-ug-toggle]'),summary=page.locator('[data-ug-summary]');
  await toggle.waitFor();await toggle.click();
  const wait=async n=>{
    try{await page.waitForFunction(n=>testLog.results.length>=n&&document.querySelector('[data-pcp-ug-toggle]')?.textContent==='路线详情',n,{timeout:16000})}
    catch(err){console.log(await page.evaluate(()=>JSON.stringify([testLog,document.querySelector('[data-ug-summary]')?.textContent])),errors);throw err}
  };
  await wait(1);
  if(four){
    const prepare=page.locator('[data-batch8=prepare]'),quick=page.locator('[data-batch8=quick]');
    const inspect=async n=>{
      assert.match(await prepare.innerText(),new RegExp('配好 '+n+' 队'));
      assert.match(await quick.innerText(),new RegExp('派出 '+n+' 队'));
      assert(await quick.evaluate(b=>{
        const r=b.getBoundingClientRect();
        return r.left>=0&&r.right<=innerWidth&&b.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));
      }));
    };
    await inspect(4);
    await page.evaluate(end=>window.testClock=end-9000,end);
    await wait(2);await inspect(1);
    assert.match(await summary.innerText(),/换日前约 1\/4 场/);
    if(process.env.UG_QA_DIR)await page.screenshot({path:process.env.UG_QA_DIR+'/'+process.env.ENGINE407+'-'+width+'-one.png'});
    await page.evaluate(end=>window.testClock=end-5000,end);
    await wait(3);
    assert.equal(await prepare.count()+await quick.count(),0);
    assert.equal(await page.locator('.ug-bay.idle [data-ug-go]:enabled').count(),4);
    assert.match(await page.locator('[data-pcp-hold226]').innerText(),/换日前来不及/);
    const log=await page.evaluate(()=>testLog);
    assert.deepEqual(log.results.map(r=>[r.count,r.length]),[[4,4],[1,4],[0,4]]);
    assert.equal(log.clicks,0);
    assert.deepEqual(errors,[]);
    if(process.env.UG_QA_DIR)await page.screenshot({path:process.env.UG_QA_DIR+'/'+process.env.ENGINE407+'-'+width+'-zero.png'});
    console.log('PASS',width,'4 to 1 to 0 actions, route and native buttons preserved');
    return;
  }
  const early=await page.evaluate(()=>testLog);
  assert.deepEqual(early.results,[{count:3,length:3,fixed:true}]);
  // No touch, save notification, or manual request after the time jump.
  await page.evaluate(end=>window.testClock=end-60000,end);
  await wait(2);
  await page.waitForTimeout(1350);
  const late=await page.evaluate(()=>testLog);
  assert.equal(late.runs,2);assert.deepEqual(late.results[1],{count:1,length:3,fixed:true});
  assert.equal(late.clicks,0);assert.match(await summary.innerText(),/换日前约 1\/3 场/);
  assert(await summary.evaluate(el=>{
    const node=el.firstChild,r=document.createRange();
    r.setStart(node,node.textContent.lastIndexOf('预计'));r.setEnd(node,node.length);
    return r.getClientRects().length===1&&el.parentNode.scrollWidth<=el.parentNode.clientWidth+1;
  }),'keep the reward unit on the same line as the count');
  assert.deepEqual(errors,[]);
  if(process.env.UG_QA_DIR)await page.screenshot({path:process.env.UG_QA_DIR+'/'+process.env.ENGINE407+'-'+width+'-window.png'});
  console.log('PASS',width,'3 to 1 departures, one refresh, no dispatch');
},{width,height,mini:width<1200,economy:false,prepare407:page=>prepare407(page,four)});
check(false).then(()=>check(true)).catch(e=>{console.error(e);process.exitCode=1});
