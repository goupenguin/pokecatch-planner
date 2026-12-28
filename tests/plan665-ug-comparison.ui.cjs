'use strict';
const assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs');
const {chromium,firefox}=require('playwright');
const file=name=>path.resolve(__dirname,'../chrome',name);
const tiers=require(file('data/endgame565.json')).ug;
const zones=Object.keys(tiers).slice(0,4);
const mons=zones.flatMap(b=>tiers[b]).map(([i,s],j)=>({i,s,u:'m'+j,l:100,r:5,w:'box',c:1500+j}));
for(const i of [6,9,130,149,248,260,376,384,445,448,635,658])
  mons.push({i,s:0,u:'extra'+i,l:85,r:3,w:'box',c:1500+i});
const snap={v:1,seed:{since:11,id:25},mons,
  story:{unlocked:92,chapter:92,badges:['Forêt','indigo','johto-champ','hoenn-champ','sinnoh-champ','unova-champ']},
  travelTo:['kanto','johto','hoenn','sinnoh','unova','kalos'],
  items:{},mega:{g:{},s:{},ready:{g:{},s:{}}},dexShiny:mons.map(m=>m.i),dexCaught:mons.map(m=>m.i),
  under:{extra:3,sent:6,top:150,best:0,seq:10,slots:[],used:{},next:zones,shown:zones,regionBlocked:[],plateOpen:true,geodes:[0,0,0,0,0],gems:{}}};
const log=process.env.PCP_QA_665,origin='https://planner.test';
async function verify(browser){
  const browserName=browser.browserType().name(),errors=[],requests=[];
  const ctx=await browser.newContext({viewport:{width:390,height:844},serviceWorkers:'block'});
  await ctx.route('**/*',route=>{
    const u=new URL(route.request().url()),p=u.pathname.slice(1);
    if(u.origin===origin&&/^(?:data\/)?[\w.-]+\.(?:js|css|html|json)$/.test(p)&&fs.existsSync(file(p))){
      if(p==='strategy.js')requests.push(p);
      return route.fulfill({path:file(p)});
    }
    if(route.request().resourceType()==='image')return route.fulfill({contentType:'image/svg+xml',headers:{'Access-Control-Allow-Origin':'*'},body:'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 30 30"><circle cx="15" cy="15" r="11" fill="#72adbc"/></svg>'});
    return route.abort();
  });
  await ctx.addInitScript(()=>{
    const store={pcpUgStart:75},cbs=[];
    window.__testStore=store;
    window.chrome={
      runtime:{getURL:p=>location.origin+'/'+p.replace(/^\/+/,''),lastError:null,sendMessage:(_m,cb)=>cb?.({}),onMessage:{addListener(){}}},
      storage:{local:{
        get:(k,cb)=>{
          const keys=Array.isArray(k)?k:typeof k==='string'?[k]:Object.keys(k||store);
          cb?.(Object.fromEntries(keys.filter(key=>key in store).map(key=>[key,store[key]])));
        },
        set:(obj,cb)=>{
          const ch={};
          for(const [k,v] of Object.entries(obj)){ch[k]={oldValue:store[k],newValue:v};store[k]=v}
          cb?.();for(const fn of cbs)fn(ch,'local');
        },remove:(_,cb)=>cb?.()
      },onChanged:{addListener:f=>cbs.push(f)}}
    };
    localStorage.setItem('pcp-ug-start','75');
    window.__messages=[];window.__reused=[];
    const RealWorker=window.Worker;
    window.Worker=class extends RealWorker{
      postMessage(msg,...rest){
        if(msg?.result?.route&&msg?.s?.under)window.__reused.push(msg.memo665?.rows?.length||0);
        return super.postMessage(msg,...rest);
      }
      constructor(url,...args){
        super(url,...args);
        if(String(url).includes('strategy.js'))this.addEventListener('message',({data})=>window.__messages.push(data));
      }
    };
  });
  const page=await ctx.newPage();
  page.on('pageerror',e=>errors.push(e.message));
  page.setDefaultTimeout(18000);
  const btn=page.locator('[data-compare108]'),box=page.locator('.ug665-compare');
  const fixed=()=>page.evaluate(()=>[document.querySelector('#ug-start602')?.value,localStorage.getItem('pcp-ug-start'),window.__testStore.pcpUgStart]);
  async function capture(width,height){
    await page.setViewportSize({width,height});
    await box.evaluate(el=>{
      el.scrollIntoView({block:'start'});
      const bottom=Math.max(0,...['header','#tabs'].map(q=>{
        const node=document.querySelector(q);
        return node&&['fixed','sticky'].includes(getComputedStyle(node).position)?node.getBoundingClientRect().bottom:0;
      }));
      if(bottom>0)scrollBy(0,-bottom-5);
    });
    const bad=await page.evaluate(()=>[document.documentElement,...document.querySelectorAll('.ug665-compare,.ug665-compare *')].filter(n=>n.clientWidth&&n.scrollWidth>n.clientWidth+1).map(n=>[n.tagName,n.className,n.scrollWidth-n.clientWidth]));
    assert.deepEqual(bad,[]);
    if(log){
      fs.mkdirSync(log,{recursive:true});
      await page.screenshot({path:path.join(log,'starts-'+browserName+'-'+width+'.png')});
    }
  }
  try{
    await page.goto(origin+'/planner.html');
    await page.waitForFunction(()=>typeof window.PCP_APP?.setSnap==='function');
    await page.evaluate(s=>{
      s.readAt=Date.now();s.under.day=PCP.ugDate();
      window.changeSnap=(base,patch)=>PCP_APP.setSnap({...structuredClone(base),...patch},'test665');
      window.orig=s;
      window.changeSnap(s,{});
    },snap);
    await page.getByRole('button',{name:'地下派遣',exact:true}).click();
    await btn.waitFor({state:'attached'});
    await btn.evaluate(el=>{for(let p=el.parentElement;p;p=p.parentElement)if(p.tagName==='DETAILS')p.open=true});
    assert.deepEqual(await fixed(),['75','75',75]);
    assert.equal(requests.length,0);
    assert.equal(await page.locator('[data-ug-goal="mega"]').isEnabled(),true);
    assert.equal(await page.locator('#ug-resource option[value="mega"]').isEnabled(),true);
    assert.equal(await page.locator('[data-ug-weight="mega"]').isEnabled(),true);
    await btn.evaluate(el=>{el.click();document.querySelector('[data-compare108]').click()});
    await page.waitForFunction(()=>document.querySelector('[data-compare108]')?.textContent==='比较配队和起点');
    assert.equal(await box.count(),0);
    await btn.click();
    await page.waitForFunction(()=>document.querySelector('[data-compare108]')?.textContent==='收起对比');
    const groups=await page.evaluate(()=>window.__messages.find(m=>m.starts665)?.starts665);
    assert.equal(groups.length,4);
    const mixed=groups.some(g=>g.best!==g.planned)&&groups.some(g=>g.best!==150);
    assert.equal(await page.locator('[data-fold="trial108-byBay665"]').count(),Number(mixed));
    if(mixed){
      const combined=await page.evaluate(()=>window.__messages.find(m=>m.row?.kind==='byBay665').row);
      assert.deepEqual(combined.trips.map(t=>t.start),groups.map(g=>g.best));
      assert.match(await page.locator('[data-fold="trial108-byBay665"] summary').innerText(),/各队分别选起点/);
    }
    assert.equal(await box.locator('.ug665').count(),4);
    for(const [i,g] of groups.entries()){
      assert.equal(g.planned,75);
      assert.equal(g.team.length,3);
      const detail=box.locator('details.ug665').nth(i);
      const rows=detail.locator('[data-start665]');
      assert.deepEqual(await rows.evaluateAll(ns=>ns.map(n=>+n.dataset.start665)),[1,25,50,75,100,150]);
      const best=g.options.slice().sort((a,b)=>b.value-a.value||a.seconds-b.seconds)[0];
      assert.equal(await detail.locator('.ug665-best').getAttribute('data-start665'),String(best.start));
    }
    await box.locator('summary').first().click();
    await box.locator('.ug665-row').first().waitFor();
    assert.match(await box.innerText(),/传说宝石/);
    assert.match(await box.innerText(),/传说晶洞/);
    for(const [w,h] of [[390,844],[820,1180],[1280,800],[320,844]])await capture(w,h);
    assert.deepEqual(await fixed(),['75','75',75]);
    await btn.click();await box.waitFor({state:'detached'});
    await btn.click();
    await page.waitForFunction(()=>document.querySelector('[data-compare108]')?.textContent==='收起对比');
    assert(await page.evaluate(()=>window.__reused.at(-1)>0),'unchanged roster should reuse sampled scores');
    await btn.click();await box.waitFor({state:'detached'});
    await page.locator('[data-ug-goal="mega"]').click();
    await page.waitForFunction(()=>document.querySelector('[data-ug-goal="mega"]')?.getAttribute('aria-pressed')==='true');
    await btn.click();
    await page.waitForFunction(()=>document.querySelector('[data-compare108]')?.textContent==='收起对比');
    assert.match(await box.locator('h4').innerText(),/至尊晶洞/);
    assert.equal(await page.evaluate(()=>window.__reused.at(-1)),0);
    assert.equal(await box.locator('.ug665-team img').count(),12);
    assert(await page.evaluate(()=>window.__messages.filter(m=>m.starts665).at(-1).starts665.every(g=>g.options.every(o=>o.value===o.mega)&&g.options.some(o=>o.mega>0))));
    await btn.click();await box.waitFor({state:'detached'});
    await btn.click();
    await page.evaluate(()=>changeSnap(orig,{seed:{since:12,id:90},under:{...orig.under,sent:10,top:1}}));
    await page.waitForFunction(()=>!document.querySelector('[data-compare108]'));
    assert.equal(await box.count(),0);
    assert.deepEqual(errors,[]);
    console.log('PASS',browserName,'full panel, 4 teams, 24 starts, cancel, reopen, owner, fixed preference, 4 widths, no overflow');
  }catch(e){
    console.error('Panel diagnostics',browserName,errors,requests,await page.evaluate(()=>({text:document.querySelector('#main')?.innerText.slice(0,300),label:document.querySelector('[data-compare108]')?.textContent,messages:window.__messages.map(m=>m.error||Object.keys(m)),notice:document.querySelector('.strat108')?.innerText.slice(0,160)})));
    throw e;
  }finally{await ctx.close()}
}
(async()=>{
  for(const engine of [chromium,firefox]){
    const browser=await engine.launch({headless:true});
    try{await verify(browser)}finally{await browser.close()}
  }
})().catch(e=>{console.error(e);process.exitCode=1});
