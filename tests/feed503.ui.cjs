'use strict';
// From guide403: node tests/feed503.ui.cjs [width]. Uses only synthetic data.
const fs=require('fs'),path=require('path'),cp=require('child_process');
process.env.PCP_OFFICIAL440 ||= path.resolve('dist/official');
const base=path.resolve(__dirname,'..');
const fixture=fs.readFileSync('tests/feed440.ui.cjs','utf8');
const playPath=process.env.PCP_PLAYWRIGHT||path.join(process.env.USERPROFILE,'.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const exe=process.env.PCP_CHROMIUM||path.join(process.env.LOCALAPPDATA,'ms-playwright/chromium_headless_shell-1255/chrome-headless-shell-win64/chrome-headless-shell.exe');
const assert=require('assert/strict');

const native=cp.execFileSync('git',['show','eebf500:chrome/game.js'],{encoding:'utf8',maxBuffer:16e6});
const source=fs.readFileSync('chrome/game.js','utf8');
async function probe(page,button,touch,kind){
 const a=page.locator('[data-pcp=feed503]');
 const state=()=>page.evaluate(()=>({
   calls:work440.calls,plans:window.plans||0,n:at440.length,lv:real440.Game.getMon(2).level,
   rare:real440.Game.S.items['rare-candy'],height:document.querySelector('.mon-modal')?.style.getPropertyValue('--pcp-feed-height'),
   action:document.querySelector('[data-pcp=feed503]')?.textContent,
   line:document.querySelector('.dc-head [data-pcp=candy-green]')?.textContent
 }));
 if(kind!=='baseline'){
  assert.equal((await state()).calls,0);
  assert.equal((await state()).line,kind==='v'?'黄线 67 级':'黄线 79 级');
  const rect=await a.boundingBox(),max=await page.locator('.dc-candy-max').boundingBox();
  assert.ok(rect.height>=44&&rect.y+rect.height<=max.y&&rect.x+rect.width<=page.viewportSize().width);
 }
 if(['baseline','hold'].includes(kind)){
  await touch('Start');await page.waitForFunction(()=>at440.length>=5);await touch('End');
  const early=await state();if(kind==='hold')assert.equal(early.height,'');
  await page.waitForTimeout(700);const r=await state();assert.equal(r.n,early.n);
  if(kind==='hold')assert.equal(r.calls+r.plans,0);else assert.ok(r.calls>0);
  console.log(kind,r);return;
 }
 if(kind==='missing')await page.evaluate(()=>document.querySelector('.dc-candy:has(>img[src*="exp-candy-s"])').onclick=()=>{});
 await a.tap();
 if(['cancel','swap','owner','change'].includes(kind)){
  await page.waitForFunction(()=>at440.length>=1);
  if(kind==='cancel')await a.tap();
  else await page.evaluate(k=>{
   if(k==='swap')document.querySelector('.mon-card').dataset.uid='3';
   else {
    const s=real440.Game.S;
    if(k==='owner')s.trainer.id++;else s.items['rare-candy']++;
    real440.Game.save();
   }
  },kind);
  const n=(await state()).n;
  await page.waitForTimeout(600);assert.equal((await state()).n,n);assert.ok(n<14);
 }else if(kind==='full'||kind==='v'){
  await page.waitForFunction(()=>real440.Game.getMon(2).level===100);
  await page.waitForTimeout(850);
  const r=await state();assert.equal(r.action,kind==='v'?'满级':'升阶');
  if(kind==='full'){
   assert.equal(r.n,24);assert.equal(r.rare,4);
   await a.tap();await page.waitForSelector('.rk-modal');
   assert.equal(await page.evaluate(()=>real440.Game.getMon(2).rank),3);
  }else assert.ok(await a.isDisabled());
 }else{
  await page.waitForTimeout(1400);const r=await state();
  assert.equal(r.n,{missing:0,reserve:8,noRare:3,big:3}[kind]);
  if(kind==='reserve')assert.equal(r.rare,10);
  if(kind==='big')assert.equal(await page.evaluate(()=>real440.Game.S.items['exp-candy-big']),2);
 }
 const r=await state();assert.equal(r.plans,1);assert.equal(r.calls,0);console.log(kind,r.n,r.lv);
}
async function run(kind){
 const v=process.env.FEED503_V==='478'?478:453;
 const content=(kind==='baseline'?native:source).replace('function doses503(input,line,rules,useRare){','$&window.plans=(window.plans||0)+1;');
 let code=fixture.slice(0,fixture.indexOf('  const state='))
 .replace("require(process.env.PCP_PLAYWRIGHT||'playwright')","require(playPath)")
 .replace('headless:true','headless:true,executablePath:exe')
 .replace("read('game440.js')",v===478?"fs.readFileSync(path.join(__dirname,'../dist/public478-app.js'),'utf8')":"read('game453.js')")
 .replace('Gt|Nt','Gt|Nt|qt')
 .replace('E.save(); E.load();',`
 s.candyRare=${!['noRare','big'].includes(kind)};s.items['rare-candy']=${kind==='reserve'?15:25};
 if('${kind}'==='big'){s.items['exp-candy-big']=2;s.candyBig=true}
 const m=E.getMon(2);m.level=${kind==='v'?99:78};m.rank=${kind==='v'?5:3};
 m.xp=E.xpForNext(m.level,m)-${['baseline','hold'].includes(kind)?50000:1500};
 const key=a.Underground.rankOf(m).key;s.under.gems={[key]:4};
 if(${["baseline","hold"].includes(kind)})for(let i=0;i<900;i++)s.mons.push({...E.makeMon(1,60,{shiny:false}),rank:3,uid:i+10});
 E.save(); E.load();`)
 .replace("require('../chrome/manifest.json')","require(path.join(base,'chrome/manifest.json'))")
 .replace("if(process.env.PCP_BASELINE440&&f==='game.js'){","if(f==='game.js')await page.addScriptTag({content});else if(false){")
 .replace('  await open();',`if(kind==='reserve')await page.evaluate(async()=>{const owner=PCP.ugOwner(PCP.slim(real440.Game.S,{}));await browser.storage.local.set({['pcpReserve429-'+owner]:10})});await open();`)
 .replace(/  assert.match.*S×84.*\n/,'');
 code+='await probe(page,button,touch,kind);assert.deepEqual(errors,[])}finally{await browser.close()}})()';
 return eval(code);
}
(async()=>{
 const kinds=['baseline','hold','full','v','missing','reserve','noRare','big','cancel','swap','owner','change'];
 if(process.env.FEED503_SMALL)return Promise.all(['full','v','reserve','cancel'].map(run));
 while(kinds.length)await Promise.all(kinds.splice(0,4).map(run));
})().catch(e=>{console.error(e);process.exitCode=1});

