'use strict';
// Reuse the native, isolated touch fixture. Count plugin work separately from
// game saves, long frames and input cadence. No change to the native handlers.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const dir=process.env.FEED460||'chrome';
const code=fs.readFileSync('tests/feed440.ui.cjs','utf8')
  .replace('E.save(); E.load();', "for(let i=0;i<900;i++)s.mons.push({...E.makeMon([1,4,7,25][i%4],60+i%40,{shiny:false}),rank:3,uid:i+10}); E.save(); E.load();")
  .replace("if(process.env.PCP_BASELINE440&&f==='game.js'){",()=>String.raw`
    if(f==='game.js'){
      await page.evaluate(()=>{
        window.feed460={};
        window.work460=(k)=>{feed460[k]=(feed460[k]||0)+1};
        const get=Storage.prototype.getItem;
        Storage.prototype.getItem=function(k){if(k==='gachamon-save-v1')work460('reads');return get.call(this,k)};
        const set=Storage.prototype.setItem;
        Storage.prototype.setItem=function(k,v){if(k==='gachamon-save-v1')work460('writes');return set.call(this,k,v)};
        window.addEventListener('pcp-save-ready',()=>work460('ready'));
      });
      let content=fs.readFileSync(path.join(dir,f),'utf8');
      for(const name of ['paint185',...(process.env.FEED460?['getPlan','readLiveStock']:['doses503','read503']),'familyDex34','renderTeamEta','publishSnapshot','profileSnapshot185','offerSave','target440']){
        const rx=new RegExp('function '+name+'\\([^{}]*\\)\\s*\\{');
        assert(rx.test(content),name);content=content.replace(rx,'$&work460("'+name+'");');
      }
      await page.addScriptTag({content});
    }else if(false){`)
  .replace("}else await page.addScriptTag({path:'chrome/'+f});","}else await page.addScriptTag({path:path.join(dir,f)});")
  .replace('await touch(\'Start\');await pause(1170);',String.raw`
  await page.evaluate(()=>{window.feed460={};work440.calls=work440.count=0;window.feedStart=performance.now()});
  await touch('Start');
  await page.waitForFunction(()=>at440.length>=84,null,{timeout:17500});
  await touch('End');await pause(300);
  const stats=await page.evaluate(()=>{
    const times=at440.slice(1).map((r,i)=>r[0]-at440[i][0]).sort((a,b)=>a-b);
    return {...feed460,plan:work440.calls,candidates:work440.count,doses:at440.length,
      p95:Math.round(times[Math.floor(times.length*.95)]),ms:Math.round(at440.at(-1)[0]-feedStart)};
  });
  console.log(JSON.stringify(stats));
  const data=await state();
  assert.deepEqual([data[0],data[1],data[3]],[84,566,0]);
  if(process.env.FEED460)assert.match(data[2],/已满级/);
  else {
    assert.equal(data[2],'黄线 79 级');
    assert.deepEqual([stats.plan,stats.candidates,stats.doses503||0,stats.read503||0],[0,0,0,0]);
    assert.equal(await page.locator('.mon-modal').evaluate(el=>el.style.getPropertyValue('--pcp-feed-height')),'');
  }
  assert.deepEqual(errors,[]);
  if(!process.env.FEED460)assert(stats.paint185<=5,'full recipe repeated during one hold');
  return;`);
Function('require','dir','process',code)(require,dir,process);
