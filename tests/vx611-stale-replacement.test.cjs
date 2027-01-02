'use strict';
// Real content scripts, isolated Chromium origin, synthetic extension snapshot only.
const assert = require('node:assert/strict');
const path = require('node:path');
const fs = require('node:fs');
const {chromium} = require(process.env.PCP_PLAYWRIGHT || 'playwright');
const manifest = require('../chrome/manifest.json');
const root = path.resolve(__dirname, '../chrome');
const origin = 'https://pokecatch-online.app';
const html = `<!doctype html><style id="native">.screen:not(.active){display:none}</style>
  <main id="app"><section id="screen-underground" class="screen active">
  <div id="ug-root"><div data-ug-bays><div class="ug-bay" data-bay="0"></div></div></div>
  </section><nav id="bottom-nav"></nav></main><div id="modal-root"></div><div id="evt-pick"></div>`;

async function inject(page, files) {
  for (const file of files) {
    const tag = await page.addScriptTag({url:origin+'/'+file});
    await tag.evaluate(el=>el.remove());
    await tag.dispose();
  }
}

async function metrics(cdp) {
  await cdp.send('HeapProfiler.collectGarbage');
  await new Promise(resolve=>setTimeout(resolve,20));
  await cdp.send('HeapProfiler.collectGarbage');
  const {metrics} = await cdp.send('Performance.getMetrics');
  return Object.fromEntries(['JSEventListeners','Nodes','JSHeapUsedSize'].map(k=>[k,metrics.find(m=>m.name===k).value]));
}

async function listenerCount(cdp, ids, targets) {
  let count=0;
  for (const expression of targets) {
    const {result} = await cdp.send('Runtime.evaluate',{expression,objectGroup:'vx611'});
    const {listeners} = await cdp.send('DOMDebugger.getEventListeners',{objectId:result.objectId});
    count+=listeners.filter(l=>ids.has(l.scriptId)).length;
  }
  await cdp.send('Runtime.releaseObjectGroup',{objectGroup:'vx611'});
  return count;
}

async function main() {
  const browser = await chromium.launch({headless:true});
  try {
    const page=await browser.newPage({timezoneId:'Asia/Shanghai',serviceWorkers:'block',hasTouch:true});
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    const cdp=await page.context().newCDPSession(page);
    await cdp.send('Performance.enable');
    await page.route('**/*',route=>{
      const u=new URL(route.request().url());
      if (u.origin!==origin) return route.abort();
      if (u.pathname==='/') return route.fulfill({contentType:'text/html',body:html});
      const file=path.join(root,u.pathname);
      if (!/^\/(?:data\/)?[\w.-]+\.(js|json)$/.test(u.pathname)||!fs.existsSync(file)) return route.abort();
      return route.fulfill({path:file});
    });
    const start=Date.parse('2026-12-27T10:00:00+08:00');
    await page.clock.install({time:start-10000});
    await page.clock.pauseAt(start);
    await page.goto(origin);
    await page.evaluate(()=>{
      const meta=document.createElement('meta');meta.name='viewport';meta.content='width=device-width, initial-scale=1, maximum-scale=4';
      document.head.appendChild(meta);
    });
    const files=manifest.content_scripts[0].js;
    await page.evaluate(version=>{
      const event=()=>{
        const set=new Set();
        return {addListener:f=>set.add(f),removeListener:f=>set.delete(f),count:()=>set.size};
      };
      window.nativeBay=document.querySelector('.ug-bay');
      window.bayClicks=0;
      nativeBay.addEventListener('click',()=>bayClicks++);
      window.browser={
        runtime:{id:'offline611',getURL:f=>new URL('/'+f,location.origin).href,getManifest:()=>({version}),
          onMessage:event(),onConnect:event(),sendMessage:async()=>({})},
        storage:{local:{get:async k=>k==='pcpPref'?{pcpPref:{ball:true}}:
          Array.isArray(k)&&k.includes('pcpSnap')?{pcpSnap:structuredClone(window.snap611)}:{},
          set:async()=>{},remove:async()=>{}},onChanged:event()}
      };
    },manifest.version);
    await inject(page,files.slice(0,files.indexOf('game.js')));
    await page.evaluate(()=>{
      const snap=PCP.slim({trainer:{id:611,since:1},mons:[],team:[],dex:{},adv:{chapter:83,unlocked:101},
        under:{day:PCP.ugDate(),slots:[],sent:0,extra:0,next:[]}});
      window.snap611={...snap,under:{...snap.under,best:0,top:150},readAt:Date.now()};
    });
    const original=await metrics(cdp);
    let warm;
    for(let i=0;i<=5;i++){
      if(i) await page.evaluate(()=>{
        window.previous611=pcpGameLifecycle588.options.signal;
        document.documentElement.dataset.pcpInst='stale';
        // This legacy root no longer exists in the current default layout.
        const dock=document.createElement('div');
        dock.dataset.pcp='dock';
        document.body.append(dock);
      });
      await inject(page,['game.js','hud-health.js']);
      await page.waitForLoadState('networkidle');
      // Let the page clock expire fetch timeout signals and their saved stacks.
      await page.clock.fastForward(30000);
      const state=await page.evaluate(()=>{
        if(window.previous611&&!previous611.aborted)throw Error('old owner still active');
        delete window.previous611;
        if(pcpGameLifecycle588.options.signal.aborted||!nativeBay.isConnected)throw Error('owner or native bay lost');
        const count=sel=>document.querySelectorAll(sel).length;
        if(count('style[data-pcp=nozoom]')!==1||!document.querySelector('meta[name=viewport]').content.endsWith('maximum-scale=4'))throw Error('touch settings changed or duplicated');
        for(const key of ['minbar','btn','ball','afk','health220','perfline','style','minbar-style','mark-style','health-style','routes-style']){
          if(count('[data-pcp="'+key+'"]')!==1)throw Error('missing or duplicate '+key);
        }
        for(const sel of ['[data-pcp-maximize]','[data-ug-start602]','style#native','style#pcp-render74','style#pcp-hard72']){
          if(count(sel)!==1)throw Error('missing or duplicate '+sel);
        }
        if(count('[data-pcp=dock]'))throw Error('stale dock');
        const options=document.querySelector('[data-ug-start602]').options;
        return {floors:[...options].filter(o=>!o.disabled).map(o=>+o.value),
          roots:count('[data-pcp]'),styles:count('style'),slots:count('[data-pcp-slot600]')};
      });
      assert.deepEqual(state.floors,[0,1,25,50,75,100,150],'under.best=0, under.top=150');
      const row=await metrics(cdp);
      console.log('VX611 replacement='+i,JSON.stringify({...row,...state}));
      if(!warm)warm={row,state};
      assert.ok(state.slots>0);
      assert.deepEqual(state,warm.state);
      assert.equal(row.JSEventListeners,warm.row.JSEventListeners,'listener drift');
      assert.equal(row.Nodes,warm.row.Nodes,'node drift');
      assert.ok(row.JSHeapUsedSize-warm.row.JSHeapUsedSize<2*1024*1024,'heap drift');
      assert.deepEqual(errors,[]);
    }
    const ids=new Set();
    cdp.on('Debugger.scriptParsed',e=>{if(/\/(game|hud-health|pichu|render-mode)\.js$/.test(e.url))ids.add(e.scriptId)});
    await cdp.send('Debugger.enable');
    const globals=['window','document','visualViewport','screen.orientation'];
    const before=await listenerCount(cdp,ids,globals);
    const controls=await page.evaluate(()=>{
      window.held611=['minbar','btn','afk','ball','hudgrip','health220','pause','hud-more','hud-reset']
        .map(key=>document.querySelector('[data-pcp="'+key+'"]'));
      return held611.map((_,index)=>'held611['+index+']');
    });
    const mounted=await listenerCount(cdp,ids,controls);
    assert.ok(mounted>=controls.length);
    await page.evaluate(()=>{
      document.querySelector('[data-pcp=health220]').click();
      if(!document.querySelector('dialog[open]'))throw Error('health dialog did not open');
      dispatchEvent(new PageTransitionEvent('pagehide',{persisted:false}));
    });
    const after=await listenerCount(cdp,ids,globals);
    assert.ok(before>0);
    assert.equal(after,0);
    assert.equal(await listenerCount(cdp,ids,controls),0,'listeners on retained HUD controls');
    await cdp.send('Debugger.disable');
    await page.evaluate(()=>{delete window.held611;nativeBay.click()});
    await page.clock.fastForward(30000);
    const end=await metrics(cdp);
    assert.ok(end.Nodes<=original.Nodes+4,'detached HUD retained after teardown');
    assert.deepEqual(await page.evaluate(()=>({
      roots:document.querySelectorAll('[data-pcp],[data-pcp-slot600],[data-pcp-maximize],[data-pcp-ug-route],dialog,style:not(#native)').length,
      native:nativeBay===document.querySelector('.ug-bay')&&bayClicks===1&&!!document.getElementById('native'),
      extension:browser.runtime.onMessage.count()+browser.runtime.onConnect.count()+browser.storage.onChanged.count()
    })),{roots:0,native:true,extension:0});
    assert.deepEqual(errors,[]);
    console.log('PASS VX611 5 stale replacements, under.top=150, teardown roots=0, global listeners '+before+' → '+after+', HUD control listeners '+mounted+' → 0, nodes='+end.Nodes);
  } finally {await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1});
