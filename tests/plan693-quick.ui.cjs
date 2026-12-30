'use strict';
// Native game, synthetic collection. Every network request stays in heat515's offline fixture.
// PCP_CLIENT=06354. For a release comparison, run MEASURE693=1 with CHROME515 pointing to either tree.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const setup=require('./heat515.ui.cjs'),pw=require(process.env.PCP_PLAYWRIGHT||'playwright');
const measure=process.env.MEASURE693==='1';
const selector='[data-pcp=pc-quick679]';
const chips=selector+' [data-quid679]';
async function prepare(p){
  await p.evaluate(()=>{
    localStorage.setItem('pcpHudMini','1');
    const E=real440.Game,s=E.S;
    for(const [i,m] of s.mons.entries()){
      m.shiny=i===9||i===18||i===27;m.rank=m.shiny?0:3;
      if(m.shiny){m.fav=i===9;m.level=i===9?80:i===18?40:50;m.taste=null}
    }
    s.mons[6].rank=5;s.team[1]=s.mons[6].uid;
    s.mons[6].taste={h:'atk',up:{spa:10},sw:{},n:10};
    E.save();real440.Screens.team.render();
    const st=browser.storage.local,get=st.get;
    st.get=async keys=>{
      if(window.reject693&&Array.isArray(keys)&&keys.length===1&&keys[0].startsWith('pcp-shiny-goal679-'))
        throw new Error('synthetic storage outage');
      if(window.delayGoal693&&Array.isArray(keys)&&keys.length===1&&keys[0].startsWith('pcp-shiny-goal679-')&&!window.oldGoal693)
        return new Promise(resolve=>{window.oldGoal693=()=>resolve({[keys[0]]:'live2'})});
      return get(keys);
    };
    window.ready693=0;
    window.addEventListener('pcp-save-ready',()=>{ready693=window.__pcpFastSave?.(['stats'])?.stats?.battles});
  });
  if(!measure)return;
  // Test-only counters, removed from the timed whole-page comparison.
  await p.evaluate(()=>{
    window.work693={queued:0,render:0,scanned:0,root:0,trade:0,score:0};
    const query=Document.prototype.querySelector;
    Document.prototype.querySelector=function(q){
      if(q.includes('#team-slots .lifted'))work693.root++;
      return query.call(this,q);
    };
    const trade=PCP.surplusShinyTrade679;
    PCP.surplusShinyTrade679=(...args)=>{work693.trade++;return trade(...args)};
  });
  const add=p.addScriptTag.bind(p);
  p.addScriptTag=options=>{
    if(!options.path?.endsWith('game.js'))return add(options);
    const source=fs.readFileSync(options.path,'utf8'),start=source.indexOf('function bindGridObs(screen)'),end=source.indexOf("watchScreen('screen-team',syncQuick",start);
    assert.ok(start>0&&end>start);
    let section=source.slice(start,end).replace('function queueQuick(){','function queueQuick(){work693.queued++;')
      .replace('function syncQuick(){','function syncQuick(){work693.render++;')
      .replaceAll('for(let i=0;i<s.mons.length;i++){','for(let i=0;i<s.mons.length;i++){work693.scanned++;');
    assert.ok(section.includes('work693.scanned++')&&section.includes('work693.render++'));
    const prefix=source.slice(0,start)
      .replace('byUid=new Map(s.mons.map(', 'work693.score+=s.mons.length;byUid=new Map(s.mons.map(')
      .replace('teamPositions724.set(box,positions);','work693.score+=mons.length;teamPositions724.set(box,positions);');
    assert.ok(prefix.includes('work693.score+='),'missing index instrumentation');
    return add({content:prefix+section+source.slice(end)});
  };
}
async function run(page){
  const tab=k=>page.locator('[data-qtab679='+k+']');
  const settle=()=>page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve())))));
  const list=()=>page.locator(chips).evaluateAll(rows=>rows.map(x=>x.dataset.quid679).sort());
  const save=async action=>{
    const n=await page.evaluate(action=>{
      const E=real440.Game,s=E.S,m=s.mons[18],t=s.mons[6];
      if(action==='xp')for(let i=0;i<6;i++)s.mons[i].xp++;
      if(action==='fav')m.fav=true;
      if(action==='unfav')m.fav=false;
      if(action==='slot')s.team[5]=m.uid;
      if(action==='unslot')s.team[5]=s.mons[5].uid;
      if(action==='taste')m.taste={h:'atk',up:{spa:1},sw:{},n:1};
      if(action==='reset')m.taste=null;
      if(action==='level')m.level=95;
      if(action==='inventory')E.addItem('taste-dry',100);
      if(action==='rank')t.rank=4;
      if(action==='other'){
        window.delayGoal693=true;
        s.trainer={...s.trainer,id:s.trainer.id+1,since:s.trainer.since+1};
      }
      s.money++;s.stats.battles++;E.save();return s.stats.battles;
    },action);
    await page.waitForFunction(n=>ready693===n,n);await settle();
  };
  const work=async label=>{if(measure){
    const x=await page.evaluate(()=>{const x={...work693};for(const k of Object.keys(x))work693[k]=0;return x});
    console.log(label,JSON.stringify(x));
    if(!process.env.BASELINE693){
      if(label==='initial'){
        assert.equal(x.scanned,await page.evaluate(()=>real440.Game.S.mons.length),'one startup pass');
        assert.equal(x.trade,1,'one surplus calculation');
      }
      if(['startup','save','xp','tabs','inventory','preference'].includes(label)){
        if(label!=='inventory')assert.equal(x.scanned,0,label+' repeated grouping');
        if(label!=='preference')assert.equal(x.trade,0,label+' repeated surplus check');
        assert.equal(x.score,0,label+' rebuilt the score index');
      }
      if(['underground','casino'].includes(label))assert.deepEqual(x,{queued:0,render:0,scanned:0,root:0,trade:0,score:0},label);
    }
  }};
  await tab('surplus').waitFor();await settle();
  await tab('surplus').click();await settle();
  assert.deepEqual(await list(),['19','28'],'initial protected keeper');
  await work('initial');
  if(measure){
    // Separate the public client's startup normalization from steady saves.
    await page.waitForTimeout(10000);await save('save');await work('startup');
    for(const mode of ['save','xp']){
      for(let n=0;n<7;n++)await save(mode);
      await work(mode);
    }
    for(const k of ['train','rankup','taste5','surplus'])await tab(k).click();
    await settle();await work('tabs');
    for(const id of ['underground','casino']){
      await page.evaluate(id=>visit515(id),id);await settle();await work('enter-'+id);
      for(let n=0;n<7;n++)await save('save');
      await work(id);
    }
    await page.evaluate(()=>visit515('team'));await tab('surplus').waitFor();await settle();
  }
  await save('fav');
  assert.deepEqual(await list(),['28'],'new favorite must leave the open surplus list without closing it');
  await save('unfav');assert.deepEqual(await list(),['19','28']);
  await save('slot');assert.deepEqual(await list(),['28'],'a team member is protected');
  await save('unslot');assert.deepEqual(await list(),['19','28']);
  await save('taste');assert.deepEqual(await list(),['28'],'a fed duplicate is protected');
  await save('reset');assert.deepEqual(await list(),['19','28']);
  await tab('tb').click();await settle();
  const badge=page.locator('#team-slots [data-uid="7"] [data-pcp-taste679]').first();
  await badge.waitFor({state:'attached'});
  const text=await badge.textContent(),title=await badge.getAttribute('title');
  assert.match(text,/涩10\/25/);assert.match(title,/缺/);
  await work('before-inventory');
  await save('inventory');assert.equal(await badge.textContent(),text);assert.doesNotMatch(await badge.getAttribute('title'),/缺/);
  await work('inventory');assert.deepEqual(await list(),['19','28']);
  assert.match(await tab('taste5').textContent(),/口味 1/);
  await save('rank');assert.match(await tab('taste5').textContent(),/口味 0/);
  await tab('tb').click();
  await tab('train').click();await save('level');assert.ok((await list()).length<=36);
  await tab('surplus').click();
  await page.evaluate(()=>browser.storage.local.set({'pcp-shiny-goal679-unrelated':'live2'}));await settle();
  assert.deepEqual(await list(),['19','28'],'foreign preference must not affect current account');
  const key='pcp-shiny-goal679-'+await page.locator(selector).getAttribute('data-owner');
  const setGoal=async v=>{await page.evaluate(([key,v])=>browser.storage.local.set({[key]:v}),[key,v]);await settle()};
  await work('before-preference');
  await setGoal('live2');assert.deepEqual(await list(),['28'],'after leveling 19 it is the second keeper');
  await setGoal('live1');assert.deepEqual(await list(),['19','28']);
  await work('preference');
  await page.evaluate(()=>{document.querySelector('[data-pcp=pc-quick679]').remove();const grid=document.getElementById('pc-grid');grid.replaceWith(grid.cloneNode(true))});
  await tab('surplus').waitFor();assert.deepEqual(await list(),['19','28'],'recreated native controls');
  await setGoal('live2');
  await save('other');
  await page.waitForFunction(()=>!!window.oldGoal693);
  const nextKey='pcp-shiny-goal679-'+await page.locator(selector).getAttribute('data-owner');
  assert.notEqual(nextKey,key);
  assert.deepEqual(await list(),[],'do not show old candidates while the new preference is pending');
  assert.match(await tab('surplus').textContent(),/读取中/);
  await tab('train').click();assert.ok((await list()).length>0,'non-trade filters stay available');
  await tab('train').click();
  await page.evaluate(k=>browser.storage.local.set({[k]:'live1'}),nextKey);
  await tab('surplus').waitFor();
  assert.equal(await tab('surplus').getAttribute('aria-pressed'),'false','close the previous selection on account change');
  await tab('surplus').click();assert.deepEqual(await list(),['19','28'],'new account uses its own setting');
  await page.evaluate(()=>oldGoal693());await settle();
  assert.deepEqual(await list(),['19','28'],'late read cannot undo the most recent change');
  await page.evaluate(()=>{window.reject693=true});
  await save('other');
  assert.match(await tab('surplus').textContent(),/重试/);assert.deepEqual(await list(),[]);
  await page.evaluate(()=>{window.reject693=false});
  await tab('surplus').click();await settle();
  assert.match(await tab('surplus').textContent(),/多余闪 2/);
  await tab('surplus').click();assert.deepEqual(await list(),['19','28']);
}
(async()=>{
  for(const name of (process.env.ENGINE407?[process.env.ENGINE407]:['chromium','firefox'])){
    const browser=await pw[name].launch({headless:true});
    try{await setup(browser,390,run,prepare);console.log('PASS PLAN693',name)}
    finally{await browser.close()}
  }
})().catch(e=>{console.error(e);process.exitCode=1});
