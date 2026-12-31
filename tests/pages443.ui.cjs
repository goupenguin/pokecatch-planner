'use strict';
// Offline GUI timing. PCP_TARGET points to a repository root. Start from the test repository.
// Measures DOM click through synchronous layout after the deferred paint, not GPU presentation.
// Frozen clock deliberately measures warm same-second views. Synthetic, no game profile.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {execFileSync}=require('node:child_process'),play=require(process.env.PCP_PLAYWRIGHT||'playwright');
const root=path.resolve(process.env.PCP_TARGET||'.','chrome');
const {createHash}=require('node:crypto');
const baseline=process.env.PCP_BASE||'HEAD';
const files=execFileSync('git',['ls-tree','-r','--name-only',baseline,'chrome'],{encoding:'utf8'}).trim().split('\n');
const raw=execFileSync('git',['cat-file','--batch'],{input:files.map(f=>baseline+':'+f+'\n').join(''),maxBuffer:64000000});
let pos=0;
const old=new Map(files.map(f=>{
  const end=raw.indexOf(10,pos),size=Number(raw.toString('utf8',pos,end).split(' ')[2]);
  assert(Number.isInteger(size));pos=end+size+2;
  return [f.slice(6),raw.subarray(end+1,pos-1)];
}));
const candidate=new Map(fs.readdirSync(root,{recursive:true}).filter(f=>fs.statSync(path.join(root,f)).isFile())
  .map(f=>['/'+f.replaceAll('\\','/'),fs.readFileSync(path.join(root,f))]));
console.log('app.js and calc.js SHA256 prefixes',...['/app.js','/calc.js'].map(k=>createHash('sha256').update(candidate.get(k)).digest('hex').slice(0,12)));
async function open(browser,assets,errors){
  const page=await browser.newPage({viewport:{width:390,height:844},timezoneId:'Asia/Shanghai',hasTouch:true});
  page.setDefaultTimeout(12000);
  page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/*',r=>{
    const url=new URL(r.request().url()),body=assets.get(url.pathname);
    if(url.origin!=='http://localhost'||!body)return r.abort();
    return r.fulfill({body,contentType:({html:'text/html; charset=utf-8',css:'text/css',js:'text/javascript',json:'application/json',png:'image/png'})[url.pathname.split('.').pop()]});
  });
  await page.clock.setFixedTime(new Date('2026-12-24T16:20:00+08:00'));
  await page.addInitScript(version=>{
    const memory={};
    window.browser={runtime:{id:'fixture',getURL:x=>location.origin+'/'+x,getManifest:()=>({version}),sendMessage:async()=>({}),onMessage:{addListener(){}}},storage:{local:{get:async()=>memory,set:async o=>Object.assign(memory,o),remove:async()=>{}},onChanged:{addListener(){}}}};
  },JSON.parse(assets.get('/manifest.json')).version);
  await page.goto('http://localhost/planner.html');
  await page.waitForFunction(()=>window.PCP_APP?.data()?.moves);
  await page.evaluate(()=>{
    const snap=PCP.slim({trainer:{id:22,since:11},mons:Array.from({length:721},(_,i)=>({id:i+1,uid:i+1,level:80,rank:4,shiny:i%5===0})),
      team:[1,2,3,4,5,6],adv:{chapter:0,unlocked:101,badges:{},gifts:{}},mega:{g:{},s:{}}});
    snap.dexCaught=snap.mons.map(m=>m.i);snap.dexShiny=snap.mons.filter(m=>m.s).map(m=>m.i);
    snap._sig='fixture443';snap._calcSig='fixture443';snap.readAt=Date.now();
    window.PCP_GAINLOG={s:[0,1].map(i=>({t:Date.now()-(1-i)*3600000,money:1000+i*350,m:{1:[60+i,0,4,false,1]},dx:[],ds:[],mg:[],ms:[],items:{}}))};
    PCP_APP.setSnap(snap);
    window.same443=()=>PCP_APP.setSnap({...snap});
  });
  await page.waitForFunction(()=>document.querySelector('#tabs [data-t=raids]')&&document.querySelector('#tabs [data-t=farm]')&&document.querySelector('#main .card'));
  return page;
}
async function cycle(){
  const main=document.querySelector('#main'),result={};
  const steps=[['farm0','#tabs [data-t=farm]'],['story','#tabs [data-t=story]'],['farm','#tabs [data-t=farm]'],['gain','#main [data-t=gain]'],['home','#tabs [data-t=home]'],['raids','#tabs [data-t=raids]'],['bosses','#main [data-t=bosses]']];
  for(const [key,sel] of steps){
    const button=document.querySelector(sel);
    if(!button)throw Error('missing '+key);
    const start=performance.now();
    button.click();
    await new Promise((resolve,reject)=>{
      const observer=new MutationObserver(()=>{
        if(main.querySelector(':scope > .busy'))return;
        observer.disconnect();clearTimeout(timer);resolve();
      });
      const timer=setTimeout(()=>{observer.disconnect();reject(Error('timeout '+key))},4000);
      observer.observe(main,{childList:true});
    });
    void main.offsetHeight;
    const ms=performance.now()-start,text=main.innerText;
    if(!text||text.includes('这一页算的时候出错了'))throw Error(key+' '+text.slice(0,120));
    if(key!=='farm0'&&key!=='story')result[key]={ms,text};
  }
  const first=main.firstChild,t=performance.now();
  for(let i=0;i<4000;i++)same443();
  result.same={ms:(performance.now()-t)/4000,text:String(first===main.firstChild)};
  return result;
}
async function run(engine){
  const browser=await play[engine].launch({headless:true}),pages=[],errors=[],times={};
  try{
    for(const assets of [old,candidate])pages.push(await open(browser,assets,errors));
    // Average four consecutive visits per sample to reduce millisecond timer quantization.
    for(let r=0;r<9;r++){
      const results=[];
      for(const i of r%2?[1,0]:[0,1]){
        await pages[i].bringToFront();
        const batches=[];
        for(let j=0;j<4;j++)batches.push(await pages[i].evaluate(cycle));
        results[i]=batches[0];
        for(const [key,entry] of Object.entries(results[i])){
          assert(batches.every(b=>b[key].text===entry.text),engine+' '+key+' unstable');
          entry.ms=batches.reduce((sum,b)=>sum+b[key].ms,0)/batches.length;
        }
      }
      for(const [key,{text}] of Object.entries(results[0])){
        // The visible release number follows the manifest on each side.
        const tag=assets=>'规划器更新 · v'+JSON.parse(assets.get('/manifest.json')).version;
        if(key==='home')assert(text.includes(tag(old)));
        const expected=key==='home'?text.replace(tag(old),tag(candidate)):text;
        assert.equal(results[1][key].text,expected,engine+' '+key+' text');
        if(key==='same')assert.equal(text,'true');
        if(key==='gain')assert.match(text,/过去 60 分钟/);
        if(r>=2)for(const i of [0,1])(times[key]??=[[],[]])[i].push(results[i][key].ms);
      }
    }
    assert.deepEqual(errors,[]);
    for(const [key,pair] of Object.entries(times))console.log('PASS',engine,key,pair.map(t=>+t.sort((a,b)=>a-b)[3].toFixed(5)));
  }finally{await browser.close()}
}
(async()=>{for(const engine of (process.env.ENGINE407||'chromium,firefox').split(','))await run(engine)})().catch(e=>{console.error(e);process.exitCode=1});
