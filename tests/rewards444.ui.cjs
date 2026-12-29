'use strict';
// Both panels in the installed content-script order. Synthetic state, no remote requests.
const assert=require('node:assert/strict'),run=require('./page407.cjs'),path=require('node:path');
const engine=process.env.ENGINE407||'chromium';
async function check(page,errors){
  const width=page.viewportSize().width;
  await page.evaluate(()=>{
    const notice=document.querySelector('[data-pcp=wake-status]');
    notice.textContent='屏幕常亮不可用（浏览器拒绝）';
    notice.style.display='block';
    const link=document.createElement('link');
    link.rel='preload';link.as='script';link.href='/bundle/app.unverified.js';link.id='build444';
    document.head.appendChild(link);
    document.querySelector('#ug-root')?.remove();
    picker.remove();
    const host=document.createElement('main');
    host.innerHTML='<section id="screen-underground" class="screen active"><div id="ug-root"></div></section><section id="screen-raid" class="screen"><div id="raid-root"><div id="tower-root"><div class="tw-body"><div class="tw-card">对战塔</div></div></div></div></section>';
    document.body.prepend(host);
    window.calls444=0;
    const get=PCP.rewards174;
    PCP.rewards174=(...args)=>{
      calls444++;
      const rows=get(...args);
      if(args[3])window.trace444={version:args[4],size:rows?.[0]?.size,id:rows?.[0]?.id};
      return rows;
    };
    mock.trainer.id=1;mock.trainer.since=2;
    mock.fossilN=900;mock.seen={...mock.seen,493:1};
    const now=Date.now();
    const slot=(bay,id,n)=>({bay,from:1,start:now-30000,end:now+86400000,theme:'ancient',
      ...(bay===1?{recalled:now-1000}:{}),mons:[],
      res:{floors:1,at:[1],hp:{},loot:[Array.from({length:n},()=>({k:'fossil',id,reg:'kanto'}))]}});
    mock.under={n:2,extra:1,opened:[1,3,2,0,7],geodes:[1,2,3,4,5],slots:[slot(0,138,1),slot(1,140,12)]};
    const current=PCT.weekKey(Date.now()),previous=PCT.weekKey(Date.now()-604800000);
    mock.tower={eggs:[{w:previous,f:80}],best:{week:current,floor:150}};
    mock.stats.battles++;store161();
    window.original444=localStorage.getItem('gachamon-save-v1');
    window.nudge444=()=>window.dispatchEvent(new Event('pcp-save-ready'));
  });
  const ug=page.locator('#screen-underground [data-pcp=rewards174]');
  await page.waitForSelector('#screen-underground [data-pcp=routes169]');
  await page.evaluate(()=>nudge444());
  assert.equal(await ug.count(),0);
  await page.evaluate(()=>{document.querySelector('#build444').href='/bundle/app.'+({390:'a209244c0e',820:'d2ae51c7ab',1280:'ed54d3cde5'})[innerWidth]+'.js';nudge444()});
  await ug.waitFor({timeout:5000});
  const flush=()=>page.evaluate(()=>new Promise(end=>requestAnimationFrame(()=>requestAnimationFrame(end))));
  async function repeated(){
    const n=await page.evaluate(()=>calls444);
    await page.evaluate(()=>{for(let i=0;i<30;i++)nudge444()});
    await flush();
    assert.equal(await page.evaluate(()=>calls444),n);
  }
  await repeated();
  assert.equal(await page.evaluate(()=>calls444),0);
  async function clearTitle(panel){
    const visible=await panel.locator('summary').evaluate(el=>{
      const r=el.getBoundingClientRect();
      const w=document.querySelector('[data-pcp=wake-status]').getBoundingClientRect();
      const hit=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);
      return [w.width>0,r.top>=w.bottom||r.right<=w.left||r.left>=w.right||r.bottom<=w.top,el.contains(hit)];
    });
    assert.deepEqual(visible,[true,true,true],'wake warning visible, clear title and clickable');
  }
  const open=async(panel,text,tag)=>{
    await clearTitle(panel);
    await panel.locator('summary').click({position:{x:10,y:10}});
    await panel.getByText(text).first().waitFor({timeout:7000});
    await repeated();
    assert(await panel.evaluate(el=>el.open&&el.scrollWidth<=el.clientWidth+1));
    await clearTitle(panel);
    if(process.env.PCP_SHOTS)await panel.screenshot({path:path.join(process.env.PCP_SHOTS,engine+'-'+tag+'-'+width+'.png')});
  };
  await open(ug,/化石闪光/,'fossil');
  await ug.getByText(/共 13 只/).first().waitFor({timeout:7000});
  const txt=await ug.innerText();
  assert.match(txt,/第 2 只 .*?(菊石兽|化石盔|#138|#140)/);
  assert.match(txt,/已召回/);
  assert.match(txt,/在途/);
  assert.match(txt,/第 2 至 13 只|第 1 至 12 只/);
  assert.match(txt,/仍可掉落 17 种石板/);
  assert.match(txt,/升至|未见升档/);
  await repeated();
  await ug.locator('summary').click({position:{x:10,y:10}});
  await ug.getByText(/展开预演/).waitFor();
  await repeated();
  const total=await page.evaluate(()=>calls444);
  await page.evaluate(()=>{
    document.querySelector('#build444').href='/bundle/app.'+({390:'a209244c0e',820:'d2ae51c7ab',1280:'ed54d3cde5'})[innerWidth]+'.js';
    document.querySelector('#screen-underground').classList.remove('active');
    document.querySelector('#screen-raid').classList.add('active');
    nudge444();
  });
  const tower=page.locator('#screen-raid [data-pcp=rewards174]');
  await tower.waitFor({timeout:8000});
  assert.equal(await page.evaluate(()=>calls444),total);
  await open(tower,/待领/,'tower');
  assert.match(await tower.innerText(),/待领.*80 层.*达标待补发.*80 层.*达标待补发.*150 层.*未来奖励.*200 层/s);
  assert(await tower.evaluate(n=>n.nextElementSibling.dataset.pcp==='tower-advice'));
  assert.equal(await tower.count(),1);
  assert(await page.evaluate(()=>original444===localStorage.getItem('gachamon-save-v1')));
  // A newer script wins over a stale preload, even without a new save.
  for(const [hash,version] of [['a01ad7ce1a','0.6.351'],['a8d6877e98','0.6.353'],['a1d85fb417','0.6.354']]){
    await page.evaluate(hash=>{
      document.querySelector('#actual444')?.remove();
      const script=document.createElement('script');
      script.type='application/json';script.id='actual444';
      script.src='/bundle/app.'+hash+'.js';document.head.appendChild(script);nudge444();
    },hash);
    await page.waitForFunction(v=>window.trace444?.version===v,version,{timeout:6000});
    await repeated();
    const before=await page.evaluate(()=>trace444);
    assert(before.size>1);
    await page.evaluate(id=>{
      mock.dex??={};mock.dex[id]={shiny:true};
      mock.stats.battles++;store161();nudge444();
    },before.id);
    await page.waitForFunction(id=>trace444.id!==id,before.id);
    assert.equal(await page.evaluate(()=>trace444.size),before.size-1);
    await repeated();
    if(process.env.PCP_SHOTS)await tower.screenshot({path:path.join(process.env.PCP_SHOTS,engine+'-'+version+'-'+width+'.png')});
  }
  await page.evaluate(()=>{document.querySelector('#actual444').src='/bundle/app.future.js';nudge444()});
  await tower.waitFor({state:'detached',timeout:6000});
  if(width===390){
    await page.evaluate(()=>{
      document.querySelector('#actual444').src='/bundle/app.a8d6877e98.js';
      mock.trainer.id++;mock.stats.battles++;store161();
      window.next444=localStorage.getItem('gachamon-save-v1');
      nudge444();
    });
    await tower.locator('summary').filter({hasText:'展开预演'}).waitFor({timeout:7500});
    assert.equal(await tower.evaluate(el=>el.open),false,'new owner starts collapsed');
    await page.evaluate(()=>{window.Cloud={eggServer:true};nudge444()});
    await tower.waitFor({state:'detached',timeout:6000});
    assert(await page.evaluate(()=>next444===localStorage.getItem('gachamon-save-v1')));
  }
  assert.deepEqual(errors,[]);
  console.log('PASS',engine,width,'unknown hidden, 0 closed forecasts, fossils, tower 351 + 353 + 354, no repeats or save changes');
}
(async()=>{for(const [width,height] of [[390,844],[820,1180],[1280,800]])await run(check,{width,height,economy:false,mini:true})})().catch(e=>{console.error(e);process.exitCode=1});
