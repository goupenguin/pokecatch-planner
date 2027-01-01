'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const {execFileSync} = require('node:child_process');
const pw = require(process.env.PCP_PLAYWRIGHT || 'playwright');
const root = path.resolve(__dirname,'..');
const chrome = path.join(root,'chrome');
const baseline = '702fcea';
const optimized = 'fe625825';
const previous = '63749a9e'; // 6.5.104 includes the pad reminder and the motion settings.
// Only replace the exact missed reminder in the 6.5.104 expectation. The
// public client verifies Route 1 at both ends of this hour in wx887.official.
function expectedHome(html){
  const old='到期提醒 1 项 · 地下通道还能派 6 趟</summary>';
  assert.equal(html.split(old).length,2,'unexpected 6.5.104 reminder fixture');
  return html.replace(old,'到期提醒 2 项 · 超级石 · 还剩 1 小时</summary>');
}
function checkSettings(html){
  assert.match(html,/data-rk="pad" checked/);
  assert.ok(html.includes('<button class="chip" id="tradeanno" aria-pressed="true" title="普通和异色上新只标记对应心愿单的报价">交换助手 · 开</button>'));
  assert.ok(html.includes('连续 10 分钟无操作后开始计算。触屏、使用键鼠或电量不足时暂停。'));
}
const app = fs.readFileSync(path.join(chrome,'app.js'),'utf8');
const raw = (app.match(/\b(?:document|window)\.addEventListener\(/g)||[]).length;
assert.ok(raw<=6);
assert.doesNotMatch(app,/\bcatch\s*(?:\([^)]*\))?\s*\{\s*\}/);
assert.equal(app.match(/new Worker\(/g).length,1);
// Check mounted panels at runtime in nav879.ui.cjs. Adding a sibling
// panel should not require teaching this test a new sequence of booleans.
assert.match(app,/if\(!bcKeep584(?:&&|\))/);
console.log('PASS VX588C raw listeners='+raw+', empty catches=0, worker constructors=1');

const types={'.js':'application/javascript','.html':'text/html','.css':'text/css','.json':'application/json','.png':'image/png','.woff2':'font/woff2'};
const files=new Map([['new/app.js',app]]);
const revisions=new Set();
// Load complete offline builds before timing. Newer decisions.js can emit
// action names which the older route106 renderer cannot display.
function loadRevision(build,ref){
  const names=execFileSync('git',['ls-tree','-r','--name-only',ref+':chrome'],
    {cwd:root,encoding:'utf8',windowsHide:true}).trimEnd().split('\n');
  const raw=execFileSync('git',['cat-file','--batch'],{cwd:root,windowsHide:true,
    input:names.map(name=>ref+':chrome/'+name+'\n').join(''),maxBuffer:64<<20});
  let pos=0;
  for(const name of names){
    const eol=raw.indexOf(10,pos),header=raw.toString('ascii',pos,eol);
    assert.match(header,/^[a-f0-9]+ blob \d+$/,ref+' '+name);
    const end=eol+1+Number(header.split(' ')[2]);
    assert.equal(raw[end],10);
    files.set(build+'/'+name,raw.subarray(eol+1,end));
    pos=end+1;
  }
  assert.equal(pos,raw.length);
  revisions.add(build);
}
const server=http.createServer((req,res)=>{
  const match=/^\/(base|parent|optimized|previous|new)\/((?:data\/|fonts\/)?[\w.-]+)$/.exec(req.url);
  const mime=match&&types[path.extname(match[2])];
  if(!mime)return res.writeHead(404).end();
  const requested=req.url.slice(1);
  if(revisions.has(match[1])&&!files.has(requested))return res.writeHead(404).end();
  const key=files.has(requested)?requested:match[2];
  if(!files.has(key)){
    const filename=path.join(chrome,key);
    if(!fs.existsSync(filename))return res.writeHead(404).end();
    files.set(key,fs.readFileSync(filename));
  }
  res.writeHead(200,{'Content-Type':mime,'Cache-Control':'no-store','Content-Security-Policy':"default-src 'self' data: blob: 'unsafe-inline'"});
  res.end(files.get(key));
});

global.self=global;
require('../chrome/core.js');
const time=Date.parse('2026-12-26T14:00:00+08:00');
// Include an unevolved starter so Dex offers its real "go to box" button.
const mons=Array.from({length:480},(_,i)=>({uid:i+1,id:i===479?495:i+1,level:85,rank:3,shiny:i%3===0}));
const snap=PCP.slim({
  trainer:{id:600,since:123},updatedAt:time,mons,team:[1,2,3,4,5,6],
  adv:{chapter:83,unlocked:101,badges:['Maître','Maître Johto','Maître Hoenn','Maître Sinnoh','Maître Unys','Maître Kalos']},
  dex:Object.fromEntries(mons.map(m=>[m.id,{caught:1,shiny:m.shiny?1:0}])),
  under:{day:PCP.ugDate(time),slots:[],sent:2,extra:0,best:200,next:['flooded','dark']},items:{'rare-candy':20}
});
snap.readAt=time;
assert.equal(snap.mons.length,480);

async function sample(browser,build,probe,viewport={width:390,height:844},player=snap){
  const page=await browser.newPage({viewport,timezoneId:'Asia/Shanghai',hasTouch:true});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  try{
    await page.addInitScript(({snap,time})=>{
      Date.now=()=>time;
      window.browser={
        runtime:{id:'fixture',getURL:x=>new URL(x,location.href).href,getManifest:()=>({version:'5.9.0'}),sendMessage:async()=>({}),onMessage:{addListener(){}}},
        storage:{local:{get:async k=>k==null||k==='pcpSnap'?{pcpSnap:structuredClone(snap)}:{},set:async()=>{},remove:async()=>{}},onChanged:{addListener(){}}}
      };
      const observer=new MutationObserver(()=>{
        if(!document.querySelector('#main[data-page=home] .home105'))return;
        observer.disconnect();
        window.lazy600=['atlas','special'].filter(k=>typeof Object.getOwnPropertyDescriptor(PCP_APP.data(),k)?.get==='function');
      });
      observer.observe(document,{childList:true,subtree:true});
    },{snap:player,time});
    await page.goto('http://127.0.0.1:'+server.address().port+'/'+build+'/planner.html',{waitUntil:'domcontentloaded'});
    await page.waitForFunction(()=>window.lazy600);
    if(typeof probe==='function'){
      const result=await probe(page);
      assert.deepEqual(errors,[]);
      return result;
    }
    const result=await page.evaluate(async()=>{
      const main=document.getElementById('main'),tabs=document.getElementById('tabs');
      const views=[],times=[],health=[];
      function inspect(){
        views.push([tabs.outerHTML,main.outerHTML,Array.from(main.querySelectorAll('input,select,textarea'),n=>[n.value,n.checked,n.disabled])]);
        health.push(window.__pcpPanelHealth600?.());
      }
      void main.offsetHeight;
      inspect();
      // Price the first visit separately from revisits. Timings include layout,
      // never the DOM serialization or assertions. Both revisions get real clicks.
      for(let lap=0;lap<6;lap++){
        let total=0;
        for(const tab of ['rem','dex','box','home']){
          const button=tab==='box'?main.querySelector('.chan570[data-t=box]'):tabs.querySelector('.main-tabs [data-t='+tab+']');
          if(!button)throw Error('No navigation to '+tab);
          const ready=new Promise((resolve,reject)=>{
            const timer=setTimeout(()=>reject(Error('Timeout: '+tab)),5000);
            const mo=new MutationObserver(()=>{
              if(main.dataset.page===tab){mo.disconnect();clearTimeout(timer);resolve()}
            });
            mo.observe(main,{childList:true});
          });
          const start=performance.now();
          button.click();
          await ready;
          void main.offsetHeight;
          total+=performance.now()-start;
          inspect();
        }
        times.push(total);
      }
      return {views,times,health,lazy:lazy600};
    });
    assert.deepEqual(result.lazy,['atlas','special']);
    for(const [,html] of result.views)assert.doesNotMatch(html,/这一页算的时候出错了/);
    if(build==='new'){
      const first=result.health[0],last=result.health.at(-1);
      assert.ok(first.listeners>0&&last.cacheHits>first.cacheHits&&last.cacheMisses>0);
      assert.ok(result.health.every(h=>h.listeners===first.listeners&&h.workers===0&&h.swallowed===0));
      if(probe)await checkChanges(page);
    }
    assert.deepEqual(errors,[]);
    return result;
  }finally{await page.close()}
}

async function checkChanges(page){
  const counters=()=>page.evaluate(()=>window.__pcpPanelHealth600());
  const change=async(fn,check)=>{
    const old=await counters();
    await page.evaluate(fn,snap);
    await page.waitForFunction(check,null,{timeout:3000});
    assert.ok((await counters()).cacheMisses>old.cacheMisses,'expected cache miss: '+fn);
  };
  // Use the cached controls, then mutate DOM and a property-only input.
  // The next visit must match a fresh render even without a change event.
  const check=await page.evaluate(async()=>{
    const visit=async selector=>{
      document.querySelector(selector).click();
      await new Promise(resolve=>setTimeout(resolve,0));
    };
    const dex='#tabs [data-t=dex]',box='.chan570[data-t=box]';
    await visit(dex);
    const field=document.getElementById('dex-find');
    await visit(box);
    const query=document.getElementById('q');
    await visit(dex);
    const sameDex=field===document.getElementById('dex-find');
    field.value='uncommitted';
    await visit(box);
    const sameBox=query===document.getElementById('q');
    document.querySelector('details[data-box-care]').open=true;
    await visit(dex);
    const cleanDex=!field.isConnected&&document.getElementById('dex-find').value==='';
    await visit(box);
    const cleanBox=!query.isConnected&&!document.querySelector('details[data-box-care][open]');
    await visit(dex);
    return {sameDex,sameBox,cleanDex,cleanBox};
  });
  assert.deepEqual(check,{sameDex:true,sameBox:true,cleanDex:true,cleanBox:true});
  console.log('PASS clean Dex/Box nodes reused, changed controls and folds rebuilt');
  await change(()=>document.querySelector('[data-dex-done="1"]').click(),
    ()=>document.querySelector('[data-dex-done="1"][aria-pressed=true]')&&document.querySelector('.dex-how')?.textContent.includes('已完成'));
  await change(s=>{
    s._sig=s._calcSig='changed';s.dexCaught=s.dexCaught.slice(0,12);
    PCP_APP.setSnap(s,'manual');
  },()=>document.querySelector('[data-dex-done="1"]')?.textContent.includes('· 12'));
  await change(s=>{
    s.seed.id++;s._sig=s._calcSig='changed';s.dexCaught=s.dexCaught.slice(0,18);
    PCP_APP.setSnap(s,'manual');
  },()=>document.querySelector('[data-dex-done="1"]')?.textContent.includes('· 18'));
  await change(()=>{
    const next=Date.now()+86400000;
    Date.now=()=>next;
    window.previousMisses=__pcpPanelHealth600().cacheMisses;
    PCP_APP.render();
  },()=>__pcpPanelHealth600().cacheMisses>previousMisses);
  await page.evaluate(()=>{
    document.querySelector('#tabs [data-t=lv]').click();
    document.querySelector('#tabs [data-t=box]').click();
  });
  await page.waitForSelector('#boxg .bcard');
  await change(()=>{
    const f=document.getElementById('boxf');
    f.value='used';f.dispatchEvent(new Event('change',{bubbles:true}));
  },()=>document.querySelectorAll('#boxg .bcard').length===6);
  await change(()=>{
    const q=document.getElementById('q');q.value='3';q.dispatchEvent(new Event('input',{bubbles:true}));
  },()=>document.querySelectorAll('#boxg .bcard').length===1);
  const health=await counters();
  assert.deepEqual(Object.keys(health).sort(),['cacheHits','cacheMisses','listeners','swallowed','workers']);
  assert.ok(Object.values(health).every(n=>Number.isSafeInteger(n)&&n>=0));
  assert.ok(await page.evaluate(()=>Object.isFrozen(__pcpPanelHealth600())&&!Object.getOwnPropertyDescriptor(window,'__pcpPanelHealth600').writable));
  await page.evaluate(()=>report588('order.read',new Error('test-only')));
  assert.equal((await counters()).swallowed,health.swallowed+1);
  await page.evaluate(()=>PCP_APP.destroyApp588());
  const end=await counters();
  assert.equal(end.listeners,0);assert.equal(end.workers,0);
  console.log('PASS snapshot, same-signature account switch, day rollover, Dex/Box filters, search and read-only counters');
}

const median=values=>[...values].sort((a,b)=>a-b)[Math.floor(values.length/2)];
module.exports={sample,checkChanges,server,files,snap,median,time,loadRevision,previous,checkSettings,expectedHome};
if(require.main===module)(async()=>{
  loadRevision('base',baseline);
  loadRevision('optimized',optimized);
  loadRevision('previous',previous);
  await new Promise(r=>server.listen(0,'127.0.0.1',r));
  const browser=await pw.chromium.launch();
  try{
    const runs={base:[],new:[]};
    // Preserve the historical DOM comparison and verify each current click
    // against the previous release, including the state of every control.
    const original=(await sample(browser,'optimized',false)).views;
    const expected=(await sample(browser,'previous',false)).views;
    for(let n=0;n<expected.length;n+=4)expected[n][1]=expectedHome(expected[n][1]);
    for(let n=1;n<expected.length;n+=4)checkSettings(expected[n][1]);
    for(let i=0;i<9;i++){
      const pair={};
      for(const build of i%2?['new','base']:['base','new']){
        pair[build]=await sample(browser,build,i===0);
        runs[build].push(pair[build].times);
      }
      const norm600=v=>JSON.stringify(v).replace(/v?(?:5|6)\.\d+\.\d+/g,'V.X.Y').replace(/<details[^>]*>\\s*<summary>[^<]*V\.X\.Y<\/summary>[\s\S]*?<\/details>/gi,'<details>NORM</details>').replace(/<details[^>]*><summary>[^<]*V\.X\.Y<\/summary>[\s\S]*?<\/details>/gi,'<details>NORM</details>');
      for(const [label,left,right] of [['VX600B',pair.base.views,original],['current',expected,pair.new.views]]){
        assert.equal(left.length,25);
        assert.equal(right.length,left.length);
        for(const [n,view] of left.entries()){
          const a=norm600(view),b=norm600(right[n]);
          if(a===b)continue;
          let j=0;while(a[j]===b[j])j++;
          assert.fail(label+' pair '+i+', view '+n+', char '+j+': '+a.slice(j,j+90)+' vs '+b.slice(j,j+90));
        }
      }
    }
    console.log('PASS Chromium '+baseline+' vs '+optimized+' DOM parity, 225 views vs 6.5.104, 480 mons, lazy atlas/special');
    console.log('Performance: '+baseline+' vs current, 9 interleaved pairs');
    const measure=(label,select)=>{
      const [a,b]=[runs.base,runs.new].map(rows=>median(rows.map(select)));
      console.log(label+' incl. layout '+a.toFixed(2)+' -> '+b.toFixed(2)+' ms ('+((b/a-1)*100).toFixed(2)+'%)');
      return b/a;
    };
    measure('First Home / Settings / Dex / Box / Home',times=>times[0]);
    const ratio=measure('Repeat Home / Settings / Dex / Box / Home',times=>median(times.slice(1)));
    const all=measure('Full session (first + 5 repeat cycles)',times=>times.reduce((a,b)=>a+b));
    assert.ok(ratio<=0.75,'repeat cycle must be >=25% faster');
    assert.ok(all<=0.75,'full session must be >=25% faster');
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>server.close());
