'use strict';
// Reads only isolated synthetic profiles. The packaged plugin handles all title screens and returns.
const pw=require(process.env.PCP_PLAYWRIGHT||'playwright'),fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {app,host,gameFile,document677}=require('./boss677.browser-fixture.cjs');
const root=path.resolve(process.env.PCP_DIST633||'dist/boss677'),ext=path.resolve(process.env.EXT669||'chrome'),ver=JSON.parse(fs.readFileSync(path.join(ext,'manifest.json'))).version;
const tag=process.argv[2],n=Number(process.argv[3]||1),jobs=Number(process.argv[4]||3);
const reportOnly=process.argv.includes('--report');
assert(typeof tag==='string'&&/^[A-Za-z0-9_-]{3,26}$/.test(tag)&&Number.isInteger(n)&&n>=1&&n<=20&&jobs>=1&&jobs<=5&&Number.isInteger(jobs));
assert.equal(ver,JSON.parse(fs.readFileSync('chrome/manifest.json')).version);
const hash=require('node:crypto').createHash('sha256').update(fs.readFileSync(path.join(ext,'game.js'))).digest('hex');
assert(fs.readFileSync('chrome/game.js').equals(fs.readFileSync(path.join(ext,'game.js'))),'game.js differs from checkout');
// Run with a new tag per build. A .started file without a result is deliberately never retried.
const queue=Array.from({length:n},(_,i)=>['first','5','10'].map(mode=>({mode,key:tag+'-'+mode+'-'+(i+1)}))).flat(),rows=[];
async function trial(mode,key){
 const profile=await pw.chromium.launchPersistentContext('',{headless:true,executablePath:pw.chromium.executablePath(),proxy:{server:'http://127.0.0.1:9'},viewport:{width:390,height:844},args:['--disable-extensions-except='+ext,'--load-extension='+ext]});
 let loads=0,click=0,page,errors=0;
 const found=new Map();
 const body=document677({mode,runtime:true,live:true,plain:true,auto685:true});
 try{
  await profile.route('**/*',r=>{
   const u=r.request().url();
   if(/^(?:chrome-extension|blob|data):/.test(u))return r.continue();
   if(u===host){loads++;return r.fulfill({contentType:'text/html',body})}
   if(u===gameFile)return r.fulfill({contentType:'text/javascript',body:app});
   if(u.startsWith(host+'?clock='))return r.fulfill({status:200,headers:{date:new Date().toUTCString()}});
   return r.abort();
  });
  page=await profile.newPage();page.setDefaultTimeout(18000);page.on('pageerror',()=>errors++);
  await page.goto(host,{waitUntil:'domcontentloaded'});await page.bringToFront();
  const btn=page.locator('[data-pcp=away-start]');
  await btn.waitFor();await page.waitForTimeout(2100);
  assert(profile.serviceWorkers().some(w=>w.url().startsWith('chrome-extension://'))||await page.locator('[data-pcp=minbar]').count());
  const init=await page.evaluate(()=>{const s=client677.Game.S;return [s.legTries?.[150]||0,!!s.mons.find(m=>m.id===150)]});
  assert.deepEqual(init,[0,false]);
  await page.locator('[aria-label=离线捕获目标]').selectOption(mode);
  if(key.endsWith('-1'))await page.screenshot({path:path.join(root,key+'-start.png')});
  await btn.click();click=Date.now();await page.locator('[data-pcp=away-repeat]').click();
  while(Date.now()-click<1310000){
   const state=await page.evaluate(()=>{
    const pane=document.querySelector('[data-pcp=away-auto]');
    if(!pane)return null;
    const text=pane.innerText,round=Number(text.match(/第 (\d+) \/ 30/)?.[1]);
    const line=text.split('\n').find(x=>x.includes('预计'))||'';
    const guess=line.match(/预计第 (\d+) 球，(\d+) 秒/);
    const stored=JSON.parse(localStorage.getItem('gachamon-save-v1'));
    const now=window.client677?.Game?.S,m=now?.mons?.find(x=>x.id===150&&!x.shiny);
    return {round,line,predicted:Number(guess?.[1]||0),sec:Number(guess?.[2]||0),pre:stored?.legTries?.[150]||0,
       extra:stored?.stats?.awayMs||0,title:document.body.classList.contains('titled'),
       stopped:text.includes('自动操作已停止'),claimed:text.includes('已核实入包'),got:!!m?.caughtAt,tries:m?.tries||0,
       reported:Number(text.match(/离线第 (\d+) 球/)?.[1]||0),timed:text.includes('从点击到停止共'),
       note:text.split('\n').filter(Boolean)[1]?.slice(0,80)};
   }).catch(()=>null);
   if(state&&state.round){
    if(state.line&&!found.has(state.round)&&state.title){
     found.set(state.round,{pred:state.predicted,sec:state.sec,pre:state.pre,away:state.extra,ms:Date.now()-click});
     const r=found.get(state.round);console.log(key,state.round,JSON.stringify(r));
     if(key.endsWith('-1')&&(state.round===1||state.predicted))await page.screenshot({path:path.join(root,key+'-title.png')}).catch(()=>{});
    }
    if(state.stopped||state.claimed){
     const wall=Date.now()-click,guess=found.get(state.round)||{},actual=state.tries-(guess.pre||0);
     const verified=!!(state.got&&state.claimed&&state.timed&&state.extra>guess.away&&guess.pred>0&&state.reported===actual&&
       actual===guess.pred&&(mode!=='first'||actual===1)&&guess.sec>0&&guess.sec<=(mode==='5'?300:600));
     const row={key,ver,hash,mode,loads,turns:state.round,found:!!guess.pred,pre:guess.pre,pred:guess.pred,sec:guess.sec,actual:state.got?actual:null,wall,search:guess.ms,errors,reported:state.reported,timed:state.timed,got:state.got,claimed:state.claimed,verified,note:state.note};
     if(key.endsWith('-1')||!verified)await page.screenshot({path:path.join(root,key+'-finish.png')}).catch(()=>{});
     return row;
    }
   }
   if(loads===1&&Date.now()-click>9000){
     const hint=await page.locator('[data-pcp=boss-live]').innerText({timeout:1000}).catch(()=>'');
     throw Error('No title was opened '+hint.split('\n')[1]);
   }
   await page.waitForTimeout(500);
  }
  throw Error('return timeout');
 }catch(e){
  if(page)await page.screenshot({path:path.join(root,key+'-error.png')}).catch(()=>{});
  return {key,ver,hash,mode,loads,verified:false,wall:click?Date.now()-click:0,error:String(e.message).slice(0,90)};
 }finally{await profile.close()}
}
async function run({key,mode}){
 const name=path.join(root,key),out=name+'.json';
 let row;
 if(fs.existsSync(out)){
  row=JSON.parse(fs.readFileSync(out));assert.equal(row.ver,ver);assert.equal(row.hash,hash);assert.equal(row.mode,mode);assert.equal(row.key,key);
 }
 else{
  assert(!reportOnly,'missing result '+key);
  fs.writeFileSync(name+'.started',new Date().toISOString(),{flag:'wx'});
  row=await trial(mode,key);
  fs.writeFileSync(out,JSON.stringify(row),{flag:'wx'});
 }
 console.log('RESULT',JSON.stringify(row));rows.push(row);
}
(async()=>{
 for(const {key} of queue){
  const name=path.join(root,key);
  if(reportOnly)assert(fs.existsSync(name+'.json'),'missing result '+key);
  if(!fs.existsSync(name+'.json'))assert(!fs.existsSync(name+'.started'),'unfinished trial '+key);
  else assert.equal(JSON.parse(fs.readFileSync(name+'.json')).hash,hash,'different build '+key);
 }
 await Promise.all(Array.from({length:jobs},async()=>{while(queue.length)await run(queue.shift())}));
 for(const mode of ['first','5','10']){
  const set=rows.filter(x=>x.mode===mode);
  console.log('TOTAL',mode,set.length,'matched',set.filter(r=>r.found).length,'checked',set.filter(r=>r.verified).length,
    '5min',set.filter(r=>r.verified&&r.wall<=300000).length,'10min',set.filter(r=>r.verified&&r.wall<=600000).length,
    'other catches',set.filter(incidental).length,
    'first since click',set.filter(r=>(r.verified||incidental(r))&&r.pre===0&&r.actual===1).length);
 }
 if(rows.some(r=>r.errors||!r.timed||!r.verified&&!incidental(r)&&
    !(r.turns===30&&!r.found&&!r.got&&!r.claimed&&r.note?.includes('筛选结束'))))process.exitCode=1;
})().catch(e=>{console.error(e);process.exitCode=1});

// Live play resumes briefly between misses. A new catch here stops the plugin
// but must never count as a successful offline forecast.
function incidental(r){
 return r.found===false&&r.pred===0&&r.got&&r.claimed&&r.reported===0&&!r.verified&&r.actual>0;
}
