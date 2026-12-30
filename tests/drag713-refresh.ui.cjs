'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs');
const pw=require(process.env.PCP_PLAYWRIGHT||'playwright');
const {execFileSync}=require('node:child_process');
const {bootRealPage}=require('./frontend-e2e680.ui.cjs');
const old=process.argv.includes('--baseline713');
let src=old?execFileSync('git',['show','c41dfcf6:chrome/game.js'],{encoding:'utf8',windowsHide:true,maxBuffer:12e6}):
  fs.readFileSync(process.env.SOURCE713||'chrome/game.js','utf8');
const mark='if(slotTap691!==tap)return;';
assert.equal(src.split(mark).length,2);
src=src.replace(mark,'window.wakes713++;'+mark);
async function verify(b,engine,test){
  const {page:p,errors}=await bootRealPage(b,{engine,boxCount:1544,slot2Lv:72,hasTouch:true},src);
  try{
    const slot=p.locator('#team-slots > .slot.filled').nth(1);
    await p.locator('[data-qtab679="train"]').waitFor();
    await p.waitForFunction(()=>document.querySelectorAll('#team-slots [data-pcp-native-eta]').length>0);
    await p.waitForTimeout(230);
    const before=await p.evaluate(()=>{
      window.wakes713=0;
      // Do not open the detail view on release. The app still receives pointerup.
      window.addEventListener('click',e=>{if(e.target.closest?.('#team-slots'))e.stopImmediatePropagation()},true);
      window.addEventListener('pointerdown',e=>{if(e.isTrusted)window.ptr713=e.pointerId},true);
      window.state713=()=>[
        !!document.querySelector('#team-slots > .slot:nth-child(2)[data-pcp-native-eta]'),
        !!document.querySelector('[data-qtab679="clear"]')
      ];
      return [state713(),real440.Game.S.team.slice()];
    });
    assert.deepEqual(before[0],[true,false]);
    const box=await slot.boundingBox();
    await p.mouse.move(box.x+box.width/2,box.y+box.height/2);
    await p.mouse.down();
    if(test==='taps'){
      await p.mouse.up();
      for(let i=1;i<16;i++){await p.mouse.down();await p.mouse.up()}
      await p.waitForTimeout(130);
      const wakes=await p.evaluate(()=>wakes713);
      console.log(old?'BASELINE':'CHECK',engine,test,'extra callbacks',wakes);
      assert.equal(wakes,old?16:0);
    }else{
      await p.evaluate(test=>{
        document.querySelector('#team-slots > .slot:nth-child(2)').removeAttribute('data-pcp-native-eta');
        document.getElementById('pc-search').value='25';
        window.dispatchEvent(new Event('pcp-candy-settings'));
        window.dispatchEvent(new Event('pcp-save-ready'));
        const event=(t,id)=>new PointerEvent(t,{pointerId:id,pointerType:'touch',bubbles:true});
        if(test==='second'){
          document.querySelector('#team-slots').dispatchEvent(event('pointerdown',ptr713+7));
          document.dispatchEvent(event('pointerup',ptr713+7));
        }
        if(test==='immediate'){
          document.dispatchEvent(event('pointerup',ptr713));
          document.querySelector('#team-slots').dispatchEvent(event('pointerdown',ptr713));
        }
      },test);
      await p.waitForTimeout(test==='long'?12200:175);
      const held=await p.evaluate(()=>state713());
      if(test==='cancel'||test==='hide'){
        await p.evaluate(test=>{
          if(test==='cancel')document.dispatchEvent(new PointerEvent('pointercancel',{pointerId:ptr713,pointerType:'mouse',bubbles:true}));
          else{
            Object.defineProperty(document,'hidden',{value:true,configurable:true});
            document.dispatchEvent(new Event('visibilitychange'));
            delete document.hidden;
            document.dispatchEvent(new Event('visibilitychange'));
          }
        },test);
        await p.waitForTimeout(280);
        const recovered=await p.evaluate(()=>state713());
        console.log(old?'BASELINE':'CHECK',engine,test,'before any extra release',recovered.join(','));
        if(!old)assert.deepEqual(recovered,[true,true]);
      }
      await p.mouse.up();
      await p.waitForTimeout(285);
      const resumed=await p.evaluate(()=>state713());
      console.log(old?'BASELINE':'CHECK',engine,test,'while held',held.join(','),'released',resumed.join(','));
      if(!old){
        assert.deepEqual(held,[false,false]);
        assert.deepEqual(resumed,[true,true]);
      }
    }
    assert.deepEqual(await p.evaluate(()=>[real440.Game.S.team,__illegalSaveWrites]),[before[1],[]]);
    assert.deepEqual(errors,[]);
  }finally{await p.close()}
}
(async()=>{
  for(const engine of process.env.ENGINE407?[process.env.ENGINE407]:['chromium','firefox']){
    const b=await pw[engine].launch({headless:true});
    try{for(const t of (process.env.CASE713||'taps,release,second,immediate,cancel,hide,long').split(','))await verify(b,engine,t)}
    finally{await b.close()}
  }
})().catch(e=>{console.error(e);process.exitCode=1});
