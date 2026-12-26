'use strict';
// Simulated native markup, real 0.6.332 quote binding. Optional PCP_OFFICIAL supplies the offline game CSS.
const assert=require('node:assert/strict'),path=require('node:path');
const play=require(process.env.PCP_PLAYWRIGHT||'playwright');
async function run(engine){
  const browser=await play[engine].launch({headless:true});
  try{
    const errors=[],page=await browser.newPage({hasTouch:true});
    page.on('pageerror',e=>errors.push(e.message));
    await page.route('**/*',r=>r.abort());
    await page.clock.setFixedTime(new Date('2026-12-24T08:00:00Z'));
    await page.setContent('<!doctype html><div id="modal-root" class="open"></div>');
    if(process.env.PCP_OFFICIAL)await page.addStyleTag({path:path.join(process.env.PCP_OFFICIAL,'game440.css')});
    await page.addStyleTag({content:'#modal-root{display:block;position:static;width:100%;padding:16px;box-sizing:border-box}.ot-dlg{width:100%;max-width:480px;margin:auto}*{animation:none!important}'});
    if(!process.env.PCP_OFFICIAL)await page.addStyleTag({content:'.ot-facts{display:grid;grid-template-columns:1fr 1fr}.ot-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(96px,1fr))}'});
    await page.addScriptTag({path:'chrome/core.js'});
    await page.addScriptTag({path:'chrome/trade428.js'});
    await page.evaluate(()=>{
      const root=document.querySelector('#modal-root'),snap={seed:{id:42,since:1}};
      window.clicks=0;root.onclick=()=>clicks++;
      const give='<div class="ot-box give"><span class="ot-lv">Lv.5</span></div>';
      const target='<div class="ot-box get"></div>';
      const demand='<span class="ot-dem d1">低</span>';
      const ratio=1.25/(39.78/8)**.4;
      const dialog=PCP.tradeDialog428({Observer:MutationObserver,idOf:n=>n.classList.contains('give')?1:2,
        shiny:()=>true,snapshot:()=>snap,active:()=>true,request:async()=>[[1,5,true,.5]],
        load:async()=>[{sp:{},market72:{tiers:{1:0}}},{score:{1:1,2:1},shinyScore:{1:ratio,2:1}}]});
      PCP.tradeState107=()=>({left:[window.full444?0:1],concurrentLeft:window.conc444?0:3});
      window.show=(grid,mode)=>{
        window.full444=mode==='full';
        window.conc444=mode==='conc';
        dialog.hide();
        const body=grid?'<div class="ot-pick-give">'+give+'</div><div class="ot-grid">'+
          ('<button class="ot-cell">'+target+demand+'</button>').repeat(4)+'</div>':
          give+target+'<div class="ot-dlg-top"><div class="dc-id"><div class="dc-facts ot-facts">'+
          '<div class="dc-fact">需求<b>'+demand+'</b></div><div class="dc-fact">期限<b>3 小时</b></div>'+
          '</div></div></div><button class="primary">发布</button>';
        root.innerHTML='<div class="dexcard-modal ot-dlg ot-dlg-bn">'+body+'</div>';
        if(mode==='random')root.querySelector('.ot-box.get').classList.add('any');
        dialog.bind(true);
      };
    });
    for(const [width,height] of [[390,844],[820,1180],[1280,800]]){
      await page.setViewportSize({width,height});
      for(const grid of [false,true]){
        await page.evaluate(g=>show(g),grid);
        const tags=page.locator('[data-pcp=quote428]');
        await tags.nth(grid?3:0).waitFor({timeout:4000});
        assert.equal(await tags.count(),grid?4:1);
        const first=tags.first();
        assert.equal(await first.textContent(),grid?'22% · 均112分':'3 小时内约 22% 能成 · 平均等 1 小时 52 分');
        const layout=await first.evaluate(el=>{
          const r=el.getBoundingClientRect(),p=el.parentElement.getBoundingClientRect();
          const submit=document.querySelector('.primary')?.getBoundingClientRect();
          return {lines:Math.round(r.height/parseFloat(getComputedStyle(el).lineHeight)),
            fits:r.left>=p.left-1&&r.right<=p.right+1&&el.scrollWidth<=el.clientWidth+1&&r.right<=innerWidth&&
            (!submit||submit.top>=r.bottom-1&&submit.bottom<=innerHeight)};
        });
        assert(layout.fits&&layout.lines<=(grid?2:2),JSON.stringify(layout));
        if(process.env.PCP_SHOTS)await page.screenshot({path:path.join(process.env.PCP_SHOTS,engine+'-trade-'+(grid?'list':'confirm')+'-'+width+'.png')});
        console.log('PASS',engine,width,grid?'list':'confirm',layout.lines,'lines');
      }
    }
    for(const [mode,expected] of [['full','本档今日异色名额已满'],['conc','同时在途异色单已满 3 笔'],['random','目标随机 · 发布后显示接单时间']]){
      await page.evaluate(m=>show(false,m),mode);
      assert.equal(await page.locator('[data-pcp=quote428]').textContent(),expected);
    }
    assert.equal(await page.evaluate(()=>clicks),0);assert.deepEqual(errors,[]);
  }finally{await browser.close()}
}
(async()=>{for(const engine of ['chromium','firefox'])await run(engine)})().catch(e=>{console.error(e);process.exitCode=1});
