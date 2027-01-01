'use strict';
// Only the offline, hash-verified client and a synthetic trainer. Locate the
// lone guest by the game's own hover feedback. No access to scene internals.
const assert=require('node:assert/strict'),pw=require(process.env.PCP_PLAYWRIGHT||'playwright');
const {open}=require('./vx633-all-teamswitch-matrix.test.cjs');
async function run(b,engine){
 const p=await open(b,390,844);
 try{
  await p.evaluate(()=>{
    const {Game:G,Screens,Perf}=client633;
    window.screen633='pension';
    document.querySelector('.screen.active').classList.remove('active');
    document.querySelector('#screen-pension').classList.add('active');
    Perf.set('preset','eco');
    // Level 1 has no ball to intercept a tap.
    G.S.pension={pts:0,lvSeen:1,supIn:1,eggs:[],tick:G.time(),egg:0,laid:0,
      mons:[{mon:{uid:'solo',id:39,level:55,rank:1,xp:0,reg:'kanto'},candy:0}]};
    G.save();Screens.pension.init();Screens.pension.enter();Screens.pension.render();
    document.querySelector('#pen-scene').scrollIntoView({block:'center',behavior:'instant'});
    window.guest860=()=>{
     const c=document.querySelector('#pen-scene canvas'),r=c.getBoundingClientRect();
     const hits=[];
     for(let x=Math.round(r.left)+4;x<r.right;x+=7)for(let y=Math.round(r.top)+4;y<r.bottom;y+=7){
       c.dispatchEvent(new PointerEvent('pointermove',{clientX:x,clientY:y,pointerType:'mouse'}));
       if(c.style.cursor==='pointer'&&document.elementFromPoint(x,y)===c)hits.push({x,y});
     }
     return hits.length?hits[Math.floor(hits.length/2)]:null;
    };
  });
  const found=()=>p.evaluate(()=>client633.Game.S.pension.fun||[]);
  for(const alive of [false,true]){
   assert.equal(await p.evaluate(alive=>{
    client633.Perf.set('alive',alive);
    return client633.Perf.on('alive');
   },alive),alive);
   await p.waitForFunction(()=>!!guest860(),null,{polling:250});
   let clicks=0;
   for(let i=0;i<12&&!(await found()).length;i++){
    const spot=await p.evaluate(()=>guest860());
    if(spot){await p.mouse.click(spot.x,spot.y);clicks++}
    await p.waitForTimeout(300);
    if(!alive&&clicks===2)break;
   }
   assert(clicks>0);
   assert.deepEqual(await found(),alive?[39]:[]);
   console.log('PASS PENFUN860 actual click',engine,'alive',alive,'clicks',clicks,'found',await found());
  }
  assert.deepEqual(p.errors,[]);
 }finally{await p.close()}
}
(async()=>{
 for(const engine of process.env.ENGINE407?[process.env.ENGINE407]:['chromium','firefox']){
  const b=await pw[engine].launch({headless:true});
  try{await run(b,engine)}finally{await b.close()}
 }
})().catch(e=>{console.error(e);process.exitCode=1});
