'use strict';
// Real, isolated MV3 install. Use a freshly unpacked ZIP or the source tree.
// No real profile, game page, live account, or remote scripts. See QA-PERF879.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {createHash}=require('node:crypto'),{execFileSync}=require('node:child_process');
const pw=require(process.env.PCP_PLAYWRIGHT||'playwright');
const write=(dest,obj)=>fs.writeFileSync(dest,JSON.stringify(obj,null,2)+'\n');
const hash=buf=>createHash('sha256').update(buf).digest('hex');
const frozen=Date.parse('2027-01-01T19:20:00+08:00');
const sizes=[[390,844],[820,1180],[1280,800]];
const journey=['rem','dex','box','home'];
const routes=['home','bloc','candy','ug','raids','bosses','bosscalc','megashiny630','league','tower',
  'lv','breed','box','dex','mega','wild','trade','farm','giant','gain','story','rem'];
global.self=global;require('../chrome/core.js');
function roster(count){
  const mons=Array.from({length:count},(_,i)=>({uid:i+1,id:i===479?495:i%721+1,level:85,rank:3,shiny:i%3===0}));
  const s=PCP.slim({trainer:{id:600,since:123},updatedAt:frozen,mons,team:[1,2,3,4,5,6],
    adv:{chapter:83,unlocked:101,badges:['Maître','Maître Johto','Maître Hoenn','Maître Sinnoh','Maître Unys','Maître Kalos']},
    dex:Object.fromEntries(mons.map(m=>[m.id,{caught:1,shiny:m.shiny?1:0}])),wildN:5005,
    under:{day:PCP.ugDate(frozen),slots:[],sent:2,extra:0,best:200,next:['flooded','dark']},items:{'rare-candy':20}});
  s.readAt=frozen;
  assert.equal(s.mons.length,count);
  return s;
}
function observe(time){
  // Use an absolute clock for the game, leave performance.now() and timers real.
  const Actual=Date;
  globalThis.Date=class extends Actual{
    constructor(...args){super(...(args.length?args:[time]))}
    static now(){return time}
  };
  window.saveWrites879=0;
  for(const name of ['setItem','removeItem','clear']){
    const raw=Storage.prototype[name];
    Storage.prototype[name]=function(...args){
      if(args[0]==='gachamon-save-v1'||name==='clear'&&this.getItem('gachamon-save-v1')!==null){
        window.saveWrites879++;throw Error('game save write');
      }
      return raw.apply(this,args);
    };
  }
  const obs=new MutationObserver(()=>{
    const home=document.querySelector('#main[data-page=home] .home105');
    if(!home||!document.querySelector('#tabs [data-t=rem]')||home.closest('[inert]'))return;
    obs.disconnect();
    const dom=performance.now();
    void document.body.offsetHeight;
    window.boot879={dom,layout:performance.now(),interactive:performance.getEntriesByType('navigation')[0]?.domInteractive};
    requestAnimationFrame(()=>requestAnimationFrame(()=>{boot879.frame=performance.now()}));
  });
  obs.observe(document,{childList:true,subtree:true});
}
async function visit(tab){
  const main=document.getElementById('main');
  if(main.dataset.page===tab)return 0;
  const element=tab==='box'&&main.dataset.page==='dex'?main.querySelector('.chan570[data-t=box]'):
    document.querySelector('#tabs [data-t="'+tab+'"],#main .hub-nav567 [data-t="'+tab+'"]');
  if(!element||element.disabled)throw Error('no button for '+tab+' on '+main.dataset.page);
  const changed=new Promise((resolve,reject)=>{
    const observer=new MutationObserver(()=>{
      if(main.dataset.page!==tab||main.inert||main.querySelector(':scope > .busy'))return;
      clearTimeout(timer);observer.disconnect();resolve();
    });
    const timer=setTimeout(()=>{observer.disconnect();reject(Error('timeout '+tab+' '+main.innerText.slice(0,70)))},10000);
    observer.observe(main,{childList:true,attributes:true});
  });
  if(tab==='megashiny630'){
    delete window.guideTime879;
    const observer=new MutationObserver(()=>{
      if(!main.querySelector('.msg630-calc'))return;
      observer.disconnect();
      void main.offsetHeight;
      window.guideTime879=performance.now()-start;
    });
    observer.observe(main,{childList:true,subtree:true});
  }
  const start=performance.now();
  element.click();
  await changed;
  void main.offsetHeight;
  const ms=performance.now()-start;
  if(!main.textContent.trim()||main.textContent.includes('这一页算的时候出错了'))throw Error(tab+' failed '+main.innerText.slice(0,100));
  return ms;
}
async function guideResult(page){
  await page.waitForFunction(()=>window.guideTime879>0,null,{timeout:30000});
  return page.evaluate(()=>window.guideTime879);
}
// Optional QA only. Load the public icons already requested by the planner,
// never game state or a live page. The timing runs always stay offline.
const icons=new Map();
const lanes=Array.from({length:5},()=>Promise.resolve());
let lane=0;
function publicIcon(url){
  if(icons.has(url))return icons.get(url);
  const slot=lane++%lanes.length;
  const fetched=lanes[slot].then(async()=>{
    const r=await fetch(url,{redirect:'error',credentials:'omit',signal:AbortSignal.timeout(6000)});
    if(!r.ok||!r.headers.get('content-type')?.startsWith('image/png'))return null;
    return Buffer.from(await r.arrayBuffer());
  }).catch(()=>null);
  lanes[slot]=fetched.then(()=>{});
  icons.set(url,fetched);
  return fetched;
}
async function capture(page,dir,width){
  const reports=[];
  const pages=routes.slice();
  if(process.env.PCP_EXTENDED879){
    await page.evaluate(visit,'raids');
    const extras=await page.evaluate(()=>Array.from(document.querySelectorAll('.hub-nav567 [data-t]'),n=>n.dataset.t));
    pages.splice(pages.indexOf('league'),0,...extras.filter(e=>!pages.includes(e)));
    await page.evaluate(visit,'home');
  }
  for(const tab of pages){
    const timing=await page.evaluate(visit,tab);
    const resultMs=tab==='megashiny630'?await guideResult(page):undefined;
    await page.waitForTimeout(260);
    if(process.env.PCP_PUBLIC_IMAGES879==='1')await page.evaluate(async()=>{
      const visible=Array.from(document.images).filter(i=>{
        const b=i.getBoundingClientRect();
        return b.width&&b.top<innerHeight&&b.bottom>0;
      });
      await Promise.race([Promise.allSettled(visible.map(i=>i.decode())),new Promise(r=>setTimeout(r,7000))]);
    });
    const snap=await page.evaluate(()=>{
      const main=document.querySelector('#main');
      const visible=n=>{
        for(let p=n.parentElement;p;p=p.parentElement){
          if(p.tagName==='DETAILS'&&!p.open&&!p.querySelector(':scope > summary')?.contains(n))return false;
        }
        return n.getBoundingClientRect().height>0&&getComputedStyle(n).visibility!=='hidden';
      };
      const text=n=>n.innerText?.trim().slice(0,48)||n.getAttribute('aria-label')||n.title||'';
      const controls=[...main.querySelectorAll('button,input,select,textarea,summary,a[href]')];
      const keys=[...new Set(controls.flatMap(n=>n.getAttributeNames().filter(a=>a.startsWith('data-'))))].sort();
      const title=[...main.querySelectorAll('h2,h3,summary,[role=heading]')].filter(visible).map(text).slice(0,14);
      const shown=controls.filter(visible);
      const hit=[],clipped=[],small=[],labels=[];
      const round=n=>Math.round(n*10)/10;
      const active=shown.filter(n=>!n.disabled);
      for(const n of active){
        // Count the clickable label of a toggle, including the text, instead
        // of measuring only the native checkbox or radio dot.
        const target=n.matches('input[type=checkbox],input[type=radio]')&&n.labels?.length?n.labels[0]:n;
        const b=target.getBoundingClientRect();
        const name=text(target)||n.placeholder||n.getAttribute('name')||n.id;
        const id=n.localName+(n.id?'#'+n.id:n.classList.length?'.'+[...n.classList].slice(0,2).join('.'):'');
        if(!name&&!n.labels?.length&&!n.getAttribute('aria-labelledby'))labels.push(id);
        if(Math.min(b.width,b.height)<43.9)small.push([id,name.slice(0,26),round(b.width),round(b.height),
          target.parentElement?.className?.toString().slice(0,60),round(b.top)]);
      }
      for(const n of [...document.querySelectorAll('#tabs button,header button'),...shown]){
        if(!visible(n))continue;
        const b=n.getBoundingClientRect(),x=b.x+b.width/2,y=b.y+b.height/2;
        if(x<0||x>=innerWidth||y<0||y>=innerHeight||n.disabled)continue;
        if(!n.contains(document.elementFromPoint(x,y)))hit.push(text(n));
        if(n.scrollWidth>n.clientWidth+3&&n.tagName==='BUTTON')clipped.push(text(n));
      }
      const images=[...document.images].filter(n=>{
        const rect=n.getBoundingClientRect();
        return rect.width&&rect.bottom>0&&rect.top<innerHeight&&visible(n);
      });
      return {name:PCP_APP.diagnosticTab(),tab:main.dataset.page,title,keys,controls:controls.length,visible:shown.length,
        active:active.length,small,labels,
        banner:!document.getElementById('pubbanner')?.hidden,icons:images.length,missing:images.filter(i=>!i.naturalWidth).length,
        textLength:main.textContent.trim().length,overflow:Math.max(0,document.documentElement.scrollWidth-innerWidth),hit,clipped,
        content:main.innerText.slice(0,140),height:document.body.scrollHeight,health:__pcpPanelHealth600()};
    });
    assert.equal(snap.tab,tab);
    assert(!/这一页算的时候出错了/.test(snap.content),tab);
    reports.push({...snap,timing,resultMs});write(path.join(dir,width+'-pages.json'),reports);
    if(!process.env.PCP_AUDIT_ONLY879)await page.screenshot({path:path.join(dir,width+'-'+tab+'.png'),animations:'disabled'});
  }
  return reports;
}
async function memory(cdp,browserCdp){
  await cdp.send('HeapProfiler.collectGarbage');
  const heap=await cdp.send('Runtime.getHeapUsage');
  const dom=await cdp.send('Memory.getDOMCounters');
  const proc=browserCdp&&await browserCdp.send('SystemInfo.getProcessInfo');
  let privateMiB=null;
  if(process.platform==='win32'&&proc&&process.env.PCP_PROCESS879==='1'){
    // Windows Private Bytes of this one browser tree, including its GPU and service worker.
    const code='import psutil,sys\nn=0\nfor pid in sys.argv[1:]:\n try: n+=psutil.Process(int(pid)).memory_info().private\n except psutil.NoSuchProcess: pass\nprint(n)';
    privateMiB=Number(execFileSync(process.env.PYTHON||'python',['-c',code,...proc.processInfo.map(p=>String(p.id))],
      {encoding:'utf8',windowsHide:true}).trim())/1048576;
  }
  return {heapMiB:heap.usedSize/1048576,backingMiB:heap.backingStorageSize/1048576,privateMiB,...dom};
}
async function metrics(cdp){
  const {metrics}=await cdp.send('Performance.getMetrics');
  return Object.fromEntries(metrics.filter(m=>['TaskDuration','ScriptDuration','LayoutDuration','RecalcStyleDuration','LayoutCount','RecalcStyleCount','JSHeapUsedSize'].includes(m.name)).map(m=>[m.name,m.value]));
}
async function cycles(page,reps){
  const result=[];
  for(let i=0;i<reps;i++){
    const loop={};
    for(const tab of journey)loop[tab]=await page.evaluate(visit,tab);
    result.push({...loop,total:Object.values(loop).reduce((a,b)=>a+b,0)});
  }
  return result;
}
async function one(ext,dir,mode,[width,height],count,iteration){
  const ctx=await pw.chromium.launchPersistentContext('',{
    headless:true,channel:'chromium',viewport:{width,height},hasTouch:width<=820,
    proxy:{server:'http://127.0.0.1:9'},timezoneId:'Asia/Shanghai',
    args:['--disable-extensions-except='+ext,'--load-extension='+ext,'--disable-background-networking']
  });
  try{
    const bg=ctx.serviceWorkers()[0]||await ctx.waitForEvent('serviceworker',{timeout:12000});
    const snap=roster(count),errors=[];
    await bg.evaluate(s=>chrome.storage.local.set({pcpSnap:s}),snap);
    const page=ctx.pages()[0]||await ctx.newPage();
    const cdp=await ctx.newCDPSession(page);
    const browserCdp=await ctx.browser()?.newBrowserCDPSession();
    await cdp.send('Performance.enable');
    const record=mode==='profile';
    if(record){
      await cdp.send('Profiler.enable');
      await cdp.send('Profiler.setSamplingInterval',{interval:250});
      await cdp.send('Profiler.start');
    }
    const profile=async name=>{
      const {profile}=await cdp.send('Profiler.stop');
      write(path.join(dir,name+'.cpuprofile'),profile);
      const ns=profile.nodes.filter(n=>n.hitCount).sort((a,b)=>b.hitCount-a.hitCount).slice(0,14);
      console.log(name,ns.map(n=>[n.callFrame.functionName,n.callFrame.url.split('/').pop(),n.callFrame.lineNumber+1,n.hitCount]));
    };
    page.on('pageerror',e=>errors.push(e.message));
    if(mode==='gallery'){
      // Keep the normal no-update state separate from the failed-network test.
      await bg.evaluate(async()=>{
        // Wait for the offline update check before clearing its simulated
        // error, so the panel's own first check is inside the shared cooldown.
        if(typeof checkPublic==='function'){
          await checkPublic();
          for(let i=0;i<200&&publicBusy211;i++)await new Promise(r=>setTimeout(r,25));
        }
        await chrome.storage.local.remove(['pcpPubError','pcpPubErrorReason']);
      });
      await ctx.route('https://pokecatch-online.app/assets/**',async r=>{
        const url=new URL(r.request().url());
        if(r.request().resourceType()!=='image'||!/^\/assets\/[a-z0-9_./-]+\.png$/i.test(url.pathname)||url.search)return r.abort();
        if(process.env.PCP_PUBLIC_IMAGES879==='1'){
          const body=await publicIcon(url.origin+url.pathname);
          if(body)return r.fulfill({status:200,contentType:'image/png',body});
          return r.abort();
        }
        if(!process.env.PCP_IMAGES879)return r.abort();
        const file=path.join(process.env.PCP_IMAGES879,...url.pathname.split('/'));
        if(!fs.existsSync(file))return r.abort();
        await r.fulfill({path:file});
      });
    }
    await page.addInitScript(observe,frozen);
    const url=new URL('planner.html',bg.url()).href;
    await page.goto(url,{waitUntil:'domcontentloaded'});
    try{await page.waitForFunction(()=>window.boot879?.frame,null,{timeout:15000})}
    catch(e){console.error(errors,await page.evaluate(()=>[document.title,document.querySelector('#main')?.textContent.slice(0,360),typeof window.PCP_APP,Date.now()]));throw e}
    if(record)await profile('boot');
    const boot=await page.evaluate(()=>boot879);
    const trial={mode,iteration,width,height,count,fixtureHash:hash(JSON.stringify(snap)),browser:ctx.browser()?.version()||await page.evaluate(()=>navigator.userAgent),
      boot,startup:await metrics(cdp)};
    if(mode==='shots'||mode==='gallery'){
      trial.pages=(await capture(page,dir,width)).length;
    }else if(mode==='guide'){
      await page.evaluate(visit,'raids');
      await page.waitForTimeout(250);
      const a=await metrics(cdp);
      const interactive=await page.evaluate(visit,'megashiny630');
      const result=await guideResult(page);
      const b=await metrics(cdp);
      const plan=await page.evaluate(()=>document.querySelector('.msg630-guide article').innerText);
      trial.guide={interactive,result,panelTask:(b.TaskDuration-a.TaskDuration)*1000,content:hash(plan)};
      console.log('GUIDE',path.basename(dir),trial.guide);
    }else{
      // Allow index warm-ups and storage listeners to settle before measuring retained heap.
      await page.waitForTimeout(650);
      trial.home=await memory(cdp,browserCdp);
      const a=await metrics(cdp);
      await page.waitForTimeout(2000);
      const b=await metrics(cdp);trial.idleTaskMs=(b.TaskDuration-a.TaskDuration)*1000;
      if(record)await cdp.send('Profiler.start');
      trial.first=(await cycles(page,1))[0];
      trial.before=await memory(cdp,browserCdp);
      const before=await metrics(cdp);
      trial.warm=await cycles(page,mode==='stress'?100:6);
      const after=await metrics(cdp);
      trial.work=Object.fromEntries(Object.keys(after).map(k=>[k,after[k]-before[k]]));
      if(record)await profile('navigation');
      trial.after=await memory(cdp,browserCdp);
      if(mode==='stress'||mode==='profile'){
        trial.updates=await page.evaluate(async s=>{
          const stats=[];
          for(const type of ['same','money','level']){
            const start=performance.now();
            for(let i=0;i<60;i++){
              if(type==='money')s.money=100+i;
              if(type==='level')s.mons[1].l=60+i%30;
              PCP_APP.setSnap(structuredClone(s),'manual');
            }
            void document.body.offsetHeight;
            stats.push([type,performance.now()-start]);
            await new Promise(r=>setTimeout(r,350));
          }
          return stats;
        },snap);
        trial.settled=await memory(cdp,browserCdp);
      }
    }
    trial.health=await page.evaluate(()=>({...__pcpPanelHealth600(),saveWrites:saveWrites879}));
    trial.errors=errors;
    assert.equal(trial.health.saveWrites,0);assert.deepEqual(errors,[]);
    return trial;
  }finally{await ctx.close()}
}
async function main(){
  const [mode='bench',output='dist/perf879',iterations='1',...sources]=process.argv.slice(2);
  const out=path.resolve(output);fs.mkdirSync(out,{recursive:true});
  const builds=(sources.length?sources:['chrome']).map(src=>{
    const ext=path.resolve(src),manifest=JSON.parse(fs.readFileSync(path.join(ext,'manifest.json'),'utf8'));
    const dir=path.join(out,path.basename(ext));
    fs.mkdirSync(dir,{recursive:true});
    return {dir,ext,version:manifest.version,hash:hash(fs.readFileSync(path.join(ext,'app.js')))};
  });
  assert.equal(new Set(builds.map(b=>b.dir)).size,builds.length,'use unique folder names for the inputs');
  const results=[];
  for(let i=0;i<Number(iterations);i++)for(const b of i%2?builds.slice().reverse():builds){
    for(const size of (mode==='shots'||mode==='gallery')&&!process.env.PCP_PHONE_ONLY879?sizes:[sizes[0]]){
      const trial=await one(b.ext,b.dir,mode,size,Number(process.env.PCP_SIZE879||480),i);
      results.push({...trial,variant:path.basename(b.dir),version:b.version,appSha256:b.hash});
      write(path.join(out,mode+'.json'),results);
      console.log('OK',path.basename(b.dir),i,size[0],trial.boot.layout,trial.home?.heapMiB,trial.warm?.slice(0,6).map(r=>r.total.toFixed(1)),trial.pages,trial.health);
    }
  }
}
if(require.main===module)main().catch(e=>{console.error(e);process.exitCode=1});
module.exports={roster,visit,observe,routes,journey,sizes,frozen};
