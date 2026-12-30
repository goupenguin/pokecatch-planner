'use strict';
// Both real tab harnesses drive the public client on an isolated synthetic profile.
// The native title, clock check, battle, visibility events and settlement run normally.
const assert=require('node:assert/strict');
module.exports=async({g,wait,until,mode,has,find,loads,active,activate,tag})=>{
  const start='document.querySelector("[data-pcp=away-keep]")',receipt='document.querySelector("[data-pcp=away-auto]")';
  await until(()=>g.js('!!('+start+')'),'no-reload button');
  await wait(1200);
  if(await g.js('!!document.querySelector("#modal-root.open .oc-modal .modal-actions button.gold")')){
    await g.click('document.querySelector("#modal-root.open .oc-modal .modal-actions button.gold")');
    await wait(500);
  }
  await g.js('document.querySelector("[aria-label=离线捕获目标]").value='+JSON.stringify(mode));
  const elapsed=()=>Date.now()-now;
  const gameText=()=>g.js('document.querySelector("[data-pcp=boss-live]")?.innerText||""');
  await g.shot('away690-'+tag+'-start');
  assert(await g.js('!'+start+'.disabled'));
  if(has('blocked'))await g.js('window.open=()=>null');
  const now=Date.now();
  await g.click(start);
  if(has('blocked')){
    await until(async()=>(await gameText()).includes('请允许打开计时页'),'popup blocked');
    assert.equal(loads(),1);console.log('PASS blocked, original game kept');return;
  }
  const h=await until(find,'timer');
  const helper=()=>h.js('document.body?.innerText||""');
  const assertGame=async()=>{
    assert.equal(loads(),1,'game reloaded');
    assert.equal(await g.js("performance.getEntriesByType('navigation')[0].type"),'navigate');
    assert(await g.js("sessionStorage.getItem('pcp.away685')===null"));
  };
  await until(async()=>/不刷新|正在核对/.test(await helper()),'timer text');
  if(has('pause')||has('cancel')||has('conflict')){
    await h.click('document.querySelector("button")');await wait(2400);
    assert.match(await helper(),/已暂停|等待继续/);
    assert(await g.js('document.hidden'));
    await h.shot('away690-'+tag+'-paused');
    if(has('conflict'))await g.js("window.dispatchEvent(new StorageEvent('storage',{key:'gachamon-save-v1'}))");
    await h.click(has('cancel')?'document.querySelectorAll("button")[1]':'document.querySelector("button")');
    if(!has('pause')){
      await until(async()=>/已停止/.test(await helper()),'stopped');
      await assertGame();console.log('PASS interrupted',tag);return;
    }
  }
  let previous='',shot=false,last=0;
  for(;;){
    const result=await g.js(receipt+'?.innerText||""');
    if(result){
      await wait(500);await assertGame();
      await g.shot('away690-'+tag+'-receipt');
      console.log('result',elapsed(),result.slice(0,170));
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
      const clean=text.replace(/\d+:\d+/g,'…').replace(/\n+/g,' ');
      if(previous!==clean){console.log('timer',elapsed(),clean.slice(0,126));previous=clean}
      if(/已停止/.test(text))throw Error(text+' '+(await gameText()).slice(-125));
      if(!shot&&/预计第 .+ 球抓到/.test(text)){
        shot=true;await h.shot('away690-'+tag+'-wait');
      }
      if(has('script')&&text.includes('浏览器限制了自动切页')&&await active(h)&&
         (await helper()).includes('浏览器限制了自动切页')){await activate(g);last++}
      if(has('script')&&await active(g)&&await g.js('!!document.querySelector("[data-pcp=away-resume]")')){await activate(h);last++}
    }
    if(elapsed()>690000)throw Error('timeout '+(await gameText()).slice(-130));
    await wait(320);
  }
  console.log('PASS',tag,'loads',loads(),'manual switches',last);
};
