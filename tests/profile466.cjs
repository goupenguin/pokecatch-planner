'use strict';
// node tests/profile466.cjs [unpacked directory] [milliseconds per steady phase]
// Fresh Chromium context. Only synthetic data and intercepted local assets.
const fs=require('node:fs'), path=require('node:path'), assert=require('node:assert/strict');
const root=path.resolve(process.argv[2]||path.join(__dirname,'../chrome'));
const ms=Number(process.argv[3]||6000);
assert(Number.isSafeInteger(ms)&&ms>=2000&&ms<=120000);
const manifest=JSON.parse(fs.readFileSync(path.join(root,'manifest.json'),'utf8'));
const {chromium}=require(process.env.PCP_PLAYWRIGHT||'playwright');
const origin='https://profile466.invalid';
async function run(browser){
 const page=await browser.newPage({viewport:{width:390,height:844},userAgent:'Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/132.0 Mobile Safari/537.36',isMobile:true,hasTouch:true,serviceWorkers:'block'});
 const errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 await page.route('**/*',route=>{
  const u=new URL(route.request().url()),p=u.pathname;
  if(u.origin!==origin)return route.abort();
  if(p==='/')return route.fulfill({contentType:'text/html',body:'<!doctype html><meta name="viewport" content="width=device-width"><body></body>'});
  if(/^\/(data\/)?[\w.-]+\.(js|css|json)$/.test(p)&&fs.existsSync(path.join(root,p)))return route.fulfill({path:path.join(root,p)});
  return route.abort();
 });
 await page.goto(origin);
 await page.evaluate(({ms,version})=>{
 const sub=[],store={};window.setup407=store;
 window.browser={runtime:{id:'simulation',getURL:x=>location.origin+'/'+x,getManifest:()=>({version}),sendMessage:async()=>({}),onMessage:{addListener(){}}},storage:{onChanged:{addListener(f){sub.push(f)}},local:{get:async k=>Object.fromEntries([].concat(k).map(key=>[key,store[key]])),set:async values=>{Object.assign(store,values);for(const f of sub)f(Object.fromEntries(Object.entries(values).map(([k,v])=>[k,{newValue:v}])),'local')},remove:async()=>{}}}};
 const day=new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/Paris'}).format(Date.now());
 localStorage.setItem('pokecatch.dayfile',JSON.stringify({v:1,day,candy:{day,type:'rock'},bloc:{day,boss:71,taste:'atk'}}));
 document.body.innerHTML='<style>#evt-pick:not(.open){display:none} #evt-pick{margin-top:110px} .slot,.pc-cell{display:inline-block;width:38px;height:32px;border:1px solid} .slot{width:50px}</style>'+
 '<div id="screen-adventure"></div><div id="ug-root"><div class="ug-bay idle" data-bay="1"><button data-ug-slot="1.0">队伍2</button><select data-ug-from="1"><option>150</option></select></div></div>'+
 '<div id="evt-pick"><div class="evt-pick"><div id="evt-pick-head"><h2>队伍2 · 地下通道</h2><span class="ug-theme">水淹</span></div><div id="evt-team"><div class="slot"></div><div class="slot"></div><div class="slot"></div></div><input id="evt-search"><div id="evt-pc"></div></div></div>';
 const ids=[483,716,64601,486,74601,382,647,639,500,250,260,384,405,244,646,3,6,383,609,249,487,484,493,59,145,445,150,376,448,381];
 const state=window.mock={trainer:{id:45,since:123},adv:{chapter:0,unlocked:101,badges:{'Maître Hoenn':1,'Maître Kalos':1},nodes:[{name:'Route 1',type:'wild'}],node:0},mons:ids.map((id,j)=>({uid:j+1,id,level:j===1?96:100,rank:j%4,shiny:j===0})),team:[1,2,3,4,5,6],stats:{battles:9},mega:{},wildN:100,elite:{},eventTeams:{'under:0':[1,2,3]},under:{day,extra:1,best:150,used:{4:1},sent:1,next:['flooded','flooded'],slots:[]}};
 for(let i=state.mons.length;i<1200;i++)state.mons.push({uid:i+1,id:ids[i%ids.length],rank:i%6,level:i%100+1,shiny:i%3===0});
 document.getElementById('screen-adventure').className='screen active';
 window.store161=()=>localStorage.setItem('gachamon-save-v1',JSON.stringify(state));store161();

 const key='gachamon-save-v1', inputs=[];
 for(let i=1;i<=ms/1000;i++)inputs.push(JSON.stringify({...state,stats:{battles:state.stats.battles+i}}));
 let hidden=false;
 Object.defineProperties(document,{hidden:{get:()=>hidden},visibilityState:{get:()=>hidden?'hidden':'visible'}});
 window.visibility466=value=>{hidden=value;document.dispatchEvent(new Event('visibilitychange'))};
 const counts=window.counts466={saveReads:0,saveParses:0,workerPosts:0,mutations:0,battleWrites:0};
 const get=Storage.prototype.getItem,parse=JSON.parse,post=Worker.prototype.postMessage;
 Storage.prototype.getItem=function(k){if(k===key)counts.saveReads++;return get.call(this,k)};
 JSON.parse=function(s,...args){if(typeof s==='string'&&s.startsWith('{"trainer":'))counts.saveParses++;return parse(s,...args)};
 Worker.prototype.postMessage=function(...args){counts.workerPosts++;return post.apply(this,args)};
 new MutationObserver(records=>counts.mutations+=records.length).observe(document.documentElement,{subtree:true,childList:true,characterData:true,attributes:true});
 window.battle466=()=>inputs.forEach((raw,i)=>setTimeout(()=>{localStorage.setItem(key,raw);counts.battleWrites++},i*1000));
 },{ms,version:manifest.version});
 const cdp=await page.context().newCDPSession(page);
 await cdp.send('Performance.enable',{timeDomain:'threadTicks'});
 async function sample(){
  const ops=await page.evaluate(()=>({...counts466,...window.__pcpTickStats}));
  const {metrics}=await cdp.send('Performance.getMetrics');
  return {...ops,...Object.fromEntries(metrics.map(m=>[m.name,m.value]))};
 }
 const rows=[];
 async function measure(phase,action){
  const a=await sample();await action();const b=await sample();
  const delta=k=>b[k]-(a[k]||0);
  const row={phase};
  for(const k of ['Timestamp','TaskDuration','ScriptDuration','LayoutDuration','RecalcStyleDuration']){
   assert(Number.isFinite(delta(k)),k);
   row[k==='Timestamp'?'wallMs':k+'Ms']=+(1000*delta(k)).toFixed(3);
  }
  for(const k of ['LayoutCount','RecalcStyleCount','saveReads','saveParses','workerPosts','mutations','battleWrites','hudRun','hudSkip','farmFull','farmLite','farmSkip','remRun','remSkip','onch'])row[k]=delta(k);
  const mode=await page.evaluate(()=>({hidden:document.hidden,mini:document.querySelector('[data-pcp=minbar]')?.classList.contains('mini')}));
  assert.deepEqual(mode,{hidden:phase==='hidden',mini:phase==='collapsed'});
  assert.equal(row.battleWrites,phase==='battle'?Math.floor(ms/1000):0);
  assert.deepEqual(errors,[]);
  rows.push(row);
 }
 await measure('startup',async()=>{
  for(const f of manifest.content_scripts[0].js)await page.addScriptTag({url:origin+'/'+f});
  await page.waitForFunction(()=>window.__pcpFastSave?.(['stats'])?.stats?.battles===9&&window.__pcpSetMini,null,{timeout:17000});
  await page.evaluate(()=>window.__pcpSetMini(false));
 });
 const wait=()=>page.waitForTimeout(ms);
 await page.waitForTimeout(8000);
 await measure('unchanged',wait);
 await measure('battle',async()=>{await page.evaluate(()=>battle466());await wait()});
 await page.waitForTimeout(1500);
 await page.evaluate(()=>visibility466(true));
 await measure('hidden',wait);
 await page.evaluate(()=>{visibility466(false);window.__pcpSetMini(true)});
 await page.waitForTimeout(1500);
 await measure('collapsed',wait);
 console.log(JSON.stringify({version:manifest.version,chromium:browser.version(),viewport:'390x844',ms,clock:'CDP threadTicks (durations overlap)',visibility:'synthetic',rows},null,2));
}
(async()=>{
 const executablePath=process.env.PCP_CHROMIUM||undefined;
 const browser=await chromium.launch({headless:true,executablePath});
 try{await run(browser)}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});