'use strict';
const assert=require('node:assert/strict');
const width=+(process.argv[2]||390),height=width===390?844:width===820?1180:800;
require('./page407.cjs')(async(page,errors)=>{
  await page.evaluate(()=>{
    const section=document.createElement('section');
    section.innerHTML='<nav id="tabs"><button data-screen="adventure">冒险</button><button data-screen="friends">好友</button></nav>'+
      '<div id="screen-casino" class="screen" data-tab="slots" style="margin:130px auto 0;max-width:740px">'+
      '<div id="cs-root"><div class="cs-tabs"><button data-cs-tab="slots">老虎机</button></div>'+
      '<div class="cs-slots"><button class="cs-auto" aria-pressed="false">自动</button><button class="cs-mult">×1</button>'+
      '<button class="cs-start"><small class="cs-betv">2500</small></button><div class="cs-reels"><i class="cs-strip"></i><i class="cs-strip"></i><i class="cs-strip"></i></div></div></div>'+
      '<div class="cs-side"><div class="cs-gains"></div></div></div>';
    document.querySelectorAll('.active').forEach(el=>el.classList.remove('active'));
    document.body.prepend(section);
    const mult=section.querySelector('.cs-mult'),start=section.querySelector('.cs-start');
    window.live423=section.querySelector('#screen-casino');
    window.out423={spins:0,stops:0,backs:0};
    window.reset423=()=>{
      Object.assign(mock,{trainer:{id:45,since:123},money:2500,casino:{n:{sq:{}}},items:{coin:0}});
      store161();live423.classList.add('active');document.dispatchEvent(new Event('visibilitychange'));
    };
    section.querySelector('[data-screen=adventure]').onclick=()=>out423.backs++;
    start.onclick=()=>{
      if(mult.disabled){out423.stops++;return}
      out423.spins++;mult.disabled=true;
      mock.money-=2500;mock.items.coin+=15;mock.casino.n.sq['1x3']=1;
      store161();window.dispatchEvent(new Event('pcp-save-ready'));
      const reels=section.querySelectorAll('.cs-strip');
      for(const [idx,x] of [...reels].entries()){
        setTimeout(()=>x.style.transform='translateY(-17px)',35);
        setTimeout(()=>x.style.transform='translateY(-120px)',300+idx*180);
      }
      setTimeout(()=>{mult.disabled=false;window.dispatchEvent(new Event('pcp-save-ready'))},950);
    };
    reset423();
  });
  const reset=async()=>{
    await page.evaluate(()=>reset423());
    await page.waitForFunction(()=>{
      const t=window.__pcpDiagnostics20(),s=setup407.pcpSnap;
      return t.applied===t.requested&&!t.busy&&document.querySelector('[data-fast166]:enabled')&&
        s?.money===2500&&!(s.casino?.coins||Object.values(s.casino?.sq||{}).some(Boolean));
    },null,{timeout:8200}).catch(trace);
  };
  const btn=page.locator('[data-fast166]'),status=page.locator('[data-result166]');
  await btn.waitFor({timeout:6800});
  await page.waitForFunction(()=>document.querySelector('[data-fast166]:enabled'),null,{timeout:6500});
  const tap=async()=>btn[width===1280?'click':'tap']({timeout:2000});
  const mutate=async (prop,value)=>page.evaluate(([prop,value])=>{
    if(prop==='uid')mock.trainer.id=value;else if(prop==='coins')mock.items.coin=value;
    else if(prop==='sequence')mock.casino.n.sq['5x3']=value;else mock.money=value;
    store161();window.dispatchEvent(new Event('pcp-save-ready'));
    document.querySelector('[data-fast166]').click();
  },[prop,value]);
  assert.equal(await btn.count(),1);
  const auto=page.locator('[data-auto222]');
  if(await auto.isChecked())await auto.evaluate(b=>b.click());
  await mutate('cash',5800);
  const trace=async err=>{console.log('state',await page.evaluate(()=>[out423,document.querySelector('[data-result166]')?.textContent,document.hasFocus(),document.querySelector('[data-fast166]')?.outerHTML.slice(0,155),mock.money,setup407.pcpSnap?.money]),errors.map(v=>v.slice(0,126)));throw err};
  await page.waitForFunction(()=>out423.spins===1,null,{timeout:4900}).catch(trace);
  await page.waitForFunction(()=>document.querySelector('[data-result166]')?.textContent.includes('本批完成'),null,{timeout:5500});
  const count=await page.evaluate(()=>({...out423,cash:mock.money,coin:mock.items.coin}));
  assert.equal(count.backs,0);assert.equal(count.spins,1);assert.equal(count.cash,3300);assert.equal(count.coin,15);
  assert(count.stops<=3);
  for(const [prop,val] of [['cash',2499],['coins',9],['sequence',3]]){
    await reset();
    await mutate(prop,val);
    await page.waitForTimeout(620);
    assert.equal(await page.evaluate(()=>out423.spins),1,prop+' '+await status.innerText());
  }
  await reset();
  await tap();await page.waitForFunction(()=>out423.spins===2,null,{timeout:4000}).catch(trace);
  await tap();
  const after=await page.evaluate(()=>out423.stops);
  await page.waitForTimeout(1200);
  assert.equal(await page.evaluate(()=>out423.stops),after);
  assert.equal(await page.evaluate(()=>out423.spins),2);
  assert.equal(await page.evaluate(()=>out423.backs),0);
  await reset();
  await mutate('uid',12345);
  await page.waitForTimeout(730);
  assert.equal(await page.evaluate(()=>out423.spins),2);
  assert.deepEqual(errors,[]);
  console.log('PASS slots',process.env.ENGINE407,width,'gain, cancel, debit, coins, progress, owner, no return',count);
},{width,height,mini:width!==1280}).catch(e=>{console.error(String(e).slice(0,270),e.stack?.split('\n').slice(1,4));process.exitCode=1});
