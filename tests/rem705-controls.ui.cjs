'use strict';
// Real offline client DOM and a synthetic roster. No live save or OS notification.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const pw=require(process.env.PCP_PLAYWRIGHT||'playwright'),setup=require('./heat515.ui.cjs');
const engine=process.env.ENGINE407||'chromium',base=process.argv.includes('--baseline');
if(base)process.env.REF515='6f15b605';
const script=process.env.SCRIPT704;
if(script){assert.ok(!base);process.env.REF515='off'}
process.env.BOX515='1544';
async function observeWrites(page){
  await page.addInitScript(()=>{
    if(self!==top)return;
    const set=Storage.prototype.setItem;
    window.saveCalls705=[];
    Storage.prototype.setItem=function(k,v){
      if(k==='gachamon-save-v1'&&saveCalls705.length<10){
        const a=JSON.parse(this.getItem(k)||'{}'),b=JSON.parse(v);
        const fields=[...new Set([...Object.keys(a),...Object.keys(b)])].filter(k=>JSON.stringify(a[k])!==JSON.stringify(b[k]));
        saveCalls705.push({fields,at:Math.round(performance.now()),stack:new Error().stack?.split('\n').slice(0,6).map(l=>l.slice(-110))});
      }
      return set.call(this,k,v);
    };
  });
}
async function inspect(page,step,width){
  const result=await page.evaluate(()=>{
    const bar=window.__pcpBar,issues=[],shown=[],r=bar.getBoundingClientRect();
    const overlap=(a,b)=>a.right>b.left&&a.left<b.right&&a.bottom>b.top&&a.top<b.bottom;
    // Fullscreen already covers the entire game. Notices must fit inside
    // the existing title bar, clear of its clock, drag grip and controls.
    const title=document.querySelector('[data-pcp=fbar]')?.getBoundingClientRect();
    const whole=title&&title.top===0&&title.width>=innerWidth-20;
    if(title&&(r.left<title.left||r.top<title.top||r.right>title.right||r.bottom>title.bottom))issues.push('outside title');
    const q='[data-pcp=lights],[data-pcp=tbclock],[data-pcp=panel],[data-pcp=notice-slot]>span'+
      (whole?'':',[data-pcp=wake-status],#topbar button,#topbar a,#topbar [role=button]');
    for(const el of document.querySelectorAll(q)){
      if(bar.contains(el))continue;
      const box=el.getBoundingClientRect();
      if(box.width&&box.height&&overlap(r,box))issues.push(el.dataset.pcp||el.className||el.tagName);
    }
    for(const b of bar.querySelectorAll('button')){
      const z=b.getBoundingClientRect();if(!z.width)continue;
      if(z.left<0||z.right>innerWidth||z.top<0||z.bottom>innerHeight)issues.push('outside');
      if(document.elementFromPoint(z.x+z.width/2,z.y+z.height/2)!==b)issues.push('covered:'+b.textContent);
      if(b.getAttribute('aria-expanded')!=='true'&&b.scrollHeight>b.clientHeight+1)issues.push('clipped:'+b.textContent);
      shown.push(b.textContent);
    }
    return {issues,shown,box:[r.left,r.top,r.width,r.height].map(Math.round)};
  });
  if(process.env.SHOTS705){
    fs.mkdirSync(process.env.SHOTS705,{recursive:true});
    await page.screenshot({path:path.join(process.env.SHOTS705,[engine,width,step].join('-')+'.png'),clip:{x:0,y:0,width,height:Math.max(205,result.box[1]+54)}});
  }
  if(!base)assert.deepEqual(result.issues,[],step+' '+JSON.stringify(result));
  return result;
}
async function run(page,width){
  page.setDefaultTimeout(18000);
  if(script){
    await page.evaluate(()=>{delete window.browser});
    await page.addScriptTag({path:script});
  }else{
    const body=fs.readFileSync(path.join(process.env.CHROME515||'chrome','planner.html'),'utf8')
      .replace('<head>','<head><script>window.browser=parent.browser;</script>');
    await page.route('**/planner.html*',r=>r.fulfill({contentType:'text/html',body}));
  }
  // The public client migrates the synthetic box and calls Game.save
  // once at ~8 s, even with REF515=off. Start after that native receipt.
  await page.waitForFunction(()=>JSON.parse(localStorage.getItem('gachamon-save-v1'))?.mega?.r0===1,null,
    {timeout:18000,polling:300});
  const input=await page.evaluate(()=>{saveCalls705.length=0;return localStorage.getItem('gachamon-save-v1')});
  await page.waitForFunction(()=>window.__pcpBar&&window.__pcpMEGA&&window.__pcpFastSave?.(['stats'])?.stats);
  await page.evaluate(()=>__pcpOpen(true));
  const frame=await (await page.waitForSelector('iframe[data-pcp=panel][data-health=ok]')).contentFrame();
  await frame.waitForFunction(()=>window.PCP_APP?.data()?.moves);
  await page.waitForTimeout(180);
  const before=await page.locator('[data-pcp=panel]').boundingBox();
  const n=await page.evaluate(async()=>{
    const store=document.querySelector('iframe[data-pcp=panel]').contentWindow.browser.storage.local;
    const s=(await store.get('pcpSnap')).pcpSnap,now=Date.now();
    const snap={...s,eggs:[1,2,3].map(id=>({id,uid:id+3100,hatchAt:now-100,laidAt:now-30000+id}))};
    const prefs={on:{egg:true,berry:false,daily:false,weekly:false,world:false,mega:false,trade:false}};
    window.start705=now;
    await store.set({pcpSnap:snap,pcpRem:prefs});
    // The userscript delivers storage.onChanged in a microtask, after set.
    // Include the first render in both baselines before counting updates.
    await new Promise(resolve=>setTimeout(resolve,0));
    const first=[...__pcpBar.children],stats=window.__pcpTickStats,total=stats.remRun;
    for(let k=1;k<=120;k++)await store.set({pcpSnap:{...snap,money:k,readAt:now+k,under:{sent:k}}});
    await new Promise(resolve=>setTimeout(resolve,0));
    return {roster:s.mons.length,runs:stats.remRun-total,unchanged:first.length===3&&first.every((el,i)=>__pcpBar.children[i]===el)};
  });
  assert.ok(n.roster>=800);
  assert.equal(n.runs,base?120:0);
  assert.equal(n.unchanged,true);
  await page.waitForFunction(()=>__pcpBar.children.length===3);
  const group=await inspect(page,'eggs',width);
  assert.deepEqual(await page.locator('[data-pcp=panel]').boundingBox(),before);
  if(base){
    assert.ok(group.issues.length>0,'old banner should overlap or be covered');
    console.log('BASE',engine,width,n,group.issues);
    assert.deepEqual(await page.evaluate(()=>saveCalls705),[]);
    return;
  }
  assert.equal(group.shown.filter(x=>x.includes('🥚')).length,3);
  await page.waitForFunction(()=>document.querySelectorAll('[data-pcp=toast][data-mini]').length===3,null,{timeout:8300});
  const elapsed=await page.evaluate(()=>Date.now()-start705);
  assert.ok(elapsed>=5900&&elapsed<8200,'mini '+elapsed);
  await inspect(page,'mini',width);
  await page.locator('[data-pcp=toast] button').nth(1).tap();
  await page.waitForFunction(()=>__pcpBar.children.length===1&&__pcpBar.innerText.includes('妙蛙草'));
  await inspect(page,'open',width);
  await page.locator('[data-pcp=notice-close]').tap();
  await page.waitForFunction(()=>__pcpBar.children.length===2);
  assert.ok(await frame.evaluate(async()=>{
    const d=(await browser.storage.local.get('pcpDismiss')).pcpDismiss;
    return Object.keys(d).length===1&&Object.keys(d)[0].startsWith('egg|2|');
  }));
  assert.deepEqual(await page.locator('[data-pcp=panel]').boundingBox(),before);
  if(width===1280){
    const set=async pref=>frame.evaluate(pref=>window.PCP_PREF_SAVE(pref),pref);
    await set({docked:true,mode:'side',widthPct:42});
    await page.waitForSelector('[data-pcp=panel][data-layout=side]');
    await inspect(page,'side',width);
    await set({docked:true,widthPct:70});
    await page.waitForFunction(()=>document.querySelector('[data-pcp=panel]').getBoundingClientRect().width>710);
    await inspect(page,'narrow',width);
    await set({docked:false,mode:'side'});
    await page.waitForSelector('[data-pcp=panel][data-layout=card]');
    await inspect(page,'back',width);
  }else{
    await page.locator('[data-pcp=lights] button').last().tap();
    await page.waitForFunction(()=>document.querySelector('[data-pcp=panel]').getBoundingClientRect().top===46);
    await inspect(page,'full',width);
  }
  await page.evaluate(()=>window.__pcpCloseForPause());
  await page.waitForFunction(()=>!__pcpBar.children.length&&!document.querySelector('[data-pcp=panel]'));
  const after=await page.evaluate(prior=>{
    const now=localStorage.getItem('gachamon-save-v1'),a=JSON.parse(prior),b=JSON.parse(now);
    return {same:prior===now,fields:Object.keys(b).filter(k=>JSON.stringify(a[k])!==JSON.stringify(b[k])),calls:saveCalls705};
  },input);
  assert.ok(after.same&&!after.calls.length,JSON.stringify(after));
  console.log('PASS',engine,width,script?'userscript':'extension',n,'three mini at',elapsed,'ms, touch expand/dismiss + layout');
}
(async()=>{
  const b=await pw[engine].launch({headless:true});
  try{for(const w of (process.env.WIDTH705||'390,820,1280').split(',').map(Number))await setup(b,w,p=>run(p,w),null,observeWrites)}finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
