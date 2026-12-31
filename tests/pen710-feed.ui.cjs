'use strict';
// Exercise native pointerdown, hold and keyboard handlers on an isolated, offline public client.
const assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs');
const pw=require(process.env.PCP_PLAYWRIGHT||'playwright');
const {open}=require('./vx633-all-teamswitch-matrix.test.cjs');
const old=process.argv.includes('--baseline'),out=process.env.PCP_SHOTS;
function setupPension710(){
  const a=client633,G=a.Game,S=G.S;
  window.screen633='pension';
  document.querySelector('.screen.active').classList.remove('active');
  document.querySelector('#screen-pension').classList.add('active');
  const mon=(id,shiny)=>({mon:{id,shiny,level:82,reg:'kanto',rank:1,uid:'t'+id,xp:0},candy:0});
  const find=fn=>{for(let k=0;k<50000;k++)if(fn(G.fixedRoll('egg',k),G.fixedRoll('egg',k+1)))return k;throw Error('fixture')};
  const needs=x=>x>=1/16&&x<1/8;
  const keys={need:find(needs),natural:find(x=>x<1/16),plain:find(x=>x>=1/8),
    later:find((x,y)=>x>=1/8&&needs(y)),normal:find(x=>x>=1/512&&x<1/256)};
  a.Screens.pension.init();
  window.setup710=(kind='need',mins=239,bx=0,fruit=5)=>{
    Object.assign(S.items,{'berry-oran':100,'berry-pecha':100,'berry-sitrus':100,'belue-berry':fruit});
    S.pension={laid:keys[kind],egg:mins*60000,tick:G.time(),open:{slots:4,eggs:4},mons:[mon(132,true),mon(25,kind!=='normal')],eggs:[],bx};
    // 0.6.40 requires a support Ditto. Keep the original roll thresholds
    // by pairing the same parent with a non-shiny support (no multiplier).
    if(G.penSupports){
      Object.assign(S.pension,{supIn:1,pts:44000,lvSeen:8});
      S.pension.mons[0]={...mon(132,false),sup:1};
    }
    G.save();a.Screens.pension.render();window.refresh710?.();
    if(!G.pensionHasDitto()||!document.querySelector('#pen-berries [data-berry="berry-oran"]:enabled'))throw Error('missing native acceleration');
    return S.pension.laid;
  };
  window.state710=()=>[S.pension.laid,G.itemCount('berry-oran'),G.itemCount('belue-berry'),S.pension.eggs.length,S.pension.eggs.at(-1)?.bx||0,G.itemCount('berry-sitrus')];
  setup710();a.Screens.pension.enter();a.Screens.pension.render();
}
module.exports={setupPension710};
async function run(browser,engine,w,h){
  const page=await open(browser,w,h);
  try{
    await page.evaluate(setupPension710);
    for(const f of ['combat-core569','core','pichu'])await page.addScriptTag({path:path.resolve('chrome',f+'.js')});
    const key=require('../chrome/data/wild.json').key;
    const k=await page.evaluate(key=>{
      const snap=()=>({...PCP.slim(saved633(),{}),eggServer:!!window.server710});
      window.refresh710=PCP.pichu.mount(snap,key,()=>!!window.dead710,snap);
      const s=snap();if(!PCP.pichu.eggAdvice300(s,key).includes('用靛莓果'))throw Error(PCP.pichu.eggAdvice300(s,key));
      return s.eggLaid;
    },key);
    const fruit=page.locator('#pen-berries [data-berry="berry-oran"]'),d=page.locator('dialog[data-pcp="berry710"]');
    const state=()=>page.evaluate(()=>state710());
    const setup=(...args)=>page.evaluate(args=>setup710(...args),args);
    const center=async el=>{
      await el.evaluate(b=>b.scrollIntoView({block:'center',behavior:'instant'}));
      const box=await el.boundingBox();return [box.x+box.width/2,box.y+box.height/2];
    };
    // The dialog takes the pointer on down. A locator tap retries if the hit
    // target changes at touchend and could re-submit a protected action.
    const tap=async()=>page.touchscreen.tap(...await center(fruit));
    const press=async()=>{await page.mouse.move(...await center(fruit));await page.mouse.down()};
    await press();
    await page.waitForTimeout(480);
    await page.mouse.up();
    if(old){const v=await state();assert(v[0]>k);assert.equal(v[4],0);assert.equal(await d.count(),0);console.log('BASELINE lost fruit-only opportunity',v[0]-k,100-v[1]);return}
    await d.waitFor({timeout:1200});
    assert.deepEqual(await state(),[k,100,5,0,0,100]);
    assert.match(await d.innerText(),new RegExp('第 '+(k+1)+' 颗'));
    assert.match(await d.innerText(),/靛莓果/);
    assert.equal(await d.locator('button').first().evaluate(b=>b===document.activeElement),true);
    assert(await d.evaluate(x=>x.scrollWidth<=x.clientWidth&&x.getBoundingClientRect().bottom<=innerHeight));
    if(out&&engine==='chromium')await page.screenshot({path:path.join(out,'pen710-'+w+'.png')});
    await page.keyboard.press('Escape');
    await d.waitFor({state:'hidden',timeout:800});await tap();await d.locator('button').first().tap();
    assert.deepEqual(await state(),[k,100,5,0,0,100]);
    await fruit.focus();await page.keyboard.press('Enter');await d.waitFor();
    // Switch before the accept handler, without racing the native repaint
    // that can already dismiss the stale dialog while Playwright is aiming.
    const accept=d.locator('button').last();
    const owner=await page.evaluate(()=>client633.Game.S.trainer.id);
    await accept.evaluate(b=>b.addEventListener('click',()=>{
      client633.Game.S.trainer.id++;client633.Game.save();
    },{capture:true,once:true}));
    await accept.click();
    assert.equal(await page.evaluate(()=>saved633().trainer.id),owner+1);
    assert.equal(await d.count(),0);
    assert.deepEqual(await state(),[k,100,5,0,0,100]);
    await page.evaluate(()=>{client633.Game.S.trainer.id--;client633.Game.save()});
    await fruit.evaluate(b=>b.click());await d.waitFor();
    await d.locator('button').last().click();
    assert.deepEqual(await state(),[k+1,99,5,1,0,100]);
    if(w===390){
      const settle=()=>page.waitForTimeout(1600);
      await settle();
      await setup();await page.locator('#pen-berries [data-myrte], #pen-berries [data-berry="belue-berry"]').click();await tap();
      assert.deepEqual(await state(),[k+1,99,4,1,1,100]);assert.equal(await d.count(),0);
      await settle();
      for(const kind of ['natural','plain']){
        const n=await setup(kind);await tap();assert.equal(await d.count(),0);
        assert.equal((await state())[0],n+1);await settle();
      }
      await setup('normal');await tap();await d.waitFor();await page.keyboard.press('Escape');
      await setup('need',239,0,0);await tap();await d.waitFor();assert.match(await d.innerText(),/没有|用完|剩 0/);await page.keyboard.press('Escape');
      await setup('need',229);await press();await d.waitFor({timeout:4000});await page.mouse.up();
      assert.deepEqual(await state(),[k,98,5,0,0,100]);await page.keyboard.press('Escape');
      await settle();
      const prev=await setup('later');
      const big=page.locator('#pen-berries [data-berry="berry-sitrus"]');
      await big.scrollIntoViewIfNeeded();const p=await big.boundingBox();await page.mouse.move(p.x+p.width/2,p.y+p.height/2);await page.mouse.down();
      await d.waitFor({timeout:5000});await page.mouse.up();
      assert.deepEqual(await state(),[prev+1,100,5,1,0,92]);await page.keyboard.press('Escape');
      await settle();
      await setup();await page.evaluate(()=>{window.server710=true;refresh710()});await tap();
      assert.equal(await d.count(),0);assert.equal((await state())[0],k+1);
    }
    assert.deepEqual(page.errors,[]);
    console.log('PASS',engine,w);
  }finally{await page.close()}
}
if(require.main===module)(async()=>{
  for(const name of process.env.ENGINE407?[process.env.ENGINE407]:['chromium','firefox']){
    const b=await pw[name].launch({headless:true});
    try{for(const [w,h] of old?[[390,844]]:[[390,844],[820,1180],[1280,800]])await run(b,name,w,h)}
    finally{await b.close()}
  }
})().catch(e=>{console.error(e);process.exitCode=1});
