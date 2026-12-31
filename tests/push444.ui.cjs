'use strict';
// Offline DOM and synthetic wallet only. No game page, account or paid action.
const assert=require('node:assert/strict'),fs=require('node:fs'),{execFileSync}=require('node:child_process');
const play=require(process.env.PCP_PLAYWRIGHT||'playwright');
const previous=execFileSync('git',['show','bc8b424:chrome/push425.js'],{encoding:'utf8',windowsHide:true});
const baseline=execFileSync('git',['show','c64781f:chrome/push425.js'],{encoding:'utf8',windowsHide:true});
const candidate=fs.readFileSync('chrome/push425.js','utf8');
async function sample(browser,source,width,height){
 const p=await browser.newPage({viewport:{width,height}});
 const errors=[];p.on('pageerror',e=>errors.push(e.message));
 try{
  await p.setContent('<main id="screen-casino" class="active" data-tab="push"><div id="cs-sum"><b>220</b></div>'+
   '<div class="cs-push"><button class="cs-uauto" aria-pressed="false"></button><button class="cs-ulaunch">投</button></div>'+
   '<section data-game425="push"><aside></aside></section></main>');
  await p.addScriptTag({path:'chrome/core.js'});
  await p.addScriptTag({content:source});
  const result=await p.evaluate(async()=>{
   const screen=document.querySelector('main'),machine=screen.querySelector('.cs-push'),auto=machine.querySelector('.cs-uauto');
   const box=screen.querySelector('section'),forecast=PCP.pushForecast426(box.querySelector('aside'));
   let reads=0,reports=0,previews=0,clicks=0;
   machine.querySelector('.cs-ulaunch').onclick=()=>clicks++;
   const report=PCP.pushReport426,preview=PCP.prizePreview221,lookup=machine.querySelector.bind(machine);
   PCP.pushReport426=(...a)=>{reports++;return report(...a)};
   PCP.prizePreview221=(...a)=>{previews++;return preview(...a)};
   machine.querySelector=q=>{if(q==='.cs-uauto')reads++;return lookup(q)};
   const table=Array.from({length:32},(_,i)=>[251-i*7,'gem',i%2?'water.1':'fire.2']);
   const push={played:8,gg:8,mc:3260,k:1,table};
   const snap={seed:{id:23,since:19},story:{unlocked:89},casino:{push}};
   const ledger={paid:80,won:30,items:{'gem-fire':2}};
   const state=PCP.push425({screen,box,owner:'test',guard:()=>'',snapshot:()=>snap.casino,forecast});
   const update=(s=snap,l=ledger)=>{forecast.update(s,l);state.update()};
   const go=box.querySelector('[data-go425]'),input=box.querySelector('[data-count425]'),details=box.querySelector('[data-awards426]');
   const obs=new MutationObserver(()=>{});
   obs.observe(box,{subtree:true,childList:true,attributes:true,characterData:true});
   const states=[],record=()=>states.push([box.textContent,go.disabled,input.disabled,input.max,forecast.aim.disabled,
     forecast.toggle.getAttribute('aria-expanded'),forecast.toggle.hidden,details.hidden,forecast.blocked(),input.validity.rangeOverflow]);
   function repeat(){
    reads=reports=previews=0;obs.takeRecords();
    for(let i=0;i<100;i++)update();
    const metrics={reports,previews,reads,writes:obs.takeRecords().length};
    record();return metrics;
   }
   update();const closed=repeat();
   forecast.settings();const opened=repeat();
   update(structuredClone(snap),structuredClone(ledger));record();
   const cloned=reports;
   push.table[0][1]='mega';push.hasMega=true;update();record();
   push.table[0][0]=4;update();record();
   ledger.items['gem-water']=1;update();record();
   ledger.won=130;update();record();
   ledger.paid=110;update();record();
   push.hasMega=false;push.alakaziteDone=true;update();record();
   push.table=[];update();record();
   snap.seed.id++;update();record();
   push.gg=49;update();forecast.coin();record();
   auto.setAttribute('aria-pressed','true');update();record();
   auto.setAttribute('aria-pressed','false');auto.classList.add('on');update();record();
   auto.classList.remove('on');update();record();
   input.value='30';input.dispatchEvent(new Event('input'));
   const overLimit={type:input.type,value:input.value,max:input.max,disabled:go.disabled};
   record();
   screen.querySelector('#cs-sum b').textContent='400';await Promise.resolve();update();record();
   update(null,null);record();update();record();
   forecast.toggle.click();record();obs.disconnect();window.release444=()=>state.destroy();
   return {states,closed,opened,cloned,clicks,overLimit,mode:forecast.aim.value};
  });
  assert.deepEqual(errors,[]);
  result.screenshot=await p.screenshot({animations:'disabled'});
  const folder=process.env.PCP_SHOTS;
  if(folder&&source===candidate){
   fs.mkdirSync(folder,{recursive:true});
   fs.writeFileSync(require('node:path').join(folder,'push444-'+browser.browserType().name()+'-'+width+'.png'),result.screenshot);
  }
  await p.evaluate(()=>release444());
  return result;
 }finally{await p.close()}
}
(async()=>{
 for(const engine of (process.env.ENGINE407||'chromium,firefox').split(',')){
  const b=await play[engine].launch({headless:true});
  try{
   for(const [w,h] of [[390,844],[820,1180],[1280,800]]){
    const a=await sample(b,previous,w,h),base=await sample(b,baseline,w,h),c=await sample(b,candidate,w,h);
    assert.deepEqual(base.states,a.states);assert(base.screenshot.equals(a.screenshot),'historical controls differ');
    // VX474 changes the displayed strategy and progress. Check all old
    // control states, then check rendering is stable with the new data.
    // While a Mega stone is pending, Start is disabled before the user taps.
    // The old editable count rejected 30 launches on a 220-token balance.
    // The hidden full-wallet count must restore 22, never allow 30.
    assert.deepEqual(a.overLimit,{type:'number',value:'30',max:'22',disabled:true});
    assert.deepEqual(c.overLimit,{type:'hidden',value:'22',max:'22',disabled:false});
    assert.deepEqual(c.states.map(x=>x.slice(1)),a.states.map(x=>[(x[1]&&!x[9])||x[8],...x.slice(2,9),false]));
    assert.equal(c.mode,'value');
    assert.equal(c.clicks,0);assert.match(c.states[0][0],/道具优先/);
    assert.match(c.states[1][0],/有效投币|3260\/3300/);
    assert(c.screenshot.equals((await sample(b,candidate,w,h)).screenshot),'unstable current controls');
    console.log(engine,w,JSON.stringify([a,c].map(({closed,opened,cloned})=>({closed,opened,cloned}))));
    for(const key of ['opened','closed']){
     assert.equal(a[key].reads,400);assert.equal(c[key].reads,100);
     assert.equal(c[key].writes,0);assert(a[key].writes>0);
     assert.equal(c[key].previews,0);assert.equal(a[key].previews,0);
    }
    assert.equal(a.opened.reports,100);assert.equal(c.opened.reports,0);assert.equal(c.cloned,0);
   }
  }finally{await b.close()}
 }
})().catch(e=>{console.error(e.stack);process.exitCode=1});
