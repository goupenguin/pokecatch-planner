'use strict';
// Real planner with an isolated in-memory trainer and local files only.
const assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs');
const play=require(process.env.PCP_PLAYWRIGHT||'playwright');
const file=p=>path.resolve(__dirname,'../chrome',p),origin='https://planner.test';
const log=process.env.PCP_QA_671;
const mons=[248,473,461,464,471,131,94,68].map((i,j)=>({i,l:95,r:5,s:1,w:j===1?'candy':'box',u:'a'+j,link89:true}));
const others=mons.map((m,i)=>({...m,u:'b'+i,w:'box',link89:false}));
const preset=mons.slice(0,6).map(m=>m.u);
const raw={v:1,seed:{id:6701,since:88},mons:[...mons,...others,{i:143,u:'pension',w:'pension',link89:true,l:70,r:2}],
  items:{},elite:{},team:others.slice(0,6).map(x=>x.u),story:{chapter:101,unlocked:101,badges:[]},
  eventTeams:{'zone:243':preset,'zone:150':others.slice(0,6).map(m=>m.u)},under:{slots:[],next:[],shown:[]},
  candy:{run:{mons:['a1']}},linkSide:'from',league89:{link:'johto'},towerInput:{to:'johto'},
  dexShiny:[],dexCaught:[],mega:{g:{},s:{}}};
async function run(browser){
  const name=browser.browserType().name(),errors=[];
  const ctx=await browser.newContext({viewport:{width:390,height:844},serviceWorkers:'block'});
  await ctx.route('**/*',route=>{
    const u=new URL(route.request().url()),p=u.pathname.slice(1);
    if(u.origin===origin&&/^(?:data\/)?[\w.-]+\.(?:js|css|html|json)$/.test(p)&&fs.existsSync(file(p)))return route.fulfill({path:file(p)});
    if(route.request().resourceType()==='image')return route.fulfill({contentType:'image/svg+xml',body:'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 30 30"><circle cx="15" cy="15" r="12" fill="#5acaca"/></svg>'});
    return route.abort();
  });
  await ctx.addInitScript(()=>{
    window.chrome=window.browser={runtime:{getURL:p=>location.origin+'/'+p,getManifest:()=>({version:'1'}),
      onMessage:{addListener(){}},sendMessage:async()=>({})},
      storage:{local:{get:async()=>({}),set:async()=>{},remove:async()=>{}},onChanged:{addListener(){}}}};
  });
  const p=await ctx.newPage();
  p.setDefaultTimeout(20000);
  p.on('pageerror',e=>errors.push(e.message));
  try{
    await p.goto(origin+'/planner.html');
    await p.waitForFunction(()=>window.PCP_APP?.data()?.species);
    await p.evaluate(s=>{
      const ids=[376,530,385,483,6,3,9,149,248,70061,130,68,212,230,373,386];
      const list=[false,true].flatMap(side=>ids.map((i,j)=>({i,u:(side?'a':'b')+j,x:0,w:side&&j===1?'candy':'box',l:side?87:100,r:side?3:5,s:0,link89:side})));
      s.mons=list.filter(m=>m.u!=='a0');s.under.day=PCP.ugDate();s.readAt=Date.now();
      s.league89.link=s.towerInput.to='kalos';
      window.test671=s;
      PCP_APP.setSnap(structuredClone(s),'test671');
    },raw);
    await p.click('#tabs button[data-t="raids"]');
    const fold=p.locator('details[data-fold="diancie108"]'),output=p.locator('[data-result108]');
    // The comparison is mounted by the outer fold when the player opens it.
    for(const key of ['raidRules86','diancie108']){
      const d=p.locator('details[data-fold="'+key+'"]');
      await d.waitFor({state:'attached'});
      if(!await d.evaluate(el=>el.open))await d.locator(':scope > summary').click();
      await p.locator('details[open][data-fold="'+key+'"]').waitFor();
    }
    await p.click('[data-diancie103]');
    await p.waitForFunction(()=>document.querySelector('[data-result108]')?.textContent.includes('另一地区'));
    assert.equal(await output.locator('section').count(),5);
    assert.match(await output.innerText(),/87 级/);
    assert.match(await output.innerText(),/现在 \d+ 只，练满后 \d+ 只/);
    assert.doesNotMatch(await output.innerText(),/0 → 0\/8/);
    assert.doesNotMatch(await output.innerText(),/100 级|外出/);
    const first=output.locator('section details').first();
    await first.locator('summary').click();
    assert.equal(await first.locator('p').count(),10);
    for(const [width,height] of [[390,844],[820,1180],[1280,800]]){
      await p.setViewportSize({width,height});
      await fold.evaluate(el=>{
        el.scrollIntoView({block:'start'});
        const top=document.querySelector('#tabs')?.closest('header')?.getBoundingClientRect().bottom||0;
        window.scrollBy(0,-Math.max(top,innerWidth>=680?260:12));
      });
      const clip=await fold.evaluate(d=>[d,...d.querySelectorAll('section,p,b,details,summary,button')].filter(n=>n.clientWidth&&n.scrollWidth>n.clientWidth+1).map(n=>n.tagName+' '+n.scrollWidth+'/'+n.clientWidth));
      assert.deepEqual(clip,[],name+' '+width);
      if(log){
        fs.mkdirSync(log,{recursive:true});
        await p.screenshot({path:path.join(log,'pairs-'+name+'-'+width+'.png')});
      }
    }
    await p.evaluate(()=>{
      const s=structuredClone(test671);s.league89.link=s.towerInput.to='johto';
      PCP_APP.setSnap(s,'test671');
    });
    await p.waitForFunction(()=>!document.querySelector('[data-result108]')?.textContent.includes('另一地区'));
    assert.equal(await output.locator('section').count(),0);
    assert.equal(await p.locator('[data-diancie103]').textContent(),'比较六人队');
    await p.click('[data-diancie103]');
    await p.waitForFunction(()=>document.querySelectorAll('[data-result108] section').length===5);
    assert.doesNotMatch(await output.innerText(),/另一地区|87 级/);
    assert.match(await output.innerText(),/100 级/);
    assert.deepEqual(errors,[]);
    console.log('PASS PLAN671',name,'3 sizes, training cost, five pairs, eight targets, changed region cleared stale results');
  }catch(e){console.error(errors.slice(0,4),await p.evaluate(()=>document.querySelector('[data-result108]')?.innerText.slice(0,330)));throw e}
  finally{await ctx.close()}
}
(async()=>{
  for(const name of ['chromium','firefox']){
    const browser=await play[name].launch({headless:true});
    try{await run(browser)}finally{await browser.close()}
  }
})().catch(e=>{console.error(e);process.exitCode=1});
