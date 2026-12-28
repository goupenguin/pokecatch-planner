'use strict';
const assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs');
const play=require(process.env.PCP_PLAYWRIGHT||'playwright');
const D=Object.fromEntries('live endgame565 ug species xp taste whole403 dex story evo bloc moves boss'.split(' ').map(k=>[k,require('../chrome/data/'+k+'.json')]));
const dir=process.env.PCP_SHOTS638||'dist/qa638';
fs.mkdirSync(dir,{recursive:true});
async function test(browser,name,w,h){
 const page=await browser.newPage({viewport:{width:w,height:h},hasTouch:true});
 try{
  const errs=[];
  page.on('pageerror',err=>errs.push(err.message));
  await page.route('**/*',r=>r.request().isNavigationRequest()?r.fulfill({contentType:'text/html',body:'<!doctype html><meta charset="utf-8"><main id="main"><section id="hub" class="card"></section></main>'}):r.fulfill({contentType:'image/svg+xml',body:'<svg xmlns="http://www.w3.org/2000/svg"/>'}));
  await page.goto('https://planner.test/');
  await page.addStyleTag({path:'chrome/style.css'});
  for(const f of ['core','calc','planner-store569','vx570-ui','endgame-view565'])await page.addScriptTag({path:path.resolve('chrome',f+'.js')});
  await page.evaluate(d=>{
    PCC.setData(d);
    const [i,s,plus,minus,candy]=d.endgame565.cores.find(t=>t[4]?.length&&PCC.gemTier(t[0])!=null);
    const mon={u:'case',i,s,l:75,r:5,w:'box',x:0,taste:{up:{[plus]:25}}};
    const snap={seed:{id:'case',since:1},story:{unlocked:100,badges:['Maître Kalos']},travelTo:['kanto','johto','hoenn','sinnoh','unova','kalos'],mons:[mon],items:{'rare-candy':25},under:{gems:{}}};
    window.draw638=(level,reserve)=>{
      const s=level===75?snap:{...snap,mons:[{...mon,l:level}]};
      PCEndgameView565.render(document.querySelector('#hub'),s,d,{reserve,todayCandy:candy[0],name:id=>d.species.sp[id].n});
    };
    draw638(75,0);
  },D);
  const card=page.locator('[data-roi570]');
  assert.match(await card.innerText(),/材料够/);
  await page.evaluate(()=>draw638(75,5));
  assert.match(await card.innerText(),/预留 5 颗/);
  assert.doesNotMatch(await card.innerText(),/材料够/);
  await page.evaluate(()=>draw638(74,0));
  assert.match(await card.innerText(),/先练到 75 级，再用 25 颗神奇糖 · 还差 [\d,]+ 经验/);
  assert.doesNotMatch(await card.innerText(),/材料够|立即可毕业|立刻可喂/);
  assert.equal(await card.count(),1);
  assert(await card.evaluate(n=>[document.documentElement,n,...n.querySelectorAll('button')].every(e=>e.scrollWidth<=e.clientWidth+1)));
  await page.screenshot({path:path.join(dir,name+'-'+w+'.png')});
  assert.deepEqual(errs,[]);
  console.log('PASS stock',name,w,h);
 }finally{await page.close()}
}
(async()=>{for(const name of ['chromium','firefox']){
 const browser=await play[name].launch({headless:true});
 try{for(const [w,h] of [[390,844],[820,1180],[1280,800]])await test(browser,name,w,h)}
 finally{await browser.close()}
}})().catch(e=>{console.error(e);process.exitCode=1});
