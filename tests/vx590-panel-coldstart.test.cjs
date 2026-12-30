'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const { execFileSync } = require('node:child_process');
const pw = require(process.env.PCP_PLAYWRIGHT || 'playwright');
const root = path.resolve(__dirname, '..');
const chrome = path.join(root, 'chrome');
const baseline = '5a072b3';
const app = fs.readFileSync(path.join(chrome, 'app.js'), 'utf8');
const raw = (app.match(/\b(?:document|window)\.addEventListener\(/g) || []).length;
const empty = (app.match(/\bcatch\s*(?:\([^)]*\))?\s*\{\s*\}/g) || []).length;
const workers = (app.match(/new Worker\(/g) || []).length;
assert.ok(raw <= 6);
assert.equal(empty, 0);
assert.equal(workers, 1);
console.log('PASS VX588C raw listeners=' + raw + ', empty catches=' + empty + ', worker constructors=' + workers);

const types = { '.js':'application/javascript', '.css':'text/css', '.html':'text/html', '.json':'application/json', '.png':'image/png', '.woff2':'font/woff2' };
// Serve both revisions from the same loopback origin, with fresh storage and
// identical scripts, data and cache policy except for the two files under test.
const files = new Map();
for (const name of ['app.js', 'style.css']) {
  files.set('/base/' + name, execFileSync('git', ['show', baseline + ':chrome/' + name], { cwd:root, maxBuffer:4<<20 }));
}
const server = http.createServer((req, res) => {
  const m = /^\/(base|new)\/((?:data\/|fonts\/)?[\w.-]+)$/.exec(req.url);
  const ext = m && path.extname(m[2]);
  if (!types[ext]) return res.writeHead(404).end();
  const k = files.has(req.url) ? req.url : m[2];
  if (!files.has(k)) {
    const p = path.join(chrome, k);
    if (!fs.existsSync(p)) return res.writeHead(404).end();
    files.set(k, fs.readFileSync(p));
  }
  res.writeHead(200, { 'Content-Type':types[ext], 'Cache-Control':'no-store', 'Content-Security-Policy':"default-src 'self' data: blob: 'unsafe-inline'" });
  res.end(m[2] === 'app.js' ? 'window.start590=performance.now();\n' + files.get(k) : files.get(k));
});

global.self = global;
require('../chrome/core.js');
const time = Date.parse('2026-12-26T14:00:00+08:00');
const mons = Array.from({length:480}, (_, i) => ({ uid:i+1, id:i+1, level:85, rank:3, shiny:i%3===0 }));
const snap = PCP.slim({
  trainer:{id:590,since:123}, updatedAt:time, mons, team:[1,2,3,4,5,6],
  adv:{chapter:83,unlocked:101,badges:['Maître','Maître Johto','Maître Hoenn','Maître Sinnoh','Maître Unys','Maître Kalos']},
  dex:Object.fromEntries(mons.map(m => [m.id,{caught:1,shiny:m.shiny?1:0}])),
  under:{day:PCP.ugDate(time),slots:[],sent:2,extra:0,best:200,next:['flooded','dark']}, items:{'rare-candy':20}
});
snap.readAt = time;
async function sample(browser, build, width, height) {
  const page = await browser.newPage({ viewport:{width,height}, timezoneId:'Asia/Shanghai', hasTouch:width<=820 });
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  page.setDefaultTimeout(10000);
  try {
    await page.addInitScript(({time, snap}) => {
      Date.now = () => time;
      window.browser = {
        runtime:{ id:'test590',getURL:x=>new URL(x,location.href).href,getManifest:()=>({version:'5.8.0'}),sendMessage:async()=>({}),onMessage:{addListener(){}} },
        storage:{local:{get:async k=>k==null||k==='pcpSnap'?{pcpSnap:structuredClone(snap)}:{},set:async()=>{},remove:async()=>{}},onChanged:{addListener(){}}}
      };
      // Cold extension path: no localStorage copy. The extension supplies
      // its snapshot asynchronously through glue.js, not a test render hook.
      const observer = new MutationObserver(() => {
        if (!document.querySelector('#main[data-page=home] .home105')) return;
        observer.disconnect();
        window.commit590 = performance.now() - start590;
        void document.body.offsetHeight;
        window.cold590 = performance.now() - start590;
        window.lazy590 = ['atlas','special','whole403'].filter(k =>
          typeof Object.getOwnPropertyDescriptor(PCP_APP.data(),k)?.get === 'function');
      });
      observer.observe(document,{childList:true,subtree:true});
    }, { time, snap });
    await page.goto('http://127.0.0.1:' + server.address().port + '/' + build + '/planner.html', {waitUntil:'domcontentloaded'});
    await page.waitForFunction(() => window.cold590);

    const result = await page.evaluate(async () => {
      const main = document.getElementById('main');
      const inspect = () => ({
        page:main.dataset.page, html:main.innerHTML, overflow:document.documentElement.scrollWidth-innerWidth,
        inner:main.scrollWidth-main.clientWidth,
        touch:Math.min(...Array.from(document.querySelectorAll('#tabs button,header .tools2111 button,#main .ck570-acts button'), b => {
          const rect=b.getBoundingClientRect();
          if(b.closest('details:not([open])'))return Infinity;
          return Math.round(Math.min(rect.height,rect.width));
        }))
      });
      const views = [inspect()], times = [];
      for (const tab of ['rem','home','dex','home']) {
        const button = document.querySelector('#tabs .main-tabs [data-t='+tab+']');
        const ready = new Promise(resolve => {
          const observer = new MutationObserver(() => {
            if (main.dataset.page===tab) { observer.disconnect(); resolve() }
          });
          observer.observe(main,{childList:true});
        });
        const t = performance.now();
        button.click();
        await ready;
        void main.offsetHeight;
        times.push(performance.now()-t);
        views.push(inspect());
      }
      const data = PCP_APP.data();
      PCC.validateCombat(data);
      const tables = 'meta species ug boss xp mega guides dex farm taste breed evo route wx bloc moves live wild capture story obtainable legplaces ugUlt atlas special whole403 endgame565 eventRules569'.split(' ');
      const missing = tables.filter(k => !data[k] || data[k] !== data[k]);
      return {views,times,cold:cold590,commit:commit590,missing,lazy:lazy590};
    });
    assert.deepEqual(result.missing,[]);
    for (const view of result.views) {
      assert.doesNotMatch(view.html,/这一页算的时候出错了/);
      if (build === 'new') {
        const label = width+' '+view.page;
        assert.ok(view.overflow<=0 && view.inner<=0,label+' overflow '+view.overflow+'/'+view.inner);
        assert.ok(view.touch>=44,label+' touch target '+view.touch);
      }
    }
    assert.deepEqual(errors,[]);
    return result;
  } finally { await page.close() }
}

function normDynamicHtml(s) {
  return String(s || '')
    .replace(/v?(?:5|6)\.\d+\.\d+/g, 'V.X.Y')
    .replace(/<details[^>]*>\s*<summary>[^<]*V\.X\.Y<\/summary>[\s\S]*?<\/details>/gi, '<details data-vernote="1">NORM</details>')
    .replace(/<small[^>]*data-health590[^>]*>[\s\S]*?<\/small>/gi, '<small data-health590>NORM</small>')
    .replace(/<small[^>]*data-trade-status590[^>]*>[\s\S]*?<\/small>/gi, '<small data-trade-status590>NORM</small>');
}
function sameContent(before,after) {
  after.views.forEach(({page,html},i) => {
    const a = normDynamicHtml(html), expected = normDynamicHtml(before.views[i].html);
    if (a===expected) return;
    let n=0;
    while(n<a.length && a[n]===expected[n]) n++;
    assert.fail(page+' changed at '+n+' '+expected.slice(n,n+80)+' vs '+a.slice(n,n+80));
  });
}

const median = rows => rows.slice().sort((a,b)=>a-b)[Math.floor(rows.length/2)];
async function checkFallback(browser) {
  const page = await browser.newPage({viewport:{width:320,height:844}});
  const errors = [];
  page.on('pageerror',e=>errors.push(e.message));
  page.setDefaultTimeout(8000);
  try {
    await page.addInitScript(() => {
      window.requestIdleCallback = () => 1; // No idle opportunity before the first read.
      window.browser = {
        runtime:{id:'offline',getURL:x=>new URL(x,location.href).href,getManifest:()=>({version:'5.8.0'}),sendMessage:async()=>({}),onMessage:{addListener(){}}},
        storage:{local:{get:async()=>({}),set:async()=>{},remove:async()=>{}},onChanged:{addListener(){}}}
      };
    });
    await page.route('**/data/special.json',r=>r.fulfill({status:200,body:'{'}));
    await page.goto('http://127.0.0.1:'+server.address().port+'/new/planner.html');
    await page.locator('#main section.pcp-notes').waitFor();
    const state=await page.evaluate(s=>{
      const d=PCP_APP.data();
      const before=typeof Object.getOwnPropertyDescriptor(d,'atlas').get;
      const first=d.atlas;
      PCP_APP.setSnap(s,'manual');
      return [before, first.rows.length>0, first===d.atlas, d.special, d.special];
    },snap);
    assert.deepEqual(state,['function',true,true,null,null]);
    await page.locator('.home105').waitFor();
    const sizes=await page.evaluate(()=>{
      const size=()=>parseFloat(getComputedStyle(document.querySelector('.ck570-main b')).fontSize);
      const a=size(); PCP_APPLY_PREF({font224:120}); const b=size();
      PCP_APPLY_PREF({font224:100}); return [a,b,size()];
    });
    assert.ok(sizes[1]>sizes[0]&&sizes[0]===sizes[2],'text zoom '+sizes);
    assert.deepEqual(errors,[]);
    console.log('PASS empty panel, late save, immediate atlas, malformed optional index, text zoom/reset');
  } finally {await page.close()}
}

async function benchmark(browser) {
  const runs = {base:[],new:[]};
  for (let i=0;i<9;i++) {
    for (const build of i%2 ? ['new','base'] : ['base','new']) {
      runs[build].push(await sample(browser,build,390,844));
    }
    sameContent(runs.base[i],runs.new[i]);
  }
  const ms = (build,key) => median(runs[build].map(r=>r[key]));
  const before = ms('base','cold'), after = ms('new','cold');
  console.log('Chromium '+baseline+' vs VX590C, 9 paired cold pages, 480 mons, identical Home/Settings/Dex DOM');
  console.log('app.js to Home DOM '+ms('base','commit').toFixed(1)+' -> '+ms('new','commit').toFixed(1)+' ms, including layout '+before.toFixed(1)+' -> '+after.toFixed(1)+' ms (-'+(100-100*after/before).toFixed(1)+'%)');
  const tabs = build => median(runs[build].map(r=>r.times.reduce((a,b)=>a+b))).toFixed(1);
  console.log('Four tab changes incl. layout '+tabs('base')+' -> '+tabs('new')+' ms');
  assert.ok(after<=before*0.8,'cold Home must be at least 20% faster');
}

(async()=>{
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  for (const engine of ['chromium','firefox']) {
    const browser = await pw[engine].launch();
    try {
      for (const [width,height] of [[320,844],[390,844],[820,1180],[1280,800]]) {
        const r = await sample(browser,'new',width,height);
        assert.deepEqual(r.lazy,['atlas','special']);
        console.log('PASS '+engine+' '+width+'x'+height+' 28 tables, zero overflow, zero page errors, lazy='+r.lazy);
      }
      await checkFallback(browser);
      // The historical benchmark also requires identical markup on both builds.
      if(engine==='chromium'&&!process.argv.includes('--smoke'))await benchmark(browser);
    } finally {await browser.close()}
  }
})().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>server.close());
