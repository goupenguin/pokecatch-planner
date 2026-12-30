'use strict';
// Exercise the native client's slow detail repaint and the planner's save read
// independently. Only the disposable profile is ever fed, by the game's UI.
const fs=require('node:fs'),cp=require('node:child_process'),assert=require('node:assert/strict');
const pw=require(process.env.PCP_PLAYWRIGHT||'playwright');
const {bootRealPage}=require('./frontend-e2e680.ui.cjs');
const base=process.argv.includes('--baseline');
const source=base?cp.execFileSync('git',['show','9e2c3a88:chrome/game.js'],{encoding:'utf8',windowsHide:true,maxBuffer:8e6}):
  fs.readFileSync((process.env.CHROME515||'chrome')+'/game.js','utf8');
const width=+(process.env.WIDTH711||390),height=width===390?844:width===820?1180:800;
const feed='[data-pcp=feed503]',uid='m2a2b3c4d5';
function observe711({delay,uid}){
  const g=real440.Game,log=window.log711={opens:0,posts:0,due:0,replied:0,rankAt:0,after:0};
  const original=real440.UI.monDetail,post=Worker.prototype.postMessage;
  real440.UI.monDetail=function(...a){log.opens++;return original.apply(this,a)};
  const count=()=>__doses680.length;
  const now=()=>Math.round(performance.now());
  const at=()=>g.getMon(uid)?.level;
  Worker.prototype.postMessage=function(m,...rest){
    if(m?.type==='save'&&count()&&at()===100&&!log.posts++){
      log.due=now();
      log.why=m.why;
      if(delay)return setTimeout(()=>{log.after=now();post.call(this,m,...rest)},delay);
    }
    return post.call(this,m,...rest);
  };
  window.addEventListener('pcp-save-ready',()=>{
    if(log.due&&!log.replied&&at()===100)log.replied=now();
  });
  new MutationObserver(()=>{
    if(!log.rankAt&&document.querySelector('.mon-modal .rk-btn'))log.rankAt=now();
  }).observe(document.getElementById('modal-root'),{childList:true,subtree:true});
}
async function test(b,engine,mode){
  const fast=mode==='normal',big=mode==='box',interrupted=['owner','cover','blur','input','close'].includes(mode);
  const {page,errors}=await bootRealPage(b,{engine,width,height,hasTouch:true,reward:true,slot1Lv:78,slot1Rank:3,
    stalledRank:mode!=='native',boxCount:big?1544:28,slowCpu:big?4:0},source);
  page.setDefaultTimeout(9000);
  const state=()=>page.evaluate(uid=>{
    const g=real440.Game,m=g.getMon(uid),l=log711,t=__doses680.at(-1)?.[0];
    const b=document.querySelector('.mon-modal .rk-btn'),r=b?.getBoundingClientRect();
    const delta=n=>n?Math.round(n-t):null;
    return {lv:m.level,rank:m.rank,doses:__doses680.length,rare:g.S.items['rare-candy'],correct:__doses680.every(x=>x[1]===uid),
      writes:__illegalSaveWrites.length,opens:l.opens,posts:l.posts,why:l.why,ready:delta(l.replied),rankAt:delta(l.rankAt),
      hit:!!r&&r.top>=0&&r.bottom<=innerHeight&&!!document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)?.closest('.rk-btn'),
      confirm:!!document.querySelector('.rk-modal'),info:document.querySelector('[data-pcp=feed514]')?.innerText?.slice(0,95)};
  },uid);
  try{
    await page.evaluate(observe711,{delay:fast?0:2250,uid});
    await page.locator('#team-slots > .slot').nth(1).tap();
    await page.locator(feed+':enabled').waitFor();
    await page.locator(feed).tap();
    await page.waitForFunction(()=>log711.due>0);
    if(mode==='input')await page.locator('.mon-card .dc-head h2').tap();
    else if(interrupted)await page.evaluate(mode=>{
      const g=real440.Game;
      if(mode==='owner'){g.S.trainer.since++;g.save()}
      if(mode==='blur')window.dispatchEvent(new FocusEvent('blur'));
      if(mode==='close')document.querySelector('.mon-card .dc-x').click();
      if(mode==='cover'){
        const cover=document.createElement('div');
        cover.className='modal dexcard-modal oc-modal';
        document.getElementById('modal-root').append(cover);setTimeout(()=>cover.remove(),250);
      }
    },mode);
    if(interrupted)await page.waitForTimeout(3800);
    else{
      await page.waitForFunction(()=>log711.rankAt&&log711.replied);
      await page.waitForTimeout(350);
    }
    const s=await state();
    console.log(base?'BASE':'CHECK',engine,width,mode,JSON.stringify(s));
    assert.equal(s.lv,100);assert.equal(s.rank,3);assert.equal(s.rare,209);assert.equal(s.doses,big?43:53);
    assert.ok(s.correct);assert.equal(s.writes,0);assert.equal(s.confirm,false);
    assert.ok(s.posts>=1);assert.deepEqual(errors,[]);
    if(!fast)assert.ok(s.ready>=2100,'worker delay must apply to the final save');
    if(!interrupted){
      assert.equal(s.opens,mode==='native'?1:2);assert.ok(s.hit,'rank must be visible');
      if(!fast&&mode!=='native'){
        if(base)assert.ok(s.rankAt>s.ready&&s.rankAt>=3200,'pre-fix serialized wait');
        else assert.ok(s.rankAt<s.ready,'rank deadline must start at native level 100');
      }
    }else if(!base){assert.equal(s.opens,1);assert.equal(s.rankAt,null)}
  }finally{await page.close()}
}
(async()=>{
  const engine=process.env.ENGINE407||'chromium',b=await pw[engine].launch({headless:true});
  try{for(const mode of (process.env.CASES711||'normal,delayed,box,native,input,cover,blur,owner,close').split(','))await test(b,engine,mode)}
  finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
