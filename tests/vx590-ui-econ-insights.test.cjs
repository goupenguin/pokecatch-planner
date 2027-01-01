'use strict';
// VX590B: use the actual view entry points, synthetic snapshots and public
// demand labels only. Screenshots stay in memory, no save or network access.
const assert = require('node:assert/strict');
const path = require('node:path');
const play = require(process.env.PCP_PLAYWRIGHT || 'playwright');
const chrome = name => path.resolve(__dirname, '../chrome', name);
global.self = global;
for (const file of ['core','calc','diag569','view140','vx570-ui']) require(chrome(file+'.js'));

const now = Date.parse('2026-12-26T06:00:00+08:00');
const day = '2026-12-25'; // Paris, before midnight
const species = {sp:{25:{n:'皮卡丘'},4:{n:'小火龙'},7:{n:'杰尼龟'}},market72:{tiers:{25:0,4:1,7:2}}};
const snap = {seed:{id:1,since:2},story:{badges:['Maître Johto']},mons:[{i:25,u:'PRIVATE-A',s:1},{i:25,u:'PRIVATE-B',s:1}],
  trade107:{day,used:[1,0,0],offers:[
    {id:25,dem:3,at:now-10*60000,expires:now+170*60000,day},
    {id:4,dem:3,at:now-50*60000,expires:now+130*60000,day},
    {id:7,dem:null,at:now-10*60000,expires:now+170*60000,day:'2026-12-24'}
  ]}};
const route = {goal:'legend',route:[{geo:[0,0,10,1,50],shards:1000},{geo:[0,0,0,5,0],shards:3000}]};
const reset = {departures:[{today:true},{today:false}],pending:[1]};
const before = JSON.stringify({snap,route,reset});
const note = () => PCP.ugBranch218(route,{},String,reset);
const advisor = (offers=snap.trade107.offers,mons=snap.mons) => PCP_UI570.tradeListingAdvisor(
  {...snap,mons,trade107:{...snap.trade107,offers}},{species});
const hub = () => PCP_UI570.settingsQuickHub(snap);
const realNow = Date.now;
Date.now = () => now;
try {
  const goal = PCP.ugGoal;
  assert.equal(note().length,2);
  assert.match(note()[0],/策略A 直掉＋升档≈1\.3颗传说.*策略B.*可买 1 颗 \/ 余 194 碎片.*商店挂牌未知.*至尊不可拆/);
  assert.match(note()[1],/须先领回/);
  assert.equal(PCP.ugGoal,goal);
  assert.deepEqual(PCP.ugBranch218({route:[]},{},String),[]);
  assert.deepEqual(PCP.ugBranch218({route:[{}]},{},String),[]);
  assert.match(PCP.ugBranch218({route:[{floor:100,start:1}]},{},String)[0],/策略A/);
  const compare=PCC.ugSalvageCompare;
  for (const shopAvailable of [true,false]) {
    PCC.ugSalvageCompare=(...args)=>({...compare(...args),shopAvailable});
    assert.doesNotMatch(note()[0],/挂牌未知/);
    assert.equal(note()[0].includes('未挂牌'),!shopAvailable);
  }
  for (const fn of [undefined,()=>null,()=>{throw Error('offline')}]) {
    PCC.ugSalvageCompare=fn;
    assert.equal(note().length,1);
    assert.match(note()[0],/须先领回/);
  }
  PCC.ugSalvageCompare=compare;
  console.log('PASS underground: day-only EV, shard remainder, shop states, no goal changes or duplicate notes');

  assert.match(advisor(),/暂占 2 · 已扣 1 · 自然到期退费/);
  const orders=html=>html.split('<div data-trade-order>').slice(1).map(row=>row.replace(/<[^>]*>/g,' ').replace(/\s+/g,' ').trim());
  const labels=orders(advisor());
  assert.equal(labels.length,3);
  assert.match(labels[0],/^异色皮卡丘 → 随机 120 分钟高需求承诺/);
  assert.match(labels[1],/^异色小火龙 → 随机 30 分钟高需求承诺/);
  assert.match(labels[2],/^异色杰尼龟 → 随机 未知需求/);
  assert.doesNotMatch(advisor(),/PRIVATE|必成|onclick|<button/);
  const offer=snap.trade107.offers[0];
  assert.match(orders(advisor([{...offer,tt:30}]))[0],/^异色皮卡丘 → 随机 30 分钟高需求承诺/);
  for (const o of [{...offer,at:0},{...offer,at:now+1},{...offer,dem:null},{...offer,dem:4}]) {
    const html=advisor([o],[]);
    assert.match(html,/未知需求/);
    assert.doesNotMatch(html,/承诺|%|必成/);
  }
  const expired=advisor([{...offer,expires:now},{...offer,status:'settled'},{...offer,cancelled:true}],[]);
  assert.match(expired,/暂占 0 · 已扣 1 · 到期退费待核对/);
  assert.doesNotMatch(expired,/承诺/);
  assert.match(advisor([{...offer,dem:1}],[]),/低需求/);
  // Older snapshots can carry a game day without all three debit counters.
  for(const used of [undefined,[],[1,0],[0,null,0],[0,-1,0],[0,1.5,0]]){
    const old={...snap,trade107:{...snap.trade107,used}};
    assert.match(PCP_UI570.tradeListingAdvisor(old,{species}),/已扣 待核/);
  }
  const ledger=PCP.tradeLedger107, demand=PCP.tradeDemand107;
  PCP.tradeLedger107=undefined;
  PCP.tradeDemand107=undefined;
  assert.match(advisor(),/挂单暂占.*已扣.*自然到期退费.*未知需求/s);
  assert.doesNotMatch(advisor(),/高需求承诺/);
  PCP.tradeLedger107=ledger;
  PCP.tradeDemand107=demand;
  assert.equal(JSON.stringify({snap,route,reset}),before);
  console.log('PASS advisor: 30/120 min, saved window, unknown demand, held vs debited, cross-day, expiry and missing APIs');

  assert.match(hub(),/data-health590[^>]*color:#84efbc[^>]*>后台静默异常: 0/);
  PCPD.swallow('trade.read',new TypeError('PRIVATE secret@example.org'));
  PCPD.swallow('trade.read',new Error('PRIVATE'));
  assert.match(hub(),/后台静默异常: 1 项（展开查看标签）.*trade\.read · TypeError/s);
  assert.doesNotMatch(hub(),/PRIVATE|example.org/);
  const diag=PCPD;
  global.PCPD={exportBundle:()=>({swallowed:[
    {tag:'PRIVATE',name:'secret',message:'sensitive',stack:'gachamon-save-v1'},
    {tag:'<img onerror=bad>',name:'<script>',t:now},
    {tag:'render.clock',name:'RangeError',raw:snap}
  ]})};
  assert.match(hub(),/render\.clock · RangeError/);
  assert.doesNotMatch(hub(),/PRIVATE|secret|sensitive|gachamon-save|onerror|<script>|\d{13}/);
  for(const api of [undefined,{}, {exportBundle:()=>({})}, {exportBundle(){throw Error('offline')}}]){
    global.PCPD=api;
    assert.doesNotMatch(hub(),/data-health590/);
    assert.match(hub(),/data-s570-diag/);
  }
  global.PCPD=diag;
  console.log('PASS diagnostics: zero, throttled count, static tags and classes only, unavailable exporter');
} finally {
  Date.now=realNow;
}

async function checkUI(engine){
  const browser=await play[engine].launch({headless:true});
  try{
    const page=await browser.newPage({hasTouch:true}), errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    await page.route('**/*',r=>r.abort());
    await page.clock.setFixedTime(new Date(now));
    await page.setContent(`<!doctype html><main id="main">
      <section class="card goal86"><p id="route"></p></section>
      <section class="card" id="advisor"></section>
      <section id="modal-root" class="card open"><div class="ot-dlg">
        <div class="ot-box give"></div><div class="ot-box get"></div>
        <div class="ot-dlg-top"><div class="ot-facts" style="display:grid;grid-template-columns:1fr 1fr">
          <span class="ot-dem d3">需求</span></div></div><button class="primary">发布</button></div></section>
      <div id="hub"></div></main>`);
    await page.addStyleTag({path:chrome('style.css')});
    for(const f of ['core','calc','diag569','view140','vx570-ui','trade428'])
      await page.addScriptTag({path:chrome(f+'.js')});
    await page.evaluate(({snap,route,reset,species})=>{
      document.querySelector('#route').textContent=PCP.ugBranch218(route,{},String,reset)[0];
      document.querySelector('#advisor').innerHTML=PCP_UI570.tradeListingAdvisor(snap,{species});
      // Leave one concurrent slot free for the native pre-listing preview.
      snap.trade107.offers.pop();
      window.testSnap844=snap;
      PCPD.swallow('worker.candy.connect',new TypeError('PRIVATE'));
      document.querySelector('#hub').innerHTML=PCP_UI570.settingsQuickHub(snap);
      window.submits=0;
      document.querySelector('.primary').onclick=()=>window.submits++;
      window.dialog=PCP.tradeDialog428({
        Observer:MutationObserver,idOf:n=>n.classList.contains('give')?25:4,
        shiny:()=>true,snapshot:()=>testSnap844,active:()=>true,request:async()=>[[25,5,true,.5]],
        load:async()=>[species,{score:{},shinyScore:{25:3,4:1}}]
      });
      dialog.bind(true);
    },{snap,route,reset,species});
    const tip=page.locator('[data-pcp="quote428-tip"]'), quote=page.locator('[data-pcp="quote428"]');
    await tip.waitFor({timeout:4000});
    assert.match(await quote.innerText(),/120 分钟高需求承诺 · 平均等/);
    assert.match(await tip.innerText(),/本档暂占 1 · 已扣 1 · 自然到期退费/);
    assert.doesNotMatch(await page.locator('main').innerText(),/PRIVATE/);
    const stable=await page.evaluate(()=>{
      const q=document.querySelector('[data-pcp="quote428"]'), t=document.querySelector('[data-pcp="quote428-tip"]');
      const observer=new MutationObserver(()=>{});
      observer.observe(t.parentElement,{childList:true,characterData:true,subtree:true});
      for(let i=0;i<30;i++)dialog.refresh();
      return q.isConnected&&t.isConnected&&!observer.takeRecords().length;
    });
    assert.ok(stable);
    const summary=page.locator('[data-health590] summary');
    for(const [width,height] of [[1280,800],[820,1180],[390,844]]){
      await page.setViewportSize({width,height});
      for(const open of [false,true]){
        if(open)await summary.click();
        const check=await page.evaluate(()=>{
          const box=sel=>document.querySelector(sel).getBoundingClientRect();
          return {
            fit:document.documentElement.scrollWidth<=innerWidth &&
              [...document.querySelectorAll('#route,[data-trade-status590],[data-pcp^=quote428],[data-health590],.s570-tile')].every(el=>
                el.scrollWidth<=el.clientWidth+1&&el.getBoundingClientRect().right<=innerWidth+1),
            clear:box('.primary').top>=box('[data-pcp="quote428-tip"]').bottom-1 &&
              box('[data-s570-sample]').top>=box('[data-health590]').bottom-1,
            open:document.querySelector('[data-health590]').open,
            lines:Math.round(box('[data-health590] summary').height/18),
            compact:box('#route').height<=parseFloat(getComputedStyle(document.querySelector('#route')).lineHeight)*(innerWidth<560?2:1)+1
          };
        });
        assert.deepEqual(check,{fit:true,clear:true,open,lines:1,compact:true},engine+' '+width+' '+JSON.stringify(check));
        if(open){
          assert.match(await page.locator('[data-health590]').innerText(),/worker.candy.connect · TypeError/);
          assert.ok((await page.screenshot({fullPage:true})).length>1000);
          await summary.click();
        }
      }
    }
    await page.context().setOffline(true);
    await page.evaluate(()=>dialog.refresh());
    assert.equal(await quote.innerText(),'未知需求');
    assert.doesNotMatch(await tip.innerText(),/承诺|%/);
    await page.context().setOffline(false);
    await page.evaluate(()=>{
      testSnap844.trade107.used=[];
      window.testSnap844={...testSnap844};
      dialog.refresh();
    });
    assert.doesNotMatch(await tip.innerText(),/已扣 \d/);
    await page.evaluate(()=>{
      testSnap844.trade107.used=[1,0,0];
      window.testSnap844={...testSnap844};
      PCP.tradeLedger107=PCP.tradeDemand107=undefined;
      dialog.refresh();
    });
    assert.equal(await quote.innerText(),'未知需求');
    assert.match(await tip.innerText(),/挂单暂占 · 成交才扣 · 自然到期退费/);
    await page.evaluate(()=>{
      document.querySelector('.ot-dem').className='ot-dem';
      dialog.refresh();
    });
    assert.equal(await quote.innerText(),'未知需求');
    assert.equal(await page.evaluate(()=>{dialog.hide();return window.submits}),0);
    assert.equal(await quote.count(),0);
    assert.deepEqual(errors,[]);
    console.log('PASS '+engine+' 1280×800 / 820×1180 / 390×844: layout, disclosure, 30 stable refreshes, offline and zero submissions');
  }finally{await browser.close()}
}
(async()=>{for(const engine of ['chromium','firefox'])await checkUI(engine)})().catch(e=>{console.error(e);process.exitCode=1});
