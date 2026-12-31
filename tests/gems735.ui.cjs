'use strict';
// The native client owns this isolated synthetic save. No live accounts or upgrades.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const pw=require(process.env.PCP_PLAYWRIGHT||'playwright'),setup=require('./heat515.ui.cjs');
const client=require('./client673.cjs').selected,modern=client?.id==='0640';
assert(['0640','06354'].includes(client?.id));
const out=process.env.PCP_SHOTS,script=process.env.PCP_USER735;
if(script)process.env.REF515='off';
async function run(b,w,probe,fixture){
  if(!script)return setup(b,w,probe,fixture);
  return setup(b,w,async page=>{
    assert.equal(await page.evaluate(()=>typeof window.PCP),'undefined');
    await fixture(page);
    await page.addScriptTag({path:path.resolve(script)});
    await page.waitForFunction(()=>window.__PCP_USERSCRIPT_3015_STABLE__&&window.__pcpFastSave?.(['stats'])?.stats);
    await probe(page);
  });
}
if(out)fs.mkdirSync(out,{recursive:true});
async function prepare(page){
  await page.evaluate(()=>{
    const {Game:G,Screens}=real440,s=G.S;
    // A returning save has already run the game's one-time Mega gem conversion.
    (s.mega||={g:{},s:{}}).r0=1;
    for(const [j,id] of [287,288,289,493,49301,49317].entries()){
      s.mons[j+6]={...G.makeMon(id,100,{shiny:false}),id,uid:'gem'+(j+7),xp:0,rank:4};
    }
    window.stock735=flip=>{
      const x=flip?0:5,y=5-x;
      s.under.gems={'normal:1':x,'normal:2':y,'normal:3':y,'normal:4':x,'fire:3':x,'fire:4':y,'fairy:3':y,'fairy:4':x};
      G.save();
    };
    stock735(false);Screens.team.render();
  });
}
async function check(p){
  const engine=p.context().browser().browserType().name(),w=p.viewportSize().width;
  const shot=async label=>{if(out)await p.screenshot({path:path.join(out,'gem-'+client.id+'-'+engine+'-'+w+'-'+label+'.png')})};
  const cap=p.locator('[data-qtab679="rankup"]');
  const native=()=>p.evaluate(()=>{
    const {Game:G,Underground:U}=real440;
    return G.S.mons.slice(6,12).filter(m=>U.rankOf(m).why==null).map(m=>+m.uid.slice(3)).sort((a,b)=>a-b);
  });
  async function expect(label){
    const ids=await native();
    assert(ids.length&&ids.length<6);
    await p.waitForFunction(ids=>{
      const pills=Array.from(document.querySelectorAll('[data-quid679]'),a=>Number(a.dataset.quid679.slice(3)));
      return pills.length===ids.length&&ids.every(i=>pills.includes(i));
    },ids);
    assert.match(await cap.innerText(),new RegExp('可升阶 '+ids.length+'$'));
    if(label==='full')await shot(label);
    return ids;
  }
  try{
    await cap.waitFor();
    assert.equal(await p.evaluate(()=>PCP.client640()),modern);
    await cap.tap();
    const first=await expect('full');
    assert.deepEqual(first,modern?[7,8,10,12]:[11]);
    await p.evaluate(()=>stock735(true));
    assert.deepEqual(await expect('swap'),modern?[9,11]:[7,8,9,10,12]);
    await p.evaluate(()=>stock735(false));
    assert.deepEqual(await expect('return'),first);
    const uid='gem'+first[0];
    await p.locator('[data-quid679="'+uid+'"]').tap();
    const cell=p.locator('#pc-grid .pc-cell[data-uid="'+uid+'"][data-pcp-pick679]');
    await cell.waitFor();
    await cell.click();
    const card=p.locator('[data-pcp=workshop679]');
    await card.waitFor();
    if(!await card.evaluate(el=>el.open))await card.locator('summary').tap();
    const expected=modern?'一般少见宝石':'火传说宝石';
    await p.waitForFunction(name=>document.querySelector('[data-pcp=workshop679]')?.textContent.includes(name),expected);
    const text=await card.textContent();
    assert(text.includes('现 5 颗')&&text.includes('库存够'),text);
    await card.scrollIntoViewIfNeeded();
    await shot('detail');
    assert.equal(await p.evaluate(()=>real440.Game.S.mons.slice(6,12).every(x=>x.rank===4)),true);
    console.log('PASS GEM735',client.id,engine,w,expected,first.join(','));
  }catch(e){
    await shot('failure').catch(()=>{});
    console.error(await p.evaluate(()=>({build:window.BUILD,tab:document.querySelector('[data-qtab679=rankup]')?.innerText,
      rows:Array.from(document.querySelectorAll('[data-quid679]'),el=>el.dataset.quid679).slice(0,12),
      card:document.querySelector('[data-pcp=workshop679]')?.textContent.slice(0,230)})).catch(()=>null));
    throw e;
  }
}
async function pending(p){
  await p.evaluate(()=>{
    const {Game:G,Screens}=real440,s=G.S;
    (s.mega||={g:{},s:{}}).r0=1;
    s.mons[6]={...G.makeMon(493,100,{shiny:true}),id:493,shiny:true,uid:'face735',rank:0,xp:0,wbt:['normal','fire','fairy']};
    s.under.gems={'normal:4':15,'fire:4':15,'fairy:4':15};
    G.save();Screens.team.render();
  });
}
async function choose(p){
  const w=p.viewportSize().width,engine=p.context().browser().browserType().name();
  const shot=async label=>{if(out)await p.screenshot({path:path.join(out,'face-'+engine+'-'+w+'-'+label+'.png')})};
  const panel=p.locator('[data-pcp=workshop679]'),cap=p.locator('[data-qtab679=rankup]');
  const uid='face735',type=w===390?'normal':w===820?'fire':'fairy';
  const state=()=>p.evaluate(()=>{
    const {Game:G,Underground:U}=real440,m=G.getMon('face735');
    return {rank:m.rank||0,id:m.id,pending:!!m.wbt,locked:!!U.rankOf(m).why,gems:G.S.under.gems};
  });
  try{
    await cap.waitFor();
    const before=await state();
    assert(before.pending&&before.locked);
    assert.match(await cap.innerText(),/可升阶 0$/);
    await p.locator('#pc-grid .pc-cell[data-uid="'+uid+'"]').click();
    await panel.waitFor();
    if(!await panel.evaluate(el=>el.open))await panel.locator('summary').tap();
    await p.waitForFunction(()=>document.querySelector('[data-pcp=workshop679]')?.textContent.includes('请先选属性'));
    assert(await panel.locator('[data-ws679=rank]').isDisabled());
    assert(await p.locator('[data-pcp=feed503]').isDisabled());
    assert.doesNotMatch(await panel.textContent(),/立即进化|库存够|可前往下方升阶/);
    const open=panel.locator('[data-ws679=evo]');
    assert.match(await open.innerText(),/选属性/);
    await open.scrollIntoViewIfNeeded();
    await shot('pending');
    await open.tap();
    const modal=p.locator('.wbp-modal');
    await modal.waitFor();
    assert.deepEqual(await state(),before);
    await modal.locator('.wbp-w[data-k="'+type+'"]').tap();
    assert.deepEqual(await state(),before);
    await modal.locator('.gold:enabled').last().tap();
    await p.waitForFunction(()=>!real440.Game.getMon('face735').wbt,null,{timeout:11000});
    const current=await state();
    assert.deepEqual(current,{...before,id:{normal:493,fire:49301,fairy:49317}[type],pending:false,locked:false});
    await panel.waitFor();
    if(!await panel.evaluate(el=>el.open))await panel.locator('summary').tap();
    await p.waitForFunction(name=>document.querySelector('[data-pcp=workshop679]')?.textContent.includes(name),
      {normal:'一般',fire:'火',fairy:'妖精'}[type]+'至尊宝石');
    await panel.scrollIntoViewIfNeeded();await shot('chosen');
    assert.doesNotMatch(await panel.textContent(),/先选属性/);
    await p.locator('.mon-card .dc-x').tap();
    await p.waitForFunction(()=>document.querySelector('[data-qtab679=rankup]')?.textContent.includes('可升阶 1'));
    await cap.tap();
    await p.locator('[data-quid679=face735]').waitFor();
    console.log('PASS CHOICE735',engine,w,type,current.id);
  }catch(e){
    await shot('failure').catch(()=>{});
    console.error(await p.evaluate(()=>({tab:document.querySelector('[data-qtab679=rankup]')?.textContent,
      snap:window.__pcpFastSave?.(['mons'])?.mons?.find(m=>m.uid==='face735')?.wbt,
      loaded:PCP.client640(),active:real440.App.current})));
    console.error(await state().catch(()=>null),await panel.textContent({timeout:500}).catch(()=>null));
    throw e;
  }
}
async function legacy(p){
  await p.evaluate(()=>{
    const {Game:G,Screens}=real440,s=G.S;
    (s.mega||={g:{},s:{}}).r0=1;
    // Every possible destination has at least one member. Leave the game's
    // choice of replacement gems unmodified.
    for(const [j,id] of [493,71501,71502,73801,73811,73821,73831,73841,77191].entries()){
      s.mons[6+j]={...G.makeMon(id,100),uid:'old'+j,id,xp:0,rank:4};
    }
    s.under.gems={'normal:4':5};
    G.save();Screens.team.render();
  });
}
async function migrated(p){
  const cap=p.locator('[data-qtab679=rankup]');
  await cap.waitFor();
  assert.match(await cap.innerText(),modern?/可升阶 1$/:/可升阶 0$/);
  const result=await p.evaluate(()=>{
    const {Game:G,Mega,Underground:U}=real440,s=G.S;
    // In this disposable native fixture only, exercise the official one-time
    // conversion. The planner never invokes it or edits the game inventory.
    delete s.mega.r0;
    Mega.rankBack();
    const gems={...s.under.gems},ids=s.mons.slice(6,15).filter(m=>U.rankOf(m).why==null).map(m=>m.uid);
    Mega.rankBack();
    return {ids,gems,after:s.under.gems,once:s.mega.r0};
  });
  assert.equal(result.once,1);
  assert.equal(result.gems['normal:4'],undefined);
  assert.deepEqual(Object.values(result.gems),[5]);
  assert.deepEqual(result.after,result.gems);
  assert(result.ids.length&&!result.ids.includes('old0'));
  await p.waitForFunction(n=>document.querySelector('[data-qtab679=rankup]')?.textContent.endsWith('可升阶 '+n),result.ids.length);
  await cap.tap();
  await p.waitForFunction(ids=>{
    const shown=Array.from(document.querySelectorAll('[data-quid679]'),el=>el.dataset.quid679);
    return shown.length===ids.length&&ids.every(id=>shown.includes(id));
  },result.ids);
  assert.deepEqual(await p.evaluate(()=>real440.Game.S.under.gems),result.gems);
  console.log('PASS MIGRATE735',client.id,p.context().browser().browserType().name(),result.ids.length,'eligible');
}
let done=false;
process.once('beforeExit',()=>{if(!done&&!process.exitCode)process.exitCode=1});
(async()=>{
  for(const name of process.env.ENGINE407?[process.env.ENGINE407]:['chromium','firefox']){
    const b=await pw[name].launch({headless:true});
    try{for(const w of [390,820,1280]){
      if(w===390)await run(b,w,migrated,legacy);
      await run(b,w,check,prepare);
      if(modern)await run(b,w,choose,pending);
    }}finally{await b.close()}
  }
  done=true;
})().catch(e=>{console.error(e);process.exitCode=1});
