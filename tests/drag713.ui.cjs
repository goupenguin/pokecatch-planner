'use strict';
// Real team sort controller on the offline client, synthetic roster. Never load a player save.
const assert=require('node:assert/strict'),fs=require('node:fs');
const {execFileSync}=require('node:child_process');
const pw=require(process.env.PCP_PLAYWRIGHT||'playwright');
const {bootRealPage}=require('./frontend-e2e680.ui.cjs');
const old=process.argv.includes('--baseline713');
const source=old?execFileSync('git',['show','4aebfe55:chrome/game.js'],{encoding:'utf8',windowsHide:true,maxBuffer:12e6}):
  fs.readFileSync('chrome/game.js','utf8');
async function check(browser,engine,scenario,w=390,h=844){
  const touch=scenario==='touch-cancel',cfg={engine,width:w,height:h,boxCount:1544,hasTouch:true,slot2Lv:74};
  const {page:p,errors}=await bootRealPage(browser,cfg,source);
  try{
    const cdp=touch?await p.context().newCDPSession(p):null;
    const slot=p.locator('#team-slots > .slot.filled');
    await p.locator('[data-pcp="pc-quick679"]').waitFor();
    await p.waitForFunction(()=>document.querySelector('[data-pcp="team-eta-fold"]'));
    await p.waitForTimeout(180);
    const before=await p.evaluate(()=>{
      window.get713=()=>{
        const team=real440.Game.S.team.slice(),saved=JSON.parse(localStorage.getItem(real440.CONFIG.SAVE_KEY)).team;
        const dom=[...document.querySelectorAll('#team-slots > .slot.filled')].map(x=>x.dataset.uid);
        const markers=document.querySelectorAll('body.mon-sorting,#team-slots .dragging,#team-slots .lift,#team-slots .drop-over,#team-slots .swap-out,#pc-grid.drop-over,#pc-grid .dragging');
        return {team,dom,saved,marks:markers.length,errors:__illegalSaveWrites.slice()};
      };
      window.addEventListener('pointerdown',e=>{if(e.isTrusted)window.ptr713=e.pointerId},true);
      return get713();
    });
    assert.equal(before.team.length,6);
    assert.deepEqual(before.team,before.saved);
    assert.deepEqual(before.team,before.dom);
    const point=async i=>{
      const v=await slot.nth(i).boundingBox();
      assert(v&&v.width>10);return [v.x+v.width/2,v.y+v.height/2];
    };
    const move=async()=>{
      const [x,y]=await point(1),[tx,ty]=await point(0);
      await p.mouse.move(x,y);await p.mouse.down();await p.mouse.move(tx,ty,{steps:5});
    };
    if(touch){
      const [x,y]=await point(1),[tx,ty]=await point(0);
      await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y,id:1}]});
      await p.waitForTimeout(380);
      for(let i=1;i<=6;i++)await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:x+(tx-x)*i/6,y:y+(ty+34-y)*i/6,id:1}]});
    }else await move();
    const moving=await p.evaluate(()=>[get713().marks,!!document.querySelector('#team-slots .drop-over'),window.BUILD]);
    assert(moving[0]>=2&&moving[1],scenario+': no native target '+JSON.stringify(moving));
    if(touch)await cdp.send('Input.dispatchTouchEvent',{type:'touchCancel',touchPoints:[]});
    else if(scenario==='normal')await p.mouse.up();
    else await p.evaluate(scenario=>{
      const screen=document.getElementById('screen-team');
      if(scenario==='cancel')document.dispatchEvent(new PointerEvent('pointercancel',{pointerId:ptr713,pointerType:'mouse',bubbles:true}));
      if(scenario==='blur')window.dispatchEvent(new Event('blur'));
      if(scenario==='hide'){
        Object.defineProperty(document,'hidden',{value:true,configurable:true});
        document.dispatchEvent(new Event('visibilitychange'));
      }
      if(scenario==='leave'||scenario==='replacement'){
        screen.classList.remove('active');
        document.getElementById('screen-adventure').classList.add('active');
        real440.Screens.team.leave?.();
      }
      if(scenario==='pagehide')window.dispatchEvent(new Event('pagehide'));
    },scenario);
    await p.waitForTimeout(90);
    const mid=await p.evaluate(()=>get713());
    if(scenario==='replacement')await p.evaluate(()=>{
      const G=real440.Game;
      G.S.team[1]=G.S.mons[8].uid;G.save();
    });
    if(['leave','replacement','hide'].includes(scenario))await p.evaluate(scenario=>{
      if(scenario==='hide'){delete document.hidden;document.dispatchEvent(new Event('visibilitychange'));return}
      document.getElementById('screen-adventure').classList.remove('active');
      document.getElementById('screen-team').classList.add('active');
      real440.Screens.team.enter();real440.Screens.team.render();
    },scenario);
    const wanted=await p.evaluate(()=>real440.Game.S.team.slice());
    if(!touch&&scenario!=='normal')await p.mouse.up();
    await p.waitForTimeout(500);
    const after=await p.evaluate(()=>get713());
    const expected=before.team.slice();
    if(scenario==='normal')[expected[0],expected[1]]=[expected[1],expected[0]];
    if(scenario==='replacement')expected[1]=wanted[1];
    const same=x=>JSON.stringify(x)===JSON.stringify(expected);
    console.log(old?'BASELINE':'CHECK',engine,w,scenario,'midMarks',mid.marks,'afterMarks',after.marks,'team',same(after.team),'saved',same(after.saved),'dom',same(after.dom));
    if(!old||scenario==='normal'){
      assert.equal(mid.marks,0,scenario+' stale drag');
      assert.deepEqual(after,{team:expected,saved:expected,dom:expected,marks:0,errors:[]});
      await move();await p.mouse.up();await p.waitForTimeout(500);
      [expected[0],expected[1]]=[expected[1],expected[0]];
      assert.deepEqual(await p.evaluate(()=>get713()),{team:expected,saved:expected,dom:expected,marks:0,errors:[]});
    }
    assert.deepEqual(after.errors,[]);
    assert.deepEqual(errors,[]);
  }finally{await p.close()}
}
if(require.main===module)(async()=>{
  for(const engine of process.env.ENGINE407?[process.env.ENGINE407]:['chromium','firefox']){
    const b=await pw[engine].launch({headless:true});
    try{
      const names=(process.env.CASE713||'normal,cancel,blur,hide,leave,replacement,pagehide,touch-cancel').split(',');
      for(const name of names)if(engine==='chromium'||name!=='touch-cancel')await check(b,engine,name);
    }finally{await b.close()}
  }
})().catch(e=>{console.error(e);process.exitCode=1});
