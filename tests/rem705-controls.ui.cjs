'use strict';
// Real offline client DOM and a synthetic roster. No live save or OS notification.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const pw=require(process.env.PCP_PLAYWRIGHT||'playwright'),setup=require('./heat515.ui.cjs');
const engine=process.env.ENGINE407||'chromium',base=process.argv.includes('--baseline');
if(base)process.env.REF515='6f15b605';
process.env.BOX515='1544';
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
  const body=fs.readFileSync(path.join(process.env.CHROME515||'chrome','planner.html'),'utf8')
    .replace('<head>','<head><script>window.browser=parent.browser;</script>');
  await page.route('**/planner.html*',r=>r.fulfill({contentType:'text/html',body}));
  const input=await page.evaluate(()=>localStorage.getItem('gachamon-save-v1'));
  await page.waitForFunction(()=>window.__pcpBar&&window.__pcpMEGA&&writes515>0);
  await page.evaluate(()=>__pcpOpen(true));
  const frame=await (await page.waitForSelector('iframe[data-pcp=panel][data-health=ok]')).contentFrame();
  await frame.waitForFunction(()=>window.PCP_APP?.data()?.moves);
  await page.waitForTimeout(180);
  const before=await page.locator('[data-pcp=panel]').boundingBox();
  const n=await page.evaluate(async()=>{
    const store=browser.storage.local,s=(await store.get('pcpSnap')).pcpSnap,now=Date.now();
    const snap={...s,eggs:[1,2,3].map(id=>({id,hatchAt:now-100,laidAt:now-30000+id}))};
    const prefs={on:{egg:true,berry:false,daily:false,weekly:false,world:false,mega:false,trade:false}};
    window.start705=now;
    await store.set({pcpSnap:snap,pcpRem:prefs});
    const first=[...__pcpBar.children],stats=window.__pcpTickStats,total=stats.remRun;
    for(let k=1;k<=120;k++)await store.set({pcpSnap:{...snap,money:k,readAt:now+k,under:{sent:k}}});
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
  assert.ok(await page.evaluate(async()=>{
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
  assert.equal(await page.evaluate(()=>localStorage.getItem('gachamon-save-v1')),input);
  console.log('PASS',engine,width,n,'three mini at',elapsed,'ms, touch expand/dismiss + layout');
}
(async()=>{
  const b=await pw[engine].launch({headless:true});
  try{for(const w of (process.env.WIDTH705||'390,820,1280').split(',').map(Number))await setup(b,w,p=>run(p,w))}finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
