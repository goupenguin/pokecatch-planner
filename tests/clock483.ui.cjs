'use strict';
const assert=require('node:assert/strict');
const width=+(process.argv[2]||390),height=width===390?844:width===820?1180:800;
require('./page407.cjs')(async(page,errors)=>{
  const q=s=>page.locator(s),tap=async s=>q(s)[width<1200?'tap':'click']({timeout:3200});
  const toggle='[data-pcp-ug-toggle]',picker='[data-pcp-maximize] select',route='[data-pcp-ug-route]',prepare='[data-batch8=prepare]';
  const scripts=require('node:fs');
  await page.route('**/worker.js',r=>r.fulfill({contentType:'text/javascript',body:`{const t=Date.parse('2026-12-18T22:59:00Z');Date.now=()=>t+Math.floor(performance.now())}\n`+scripts.readFileSync('chrome/worker.js','utf8')}));
  await page.evaluate(()=>{
    const root=document.getElementById('ug-root');
    // One empty bay. The other three cannot depart before midnight.
    window.time483=Date.parse('2026-12-18T22:59:00Z');Date.now=()=>time483;
    Object.assign(mock.under,{day:PCP.ugDate(time483),extra:3,sent:7,used:{},n:2,next:['flooded','ancient','volcanic','volcanic'],
      slots:[1,2,3].map((bay,i)=>({bay,theme:['crystal','dark','galleries'][i],mons:[],end:time483+600000,start:time483-10000,from:1}))});
    store161();
    window.dispatches483=[];
    const reset=PCP.ugReset479;
    PCP.ugReset479=(r,u,n)=>{const z=reset(r,u,n);if(z)dispatches483.push({n:z.count,goal:r.goal,estimate:PCP.ugAmount(r.goal,z.scheduled),sum:PCP.ugAmount(r.goal,r.income),miss:z.miss,slots:z.occupied});return z};
    const screen=document.createElement('section');
    screen.className='screen active';screen.id='screen-underground';
    document.body.prepend(screen);screen.append(root);
    root.innerHTML='<div data-ug-bays>'+[0].map(b=>'<div data-bay="'+b+'" class="ug-bay idle"><span class="ug-theme">'+PCP_NAMES.biome.flooded+'</span><select data-ug-from="'+b+'"><option>1</option><option>150</option></select><button data-ug-go="'+b+'">出发</button></div>').join('')+'</div>';
    window.stats440={routes:0,training:0,dispatch:0};
    root.addEventListener('click',e=>{if(e.target.closest('[data-ug-go],[data-batch8=send],[data-batch8=quick]'))stats440.dispatch++});
    const submit=Worker.prototype.postMessage;
    Worker.prototype.postMessage=function(m,...rest){
      if(m?.jobs?.[0]?.job?.k==='ugday'){
        stats440.routes++;
        setTimeout(()=>submit.call(this,m,...rest),350);
        return;
      }
      if(m?.kind==='under'&&m.invest)stats440.training++;
      return submit.call(this,m,...rest);
    };
    window.refresh440=()=>window.dispatchEvent(new Event('pcp-save-ready'));
    refresh440();
  });
  await q(toggle).waitFor({timeout:4000});
  const state=()=>page.evaluate(()=>({...stats440,
    stable:document.querySelector('[data-pcp-ug-toggle]')===window.btn440&&document.querySelector('[data-pcp-maximize] select')===window.picker440,
    rows:document.querySelectorAll('[data-ug-team]').length,
    rerender:window.row440&&window.row440!==document.querySelector('[data-ug-team]')
  }));
  await page.evaluate(()=>{
    window.btn440=document.querySelector('[data-pcp-ug-toggle]');
    window.picker440=document.querySelector('[data-pcp-maximize] select');
  });
  assert.equal((await state()).routes,0);
  await page.waitForTimeout(500);
  await tap(toggle);
  await q('[data-ug-progress]:visible').waitFor({timeout:2500});
  assert.equal(await q('#ug-root progress:visible').count(),1);
  assert.equal(await q('[data-pcp-ug-plan] progress').count(),0);
  await page.evaluate(()=>{for(let i=0;i<6;i++)refresh440()});

  try{await q(prepare).waitFor({timeout:22000})}catch(e){console.log(await q(route).innerText(),await state(),errors);throw e}
  const last=await page.evaluate(()=>dispatches483.at(-1));
  assert.equal(last.n,1);assert.equal(last.miss,2);
  assert.deepEqual(last.slots,[0,1,2,3]);
  const summary=q('[data-ug-summary]');
  const headline=await summary.innerText();
  assert.match(headline,/换日前约 1\/3 场/);assert.ok(headline.endsWith(last.estimate));
  assert.notEqual(last.estimate,last.sum);
  await tap(toggle);await q('[data-ug-details]:visible').waitFor();
  const body=q('[data-ug-itinerary]'),detail=await body.innerText();
  assert.match(detail,/换日时 1、2、3、4 号位仍占用/);
  assert.match(detail,/有 2 趟来不及出发/);
  assert.equal((detail.match(/（预计来不及）/g)||[]).length,2);
  await page.evaluate(()=>{
    window.repaints483=0;
    new MutationObserver(a=>repaints483+=a.length).observe(document.querySelector('[data-ug-itinerary]'),{childList:true,subtree:true});
    for(let i=0;i<15;i++){time483+=100;refresh440()}
  });
  await page.waitForTimeout(440);
  assert.equal(await page.evaluate(()=>repaints483),0);
  await page.evaluate(()=>time483+=60000);
  await page.waitForFunction(()=>document.querySelector('[data-ug-summary]')?.textContent.includes('正在同步地下'),null,{timeout:5000});
  assert.equal(await q(prepare).count(),0);
  assert.equal((await state()).dispatch,0);
  assert.deepEqual(errors,[]);
  console.log('PASS underground midnight',width,headline,last,'no redraw, no launch, stale result withdrawn');
},{width,height,mini:true,economy:false}).catch(e=>{console.error(e);process.exitCode=1});
