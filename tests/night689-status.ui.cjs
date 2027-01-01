'use strict';
const assert=require('node:assert/strict'),play=require(process.env.PCP_PLAYWRIGHT||'playwright');
const engine=process.env.ENGINE407||'chromium';
(async()=>{
 const b=await play[engine].launch({headless:true});
 try{
  for(const [width,height] of [[390,844],[820,1180],[1280,800]]){
   const page=await b.newPage({viewport:{width,height}});
   const errors=[];page.on('pageerror',e=>errors.push(e.message));
   await page.setContent('<!doctype html><html><body><main id="view"></main></body></html>');
   await page.addStyleTag({path:'chrome/style.css'});
   await page.addScriptTag({path:'chrome/vx570-ui.js'});
   const data=await page.evaluate(()=>{
    const ctx={version:'test'};
    return [
     {status:'idle',done:[],total:0},
     {status:'done',kind:'tower',done:6,total:6},
     {status:'hit',kind:'next-under',done:['night','next-under']},
     {status:'paused',kind:'next-tower',done:['night','next-under']},
     {status:'idle',done:['night','next-under'],total:3},
     {status:'running',kind:'night',done:[]},
     {status:'running',kind:'next-tower',done:['night','next-under','night']},
     null,
     {status:'running',kind:'next-candy',done:['next-bloc'],reset:Date.now()+10000,cards843:{bloc:{count:96,total:96},candy:{count:12,total:18}}},
     {status:'paused',kind:'next-bloc',reset:Date.now()+10000,cards843:{bloc:{count:72,total:96}}},
     {status:'idle',reset:Date.now()-1,cards843:{candy:{count:18,total:18}}},
     {status:'idle',done:['next-bloc','next-tower','next-under','next-candy'],total:4,reset:Date.now()+10000,cards843:{bloc:{count:96,total:96},candy:{count:18,total:18}}}
    ].map(idle=>{
     document.getElementById('view').innerHTML=PCP_UI570.settingsQuickHub({}, {...ctx,idle575:idle});
     const el=document.querySelector('[data-s575-idle]'),text=el.querySelector('small'),rect=el.getBoundingClientRect();
     const overlaps=[...document.querySelectorAll('.s570-tile')].filter(t=>t!==el).some(t=>{
      const r=t.getBoundingClientRect();
      return r.left<rect.right&&rect.left<r.right&&r.top<rect.bottom&&rect.top<r.bottom;
     });
     return {text:text.textContent,ok:rect.left>=0&&rect.right<=innerWidth+1&&el.scrollWidth<=el.clientWidth+1&&
       el.scrollHeight<=el.clientHeight+1&&text.getBoundingClientRect().bottom<=rect.bottom+1&&!overlaps};
    });
   });
   if(process.env.UG_QA_DIR)await page.screenshot({path:process.env.UG_QA_DIR+'/status-'+engine+'-'+width+'.png'});
   assert.deepEqual(data.map(v=>v.text),['本次没有需要计算的任务','已预热 6/6 项','明日地下已就绪 · 沿用本机结果',
     '明日对战塔已暂停 · 已完成 2 项','已预热 2/3 项','正在算明日糖厂和方块 · 已完成 0 项','正在算明日对战塔 · 已完成 2 项',
     '连续 10 分钟无操作后开始计算。触屏、使用键鼠或电量不足时暂停。','明日方块 96/96 · 糖厂 12/18 · 正在算明日糖厂',
     '明日方块 72/96 · 已暂停','已换日，打开时会核对今天的活动和队伍。','明日方块 96/96 · 糖厂 18/18 · 已预热 4/4 项']);
   assert(data.every(v=>v.ok),JSON.stringify(data));
   assert.deepEqual(errors,[]);await page.close();
   console.log('PASS',engine,width,'12 overnight, old numeric, cache, paused, 10m threshold, no overlap');
  }
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
