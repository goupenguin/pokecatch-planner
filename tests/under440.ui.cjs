'use strict';
const assert=require('node:assert/strict');
const width=+(process.argv[2]||390),height=width===390?844:width===820?1180:800;
require('./page407.cjs')(async(page,errors)=>{
  const q=s=>page.locator(s),tap=async s=>q(s)[width<1200?'tap':'click']({timeout:3200});
  const toggle='[data-pcp-ug-toggle]',picker='[data-ug-goal-sel]',route='[data-pcp-ug-route]',prepare='[data-batch8=prepare]';
  await page.evaluate(()=>{
    const root=document.getElementById('ug-root');
    const screen=document.createElement('section');
    screen.className='screen active';screen.id='screen-underground';
    document.body.prepend(screen);screen.append(root);
    root.innerHTML='<div data-ug-bays>'+[0,1].map(b=>'<div data-bay="'+b+'" class="ug-bay idle"><span class="ug-theme">'+PCP_NAMES.biome.flooded+'</span><select data-ug-from="'+b+'"><option>1</option><option>150</option></select><button data-ug-go="'+b+'">出发</button></div>').join('')+'</div>';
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
  const start=await q(toggle).boundingBox();
  await page.mouse.move(start.x+start.width/2,start.y+start.height/2);
  await page.mouse.down();
  await page.evaluate(()=>{for(let i=0;i<6;i++)refresh440()});
  await page.waitForTimeout(260);
  assert((await state()).stable,'save replaced the underground controls while pressed');
  assert.deepEqual(await q(toggle).boundingBox(),start,'underground toggle moved during the press');
  assert.equal((await state()).routes,0);
  await page.mouse.up();
  await q('[data-ug-progress]:visible').waitFor({timeout:2500});
  assert.equal(await q('#ug-root progress:visible').count(),1);
  assert.equal(await q('[data-pcp-ug-plan] progress').count(),0);
  await page.evaluate(()=>{for(let i=0;i<6;i++)refresh440()});
  await q(prepare).waitFor({timeout:22000});
  const s=await state();
  assert(s.stable&&s.rows>0&&s.routes===1&&s.training===0,JSON.stringify(s));
  assert.equal(await q('[data-ug-details]:visible').count(),0);
  assert.equal(await q('#ug-root progress:visible').count(),0);
  assert.match(await q(route).innerText(),/水淹.*层起/s);
  assert.equal(await q('[data-ug-team] img').count(),s.rows*3);
  assert.equal(await q(route).evaluate(n=>n.scrollWidth<=n.clientWidth+1),true);
  await page.evaluate(()=>{window.row440=document.querySelector('[data-ug-team]');for(let i=0;i<12;i++)refresh440()});
  await tap(toggle);
  await q('[data-ug-details]:visible').waitFor();
  assert.match(await q('[data-ug-itinerary]').innerText(),/第.*场/);
  await tap('[data-ug-history] summary');
  await q('[data-ug-audit222]').waitFor({timeout:2000});
  assert.equal((await state()).training,0);
  await tap('[data-ug-training] summary');
  await page.waitForFunction(()=>stats440.training===1,null,{timeout:4500});
  await tap(toggle);
  assert.equal(await q('[data-pcp=training140]').count(),0);
  assert.equal((await state()).rerender,false);
  assert.equal((await state()).routes,1);
  await q(picker).selectOption('money');
  await q(prepare).waitFor({timeout:22000});
  assert.match(await q(route).innerText(),/金币/);
  const end=await state();
  assert(end.stable&&end.routes===2&&end.training===1&&end.dispatch===0,JSON.stringify(end));
  await page.evaluate(()=>{
    const root=document.getElementById('ug-root'),bays=root.querySelector('[data-ug-bays]');
    root.replaceChildren(bays);
    refresh440();
  });
  await q(prepare).waitFor({timeout:3500});
  assert.equal(await q(route).count(),1);
  assert.equal(await q(prepare).count(),1);
  assert.equal((await state()).routes,2,'native redraw should reuse the route');
  await tap('[data-ug-mode]');
  await page.waitForFunction(()=>stats440.routes===3);
  await tap(toggle);
  await page.waitForTimeout(500);
  assert.equal(await q(route+' progress').count(),0);
  assert.equal(await q(prepare).count(),0,'canceled route must not become available');
  await tap(toggle);
  await q(prepare).waitFor({timeout:22000});
  assert.equal((await state()).routes,4);
  assert.equal((await state()).dispatch,0);
  assert.deepEqual(errors,[]);
  console.log('PASS underground',width,'stable controls, one route per goal, details on demand, no dispatch');
},{width,height,mini:width<1200,economy:false}).catch(e=>{console.error(e);process.exitCode=1});
