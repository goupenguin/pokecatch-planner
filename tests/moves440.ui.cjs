'use strict';
const play=require(process.env.PCP_PLAYWRIGHT||'playwright');
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const widths=process.argv[2]?[+process.argv[2]]:[390,820,1280];
const engine=process.env.ENGINE407||'chromium';
(async()=>{
  const server=require('node:http').createServer((req,res)=>{
    const file=new URL(req.url,'http://localhost').pathname;
    if(!/^\/(?:data\/)?[\w.-]+\.(js|css|json|html|png|woff2)$/.test(file)||!fs.existsSync('chrome'+file)){res.writeHead(404);res.end();return}
    res.setHeader('Content-Type',({js:'text/javascript',css:'text/css',json:'application/json',html:'text/html',png:'image/png',woff2:'font/woff2'})[path.extname(file).slice(1)]);
    res.end(fs.readFileSync('chrome'+file));
  });
  const browser=await play[engine].launch({headless:true});
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const origin='http://127.0.0.1:'+server.address().port;
  try{
    for(const width of widths){
      const height=width===390?844:width===820?1180:800;
      const page=await browser.newPage({viewport:{width,height},hasTouch:width<1200});
      const errors=[];
      page.setDefaultTimeout(10000);
      page.on('pageerror',e=>errors.push(e.message));
      await page.route('**/*',r=>r.request().url().startsWith(origin+'/')?r.continue():r.abort());
      await page.addInitScript(()=>{
        const memory={};
        window.browser={runtime:{id:'local',getURL:x=>location.origin+'/'+x,getManifest:()=>({version:'4.0.39'}),sendMessage:async()=>({}),onMessage:{addListener(){}}},storage:{local:{get:async()=>memory,set:async o=>Object.assign(memory,o),remove:async()=>{}},onChanged:{addListener(){}}}};
        window.runs440=[];
        const post=Worker.prototype.postMessage;
        Worker.prototype.postMessage=function(job,...args){
          if(job?.spec?.moves440)runs440.push(structuredClone(job.spec));
          return post.call(this,job,...args);
        };
      });
      try{
        await page.goto(origin+'/planner.html');
        await page.waitForFunction(()=>window.PCP_APP?.data()?.species);
        await page.evaluate(()=>{
          window.push440=(bad=true,id=77)=>{
            const mons=[644,74601,598,470,254,389].map((id,j)=>({id,uid:j+1,level:100,rank:5,shiny:true,ban:!j&&bad?['bolt-strike']:[]}));
            const s=PCP.slim({trainer:{since:111,id},adv:{unlocked:101,chapter:1,node:0,nodes:[{type:'wild',name:'Route 1'}]},mons,team:[1,2,3,4,5,6],mega:{},elite:{},wildN:100},{});
            s.cur={foe:73821,elite:5,chroma:0};
            s.dexShiny=Object.values(PCP_APP.data().species.regions).flatMap(r=>r.ids.slice(0,Math.ceil(r.ids.length*.7)));
            window.sample440=s;
            PCP_APP.setSnap(s,'测试');
          };
          push440();
        });
        const tap=locator=>locator[width<1200?'tap':'click']();
        await tap(page.locator('#tabs [data-t="lv"]').first());
        await tap(page.locator('#tabs [data-t="box"]').first());
        const shelf=page.locator('#skills94'),toggle=shelf.locator(':scope>summary');
        await tap(toggle);
        await tap(shelf.locator('[data-fold=compare99]>summary'));
        const button=shelf.locator('[data-skill]'),result=shelf.locator('[data-tip93]');
        const start=Date.now();
        await tap(button);
        await result.waitFor({state:'visible',timeout:20000});
        const ms=Date.now()-start;
        assert.deepEqual(await page.evaluate(()=>[runs440[0].bid,runs440[0].mode,runs440[0].active93]),[73821,{tier:5,chroma:false},true]);
        const text=await result.innerText();
        assert.match(text,/开 雷击/);assert.match(text,/当前 .*%.*全开 .*%.*通用 .*%.*搜索 .*%/);
        assert.match(text,/异色捷克罗姆/);
        assert.equal(await result.evaluate(n=>n.scrollWidth<=n.clientWidth+1&&n.getBoundingClientRect().right<=innerWidth),true);
        assert.deepEqual(await page.evaluate(()=>sample440.mons[0].b),['bolt-strike']);
        assert.equal(await page.evaluate(()=>localStorage.getItem('gachamon-save-v1')),null);
        if(process.env.MOVES440_SHOTS){
          await result.evaluate(n=>n.scrollIntoView({block:'center'}));
          await page.screenshot({path:path.join(process.env.MOVES440_SHOTS,engine+'-'+width+'.png')});
        }
        await tap(toggle);await tap(toggle);
        await result.waitFor({state:'visible'});
        assert.equal(await page.evaluate(()=>runs440.length),1);
        await page.evaluate(()=>push440(false));
        await tap(button);
        await result.waitFor({state:'visible',timeout:20000});
        assert.match(await result.innerText(),/保留当前招式/);
        assert.equal(await page.evaluate(()=>runs440.length),2);
        // Reproduce a switch in the scroll grace period. Nothing in the old
        // results may remain clickable while the next paint is queued.
        assert.deepEqual(await page.evaluate(()=>{
          const old=document.querySelector('#skills94'),button=old.querySelector('[data-redo94]');
          if(!button)throw new Error('missing comparison action');
          window.dispatchEvent(new Event('wheel'));
          push440(false,88);
          return [old.isConnected,button.isConnected,!!document.querySelector('[data-tip93]')];
        }),[false,false,false]);
        // Fold state is private to the account. Reopen it with the same
        // interactions and verify no result from the previous player leaks.
        assert.equal(await shelf.evaluate(e=>e.open),false);
        assert.equal(await result.count(),0);
        await tap(toggle);
        await tap(shelf.locator('[data-fold=compare99]>summary'));
        await button.waitFor({state:'visible'});
        assert.equal(await page.evaluate(()=>runs440.length),2);
        assert.equal(await result.count(),0);
        assert.deepEqual(errors,[]);
        console.log('PASS moves440 UI',engine,width,ms+' ms',text.split('\n').slice(0,4).join(' '));
      }catch(e){
        console.error(await page.evaluate(()=>[document.querySelector('main')?.innerText.slice(0,340),document.querySelector('#tabs')?.innerHTML.slice(0,680),document.querySelector('#skills94')?.innerText.slice(-290),window.runs440?.length]),errors);
        throw e;
      }finally{await page.close()}
    }
  }finally{await browser.close();server.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
