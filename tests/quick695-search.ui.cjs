'use strict';
// Isolated 0.6.354 client, synthetic collection. TRACE695=1 measures an old build.
const assert=require('node:assert/strict');
const pw=require(process.env.PCP_PLAYWRIGHT||'playwright'),setup=require('./heat515.ui.cjs');
const trace=process.env.TRACE695==='1';
async function prepare(p){
  await p.evaluate(()=>{
    const a=real440,E=a.Game,s=E.S;
    for(const [i,m] of s.mons.entries()){
      m.shiny=false;m.rank=i===0?4:3;
      if([9,18,27].includes(i)){
        s.mons[i]={...E.makeMon(25,i===9?80:i===18?40:50,{shiny:true}),uid:i+1,rank:0,fav:i===9,taste:null};
      }
    }
    E.save();a.Screens.team.render();
    window.activity695={pills:0,caps:0,input:0};
    window.addEventListener('input',e=>{
      if(e.target.closest('#screen-team #pc-search'))activity695.input++;
    },true);
    new MutationObserver(changes=>{
      for(const r of changes)for(const n of r.addedNodes){
        if(n.dataset?.quid679)activity695.pills++;
        if(n.dataset?.qtab679)activity695.caps++;
      }
    }).observe(document.getElementById('screen-team'),{childList:true,subtree:true});
  });
}
async function check(p){
  const tab=k=>p.locator('[data-qtab679="'+k+'"]');
  const pill=k=>p.locator('[data-quid679="'+k+'"]');
  const search=p.locator('#screen-team #pc-search');
  const settle=()=>p.evaluate(()=>new Promise(ok=>requestAnimationFrame(()=>requestAnimationFrame(()=>requestAnimationFrame(()=>ok())))));
  const reset=()=>p.evaluate(()=>{
    const v={...activity695};for(const k in v)activity695[k]=0;return v;
  });
  const expect=async(step,text,uid='')=>{
    await settle();
    const state=await p.evaluate(()=>{
      const rows=q=>Array.from(document.querySelectorAll('#screen-team '+q));
      return {query:rows('#pc-search')[0].value,selected:rows('[data-quid679][data-sel="1"]').map(el=>el.dataset.quid679),
        marked:rows('[data-pcp-pick679]').map(el=>el.dataset.uid)};
    });
    if(trace){console.log(step,JSON.stringify(state));return}
    assert.equal(state.query,text,step+' native input');
    assert.deepEqual(state.selected,uid?[uid]:[],step+' selected');
    if(!uid)assert.deepEqual(state.marked,[],step+' residue');
    else assert.ok(state.marked.every(x=>x===uid),step+' highlighted another individual');
  };
  const save=async what=>{
    const n=await p.evaluate(what=>{
      const E=real440.Game,s=E.S;
      if(what==='fav')s.mons[18].fav=true;
      if(what==='unfav')s.mons[18].fav=false;
      if(what==='owner'){s.trainer.id++;s.trainer.since++}
      if(what==='full')s.mons[0].level=100;
      if(what==='xp')s.mons[0].xp++;
      s.stats.battles++;E.save();return s.stats.battles;
    },what);
    await p.waitForFunction(n=>window.__pcpFastSave?.(['stats'])?.stats?.battles===n,n,{timeout:20000});await settle();
  };
  await tab('surplus').tap();await pill(19).waitFor();await settle();
  const query=await pill(19).getAttribute('data-qname679');
  assert.equal(query,await pill(28).getAttribute('data-qname679'));
  if(!trace){
    assert.match(await pill(19).textContent(),/40级 · 身价/);
    assert.match(await pill(28).textContent(),/50级 · 身价/);
  }
  await search.fill('火');await settle();
  await pill(19).tap();await expect('select',query,'19');
  await p.locator('#pc-grid .pc-cell[data-uid="19"][data-pcp-pick679]').waitFor({state:'attached'});
  await reset();
  await pill(28).tap();await expect('same species',query,'28');
  const same=await reset();console.log('same species',JSON.stringify(same));
  if(!trace)assert.deepEqual(same,{pills:0,caps:0,input:0},'do not ask the game to filter the same name twice');
  if(!trace){
    await p.locator('#pc-grid .pc-cell[data-uid="28"][data-pcp-pick679]').waitFor({state:'attached'});
    await p.screenshot({path:'dist/quick695-'+p.context().browser().browserType().name()+'-'+p.viewportSize().width+'.png'});
  }
  await pill(28).tap();await expect('restore','火');
  await pill(19).tap();await save('fav');
  await expect('favorited','火');assert.equal(await pill(19).count(),0);
  assert.doesNotMatch(await pill(28).textContent(),/级 ·/);
  await pill(28).tap();await search.fill('杰尼');await save('xp');
  await expect('typed','杰尼');
  await pill(28).tap();await save('owner');
  await expect('account','');assert.equal(await p.locator('[data-quid679]').count(),0);
  await tab('train').tap();await pill(1).waitFor();
  assert.equal(await p.locator('[data-quid679]').count(),36);
  await search.fill('');await settle();
  await reset();
  for(const word of ['妙','妙蛙','妙蛙种','妙蛙种子']){await search.fill(word);await settle()}
  const typed=await reset();console.log('typed four',JSON.stringify(typed));
  if(!trace){assert.equal(typed.input,4);assert.equal(typed.pills,0);assert.ok(typed.caps<=6)}
  await search.fill('火');await settle();
  const name=await pill(1).getAttribute('data-qname679');
  await pill(1).tap();await expect('train',name,'1');
  await p.evaluate(()=>visit515('underground'));await settle();
  assert.equal(await p.locator('[data-pcp=pc-quick679]').count(),0);
  await p.evaluate(()=>visit515('team'));await pill(1).waitFor();await settle();
  await expect('remount',name,'1');
  await save('full');await expect('graduated','火');
  await tab('clear').tap();await expect('explicit clear','');
  await save('unfav');await tab('surplus').tap();await pill(19).tap();
  await search.fill('皮');await search.fill(query);await settle();
  await save('fav');await expect('manual even if same text',query);
  await p.evaluate(()=>{
    const foreign=document.createElement('input');foreign.id='pc-search';
    document.getElementById('screen-pension').append(foreign);
    foreign.value='unrelated';
  });
  await pill(28).tap();await expect('selected again',query,'28');
  await tab('train').tap();await expect('another filter',query);
  await tab('clear').tap();await expect('final clear','');
  assert.equal(await p.locator('#screen-pension #pc-search').last().inputValue(),'unrelated');
  await tab('surplus').tap();await pill(28).tap();
  await tab('surplus').tap();
  await p.evaluate(()=>visit515('underground'));await settle();
  await save('owner');
  await p.evaluate(()=>visit515('team'));await tab('train').waitFor();
  await expect('account changed while away','');
  await search.fill('火');await save('owner');
  await expect('do not overwrite manual query on account event','火');
}
(async()=>{
  for(const engine of (process.env.ENGINE407?[process.env.ENGINE407]:['chromium','firefox'])){
    const b=await pw[engine].launch({headless:true});
    try{
      for(const width of (process.env.WIDTH695?[+process.env.WIDTH695]:[390,820,1280])){
        await setup(b,width,check,prepare);
        console.log(trace?'TRACE':'PASS','QUICK695',engine,width);
      }
    }finally{await b.close()}
  }
})().catch(err=>{console.error(err);process.exitCode=1});
