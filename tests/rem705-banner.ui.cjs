'use strict';
// Exercise the actual banner listener and scheduled timeout. Move the
// synthetic page clock to just before a Paris Tuesday midnight.
const assert=require('node:assert/strict'),run=require('./page407.cjs'),fs=require('node:fs'),path=require('node:path');
const engine=process.env.ENGINE407||'chromium';
const baseline=process.argv.includes('--baseline');
const old=baseline&&require('node:child_process').execFileSync('git',['show','c3120c2e:chrome/reminders.js'],{encoding:'utf8',windowsHide:true});
const date=Date.parse('2027-01-05T07:00:00+08:00');
(async()=>{
  for(const [width,height] of [[390,844],[820,1180],[1280,800]]){
    await run(async(page,errors)=>{
      await page.route('**/planner.html*',r=>r.fulfill({contentType:'text/html',body:'<!doctype html><title>local</title>'}));
      await page.waitForFunction(()=>window.__pcpBar&&setup407.pcpSnap);
      await page.evaluate(t=>{
        const real=Date.now,origin=real();
        window.at705=t;
        Date.now=()=>t-900+(real()-origin);
        window.__pcpOpen(true);
      },date);
      assert.equal(await page.evaluate(()=>window.__pcpBar.childElementCount),0,'too early');
      if(baseline){
        await page.waitForTimeout(1400);
        assert.equal(await page.evaluate(()=>window.__pcpBar.childElementCount),0,'baseline loses both notices');
      }else{
        await page.waitForFunction(()=>window.__pcpBar.childElementCount===2,null,{timeout:4700});
        const out=await page.evaluate(()=>[Date.now()-at705,window.__pcpBar.innerText,
          [...window.__pcpBar.children].every(el=>el.getBoundingClientRect().left>=-1&&el.getBoundingClientRect().right<=innerWidth+1)]);
        assert.ok(out[0]>=0&&out[0]<3000,'reset delay '+out[0]);
        assert.match(out[1],/每日刷新了/);assert.match(out[1],/每周二轮换/);assert.ok(out[2],'notice exceeds viewport');
        if(process.env.SHOTS705){
          const dir=process.env.SHOTS705;fs.mkdirSync(dir,{recursive:true});
          await page.screenshot({path:path.join(dir,engine+'-'+width+'.png')});
          console.log('hit',width,await page.evaluate(()=>[...window.__pcpBar.children].map(row=>{
            const b=row.querySelector('button'),r=b.getBoundingClientRect();
            return document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)?.dataset?.pcp||document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)?.tagName;
          })));
        }
        await page.evaluate(()=>window.__pcpBar.querySelector('button').click());
        await page.waitForFunction(()=>window.__pcpBar.childElementCount===1);
        assert.match(await page.evaluate(()=>window.__pcpBar.textContent),/每周二轮换/);
        await page.evaluate(()=>browser.storage.local.set({pcpRem:{...setup407.pcpRem,on:{...setup407.pcpRem.on,weekly:false}}}));
        await page.waitForFunction(()=>window.__pcpBar.childElementCount===0);
      }
      await page.evaluate(()=>window.__pcpCloseForPause());
      assert.deepEqual(errors,[]);
      console.log('PASS',engine,width,baseline?'no active notices at baseline':'2 on time, dismiss one, disable other');
    },{width,height,mini:true,economy:false,prepare407:async page=>{
      if(baseline){
        const add=page.addScriptTag.bind(page);
        page.addScriptTag=opts=>add(opts.path==='chrome/reminders.js'?{content:old}:opts);
      }
      await page.evaluate(()=>{
        setup407.pcpRem={on:{daily:true,weekly:true,world:false,mega:false,berry:false,egg:false,trade:false},banner:true};
      });
    }});
  }
})().catch(e=>{console.error(e);process.exitCode=1});
