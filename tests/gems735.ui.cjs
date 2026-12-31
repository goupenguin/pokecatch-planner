'use strict';
// The native client owns this isolated synthetic save. No live accounts or upgrades.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const pw=require(process.env.PCP_PLAYWRIGHT||'playwright'),setup=require('./heat515.ui.cjs');
const client=require('./client673.cjs').selected,modern=client?.id==='0640';
assert(['0640','06354'].includes(client?.id));
const out=process.env.PCP_SHOTS;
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
let done=false;
process.once('beforeExit',()=>{if(!done&&!process.exitCode)process.exitCode=1});
(async()=>{
  for(const name of process.env.ENGINE407?[process.env.ENGINE407]:['chromium','firefox']){
    const b=await pw[name].launch({headless:true});
    try{for(const w of [390,820,1280])await setup(b,w,check,prepare)}finally{await b.close()}
  }
  done=true;
})().catch(e=>{console.error(e);process.exitCode=1});
