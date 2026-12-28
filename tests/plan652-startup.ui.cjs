'use strict';
// Synthetic data, exact panel boot sequence, no external requests.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const pw=require(process.env.PCP_PLAYWRIGHT||'playwright');
const root=path.resolve(process.env.PCP_PANEL652||'chrome');
const version=JSON.parse(fs.readFileSync(path.join(root,'manifest.json'),'utf8')).version;
global.self=global;require('../chrome/core.js');
const snap=PCP.slim({trainer:{id:62,since:15},adv:{chapter:3,unlocked:48,node:0,nodes:[{type:'wild',name:'Route 1'}],gifts:{},badges:{}},
  mons:[1,4,7,9,25,26,142,473,461].map((id,i)=>({id,uid:i+1,level:38+i,rank:2})),team:[1,2,3,4,5,6],mega:{},elite:{},items:{}},{});
const prefKey='pcp-queue641-'+PCP.ugOwner(snap);
const prefs={day:PCP.ugDate(),focus:'ug',limit:1,follow:true,paused:true,pins:['pick7'],skip:['pick8']};
const keep={[prefKey]:JSON.stringify(prefs),'pcp-queue641-other':JSON.stringify({...prefs,limit:2}),'pcp-ug-start':'50','pcp-eg-scope610':'allMega',
  'pcp7-test':'{"rotate":true}','pcp-order-v1-lv-endgame':'["q"]','pcp-wild-lock-queue':JSON.stringify(PCP.wildLockQueueNormalize([{ci:1,part:1,nm:'Route 1',at:50000,updatedAt:60}],null,null,null)),'other-app':'do-not-touch'};
assert.equal(JSON.parse(keep['pcp-wild-lock-queue']).items.length,1);
const stale=['pcp-bloc','pcp-giant-solo-032','pcp-ugexp','pcp-replays-33','pcp-finished94','pcpWildRareIndex_v2'];
const failures=[];
async function check(engine,browser,mode){
 const page=await browser.newPage({viewport:{width:390,height:844},timezoneId:'Asia/Shanghai'});
 page.setDefaultTimeout(6500);
 const errors=[];page.on('pageerror',e=>errors.push(e.stack?.split('\n').slice(0,4).join(' ')||e.message));
 page.on('console',m=>{if(m.type()==='error'&&!/Failed to load resource/.test(m.text()))errors.push(m.text().slice(0,120))});
 await page.route('**/*',r=>{
  const u=new URL(r.request().url()),file=path.join(root,u.pathname);
  if(u.origin==='http://localhost'&&/^\/(?:data\/)?[\w.-]+$/.test(u.pathname)&&fs.existsSync(file))return r.fulfill({path:file});
  if(r.request().resourceType()==='image')return r.fulfill({contentType:'image/svg+xml',body:'<svg xmlns="http://www.w3.org/2000/svg"/>'});
  return r.abort();
 });
 await page.addInitScript(({mode,snap,version,prefs,stale})=>{
  const set=(k,v)=>localStorage.setItem(k,v);
  set('pcp-ui-ver',mode==='upgrade'?'6.4.3':version);
  if(mode==='upgrade'){
    for(const [k,v] of Object.entries(prefs))set(k,v);
    for(const k of stale)set(k,'{}');
  }
  if(mode==='broken-json')set('pcp-snap','{"mons":[');
  if(mode==='partial')set('pcp-snap',JSON.stringify({...snap,dexShiny:undefined,mega:undefined}));
  if(mode==='roster')set('pcp-snap',JSON.stringify({...snap,mons:[null]}));
  if(mode==='progress')set('pcp-daily','{"2026-12-27":');
  if(mode==='progress-null')set('pcp-daily','null');
  if(mode==='progress-row')set('pcp-daily','{"2026-12-12":null,"2026-12-11":{"mons":"bad"}}');
  const raw=Storage.prototype.setItem;
  window.forbidden=0;
  Storage.prototype.setItem=function(k,v){
    if(k==='gachamon-save-v1')window.forbidden++;
    if(mode==='quota'&&['pcp-prev','pcp-daily','pcp-snap'].includes(k))throw new DOMException('full','QuotaExceededError');
    return raw.call(this,k,v);
  };
  window.refreshes=0;
  const store={pcpSnap:snap};
  window.failed655=[];
  const read=async keys=>{
    if(mode==='reject-read'&&![].concat(keys).includes('pcpSnap')){
      failed655.push('read');
      throw Object.assign(new Error('simulated storage read'),{name:'InvalidStateError'});
    }
    return structuredClone(store);
  };
  const write=async o=>{
    if(mode==='reject-write'){
      failed655.push('write');
      throw Object.assign(new Error('simulated storage write'),{name:'QuotaExceededError'});
    }
    return Object.assign(store,structuredClone(o));
  };
  window.browser={runtime:{id:'test',getURL:f=>location.origin+'/'+f,getManifest:()=>({version}),
    sendMessage:async x=>{if(x.pcp==='refresh-game'){window.refreshes++;if(mode==='disconnect')throw new Error('disconnected')}return {}},onMessage:{addListener(){}}},
   storage:{local:{get:read,set:write,remove:async()=>{}},onChanged:{addListener(){}}}};
 },{mode,snap,version,prefs:keep,stale});
 try{
  await page.goto('http://localhost/planner.html');await page.waitForFunction(()=>window.PCP_APP?.data()?.moves);
  await page.waitForFunction(()=>refreshes>0||document.querySelector('#main')?.innerText.includes('出错了'),null,{timeout:2400}).catch(()=>{});
  await page.waitForTimeout(170);
  const out=await page.evaluate(({prefs,stale})=>{
    const root=document.querySelector('#main');
    const bad=Object.entries(prefs).filter(([k,v])=>localStorage.getItem(k)!==v).map(([k])=>k);
    return {bad,stale:stale.filter(k=>localStorage.getItem(k)!=null),refreshes,forbidden,len:root?.innerText?.length||0,
      fail:/出错了|数据加载失败|TypeError/.test(root?.innerText),stamp:document.querySelector('#stamp')?.textContent||'',text:root?.innerText?.slice(0,60)};
  },{prefs:keep,stale});
  if(mode==='upgrade'){assert.deepEqual(out.bad,[]);assert.deepEqual(out.stale,[])}
  assert.deepEqual(errors,[]);assert.equal(out.forbidden,0);assert(out.refreshes>=1&&out.refreshes<=2,'fresh read missing or repeated');
  assert(out.len>100&&!out.fail&&out.stamp,'live panel was not restored '+JSON.stringify(out));
  if(mode.startsWith('reject-')){
    if(mode==='reject-write')await page.evaluate(()=>{
      PCP_PREF_SAVE({mini:false});PCP_MEGAQ_SAVE([]);
      if(typeof shareTasteGoal==='function')shareTasteGoal();
    });
    const lengths=[];
    for(const tab of ['candy','tower','trade','home']){
      await page.evaluate(t=>{
        const b=document.querySelector('[data-t="'+t+'"]')||document.body.appendChild(document.createElement('button'));
        b.dataset.t=t;b.click();
      },tab);
      await page.waitForTimeout(115);
      lengths.push(await page.evaluate(()=>document.querySelector('#main').innerText.length));
      if(tab==='tower')assert.equal(await page.locator('#towercard').count(),1,'tower content missing');
      if(tab==='candy')assert.match(await page.locator('#main').innerText(),/糖果工厂|糖厂|五阶培养|本次|属性|计划/);
    }
    const [fails,noWrites]=await page.evaluate(()=>[failed655.length,forbidden===0]);
    assert(fails>0&&noWrites);
    assert(lengths.every(n=>n>20),JSON.stringify(lengths));assert.deepEqual(errors,[]);
  }
  console.log('PASS',engine,mode,out.refreshes,'fresh read');
 }catch(e){failures.push([engine,mode,e.message.slice(0,165),errors.slice(0,2)])}
 finally{await page.close()}
}
(async()=>{
 for(const engine of process.argv.length>2?process.argv.slice(2):['chromium','firefox']){
  const b=await pw[engine].launch({headless:true});
  try{for(const mode of process.env.PCP_CASE652?.split(',')||['normal','upgrade','broken-json','partial','roster','progress','progress-null','progress-row','quota','disconnect','reject-read','reject-write'])await check(engine,b,mode)}
  finally{await b.close()}
 }
 if(failures.length){console.log(JSON.stringify(failures,null,1));process.exitCode=1}
})().catch(e=>{console.error(e);process.exitCode=1});
