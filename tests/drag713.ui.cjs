'use strict';
// Real team sort controller on the offline client, synthetic roster. Never load a player save.
const assert=require('node:assert/strict'),fs=require('node:fs');
const {execFileSync}=require('node:child_process');
const pw=require(process.env.PCP_PLAYWRIGHT||'playwright');
const {bootRealPage}=require('./frontend-e2e680.ui.cjs');
const old=process.argv.includes('--baseline713');
const source=old?execFileSync('git',['show','c41dfcf6:chrome/game.js'],{encoding:'utf8',windowsHide:true,maxBuffer:12e6}):
  fs.readFileSync(process.env.SOURCE713||'chrome/game.js','utf8');
async function check(browser,engine,scenario,w=390,h=844){
  const touch=scenario==='touch-cancel',cfg={engine,width:w,height:h,boxCount:1544,hasTouch:true,slot2Lv:74};
  const {page:p,errors}=await bootRealPage(browser,cfg,source);
  try{
    const cdp=touch?await p.context().newCDPSession(p):null;
    const mini=scenario==='mini'||scenario==='box';
    const slot=p.locator((mini?'#team-mini':'#team-slots')+' > .slot.filled');
    const slots=mini?'#team-mini':'#team-slots';
    await p.locator('[data-pcp="pc-quick679"]').waitFor();
    await p.waitForFunction(()=>document.querySelector('[data-pcp="team-eta-fold"]'));
    if(mini)await p.evaluate(()=>window.scrollTo(0,520));
    await p.waitForTimeout(180);
    const before=await p.evaluate(()=>{
      window.get713=()=>{
        const team=real440.Game.S.team.slice(),saved=JSON.parse(localStorage.getItem(real440.CONFIG.SAVE_KEY)).team;
        const dom=[...document.querySelectorAll('#team-slots > .slot.filled')].map(x=>x.dataset.uid);
        const markers=document.querySelectorAll('body.mon-sorting,:is(#team-slots,#team-mini,#pc-grid) :is(.dragging,.lift,.drop-over,.swap-out),#pc-grid.drop-over');
        return {team,dom,saved,marks:markers.length,errors:__illegalSaveWrites.slice()};
      };
      window.addEventListener('pointerdown',e=>{if(e.isTrusted)window.ptr713=e.pointerId},true);
      return get713();
    });
    assert.equal(before.team.length,6);
    assert.deepEqual(before.team,before.saved);
    assert.deepEqual(before.team,before.dom);
    const capture=async stage=>{
      if(!process.env.SHOTS713||scenario!=='cancel')return;
      const dir='dist/'+process.env.SHOTS713;
      fs.mkdirSync(dir,{recursive:true});
      await p.screenshot({path:dir+'/'+engine+'-'+w+'-'+stage+'.png'});
    };
    const point=async i=>{
      const v=await slot.nth(i).boundingBox();
      assert(v&&v.width>10);return [v.x+v.width/2,v.y+v.height/2];
    };
    const move=async()=>{
      const [x,y]=await point(1),[tx,ty]=await point(0);
      await p.mouse.move(x,y);await p.mouse.down();await p.mouse.move(tx,ty,{steps:5});
    };
    await capture('before');
    if(touch){
      const [x,y]=await point(1),[tx,ty]=await point(0);
      await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y,id:1}]});
      await p.waitForTimeout(380);
      for(let i=1;i<=6;i++)await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:x+(tx-x)*i/6,y:y+(ty+34-y)*i/6,id:1}]});
    }else if(scenario==='box'){
      const cell=await p.evaluate(()=>{
        const cut=document.getElementById('team-mini').getBoundingClientRect().bottom;
        for(const c of document.querySelectorAll('#pc-grid .pc-cell[data-uid]')){
          const r=c.getBoundingClientRect(),x=r.left+r.width/2,y=r.top+r.height/2;
          if(y>cut+30&&y<innerHeight-90&&document.elementFromPoint(x,y)?.closest('.pc-cell')===c)return [x,y];
        }
      });
      assert(cell,'box source');
      await p.mouse.move(...cell);await p.mouse.down();await p.mouse.move(...await point(5),{steps:8});
    }else await move();
    const moving=await p.evaluate(slots=>[get713().marks,!!document.querySelector(slots+' .drop-over'),window.BUILD],slots);
    assert(moving[0]>=2&&moving[1],scenario+': no native target '+JSON.stringify(moving));
    await capture('drag');
    if(touch)await cdp.send('Input.dispatchTouchEvent',{type:'touchCancel',touchPoints:[]});
    else if(scenario==='normal')await p.mouse.up();
    else await p.evaluate(scenario=>{
      const screen=document.getElementById('screen-team');
      if(scenario==='swallowed')document.body.addEventListener('pointerup',e=>e.stopPropagation(),{capture:true,once:true});
      if(scenario==='lost-cancel'){
        const drag=screen.querySelector('#team-slots .dragging');
        drag.addEventListener('pointercancel',e=>e.stopPropagation(),{once:true});
        drag.dispatchEvent(new PointerEvent('pointercancel',{pointerId:ptr713,pointerType:'mouse',bubbles:true}));
      }
      if(scenario==='cancel'||scenario==='mini'||scenario==='box')document.dispatchEvent(new PointerEvent('pointercancel',{pointerId:ptr713,pointerType:'mouse',bubbles:true}));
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
      if(scenario==='account'){
        const G=real440.Game;
        G.S.trainer.id++;G.save();
      }
      if(scenario==='xp'){
        const G=real440.Game;
        G.getMon(G.S.team[1]).xp++;G.save();
      }
      if(scenario==='new-target'){
        const G=real440.Game;
        G.S.team[0]=G.S.mons[8].uid;G.save();real440.Screens.team.render();
      }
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
    let after=await p.evaluate(()=>get713());
    await capture('cancel');
    const expected=before.team.slice();
    if(scenario==='normal'||scenario==='xp')[expected[0],expected[1]]=[expected[1],expected[0]];
    if(scenario==='replacement')expected[1]=wanted[1];
    if(scenario==='new-target')expected[0]=wanted[0];
    const same=x=>JSON.stringify(x)===JSON.stringify(expected);
    if(!old&&scenario==='new-target'){
      assert.notEqual(expected[0],before.team[0]);
      assert(same(after.team)&&same(after.saved),'a stale drag must not swap the replacement');
      // The native controller skips render() during a live sort. The test
      // app has no tick. Prove a second drag on that stale UI also cannot
      // commit before the next official refresh. Then run that refresh.
      if(!same(after.dom)){
        await move();await p.mouse.up();await p.waitForTimeout(480);
        const again=await p.evaluate(()=>get713());
        assert(same(again.team)&&same(again.saved)&&again.marks===0,'stale display accepted another drop');
      }
      after=await p.evaluate(()=>{real440.App.refresh();return get713()});
    }
    console.log(old?'BASELINE':'CHECK',engine,w,scenario,'midMarks',mid.marks,'afterMarks',after.marks,'team',same(after.team),'saved',same(after.saved),'dom',same(after.dom));
    if(old&&scenario==='swallowed'){
      assert(after.marks>0&&same(after.team)&&same(after.saved),'missing release should leave a stuck sort on baseline');
    }else if(old&&scenario!=='normal'&&scenario!=='xp'){
      assert(!same(after.team)&&!same(after.saved),'old release did not reproduce '+scenario);
    }else{
      if(!['new-target','account','xp','swallowed'].includes(scenario))assert.equal(mid.marks,0,scenario+' stale drag');
      assert.deepEqual(after,{team:expected,saved:expected,dom:expected,marks:0,errors:[]});
      if(scenario==='account')await p.waitForFunction(()=>window.__pcpFastSave?.(['trainer'])?.trainer?.id===real440.Game.S.trainer.id);
      if(scenario==='swallowed')assert.equal(await p.locator('#modal-root.open').count(),0,'lost release opened a detail');
      await move();
      assert(await p.locator(slots+' .drop-over').count(),scenario+' next drop blocked');
      await p.mouse.up();await p.waitForTimeout(500);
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
      const names=(process.env.CASE713||'normal,cancel,blur,hide,leave,replacement,new-target,account,xp,pagehide,touch-cancel,mini,box,swallowed,lost-cancel').split(',');
      const [w,h]=(process.env.VIEW713||'390x844').split('x').map(Number);
      for(const name of names)if(engine==='chromium'||name!=='touch-cancel')await check(b,engine,name,w,h);
    }finally{await b.close()}
  }
})().catch(e=>{console.error(e);process.exitCode=1});
