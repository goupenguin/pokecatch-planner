'use strict';
// Public client and production workers in isolated, offline browser contexts.
// Preference storage is emulated. All local game profiles are synthetic.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const play=require(process.env.PCP_PLAYWRIGHT||'playwright');
process.env.PCP_CLIENT||='0640';
const {selected}=require('./client673.cjs');
const {open,inject}=require('./vx633-all-teamswitch-matrix.test.cjs');
const engine=process.argv[2]||'chromium',shots=process.env.SHOTS715;
const sizes=[[390,844],[820,1180],[1280,800]];
function watch(){
  window.audit745={writes:0,sends:0,jobs:[],results:[]};
  const post=Worker.prototype.postMessage,put=Storage.prototype.setItem,seen=new WeakSet();
  Worker.prototype.postMessage=function(m,...a){
    if(m?.jobs?.some(q=>q.job?.k==='ugday')){
      audit745.jobs.push([m.snap?.ugGoal,m.snap?.ugGem745]);
      if(!seen.has(this)){
        seen.add(this);
        this.addEventListener('message',({data:d})=>{
          if(d?.t==='done'&&d.res?.route)audit745.results.push([d.res.goal,d.res.gem745?.type,d.res.gem745?.state]);
        },true);
      }
    }
    return post.call(this,m,...a);
  };
  Storage.prototype.setItem=function(k,v){
    if(k==='gachamon-save-v1')audit745.writes++;
    return put.call(this,k,v);
  };
  document.addEventListener('click',e=>{if(e.target.closest?.('[data-ug-go],[data-batch8]'))audit745.sends++},true);
}
async function native(browser,prefs={},isolateView=false){
  const p=await open(browser,390,844);
  p.setDefaultTimeout(16500);
  await p.evaluate(({hash,prefs})=>{
    const a=client633,G=a.Game,S=G.S;
    const tag=document.createElement('script');tag.type='application/json';tag.src='/bundle/app.'+hash+'.js';document.head.append(tag);
    S.eventTeams={};
    Object.assign(S.under,{sent:7,n:2,opened:[0,0,0,0,0],geodes:[0,0,0,0,0]});
    S.mons.forEach((m,i)=>Object.assign(m,{level:i<10?1:98,rank:i<10?0:3,xp:0}));
    Object.assign(S.mons[10],{id:493,reg:'sinnoh'});Object.assign(S.mons[11],{id:49302,reg:'sinnoh'});
    void a.Adventure.state;
    a.Cloud.friends.test?.([]);window.Cloud={friends:{list:[],loaded:true,isTest:true}};
    window.Game=G;window.screen633='underground';
    document.querySelector('#screen-raid').classList.remove('active');
    document.querySelector('#screen-underground').classList.add('active');
    a.App.refresh=()=>a.Screens.underground.render();
    a.Screens.underground.enter();a.Screens.underground.render();
    G.save();Object.assign(store633,prefs);
    window.initial745=localStorage.getItem(a.CONFIG.SAVE_KEY);
  },{hash:selected.hash.slice(0,10),prefs});
  await p.evaluate(watch);
  await inject(p,s=>{
    const code=s.replace('function publishSnapshot(force=false){','window.publish745=()=>publishSnapshot(true);function publishSnapshot(force=false){');
    if(!isolateView)return code;
    // In Firefox the extension shares a content-script global across files
    // without exposing the shared view to the game's own window.
    return `((PCInvestView)=>{
      delete window.PCInvestView;
      const globalThis=new Proxy(window,{get:(w,key)=>key==='PCInvestView'?PCInvestView:w[key]});
      ${code}
    })(window.PCInvestView);`;
  });
  return p;
}
async function panel(browser,s,prefs={}){
  const origin='https://planner.test';
  const p=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,serviceWorkers:'block'});
  p.errors=[];p.on('pageerror',e=>p.errors.push(e.message));p.setDefaultTimeout(16500);
  await p.route('**/*',route=>{
    const u=new URL(route.request().url()),file=path.join(__dirname,'../chrome',u.pathname);
    if(u.origin===origin&&/^\/(?:data\/)?[\w.-]+\.(?:js|css|html|json)$/.test(u.pathname)&&fs.existsSync(file))return route.fulfill({path:file});
    return route.abort();
  });
  await p.addInitScript(watch);
  await p.addInitScript(prefs=>{
    const store=window.store633={...prefs,...JSON.parse(sessionStorage.getItem('test.prefs745')||'{}')},changes=new Set();
    window.chrome={runtime:{getURL:u=>location.origin+'/'+u,onMessage:{addListener(){}},sendMessage:(m,cb)=>cb?.({})},
      storage:{local:{get:(k,cb)=>cb?.(Object.fromEntries([].concat(k||[]).map(v=>[v,store[v]]))),
        set:(data,cb)=>{
          Object.assign(store,data);
          if('pcpUgGoal' in data||'pcpUgGem745' in data)
            sessionStorage.setItem('test.prefs745',JSON.stringify({pcpUgGoal:store.pcpUgGoal,pcpUgGem745:store.pcpUgGem745}));
          cb?.();for(const f of changes)f(Object.fromEntries(Object.entries(data).map(([k,newValue])=>[k,{newValue}])),'local');
        },
        remove:(k,cb)=>cb?.()},onChanged:{addListener:f=>changes.add(f)}}};
  },prefs);
  await p.goto(origin+'/planner.html');await enterPanel(p,s);
  return p;
}
async function enterPanel(p,s){
  await p.waitForFunction(()=>!!window.PCP_APP?.setSnap);
  await p.evaluate(s=>{s.readAt=Date.now();PCP_APP.setSnap(s,'live572')},s);
  await p.getByRole('button',{name:'地下派遣',exact:true}).click();
}
const note='[data-ug-gem-note745]';
async function check(p,kind,restored=false,s=null){
  const game=kind==='native',gemSelector=game?'[data-ug-gem745]':'#ug-gem745',gem=p.locator(gemSelector);
  const root=game?'[data-pcp-maximize]':'.ug-goals',goal=p.locator(game?'[data-ug-goal-sel]':'[data-ug-goal=mega]');
  const choose=value=>game?goal.selectOption(value):p.locator('[data-ug-goal='+value+']').tap();
  const getPrefs=()=>p.evaluate(()=>({pcpUgGoal:store633.pcpUgGoal,pcpUgGem745:store633.pcpUgGem745}));
  const saved=async value=>p.waitForFunction(value=>store633.pcpUgGem745===value,value);
  const text=()=>p.locator(note+':visible').allTextContents().then(a=>a.join(''));
  const wait=async (type,state)=>{
    await p.waitForFunction(({type,state})=>audit745.results.some(([g,t,s])=>g==='mega'&&t===type&&s===state),{type,state});
    await p.waitForFunction(({type,state})=>{
      const n=document.querySelector('[data-ug-gem-note745]');
      return n&&!n.hidden&&n.textContent.includes((type==='dragon'?'龙':'毒')+'系至尊宝石')&&
        !/计算后看|未核实/.test(n.textContent)&&n.textContent.includes('不在地下奖池')===(state==='other');
    },{type,state});
  };
  try{
    await goal.waitFor();
    if(restored){
      await gem.waitFor();assert.equal(await gem.inputValue(),'dragon');
      if(game)assert.equal(await goal.inputValue(),'mega');else assert.equal(await goal.getAttribute('aria-pressed'),'true');
      assert.deepEqual(await getPrefs(),{pcpUgGoal:'mega',pcpUgGem745:'dragon'});
      return;
    }
    assert(!await gem.isVisible());
    assert.match(await goal.evaluate(el=>el.tagName==='SELECT'?el.querySelector('[value="mega"]').textContent:el.textContent),/至尊晶洞/);
    await choose('mega');await gem.waitFor();
    assert.equal(await gem.inputValue(),'');
    assert.match(await gem.locator('option[value=""]').textContent(),/不限属性/);
    await gem.selectOption('dragon');
    await saved('dragon');await wait('dragon','local');
    const dragon=await getPrefs();
    assert.deepEqual(dragon,{pcpUgGoal:'mega',pcpUgGem745:'dragon'});
    if(game){
      assert.deepEqual(await p.evaluate(()=>audit745.jobs[0]),['mega','dragon']);
      assert.equal(await p.locator('[data-ug-recheck739]').textContent(),'重算');
      assert.match(await p.locator('[data-pcp-ug-toggle]').textContent(),/路线详情|收起详情/);
    }else{
      assert.equal(await goal.getAttribute('aria-pressed'),'true');
      assert.equal(await p.locator('[data-ug-goal=legend]').getAttribute('aria-pressed'),'false');
    }
    console.log(kind,'dragon',await text(),JSON.stringify(await p.evaluate(()=>audit745)));
    for(const [width,height] of sizes){
      await p.setViewportSize({width,height});await p.waitForTimeout(180);
      await gem.evaluate(el=>el.scrollIntoView({block:'center'}));
      const v=await gem.evaluate((el,root)=>{
        const box=document.querySelector(root),r=el.getBoundingClientRect(),q=box.getBoundingClientRect();
        const note=document.querySelector('[data-ug-gem-note745]');
        const hit=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);
        return {width:Math.round(r.width),height:Math.round(r.height),visible:hit===el||el.contains(hit),
          bounds:q.left>=-1&&q.right<=innerWidth+1&&r.left>=0&&r.right<=innerWidth+1,
          overflow:Math.max(box.scrollWidth-box.clientWidth,note.scrollWidth-note.clientWidth),
          labels:el.parentElement.innerText.slice(0,12)};
      },root);
      console.log(kind,width,v);
      if(shots){fs.mkdirSync(shots,{recursive:true});await p.screenshot({path:path.join(shots,'ug745-target-'+engine+'-'+kind+'-'+width+'.png')})}
      assert(v.visible&&v.bounds&&v.width>=60&&v.height>=26&&v.overflow<=2);
      assert.match(v.labels,/优先属性/);
    }
    if(!game){
      assert.deepEqual(await p.evaluate(()=>[audit745.writes,audit745.sends]),[0,0]);
      await p.reload();await enterPanel(p,s);await gem.waitFor();
      assert.equal(await gem.inputValue(),'dragon');assert.deepEqual(await getPrefs(),dragon);
      await wait('dragon','local');
    }
    await choose('legend');await gem.waitFor({state:'hidden'});
    assert.equal(await text(),'');
    assert.deepEqual(await getPrefs(),{pcpUgGoal:'legend',pcpUgGem745:'dragon'});
    await choose('mega');await gem.waitFor();assert.equal(await gem.inputValue(),'dragon');
    await gem.selectOption('poison');await saved('poison');
    assert.doesNotMatch(await text(),/龙系/);
    await wait('poison',selected.version==='0.6.421'?'local':'other');
    console.log(kind,'poison',await text());
    await gem.selectOption('');await saved('');
    assert.equal(await text(),'');
    assert.equal(await gem.inputValue(),'');
    await p.waitForFunction(()=>audit745.results.some(([g,t])=>g==='mega'&&!t));
    const stats=await p.evaluate(()=>audit745);
    assert.equal(stats.sends,0);assert.equal(stats.writes,0);assert.deepEqual(p.errors,[]);
    if(game)assert(await p.evaluate(()=>initial745===localStorage.getItem(client633.CONFIG.SAVE_KEY)));
    console.log('PASS',kind,engine,stats);
    return dragon;
  }catch(e){console.error(kind,engine,p.errors,await p.evaluate(()=>[audit745,store633.pcpUgGoal,store633.pcpUgGem745,
    document.querySelector('[data-ug-gem-note745]')?.textContent,document.querySelector('[data-pcp-ug-toggle]')?.textContent]));throw e}
}
module.exports={native,panel};
if(require.main===module)(async()=>{
  const browser=await play[engine].launch({headless:true});
  try{
    const game=await native(browser);
    const s=await game.evaluate(()=>{publish745();return store633.pcpSnap});
    const prefs=await check(game,'native');await game.close();
    const reload=await native(browser,prefs);await check(reload,'native',true);await reload.close();
    const page=await panel(browser,s);
    await check(page,'panel',false,s);await page.close();
    console.log('PASS',selected.hash.slice(0,10),engine,'reload preferences, zero game writes');
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
