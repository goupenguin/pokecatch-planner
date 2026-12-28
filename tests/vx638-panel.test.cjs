'use strict';
// Compare against the last release before the performance work using disposable players.
const assert=require('node:assert/strict'),fs=require('node:fs'),{execFileSync}=require('node:child_process');
const pw=require(process.env.PCP_PLAYWRIGHT||'playwright');
const {sample,checkChanges,server,files,snap,median,time}=require('./vx600-tab-switch-perf.test.cjs');
const large=structuredClone(snap);
for(let i=480;i<1544;i++)large.mons.push({...large.mons[i%479],u:i+1});
large._sig='wallet0';large._calcSig='party0';large.money=122;
const bench=process.argv.includes('--bench'),screens=process.argv.includes('--screens');
const old='317827da';
if(bench)for(const file of ['app.js','core.js','vx570-ui.js','style.css'])
  files.set('base/'+file,execFileSync('git',['show',old+':chrome/'+file],{maxBuffer:12<<20}));

async function init(page){
  await page.evaluate(async player=>{
    window.latest=player;
    const main=document.getElementById('main');
    window.go638=async tab=>{
      const button=tab==='box'&&main.dataset.page==='dex'?main.querySelector('.chan570[data-t=box]'):document.querySelector('#tabs [data-t='+tab+']');
      if(!button)throw Error('missing '+tab+' from '+main.dataset.page);
      button.click();
      await Promise.resolve();
      if(main.dataset.page!==tab)await new Promise(resolve=>setTimeout(resolve,10));
      if(main.dataset.page!==tab||main.textContent.includes('这一页算的时候出错了'))throw Error('cannot open '+tab);
      void main.offsetHeight;
    };
    window.frames638=()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
    window.save638=(edit,calc=false,src='live572')=>{
      const next=structuredClone(window.latest);
      edit(next);
      next._sig+='b'; if(calc)next._calcSig+='c';
      window.latest=next;
      PCP_APP.setSnap(next,src);
    };
    await document.fonts.ready;
    await frames638();
  },large);
}
async function checks(page){
  await init(page);
  const result=await page.evaluate(async()=>{
    const $=s=>document.querySelector(s),check=(b,label)=>{if(!b)throw Error(label)};
    const initial=__pcpPanelHealth600();
    await go638('rem');
    // Wait for priority friends' initial storage read (disabled → enabled).
    await frames638();await go638('home');await go638('rem');
    const mode=$('[data-s570-render=auto]');
    await go638('dex');
    await frames638();
    const dex=$('#dex-find');
    await go638('box');
    await frames638();
    const grid=$('#boxg'),rows=grid._rows,field=$('#q');
    let reused=0,reordered=0;
    for(let i=0;i<12;i++){
      if(i%3===1)await go638('home');
      if(i%3===2)await go638('rem');
      save638(x=>{x.money++;x.battles=(x.battles||0)+1;x.mons[0].x=i+2;x.items['rare-candy']=15+i});
      await go638('dex');
      if(dex===$('#dex-find'))reused++;
      await go638('box');
      if(grid===$('#boxg')&&rows===$('#boxg')._rows)reordered++;
      check($('#boxg')._snap.mons[0].x===i+2&&$('#boxg')._snap.items['rare-candy']===15+i,'stale details');
    }
    await go638('rem');
    check($('[data-s570-render=auto]')===mode,'untouched Settings controls lost');
    const lead=$('#leadmin'),was=lead.value;lead.value=was==='5'?'10':'5';
    await go638('dex');await go638('rem');
    check(lead!==$('#leadmin')&&$('#leadmin').value===was,'edited settings resurrected');
    await go638('dex');
    const extra=$('.check-home').textContent;
    save638(s=>{s.eggs=[{uid:'hatch',id:17201}];s.story.doors445={243:false}});
    await frames638();
    check($('.check-home').textContent!==extra&&$('.check-home').textContent.includes('待孵化')&&$('[data-door="243"]'),'egg/door missing');
    save638(s=>{s.eggs=[];s.story.doors445={243:true}});
    await frames638();
    check(!$('.check-home').textContent.includes('待孵化')&&!$('[data-door="243"]'),'egg/door stale');
    await go638('box');const stale=$('#q');
    await go638('dex');
    save638(s=>{s.mons[0].s=!s.mons[0].s;s.mons[0].l=100;s.mons[0].i=17201;s.team=[1,2,3];s.dexCaught=[17201,495]},true);
    await frames638();
    check($('[data-dex-done="1"]').textContent.includes('· 2'),'dex count');
    check($('.check-home').textContent.includes('已登记'),'special form');
    // Return to the original route through the actual controls.
    save638(s=>{s.dexCaught=latest.dexCaught.concat(Array.from({length:479},(_,i)=>i+1))},true);
    await frames638();
    await go638('box');
    check($('#q')!==stale&&$('#q')!==field,'level changes must invalidate Box');
    const filter=$('#boxf');filter.value='used';filter.dispatchEvent(new Event('change',{bubbles:true}));
    await frames638();
    check(document.querySelectorAll('#boxg .bcard').length===3&&$('#boxg').textContent.includes('100 级'),'team or levels stale');
    const end=__pcpPanelHealth600();
    check(end.listeners===initial.listeners&&end.workers===0&&end.swallowed===0,'health counters');
    return {reused,reordered};
  });
  assert.deepEqual(result,{reused:12,reordered:12});
  console.log('PASS all 12 gold/XP/battle/inventory updates retained Dex and Box. Egg, door, form, level, team, inventory and settings checks passed');
}
async function shots(page,engine,width){
  await init(page);
  for(const tab of ['rem','dex','box']){
    await page.evaluate(async t=>{await go638(t);await frames638();await frames638()},tab);
    const prefix='dist/vx638-'+engine+'-'+width+'-'+tab;
    await page.screenshot({path:prefix+'.png'});
    const dims=await page.evaluate(async tab=>{
      const main=document.querySelector('#main');
      const anchor=Array.from(main.querySelectorAll(tab==='rem'?'#hudop':tab==='dex'?'.dex-list>:last-child .chan570':'#box-pages [data-next]')).at(-1);
      if(!anchor)throw Error('missing bottom control '+tab);
      anchor.scrollIntoView({block:'center',behavior:'instant'});
      await frames638();await frames638();
      const rect=anchor.getBoundingClientRect();
      const hit=document.elementFromPoint(rect.x+rect.width/2,rect.y+rect.height/2);
      await frames638();
      return {width:document.documentElement.scrollWidth-innerWidth,stable:Math.abs(rect.top-anchor.getBoundingClientRect().top)<1,
        hit:hit===anchor||anchor.contains(hit),tag:hit?.tagName,at:Math.round(rect.top),len:Math.round(rect.width)};
    },tab);
    assert.ok(dims.width<=1&&dims.stable&&dims.hit&&dims.len>0,tab+' '+JSON.stringify(dims));
    await page.screenshot({path:prefix+'-bottom.png'});
    await page.evaluate(async()=>{scrollTo({top:0,behavior:'instant'});await frames638()});
  }
  console.log('PASS '+engine+' '+width+' top and bottom, no horizontal scroll, stable visible controls');
}
async function measure(page){
  const cdp=await page.context().newCDPSession(page);
  await cdp.send('Emulation.setCPUThrottlingRate',{rate:4});
  await cdp.send('Performance.enable');
  await init(page);
  const cpu=async()=>Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map(x=>[x.name,x.value])).TaskDuration*1000;
  const result=[];
  for(let lap=0;lap<3;lap++){
    if(lap)await page.evaluate(i=>save638(s=>{s.money+=i;s.mons[0].x=i+1}),lap);
    for(const tab of ['rem','dex','box','home']){
      const a=await cpu();
      const time=await page.evaluate(async t=>{
        const start=performance.now();await go638(t);const end=performance.now();await frames638();await frames638();
        return end-start;
      },tab);
      const b=await cpu();
      if(lap===0&&tab!=='home')await page.evaluate(async()=>{
        // Visit the entire page so deferred text and layout are included.
        for(let y=0;y<document.documentElement.scrollHeight;y+=innerHeight*0.8){
          scrollTo({top:y,behavior:'instant'});await frames638();
        }
        scrollTo({top:0,behavior:'instant'});await frames638();
      });
      result.push({lap,tab,time,cpu:b-a,through:await cpu()-a});
    }
  }
  return result;
}
function audit(){
  const calls=PCP.shinyOwned;let n=0;
  PCP.shinyOwned=function(s){n++;return calls(s)};
  try{
    let log=PCP.audit7(large,null,time);
    log.events.push({id:'t',kind:'tower',base:0,t:time});
    for(let i=1;i<=80;i++)log=PCP.audit7({...large,tower:{bestFloor:50}},log,time+i*2000);
    assert.equal(n,1);assert.equal(log.events[0].closed,'record');
    log=PCP.audit7({...large,wildN:10},log,time+300000);
    assert.equal(n,2);assert.equal(log.samples.length,2);
    log=PCP.audit7({...large,wildN:7},log,time+301000);
    assert.equal(n,3);assert.equal(log.samples.length,1);assert.equal(log.events.length,0);
    console.log('PASS sample interval, rollback, event receipt, 81 visits with 1 full count');
  }finally{PCP.shinyOwned=calls}
}
(async()=>{
  if(!bench)audit();
  await new Promise(r=>server.listen(0,'127.0.0.1',r));
  for(const engine of screens?['chromium','firefox']:['chromium']){
    const browser=await pw[engine].launch();
    try{
      if(screens)for(const [width,height] of [[390,844],[820,1180],[1280,800]])
        await sample(browser,'new',p=>shots(p,engine,width),{width,height},large);
      else if(bench){
        const stats={base:[],new:[]};
        for(let i=0;i<5;i++)for(const kind of i%2?['base','new']:['new','base'])
          stats[kind].push(...await sample(browser,kind,measure,undefined,large));
        for(const tab of ['rem','dex','box','home'])for(const cold of [true,false]){
          const r=['base','new'].map(kind=>{
            const rows=stats[kind].filter(x=>x.tab===tab&&(!x.lap)===cold);
            return ['time','cpu','through'].map(k=>median(rows.map(x=>x[k])).toFixed(1)).join('/');
          });
          console.log(tab,cold?'first':'again','click / settled task / incl. scroll (ms)',r.join(' -> '));
        }
      }else{
        await sample(browser,'new',checks,undefined,large);
        await sample(browser,'new',checkChanges);
      }
    }finally{await browser.close()}
  }
})().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>server.close());
