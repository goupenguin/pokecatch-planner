'use strict';
// Real planner with an isolated in-memory trainer and local files only.
const assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs');
const play=require(process.env.PCP_PLAYWRIGHT||'playwright');
const file=p=>path.resolve(__dirname,'../chrome',p),origin='https://planner.test';
const log=process.env.PCP_QA_670;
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
  p.setDefaultTimeout(16000);
  p.on('pageerror',e=>errors.push(e.message));
  const pick=p.locator('[data-bc584-pick="0"]'),boss=p.locator('#bc584-boss'),hint=p.locator('#bc670-region');
  const expected=mon=>mon.map(m=>'own:'+m.u);
  const options=()=>pick.locator('option[value^="own:"]').evaluateAll(all=>all.map(x=>x.value));
  const selected=()=>p.evaluate(()=>PCBossCalc584._state.slots.map(m=>m?.uid||''));
  try{
    await p.goto(origin+'/planner.html');
    await p.waitForFunction(()=>window.PCP_APP?.data()?.species);
    await p.evaluate(s=>{
      s.readAt=Date.now();s.under.day=PCP.ugDate();window.test670=s;
      window.send670=(change={})=>PCP_APP.setSnap({...structuredClone(s),...change},'test670');
      send670();
    },raw);
    await p.click('#tabs button[data-t="raids"]');
    await p.click('.hub-nav567 button[data-t="bosscalc"]');
    await boss.selectOption('243');
    assert.deepEqual(await selected(),preset);
    assert.deepEqual(await options(),expected(mons));
    assert.equal(await hint.innerText(),'这场只能选城都的队员。');
    await boss.selectOption('150');
    assert.deepEqual(await options(),expected(others));
    assert.equal(await hint.innerText(),'这场不能选城都的队员。');
    await boss.selectOption('243');
    await pick.selectOption('own:a6');
    await p.selectOption('[data-bc584-rk="0"]','3');
    const sameOption=await pick.locator('option[value="own:a5"]').elementHandle();
    await p.evaluate(()=>send670({mons:test670.mons.map(m=>({...m,x:100}))}));
    assert(await sameOption.evaluate(el=>el.isConnected),'XP alone must not replace six lists');
    await p.evaluate(()=>send670({linkSide:'to',under:{...test670.under,slots:[{mons:['a7']}]}}));
    assert.deepEqual(await options(),expected(mons.slice(0,7)),'unselected member went underground');
    assert.equal(await p.inputValue('[data-bc584-rk="0"]'),'3');
    assert.equal(await pick.inputValue(),'own:a6');
    await p.evaluate(()=>send670({under:{...test670.under,slots:[{mons:['a6']}]}}));
    assert.deepEqual(await selected(),['',...preset.slice(1)]);
    assert.equal(await p.locator('[data-bc584-act="sizes"]').count(),0,'no size comparison in a roaming encounter');
    await p.selectOption('#bc584-mode','elite1');
    await p.click('[data-bc584-act="sizes"]');
    await p.locator('#bc667-host .bc667-error').waitFor();
    await p.evaluate(()=>send670());
    assert.deepEqual(await options(),expected(mons));
    await p.click('[data-bc584-act="fill-saved"]');
    assert.deepEqual(await selected(),preset);
    await p.click('[data-bc584-act="fill-rec"]');
    const actual=await selected();
    assert.equal(actual.length,6);
    assert(actual.every(x=>x.startsWith('a')));
    await p.click('[data-bc584-act="fill-saved"]');
    assert.doesNotMatch(await p.locator('.bc584-meta').innerText(),/\d+ms/);
    for(const [width,height] of [[390,844],[820,1180],[1280,800],[320,844],[640,390]]){
      await p.setViewportSize({width,height});
      await hint.evaluate(el=>el.scrollIntoView({block:'center'}));
      const overflow=await p.evaluate(()=>[document.documentElement,...document.querySelectorAll('#bc584-root,#bc584-grid,.bc584-slot,.bc584-pick-row,#bc670-region')].filter(el=>el.clientWidth&&el.scrollWidth>el.clientWidth+1).map(el=>[el.className,el.scrollWidth,el.clientWidth]));
      assert.deepEqual(overflow,[],name+' '+width+' '+JSON.stringify(overflow));
      if(log){fs.mkdirSync(log,{recursive:true});await p.screenshot({path:path.join(log,'roster-'+name+'-'+width+'.png')})}
    }
    await p.evaluate(()=>send670({league89:{link:'kalos'},towerInput:{to:'kalos'}}));
    assert.deepEqual(await options(),expected(others));
    assert.deepEqual(await selected(),Array(6).fill(''));
    assert.equal(await hint.innerText(),'这场不能选卡洛斯的队员。');
    assert.deepEqual(errors,[]);
    console.log('PASS PLAN670',name,'5 sizes, changing boss and linked region, manual/recommended/saved, occupied, returned, edit and comparison');
  }catch(e){console.error(errors.slice(0,4));throw e}finally{await ctx.close()}
}
(async()=>{
  for(const name of ['chromium','firefox']){
    const browser=await play[name].launch({headless:true});
    try{await run(browser)}finally{await browser.close()}
  }
})().catch(e=>{console.error(e);process.exitCode=1});
