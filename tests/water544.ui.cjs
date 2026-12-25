'use strict';
const assert=require('node:assert/strict'),setup=require('./heat515.ui.cjs');
const play=require(process.env.PCP_PLAYWRIGHT||'playwright'),engine=process.argv[2]||'chromium';
const before=page=>page.evaluate(()=>{
 const create=PCP.renderMode519;
 PCP.renderMode519=opts=>{window.mode544=create(opts);return mode544};
 const put=CanvasRenderingContext2D.prototype.putImageData;
 window.draws544=0;
 CanvasRenderingContext2D.prototype.putImageData=function(...args){
   if(this.canvas.classList.contains('ug-pool'))draws544++;
   return Reflect.apply(put,this,args);
 };
});
async function probe(page){
 await page.evaluate(()=>{mode544.change('full');visit515('underground')});
 await page.locator('#ug-root .ug-bay canvas.ug-pool').first().waitFor();
 await page.locator('[data-pcp-ug-toggle]').first().waitFor({state:'attached'});
 const r=await page.evaluate(async()=>{
  const root=document.querySelector('#ug-root');
  const sleep=ms=>new Promise(r=>setTimeout(r,ms));
  const scene=root.querySelector('.ug-scene'),native=real440.Game;
  const extra=document.createElement('canvas');extra.dataset.other='true';scene.append(extra);
  const footprint=()=>[...root.querySelectorAll('.ug-bay[data-bay]')].map(b=>{
    const get=k=>b.querySelector(k);
    return [b.dataset.bay,get('[data-p=theme]')?.innerText,get('[data-ug-from]')?.value,get('[data-ug-go]')?.innerText,
      get('.ug-scene')?.offsetHeight,get('.ug-ctl')?.offsetHeight,get('.ug-team')?.isConnected];
  });
  const sample=async(mode,ms)=>{
   mode544.change(mode);await sleep(1250);draws544=0;await sleep(ms);
   return {n:draws544,size:root.querySelectorAll('.ug-scene>.ug-pool').length,layout:footprint()};
  };
  const prefs=localStorage.getItem('pokecatch-perf'),sent=native.S.under.sent;
  const full=await sample('full',1200),lite=await sample('lite',1200);
  const remaining=extra.isConnected,identity=root.querySelector('.ug-scene')===scene;
  const safe=await sample('safe',1200),restored=await sample('full',1200);
  const samePref=localStorage.getItem('pokecatch-perf')===prefs;
  const idle=native.S.under.sent===sent;
  const themes=[];
  mode544.change('lite');
  for(const pair of [['flooded','dark'],['volcanic','crystal'],['ancient','galleries']]){
    native.S.under.next=pair.slice();real440.Screens.underground.render();await sleep(220);
    const found=[...root.querySelectorAll('.ug-bay .ug-scene')].map(el=>el.className);
    themes.push({pair,found,pools:root.querySelectorAll('.ug-scene>.ug-pool').length});
  }
  return {full,lite,safe,restored,remaining,identity,samePref,idle,themes};
 });
 console.log(engine,JSON.stringify(r));
 for(const k of ['remaining','identity','samePref','idle'])assert.ok(r[k],k);
 assert.equal(r.full.layout.length,2);assert.ok(r.full.layout.every(x=>x[1]&&x[4]>0&&x[5]>0&&x[6]));
 for(const k of ['safe','lite','restored'])assert.deepEqual(r[k].layout,r.full.layout,k);
 for(const k of ['full','restored']){assert.equal(r[k].size,2);assert(r[k].n>=8,k+' should animate')}
 for(const k of ['lite','safe']){assert.equal(r[k].size,0,k);assert(r[k].n<=6,k+' should only draw on native refresh')}
 for(const {pair,found,pools} of r.themes){assert(pair.every((t,i)=>found[i].includes('t-'+t)));assert.equal(pools,0)}
 console.log('PASS water544',engine,'six themes, controls, restore, no dispatch');
}
(async()=>{
 const browser=await play[engine].launch();
 try{await setup(browser,390,probe,before)}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
