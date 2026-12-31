'use strict';
// Both real tab harnesses drive the public client on an isolated synthetic profile.
// The native title, clock check, battle, visibility events and settlement run normally.
const assert=require('node:assert/strict');
async function checkReturn693(js,has){
  const size=has('desktop')?[1280,800]:has('tablet')?[820,1180]:[390,844];
  const layout=JSON.parse(await js(`(()=>{
    const a=document.querySelector('a'),r=a.getBoundingClientRect();
    return JSON.stringify({viewport:[innerWidth,innerHeight],overflow:document.documentElement.scrollWidth>innerWidth,
      visible:r.top>=0&&r.bottom<=innerHeight&&r.left>=0&&r.right<=innerWidth&&r.height>=44,
      height:r.height,hit:document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)===a});
  })()`));
  if(!has('native'))assert.deepEqual(layout.viewport,size);
  console.log('BACK693 layout',JSON.stringify(layout));
  assert(layout.hit&&layout.visible&&!layout.overflow,JSON.stringify(layout));
}
module.exports=async({g,wait,until,mode,has,find,loads,active,activate,tag})=>{
  const start='document.querySelector("[data-pcp=away-keep]")',receipt='document.querySelector("[data-pcp=away-auto]")';
  await until(()=>g.js('!!('+start+')'),'no-reload button');
  await wait(1200);
  if(await g.js('!!document.querySelector("#modal-root.open .oc-modal .modal-actions button.gold")')){
    await g.click('document.querySelector("#modal-root.open .oc-modal .modal-actions button.gold")');
    await wait(500);
  }
  await g.js('(()=>{const sel=document.querySelector("[aria-label=离线捕获目标]");sel.value='+JSON.stringify(mode)+';sel.dispatchEvent(new Event("change",{bubbles:true}))})()');
  if(has('fast')){
    assert(await g.js('document.querySelector("[data-pcp=away-start]").hidden'));
    assert(!await g.js(start+'.hidden'));
  }
  const elapsed=()=>Date.now()-now;
  const gameText=()=>g.js('document.querySelector("[data-pcp=boss-live]")?.innerText||""');
  if(has('berry'))assert.match(await gameText(),/金色蔓莓果还剩/);
  if(has('shiny'))assert.match(await gameText(),/异色首领每球 1%/);
  await g.shot('away690-'+tag+'-start');
  if(has('unknown')){
    assert(await g.js(start+'.disabled'));
    assert.match(await gameText(),/版本未核对/);
    assert.equal(loads(),1);assert.equal(await find(),undefined);
    console.log('PASS no-reload stopped on unknown version');return;
  }
  assert(await g.js('!'+start+'.disabled'));
  if(has('compare')){
    const selector='document.querySelector("[data-pcp=away-compare]")';
    await g.click(selector+'.closest("details").querySelector("summary")');
    const before=await g.js('JSON.stringify([client677.Game.S.team,client677.Game.S.road,client677.Game.S.eventTeams])');
    await g.click(selector);
    await until(async()=>/比较了 .+ 只首发|未比完|暂不可用|加载失败|等待完整|超时|存档同步中/.test(await gameText()),'comparison',45000)
      .catch(async e=>{throw Error(e.message+' / '+(await gameText()).slice(-300))});
    const status=await gameText();console.log(status.slice(-290));
    assert.match(status,/比较了 .+ 只首发/);
    assert.doesNotMatch(status,/候选队未核实|换果会覆盖/);
    assert.equal(before,await g.js('JSON.stringify([client677.Game.S.team,client677.Game.S.road,client677.Game.S.eventTeams])'));
    assert.equal(loads(),1);
    await g.js(selector+'.closest("details").querySelector("details").scrollIntoView({block:"center"})');
    await g.shot('away690-'+tag+'-compare');
    console.log('PASS lineup, team unchanged');return;
  }
  const auditStart=has('audit')?await g.js('window.deltas699?.length||0'):0;
  if(has('blocked'))await g.js('window.open=()=>null');
  await g.js(`(()=>{
    const read=()=>JSON.parse(localStorage.getItem('gachamon-save-v1')||'{}');
    let hidden;
    document.addEventListener('visibilitychange',()=>{if(document.hidden)hidden=read()});
    window.awayDiff690=()=>{
      const s=read(),keys=(a,b)=>[...new Set(Object.keys(a||{}).concat(Object.keys(b||{})))].filter(k=>JSON.stringify(a?.[k])!==JSON.stringify(b?.[k]));
      return JSON.stringify({changed:keys(hidden,s),adv:keys(hidden?.adv,s.adv),stats:keys(hidden?.stats,s.stats),
        battle:keys(hidden?.adv?.battle,s.adv?.battle),enemy:keys(hidden?.adv?.battle?.enemies?.[0],s.adv?.battle?.enemies?.[0]),roam:keys(hidden?.roam,s.roam),pension:keys(hidden?.pension,s.pension),
        delta:s.lastTick-hidden?.lastTick,modal:[...document.querySelectorAll('#modal-root.open,.cu-veil,.modal:not([hidden])')].map(m=>m.className)});
    };
  })()`);
  const now=Date.now();
  await g.click(start);
  if(has('blocked')){
    await until(async()=>(await gameText()).includes('请允许打开计时页'),'popup blocked');
    assert.equal(loads(),1);console.log('PASS blocked, original game kept');return;
  }
  const h=await until(find,'timer').catch(async e=>{throw Error(e.message+' / '+(await gameText()).slice(0,230))});
  const helper=()=>h.js('document.body?.innerText||""');
  const assertGame=async()=>{
    assert.equal(loads(),1,'game reloaded');
    assert.equal(await g.js("performance.getEntriesByType('navigation')[0].type"),'navigate');
    assert(await g.js("sessionStorage.getItem('pcp.away685')===null"));
  };
  await until(async()=>/不刷新|正在核对/.test(await helper()),'timer text');
  if(has('interrupt')||has('netloss')||has('manual')){
    await h.click('document.querySelector("button")');await wait(600);
    if(has('manual'))await activate(g);
    else if(has('netloss'))await g.js("window.dispatchEvent(new Event('offline'))");
    else await g.js("window.dispatchEvent(new Event('pagehide'))");
    if(!has('manual'))await h.click('document.querySelector("button")');
    await until(async()=>/已停止/.test(await helper()),'interrupt stop',10000);
    await assertGame();
    console.log('PASS safe stop',tag);return;
  }
  if(has('pause')||has('cancel')||has('conflict')){
    await h.click('document.querySelector("button")');await wait(2400);
    assert.match(await helper(),/已暂停|等待继续/);
    assert(await g.js('document.hidden'));
    await h.shot('away690-'+tag+'-paused');
    if(has('conflict'))await g.js("window.dispatchEvent(new StorageEvent('storage',{key:'gachamon-save-v1'}))");
    await h.click(has('cancel')?'document.querySelectorAll("button")[1]':'document.querySelector("button")');
    if(!has('pause')){
      await until(async()=>/已停止/.test(await helper()),'stopped');
      if(has('back693')){
        await checkReturn693(h.js,has);
        await h.shot('back693-'+tag+'-stopped');
        assert(await g.js('document.hidden'));
        await h.click('document.querySelector("a")');
        if(has('script')){
          // Script focus may be refused. Keep the actual game and timer
          // rather than retrying activation or creating a new game.
          await until(async()=>!await g.js('document.hidden')||(await helper().catch(()=>''))?.includes('手动切回原游戏页'),'return or manual fallback');
          if(await g.js('document.hidden'))await activate(g);
        }
        await until(async()=>!await g.js('document.hidden'),'same game active');
        if(!has('script'))await until(async()=>!(await find()),'timer closed');
        assert.equal(await g.js('!!document.querySelector("[data-pcp=away-resume]")'),false);
        assert.equal(await g.js('window.result677?.[1]||false'),false);
      }
      await assertGame();console.log('PASS interrupted',tag);return;
    }
  }
  let previous='',shot=false,last=0,buttons=0,expired=false;
  for(;;){
    const result=await g.js(receipt+'?.innerText||""');
    if(result){
      await wait(500);await assertGame();
      const clear=await g.js(`(()=>{
        const box=document.querySelector('[data-pcp=away-auto]'),area=e=>e.getBoundingClientRect();
        const title=area(box.querySelector('summary')),dismiss=area(box.querySelector('[data-pcp=away-toggle]'));
        const native=document.querySelector('#modal-root.open .oc-modal');
        return title.right<dismiss.left&&dismiss.right<=innerWidth&&area(box).left>=0&&
          (!native||area(box).bottom<=area(native).top);
      })()`);
      assert(clear,'receipt overlaps a control or the native summary');
      await g.shot('away690-'+tag+'-receipt');
      console.log('result',elapsed(),result.slice(0,170));
      const rows=JSON.parse(await g.js("localStorage.getItem(Object.keys(localStorage).find(k=>k.startsWith('pcp.awayLog690.')))||'[]'"));
      assert.equal(rows.length,1);
      assert.equal(rows[0].state,result.includes('已核实入包')?'caught':rows[0].balls>0&&result.includes('游戏已结算，本次未抓到')?'miss':'stop');
      assert(!/seed|uid|trainer|team|since/.test(JSON.stringify(rows)));
      if(has('tune')){
        const {key,party,rows:steps}=rows[0].clock699;
        assert(key&&party&&steps.length>0&&steps.length<=31);
        assert(steps.every(r=>Object.keys(r).every(k=>['lag','prep','cycle','gap','stable','offset','aim','drift','probes','ok','balls','span'].includes(k))));
        console.log('clock699',JSON.stringify(steps));
        if(has('audit')){
          const deltas=await g.js('window.deltas699.slice('+auditStart+')');
          assert(deltas.length===steps.length||deltas.length===steps.length+1);
          assert(!has('pause'));
          const offsets=steps.flatMap((r,i)=>Number.isInteger(r.offset)?[[r.offset,deltas[i]]]:[]);
          console.log('audited',offsets.length,'distinguishable returns',JSON.stringify(offsets));
          for(const [predicted,actual] of offsets)assert.equal(predicted,actual,'offset vs native clock');
        }
        if(has('ahead'))assert(steps.some(r=>r.probes>0),'no advance forecast');
        if(has('unpaused'))assert(steps.some(r=>Number.isInteger(r.lag)),'no latency measurement');
      }
      if(has('learn')){
        await g.click(receipt+'.querySelector("[data-pcp=away-toggle]")');
        const more='document.querySelector("[data-pcp=away-compare]").closest("details")';
        if(!await g.js(more+'.open'))await g.click(more+'.querySelector("summary")');
        const ledger=more+'.querySelector("details")';
        await g.click(ledger+'.querySelector("summary")');
        const txt=await until(async()=>{const t=await g.js(ledger+'.innerText');return t.includes('本机校准')&&t},'timing stats');
        assert.match(txt,/切回延迟中位数 \d+ 毫秒/);
        await g.js(ledger+'.scrollIntoView({block:"center"})');
        await g.shot('away699-'+tag+'-model');console.log('learning',txt.slice(0,245));
      }
      if(has('empty'))assert.match(result,/无法投球/);
      else if(!has('field')){
        assert.match(result,/已核实入包/);
        assert(await g.js('client677.Game.S.mons.some(m=>m.id===150&&!!m.shiny==='+has('shiny')+'&&m.caughtAt)'));
        if(has('first')&&result.includes('离线第'))assert.match(result,/离线第 1 球/);
      }
      break;
    }
    const text=await helper().catch(()=>null);
    if(text!==null){
      if(has('berry')&&text.includes('捕获树果已到期'))expired=true;
      const clean=text.replace(/\d+:\d+/g,'…').replace(/\n+/g,' ');
      if(previous!==clean){console.log('timer',elapsed(),clean.slice(0,126));previous=clean}
      if(/已停止/.test(text))throw Error(text+' '+(await gameText()).slice(-125)+' '+await g.js('awayDiff690()'));
      if(!shot&&/预计第 .+ 球抓到/.test(text)){
        shot=true;await h.shot('away690-'+tag+'-wait');
      }
      if(has('script')&&text.includes('浏览器限制了自动切页')&&await active(h)&&
         (await helper()).includes('浏览器限制了自动切页')){
        await h.click('document.querySelector("[data-pcp=away-resume]")');buttons++;await wait(180);
        if(await active(h).catch(()=>false)&&await g.js('document.hidden')){await activate(g);last++}
      }
      if(has('script')&&await active(g)&&await g.js('!!document.querySelector("[data-pcp=away-resume]")')){
        await g.click('document.querySelector("[data-pcp=away-resume]")');buttons++;await wait(180);
        if(await active(g)){await activate(h);last++}
      }
    }
    if(elapsed()>(has('fast')?2475000:1275000))throw Error('timeout '+(await gameText()).slice(-130));
    await wait(320);
  }
  if(has('berry')&&!has('field')&&elapsed()>27000)assert(expired,'timer missed real berry expiry');
  console.log('PASS',tag,'loads',loads(),'manual switches',last,'button taps',buttons,'berry expired',expired);
};
module.exports.checkReturn693=checkReturn693;
