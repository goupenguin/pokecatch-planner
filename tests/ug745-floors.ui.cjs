'use strict';
// Actual planner worker, native UI and panel UI with offline synthetic game data.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const play=require(process.env.PCP_PLAYWRIGHT||'playwright');
process.env.PCP_CLIENT||='0640';
const {selected}=require('./client673.cjs');
const {open,inject}=require('./vx633-all-teamswitch-matrix.test.cjs');
const engine=process.argv[2]||'chromium';
const shots=process.env.SHOTS715;
const sizes=[[390,844],[820,1180],[1280,800]];
function observe(){
  window.stats745={sent:0,written:0,jobs:0};
  const post=Worker.prototype.postMessage,put=Storage.prototype.setItem;
  Worker.prototype.postMessage=function(m,...a){
    if(m?.jobs?.some(q=>q.job?.k==='ugday'))stats745.jobs++;
    return post.call(this,m,...a);
  };
  Storage.prototype.setItem=function(k,v){
    if(k==='gachamon-save-v1')stats745.written++;
    return put.call(this,k,v);
  };
  document.addEventListener('click',e=>{if(e.target.closest?.('[data-ug-go],[data-batch8]'))stats745.sent++},true);
}
async function check(p,kind){
  const card=p.locator('[data-ug-floor745="0"]').first();
  const control=name=>card.locator('[data-ug-page745="'+name+'"]');
  const row=card.locator('[data-ug-layer745]');
  const read=()=>row.evaluateAll(r=>r.map(e=>+e.dataset.ugLayer745));
  await control('toggle').waitFor({timeout:25000});
  const stats=await p.evaluate(()=>({...stats745}));
  assert.equal(await row.count(),0);
  for(const [width,height] of sizes){
    await p.setViewportSize({width,height});await p.waitForTimeout(220);
    await control('toggle').tap();
    await row.first().waitFor({timeout:4500});
    const a=await read();assert(a.length&&a.length<=10);
    if(await control('first').count())await control('first').tap();
    const b=await read();assert.equal(b.length,10);
    await control('next').tap();
    const c=await read();assert.equal(c[0],b[0]+10);
    await control('prev').tap();assert.deepEqual(await read(),b);
    if(await control('focus').count())await control('focus').tap();
    await p.waitForTimeout(150);
    const view=await card.evaluate(box=>{
      const list=box.querySelector('[data-ug-list745]'),btn=box.querySelector('[data-ug-page745=toggle]');
      const rect=btn.getBoundingClientRect();
      return {overflow:list.scrollWidth-list.clientWidth,height:rect.height,visible:rect.y>=0&&rect.y<=innerHeight,
        images:list.querySelectorAll('img').length,generated:PCC.ugPathStats252.generated};
    });
    console.log(kind,width,JSON.stringify(view),a[0],b[0]);
    assert(view.overflow<=2&&view.height>=36&&view.images>0);
    if(shots){fs.mkdirSync(shots,{recursive:true});await p.screenshot({path:path.join(shots,'ug745-floors-'+engine+'-'+kind+'-'+width+'.png')})}
    await control('toggle').tap();assert.equal(await row.count(),0);
    const count=await p.evaluate(()=>PCC.ugPathStats252.generated);
    await control('toggle').tap();assert.deepEqual(await read(),a);
    assert.equal(await p.evaluate(()=>PCC.ugPathStats252.generated),count,'no duplicate map generation');
    await control('toggle').tap();assert.equal(await row.count(),0);
  }
  assert.deepEqual(await p.evaluate(()=>stats745),stats);
  assert.deepEqual(p.errors,[]);
}
async function native(browser){
  const p=await open(browser,390,844);
  p.setDefaultTimeout(25000);
  try{
    await p.evaluate(observe);
    await p.evaluate(hash=>{
      const a=client633,G=a.Game,S=G.S;
      const script=document.createElement('script');script.type='application/json';script.src='/bundle/app.'+hash+'.js';document.head.append(script);
      S.eventTeams={};S.under.sent=7;S.under.n=2;
      S.mons.forEach((m,i)=>Object.assign(m,{level:i<10?1:98,rank:i<10?0:3,xp:0}));
      Object.assign(S.mons[10],{id:493,reg:'sinnoh'});
      Object.assign(S.mons[11],{id:49302,reg:'sinnoh'});
      void a.Adventure.state;
      a.Cloud.friends.test?.([]);window.Cloud={friends:{list:[],loaded:true,isTest:true}};
      window.Game=G;window.screen633='underground';
      document.querySelector('#screen-raid').classList.remove('active');
      document.querySelector('#screen-underground').classList.add('active');
      a.App.refresh=()=>a.Screens.underground.render();
      a.Screens.underground.enter();a.Screens.underground.render();
      G.save();
    },selected.hash.slice(0,10));
    await inject(p,s=>s.replace('function publishSnapshot(force=false){',`
      window.publish745=()=>publishSnapshot(true);
      // Simulate the gap between a new read-only snapshot and the next paint.
      window.stale745=()=>{
        const original=saveSnapshot,box=document.querySelector('[data-ug-floor745="0"]');
        const toggle=box.querySelector('[data-ug-page745=toggle]'),list=box.querySelector('[data-ug-list745]');
        const test=patch=>{
          try{saveSnapshot={...original,...patch};toggle.click()}
          finally{saveSnapshot=original}
          const blocked=!list.hidden&&list.textContent.length>0&&!list.querySelector('[data-ug-layer745]');
          toggle.click();return blocked;
        };
        const u=original.under;
        return [test({seed:{...original.seed,id:'other'}}),test({under:{...u,next:[]}}),
          test({under:{...u,seq:u.seq+1}}),test({eggServer:true})];
      };
      function publishSnapshot(force=false){`));
    const toggle=p.locator('[data-pcp-ug-toggle]');await toggle.waitFor();
    if(!await p.evaluate(()=>stats745.jobs))await toggle.click();
    await p.waitForFunction(()=>/路线详情|收起详情/.test(document.querySelector('[data-pcp-ug-toggle]')?.textContent));
    if(await toggle.textContent()==='路线详情')await toggle.click();
    await check(p,'native');
    assert.deepEqual(await p.evaluate(()=>stale745()),[true,true,true,true]);
    return await p.evaluate(()=>{publish745();return store633.pcpSnap});
  }catch(e){console.error(await p.evaluate(()=>[document.querySelector('[data-pcp-ug-route]')?.innerText?.slice(0,1000),stats745]));throw e}
  finally{await p.close()}
}
async function panel(browser,s){
  const origin='https://planner.test';
  const p=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,serviceWorkers:'block'});
  p.errors=[];p.on('pageerror',e=>{p.errors.push(e.message);console.error(e.message)});
  p.setDefaultTimeout(25000);
  try{
    await p.route('**/*',route=>{
      const u=new URL(route.request().url()),file=path.join(__dirname,'../chrome',u.pathname);
      if(u.origin===origin&&/^\/(?:data\/)?[\w.-]+\.(?:js|css|html|json)$/.test(u.pathname)&&fs.existsSync(file))return route.fulfill({path:file});
      return route.abort();
    });
    await p.addInitScript(observe);
    await p.addInitScript(()=>{
      const store={};
      window.chrome={runtime:{getURL:u=>location.origin+'/'+u,onMessage:{addListener(){}},sendMessage:(m,cb)=>cb?.({})},
        storage:{local:{get:(k,cb)=>cb?.(Object.fromEntries([].concat(k||[]).map(v=>[v,store[v]]))),
          set:(data,cb)=>{Object.assign(store,data);cb?.()},remove:(k,cb)=>cb?.()},onChanged:{addListener(){}}}};
    });
    await p.goto(origin+'/planner.html');await p.waitForFunction(()=>!!window.PCP_APP?.setSnap);
    await p.evaluate(s=>{s.readAt=Date.now();PCP_APP.setSnap(s,'live572')},s);
    await p.getByRole('button',{name:'地下派遣',exact:true}).click();
    await p.waitForFunction(()=>stats745.jobs>0&&!PCP_CACHE.progress().running);
    await check(p,'panel');
  }catch(e){console.error(await p.evaluate(()=>[document.querySelector('#main')?.innerText?.slice(0,1200),stats745]));throw e}
  finally{await p.close()}
}
(async()=>{
  const browser=await play[engine].launch({headless:true});
  try{const s=await native(browser);await panel(browser,s);console.log('PASS',selected.hash.slice(0,10),engine)}
  finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
