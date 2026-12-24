'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict');
const play=require(process.env.PCP_PLAYWRIGHT||'playwright');
const engine=process.env.ENGINE407||'chromium';
(async()=>{
  const browser=await play[engine].launch({headless:true});
  try{
    for(const [width,height] of [[390,844],[820,1180],[1280,800]]){
      const page=await browser.newPage({viewport:{width,height},hasTouch:true});
      const errors=[];page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(5000);
      await page.route('**/*',r=>{
        const u=new URL(r.request().url()),file='chrome'+u.pathname;
        if(u.origin!=='http://localhost'||!/^\/[\w./-]+$/.test(u.pathname)||!fs.existsSync(file)||!fs.statSync(file).isFile())return r.abort();
        if(u.pathname!=='/app.js')return r.fulfill({path:file});
        const body=fs.readFileSync(file,'utf8').replace('window.PCP_APP={setSnap,',`window.PCP_APP={fixture:s=>{
          SNAP=s;SH=C.shinyCtx(s);document.querySelector('#main').innerHTML=box();fillBox()
        },setSnap,`);
        return r.fulfill({contentType:'text/javascript',body});
      });
      await page.addInitScript(version=>{
        const memory={};
        window.browser={runtime:{id:'fixture',getURL:x=>location.origin+'/'+x,getManifest:()=>({version}),sendMessage:async()=>({}),onMessage:{addListener(){}}},storage:{local:{get:async()=>memory,set:async o=>Object.assign(memory,o),remove:async()=>{}},onChanged:{addListener(){}}}};
      },require('../chrome/manifest.json').version);
      await page.goto('http://localhost/planner.html');
      await page.waitForFunction(()=>window.PCP_APP?.data()?.moves);
      await page.evaluate(()=>{
        const s=PCP.slim({trainer:{id:22,since:11},mons:[1,100,100].map((level,i)=>({id:1,uid:123+i,level,rank:3,td:0})),items:{'mystery-candy':2,'taste-spicy':13}});
        s.mons[2].taste={h:'def',up:{spa:25}};
        PCP_APP.fixture(s);
      });
      for(const [i,text] of [[123,/加物攻、减特攻.*彩虹糖 × 4.*辣糖 × 25/],[124,/加特攻、减物攻/],[125,/特攻已满，保留口味/]]){
        const card=page.locator('[data-box-care="'+i+'"]');
        await card.locator('>summary').tap();await card.getByText('🌈 口味',{exact:true}).tap();
        const fold=card.locator('[data-pcp=taste-preview]');
        assert.equal(await fold.evaluate(x=>x.open),false);
        assert.match(await card.innerText(),text);assert.equal(await card.locator('select').count(),0);
        await fold.locator('summary').tap();
        assert.equal(await fold.locator('>div').count(),3);
        await fold.scrollIntoViewIfNeeded();
        assert(await card.evaluate(x=>x.scrollWidth<=x.clientWidth+1&&x.getBoundingClientRect().right<=innerWidth+1));
        if(process.env.PCP_SHOTS&&i===123)await page.screenshot({path:process.env.PCP_SHOTS+'/planner-'+engine+'-'+width+'.png'});
        await card.locator('>summary').tap();
      }
      assert.deepEqual(errors,[]);await page.close();
      console.log('PASS taste planner',engine,width);
    }
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
