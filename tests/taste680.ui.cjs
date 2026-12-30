'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict');
const play=require(process.env.PCP_PLAYWRIGHT||'playwright');
const engine=process.env.ENGINE407||'chromium';
const root=process.env.CHROME725||'chrome';
(async()=>{
  const browser=await play[engine].launch({headless:true});
  try{
    for(const [width,height] of [[390,844],[820,1180],[1280,800]]){
      const page=await browser.newPage({viewport:{width,height},hasTouch:true});
      const errors=[];page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(5000);
      await page.route('**/*',r=>{
        const u=new URL(r.request().url()),file=root+u.pathname;
        if(u.origin!=='http://localhost'||!/^\/[\w./-]+$/.test(u.pathname)||!fs.existsSync(file)||!fs.statSync(file).isFile())return r.abort();
        if(u.pathname!=='/app.js')return r.fulfill({path:file});
        const body=fs.readFileSync(file,'utf8').replace('window.PCP_APP={setSnap,',`window.PCP_APP={fixture:s=>{
          SNAP=s;SH=C.shinyCtx(s);document.querySelector('#main').innerHTML=box();fillBox()
        },setSnap,`);
        return r.fulfill({contentType:'text/javascript',body});
      });
      await page.addInitScript(version=>{
        const memory=window.memory725={};
        const stats=window.stats725={workers:0,posts:0,trials:0};
        window.Worker=class extends Worker{
          constructor(url,...args){super(url,...args);if(String(url).endsWith('candy-worker.js'))stats.workers++}
          postMessage(d,...args){
            const q=d?.experiment;
            if(q?.mode==='candy'){
              stats.posts++;
              stats.trials+=q.paired403-(q.prefix404?.floors?.length||0);
            }
            super.postMessage(d,...args);
          }
        };
        window.browser={runtime:{id:'fixture',getURL:x=>location.origin+'/'+x,getManifest:()=>({version}),sendMessage:async()=>({}),onMessage:{addListener(){}}},storage:{local:{get:async()=>memory,set:async o=>Object.assign(memory,o),remove:async()=>{}},onChanged:{addListener(){}}}};
      },JSON.parse(fs.readFileSync(root+'/manifest.json','utf8')).version);
      await page.goto('http://localhost/planner.html');
      await page.waitForFunction(()=>window.PCP_APP?.data()?.moves);
      await page.evaluate(()=>{
        const ids=[73831,248,473,461,464,471,131,6,9,149];
        const s=PCP.slim({trainer:{id:22,since:11},mons:ids.map((id,i)=>({id,uid:123+i,level:86,rank:3,td:0,shiny:i===0,where:'box'})),items:{'mystery-candy':10,'taste-spicy':25,'taste-dry':25}});
        const team=s.mons.map(m=>m.u);
        Object.assign(s,{lastTick:Date.now(),team:team.slice(0,6),eventTeams:{bloc:team,candy:team.slice(0,6),'under:0':team.slice(0,3)},
          story:{chapter:2,unlocked:6,badges:[]},cur:{foe:145,elite:0},under:{next:['flooded'],slots:[],gems:{}},
          program8:{day:PCP.ugDate(),candy:'grass',bloc:{boss:71,taste:'atk'}}});
        PCP_APP.fixture(s);
      });
      const card=page.locator('[data-box-care="123"]');
      await card.locator('>summary').tap();await card.getByText('🌈 口味',{exact:true}).tap();
      const fold=card.locator('[data-pcp=taste-preview]');
      await fold.locator('summary').tap();
      const comparison=fold.locator('section[data-taste680]');
      assert.equal(await comparison.locator('div b').count(),4);
      assert.match(await comparison.innerText(),/↓速度/);
      await comparison.scrollIntoViewIfNeeded();
      assert(await card.evaluate(x=>x.scrollWidth<=x.clientWidth+1&&x.getBoundingClientRect().right<=innerWidth+1));
      if(process.env.PCP_SHOTS)await page.screenshot({path:process.env.PCP_SHOTS+'/taste680-'+engine+'-'+width+'.png'});
      for(const name of (width===390?['方块','首领','地下','对战塔','糖厂']:['方块','糖厂'])){
        const start=performance.now();
        const btn=comparison.getByText(name,{exact:true});await btn.tap();
        await btn.waitFor({timeout:65000});
        const scores=await comparison.locator('div b').allTextContents();
        console.log(engine,width,name,await comparison.locator('div').last().innerText(),scores);
        assert(scores.every(x=>x&&!/NaN|undefined/.test(x)));
        if(name==='糖厂'){
          const cold=await page.evaluate(()=>stats725),ms=Math.round(performance.now()-start);
          assert.deepEqual(cold,{workers:1,posts:4,trials:48});
          const warm=[];
          for(let i=0;i<3;i++){
            const t=performance.now();
            await btn.tap();await btn.waitFor({timeout:65000});
            assert.deepEqual(await comparison.locator('div b').allTextContents(),scores);
            warm.push(Math.round(performance.now()-t));
          }
          const repeat=await page.evaluate(()=>stats725);
          console.log('REUSE',engine,width,JSON.stringify({cold,ms,repeat,warm}));
          if(!process.env.BASELINE725){
            assert.deepEqual(repeat,cold,'repeat reads the four complete comparisons');
            await page.evaluate(()=>{
              const rows=Object.entries(memory725).filter(([k])=>k.startsWith('pcpCandyReplay404_')).map(([,r])=>r);
              if(rows.length!==4)throw Error('unexpected comparison count '+rows.length);
              rows[0].receipts[1]['rare-candy']=999;
              rows[1].floors=rows[1].floors.slice(0,4);
              rows[1].receipts=rows[1].receipts.slice(0,4);
            });
            await btn.tap();await btn.waitFor({timeout:65000});
            assert.deepEqual(await comparison.locator('div b').allTextContents(),scores);
            assert.deepEqual(await page.evaluate(()=>stats725),{workers:2,posts:6,trials:68});
            assert.equal(await page.evaluate(()=>!!(memory725.pcpChecked403_candy||memory725.pcpEvtPlan)),false);
          }
        }
      }
      assert.deepEqual(errors,[]);await page.close();
      console.log('PASS taste comparisons',engine,width);
    }
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
