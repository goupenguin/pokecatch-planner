'use strict';
// Offline client shell, production panel and worker, synthetic profile only.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const play=require(process.env.PCP_PLAYWRIGHT||'playwright');
process.env.PCP_CLIENT||='0640';
const {selected}=require('./client673.cjs');
const {open,inject}=require('./vx633-all-teamswitch-matrix.test.cjs');
const engine=process.argv[2]||'chromium',origin='https://planner.test',shots=process.env.SHOTS715;
async function synthetic(browser){
  const p=await open(browser,390,844);
  try{
    await p.evaluate(hash=>{
      const tag=document.createElement('script');tag.type='application/json';tag.src='/bundle/app.'+hash+'.js';document.head.append(tag);
      const G=client633.Game;
      Object.assign(G.S.under,{extra:3,sent:6,next:['dark','crystal','volcanic','frozen']});
      G.S.eventTeams={};G.save();
    },selected.hash.slice(0,10));
    await inject(p);
    const s=await p.evaluate(()=>test633.snapshot());
    assert.equal(s.under.next.length,4);assert(s.localUnder689);
    return s;
  }finally{await p.close()}
}
async function panel(browser,s){
  const p=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,serviceWorkers:'block'});
  const errors=[];p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(17000);
  try{
    await p.route('**/*',route=>{
      const u=new URL(route.request().url()),file=path.join(__dirname,'../chrome',u.pathname);
      if(u.origin===origin&&/^\/(?:data\/)?[\w.-]+\.(?:js|css|html|json)$/.test(u.pathname)&&fs.existsSync(file))return route.fulfill({path:file});
      return route.abort();
    });
    await p.addInitScript(()=>{
      const store={};
      window.chrome={runtime:{getURL:u=>location.origin+'/'+u,onMessage:{addListener(){}},sendMessage:(m,cb)=>cb?.({})},
        storage:{local:{get:(k,cb)=>cb?.(Object.fromEntries([].concat(k||[]).map(v=>[v,store[v]]))),
          set:(data,cb)=>{Object.assign(store,data);cb?.()},remove:(k,cb)=>cb?.()},onChanged:{addListener(){}}}};
    });
    await p.goto(origin+'/planner.html');await p.waitForFunction(()=>!!window.PCP_APP?.setSnap);
    const set=async(tag,patch={},under={})=>p.evaluate(s=>{
      s.readAt=Date.now();PCP_APP.setSnap(s,'live572');
    },{...s,...patch,_sig:tag,_calcSig:tag,under:{...s.under,...under}});
    await set('idle');
    await p.getByRole('button',{name:'地下派遣',exact:true}).click();
    const forecast=p.locator('[data-ug-theme-state745]');
    await forecast.waitFor();
    await p.waitForFunction(()=>!PCP_CACHE.progress().running);
    for(const [width,height] of [[390,844],[820,1180],[1280,800]]){
      await p.setViewportSize({width,height});await p.waitForTimeout(200);
      await forecast.evaluate(el=>el.scrollIntoView({block:'center'}));
      const state=await forecast.evaluate(el=>{
        const rect=el.getBoundingClientRect(),bays=[...el.querySelectorAll('[data-ug-theme745]')];
        return {slots:bays.map(b=>b.dataset.ugTheme745),bounds:rect.left>=0&&rect.right<=innerWidth+1&&rect.top>=0&&rect.bottom<=innerHeight,
          overflow:el.scrollWidth-el.clientWidth,groups:el.querySelectorAll('[data-ug-theme-pool745]').length,
          text:el.innerText};
      });
      assert.equal(state.groups,1);assert.deepEqual(state.slots,['0','1','2','3']);
      assert(state.bounds&&state.overflow<=1);assert.match(state.text,/12\.5%/);
      assert.match(state.text,/若先派 4 号位/);
      console.log('PASS',engine,width,state.slots.join(','),state.groups,state.overflow);
      if(shots){fs.mkdirSync(shots,{recursive:true});await p.screenshot({path:path.join(shots,'ug745-theme-'+engine+'-'+width+'.png')})}
    }
    await set('mixed',{}, {next:[null,'crystal','crystal','frozen'],slots:[{bay:3,theme:'ancient',mons:[],end:Date.now()+60000}]});
    await p.getByText(/重抽重复地图/).first().waitFor();const mixed=await forecast.innerText();
    assert.match(mixed,/先领回 4 号位/);assert.match(mixed,/尚未揭晓/);
    await set('server',{localUnder689:false,eggServer:true});
    await p.locator('[data-ug-theme-state745="server"]').waitFor();
    assert.match(await forecast.innerText(),/服务器/);assert.equal(await forecast.locator('[data-ug-theme745]').count(),4);
    await set('unverified',{localUnder689:false,eggServer:false});
    await p.locator('[data-ug-theme-state745="unknown"]').waitFor();
    assert.equal(await forecast.locator('[data-ug-theme745]').count(),0);
    assert.deepEqual(errors,[]);console.log('PASS',selected.hash.slice(0,10),engine,'mixed, server, unknown');
  }catch(e){
    console.error(errors,await p.locator('[data-ug-theme-state745]').allTextContents());throw e;
  }finally{await p.close()}
}
(async()=>{
  const browser=await play[engine].launch({headless:true});
  try{const s=await synthetic(browser);await panel(browser,s)}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
