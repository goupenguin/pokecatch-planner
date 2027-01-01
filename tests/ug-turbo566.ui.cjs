'use strict';
// VX566 Turbo Underground Auto-Switch E2E suite (Chromium + Firefox):
// Verifies BOTH Memory Fast Path (Userscript / Firefox Android via Cloud.friends)
// and Chrome Isolated World Fast Path (no window.Cloud, 1-open shared probe + reuse):
// 1. MEM clean (4 bays + 12 offers): <=4 opens (0 probe/verify opens), <=2 workers, 0-open pre-dispatch verify + full 4-bay send
// 2. MEM +priorLoan (replace weak loan): <=4 opens, replaces loan safely
// 3. MEM pre-dispatch withdraw: caught in memory with 0 opens, sent===0
// 4. MEM mid-probe guards (withdraw, priorGone, switch, wild): 0 edits, 0 leaks
// 5. ISO clean & +priorLoan (Chrome isolated world): 4 opens total (down from 8-9), 0 leaks
// 6. ISO empty (0 friends): 4 opens, 0 workers
const fs = require('node:fs');
const { selected: client, expose } = require('./client673.cjs');
const path = require('node:path');
const assert = require('node:assert/strict');

const root = path.resolve(__dirname, '..');
const readClient = suffix => fs.readFileSync(path.join(process.env.PCP_DIST633 || path.join(root, 'dist'), 'public-' + client.id + suffix), 'utf8');
const extDir = process.env.EXT517 ? path.resolve(process.env.EXT517) : path.join(root, 'chrome');
const readOff = f => fs.readFileSync(path.resolve(root, process.env.PCP_OFFICIAL440 || 'dist/official453', f), 'utf8');
const has0633 = fs.existsSync(path.join(root, 'dist/public-0633-app.js')) &&
  fs.existsSync(path.join(root, 'dist/public-0633-boot.js')) &&
  fs.existsSync(path.join(root, 'dist/public-0633.css'));

function extractHtml() {
  const boot = client ? readClient('-boot.js').replaceAll('\r\n', '\n') : has0633
    ? fs.readFileSync(path.join(root, 'dist/public-0633-boot.js'), 'utf8')
    : readOff('fetch440-boot.js');
  const marker = 'd=' + String.fromCharCode(96) + '\n  <div id="app"';
  const a = boot.indexOf(marker) + 3;
  assert.ok(a > 3, 'missing public client HTML');
  return boot.slice(a, boot.indexOf(String.fromCharCode(96), a));
}

function loadApp() {
  if (client) return expose(readClient('-app.js'), 'real440');
  const appPath = process.env.PCP_PUBLIC_APP
    ? path.resolve(root, process.env.PCP_PUBLIC_APP)
    : path.join(root, has0633 ? 'dist/public-0633-app.js' : 'dist/public509-app.js');
  const raw = fs.readFileSync(appPath, 'utf8');
  if (has0633 && !process.env.PCP_PUBLIC_APP) {
    const anchor = ',t.__seal()}()})();';
    if (raw.includes(anchor)) return raw.replace(anchor, ',t.__seal(),window.real440=t}()})();');
    return raw.slice(0, raw.lastIndexOf('}()})();')) + ';window.real440=t}()})();';
  }
  if(raw.includes(',Ia().catch(Lt)}()})();'))return raw.replace(',Ia().catch(Lt)}()})();',',window.real440=t,Ia().catch(Lt)}()})();');
  return raw.replace(',qt()}()})();', ',window.real440=a}()})();');
}

async function runScenario(browser, { name, isolated, kind, doSend = false }) {
  const errors = [];
  const page = await browser.newPage({ viewport: kind==='recoverData'?{width:820,height:1180}:kind==='recoverHang'?{width:1280,height:800}:{ width: 390, height: 844 }, hasTouch: true, serviceWorkers: 'block' });
  page.setDefaultTimeout(20000);
  page.on('pageerror', e => errors.push(e.message));
  // Use the same game day and time in the native page and in every worker.
  // Keep durations ticking so deadlines, cancel and confirmation still run.
  const at=Date.parse(kind==='flightLate'?'2026-12-31T21:28:00Z':'2026-12-31T04:00:00Z');
  const clock='globalThis.Date=class extends Date{static now(){return super.now()+'+(at-Date.now())+'}constructor(...args){super(...(args.length?args:[Date.now()]))}};\n';
  await page.addInitScript({content:clock});
  const html = extractHtml();
  const css = client ? readClient('.css') : has0633 && !process.env.PCP_PUBLIC_APP
    ? fs.readFileSync(path.join(root, 'dist/public-0633.css'), 'utf8')
    : readOff('game440.css');
  const zh = client ? readClient('-zh.js') : has0633 && !process.env.PCP_PUBLIC_APP && fs.existsSync(path.join(root, 'dist/public-0633-zh.js'))
    ? fs.readFileSync(path.join(root, 'dist/public-0633-zh.js'), 'utf8')
    : readOff('zh440.js');
  const appCode = loadApp();

  await page.route('**/*', r => {
    const u = r.request().url(), p = new URL(u).pathname;
    if (u === 'https://pokecatch-online.app/') {
      return r.fulfill({ contentType: 'text/html', body: '<!doctype html><html lang="zh-Hans" class="px"><head><meta charset="utf-8"></head><body>' + html + '</body></html>' });
    }
    if (/^blob:|^data:/.test(u)) return r.continue();
    if (p==='/worker.js'||p==='/save-worker.js')return r.fulfill({contentType:'text/javascript',body:clock+fs.readFileSync(path.join(extDir,p),'utf8')});
    if (/^\/(?:data\/)?[\w.-]+\.(js|css|json)$/.test(p) && fs.existsSync(path.join(extDir, p))) return r.fulfill({ path: path.join(extDir, p) });
    if (/\.(png|gif|webp|svg|woff2)$/.test(p)) {
      return r.fulfill({ status: 200, body: Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+ip1sAAAAASUVORK5CYII=', 'base64'), contentType: 'image/png' });
    }
    return r.abort();
  });

  const day = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Paris' }).format(at);
  const version = JSON.parse(fs.readFileSync(path.join(extDir, 'manifest.json'), 'utf8')).version;
  await page.addInitScript(({ day, version, buildTag }) => {
    localStorage.setItem('pokecatch.dayfile', JSON.stringify({ day }));
    Object.defineProperty(navigator, 'onLine', { get: () => true });
    window.ONLINE = 1;
    window.BUILD = buildTag;
    window.LANG_PICK = { pref: 'zh-Hans', lang: 'zh-Hans', LANGS: ['zh-Hans', 'fr'] };
    window.Theme = { on() {}, get() { return 'dark'; }, pref: 'dark', resolved: () => 'dark', set() {}, apply() {} };
    const sub = [], store = {};
    window.browser = {
      runtime: { id: 'sim', getURL: x => location.origin + '/' + x, getManifest: () => ({ version }), sendMessage: async () => ({}), onMessage: { addListener() {} } },
      storage: { onChanged: { addListener(f) { sub.push(f); } }, local: { get: async k => Object.fromEntries([].concat(k).map(key => [key, store[key]])), set: async v => { Object.assign(store, v); for (const f of sub) f(Object.fromEntries(Object.entries(v).map(([k, val]) => [k, { newValue: val }])), 'local'); }, remove: async () => {} } }
    };
  }, { day, version, buildTag: client?.build || (has0633 && !process.env.PCP_PUBLIC_APP ? 'e2057e16bb' : '9e78ef7b17') });

  await page.goto('https://pokecatch-online.app/');
  if(kind==='flightLocal'||kind==='flightLate')await page.evaluate(hash=>{
    const tag=document.createElement('script');tag.type='application/json';tag.src='/bundle/app.'+hash+'.js';document.head.append(tag);
  },client.hash.slice(0,10));
  await page.addStyleTag({ content: css });
  await page.addScriptTag({ content: zh });
  if(kind.endsWith('Xp'))await page.evaluate(hash=>{
    const tag=document.createElement('script');tag.type='application/json';tag.src='/bundle/app.'+hash+'.js';document.head.append(tag);
  },client.hash.slice(0,10));
  await page.addScriptTag({ content: appCode });

  await page.evaluate(({ day, isolated, kind }) => {
    const a = window.real440, E = a.Game; E.load(); const S = E.S;
    const ids = [1,4,7,65,130,149,3,6,9,74,111,112,93,94,56,55,248,376,445,462,530,609,635,637,212];
    const mons = [];
    for (let i = 0; i < 80; i++) mons.push({ uid: 'box' + i, id: 16 + (i % 40), level: 40, rank: 0, xp: 0, shiny: false });
    ids.forEach((id, i) => mons.push({ uid: 'u' + i, id, level: 92, rank: 3, xp: 0, shiny: i < 6 }));
    const list = kind === 'empty' ? [] : [
      { name: '秘密好友A', uid: 'fA', since: 11, pts: 10000, status: 'accepted', lend: [{ u: 'a1', id: 445, level: 100, rank: 5, shiny: true, sb: 20 }, { u: 'z1', id: 6, level: 70, rank: 1, shiny: false }] },
      { name: '秘密好友B', uid: 'fB', since: 22, pts: 10000, status: 'accepted', lend: [{ u: 'b1', id: 376, level: 100, rank: 5, shiny: true, sb: 20 }, { u: 'b2', id: 637, level: 100, rank: 5, shiny: true, sb: 20 }] },
      { name: '秘密好友C', uid: 'fC', since: 33, pts: 10000, status: 'accepted', lend: [{ u: 'c1', id: 530, level: 100, rank: 5, shiny: true, sb: 20 }, { u: 'c2', id: 609, level: 100, rank: 5, shiny: true, sb: 20 }] },
      { name: '秘密好友D', uid: 'fD', since: 44, pts: 10000, status: 'accepted', lend: [{ u: 'd1', id: 635, level: 100, rank: 5, shiny: true, sb: 20 }] }
    ];
    Object.assign(S, {
      trainer: { ...(S.trainer || {}), id: 566, since: 777, name: 'Turbo' },
      team: [],
      mons,
      adv: { ...(S.adv || {}), chapter: 0, unlocked: 87, paused: true, badges: ['Forêt','Maître Kanto','Maître Johto','Maître Hoenn','Maître Sinnoh','Maître Unys','Maître Kalos'], nodes: [{ name: 'Route 1', type: 'wild' }], node: 0, gifts: {} },
      fl: { day, under: {}, used: {}, copies: {} },
      eventTeams: {},
      under: { day, best: 150, extra: 3, used: {}, slots: [], sent: 0, n: 1, next: ['flooded','ancient','crystal','volcanic'] }
    });
    // Use the current 0.6.401 chapter layout so native migration cannot change story progress during XP tests.
    if(kind.endsWith('Xp'))S.adv.layout=6;
    if(kind==='partialXp')S.eventTeams['under:1']=['u0','u1','u2'];
    if (kind === 'priorLoan' || kind === 'priorGone') {
      const m = list[0].lend[1], key = 'f:fA:z1';
      S.fl.copies[key] = { ...m, uid: key, xp: 0, lent: { from: 'fA', u: 'z1' } };
      S.eventTeams['under:0'] = [key, 'u0', 'u1'];
    }
    if(kind==='flightLocal'||kind==='flightLate'){
      S.adv.layout=6;a.Adventure.ensure();
    }
    if(kind.startsWith('recover')){
      S.under.next=['flooded','crystal','ancient','volcanic'];
      list.length=0;
    }
    const cold=kind.startsWith('cold'),bays=cold?Number(kind.slice(-1)):4;
    if(cold){
      S.under.extra=bays-1;S.under.next=S.under.next.slice(0,bays);
      S.under.sent=8+Math.min(2,bays-1)-bays;
    }
    E.save();
    if (typeof a.Cloud?.friends?.test === 'function') a.Cloud.friends.test(list);
    else a.Cloud = { ...a.Cloud, eggServer: false, friends: { ...a.Cloud.friends, list, loaded: true, isTest: true } };
    if (!isolated) window.Cloud = a.Cloud; else delete window.Cloud;
    if(cold){
      const set=rows=>{if(a.Cloud.friends.test)a.Cloud.friends.test(rows);else a.Cloud.friends.list=rows};
      set([]);window.loaded709=false;window.reads709=0;
      const send=browser.runtime.sendMessage;
      browser.runtime.sendMessage=async m=>{
        if(m.pcp!=='readFriends570')return send(m);
        window.reads709++;
        if(kind.includes('Cancel'))return new Promise(()=>{});
        if(kind.includes('None')&&!window.retry709)return {ok:false,status:'loading'};
        if(!loaded709){
          if(kind.includes('Dom')){
            if(!window.timer709)window.timer709=setTimeout(()=>{set(list);window.loaded709=true},2300);
            return {ok:false,status:'loading'};
          }
          await new Promise(r=>setTimeout(r,1900));
          set(list);window.loaded709=true;
        }
        return PCP.friendPage662(m.owner,'local',a);
      };
    }
    document.body.classList.remove('titled');
    document.querySelectorAll('.title-fx,#screen-title').forEach(x => x.remove());
    Object.defineProperty(a.App, 'current', { get: () => 'underground' });
    a.App.refresh = () => a.Screens.underground.render();
    document.querySelectorAll('.screen.active').forEach(x => x.classList.remove('active'));
    document.querySelector('#screen-underground').classList.add('active');
    a.Screens.underground.enter(); a.Screens.underground.render(); E.save();

    window.__t566 = { opens: 0, workers: 0, edits: 0, leaked: false, faulted: false, sendOpens: 0, inSend: false };
    let wasOpen = false;
    new MutationObserver(() => {
      const isOpen = !!document.getElementById('evt-pick')?.classList.contains('open');
      if (isOpen && !wasOpen) {
        window.__t566.opens++;
        if(kind==='partialXp'&&window.__t566.opens===2){
          S.mons.find(m=>m.uid==='box0').xp++;
          E.save();window.__t566.faulted=true;
        }
        if (window.__t566.inSend) window.__t566.sendOpens++;
      }
      wasOpen = isOpen;
    }).observe(document.body, { attributes: true, subtree: true, childList: true, attributeFilter: ['class'] });
    document.addEventListener('pointerdown', e => {
      if (!e.isTrusted && e.target?.closest?.('#evt-pick')) window.__t566.edits++;
    }, true);
    // Hold only synthetic preview replies until the user presses Prepare.
    // The workers still run the real battles, with their normal deadlines.
    const gate762=kind.startsWith('flight')&&new Promise(resolve=>{window.finish762=resolve});
    const origPost = Worker.prototype.postMessage;
    Worker.prototype.postMessage = function(x, ...args) {
      if(gate762&&x?.jobs?.some(j=>j.job?.lend440)){
        if(kind==='flightLocal'||kind==='flightLate')__t566.local762=!!(x.snap.localUnder689&&x.jobs[0].job.fixed252);
        const receive=this.onmessage;
        this.onmessage=e=>gate762.then(()=>receive.call(this,e));
      }
      if(kind.startsWith('recover')&&x?.jobs?.some(j=>j.job?.k==='ugPicker'&&!j.job.lend440)){
        window.__t566.workers++;
        if(kind==='recoverNormal')return origPost.call(this,x,...args);
        if(kind==='recoverData')queueMicrotask(()=>this.onmessage?.({data:{t:'fail',err:'data'}}));
        else if(kind==='recoverHang')return;
        else if(kind==='recoverChannel')queueMicrotask(()=>this.onmessageerror?.({}));
        else queueMicrotask(()=>this.onerror?.({message:'Worker disconnected'}));
        return;
      }
      if (x?.jobs?.some(j => j.job?.lend440)) {
        window.__t566.workers++;
        if (/f:fA:|f:fB:|秘密好友/.test(JSON.stringify(x))) window.__t566.leaked = true;
        if(kind.endsWith('Xp')){
          window.__t566.fixed=x.snap.localUnder689&&x.jobs[0].job.fixed252;
          if(!document.querySelector('[data-batch8=cancel]'))return origPost.call(this,x,...args);
        }
        if (!window.__t566.faulted && ['withdraw', 'priorGone', 'switch', 'wild', 'actorXp', 'otherXp'].includes(kind)) {
          window.__t566.faulted = true;
          if (kind === 'otherXp' || kind === 'actorXp') {
            const uid=kind==='otherXp'?'box0':x.jobs.find(j=>j.job?.lend440).job.lend440.base[0];
            S.mons.find(m=>m.uid===uid).xp++;
            E.save();
          }
          if (kind === 'withdraw') a.Cloud.friends.list[0].lend = [];
          if (kind === 'priorGone') a.Cloud.friends.list[0].lend = a.Cloud.friends.list[0].lend.filter(m => m.u !== 'z1');
          if (kind === 'switch') { S.trainer.id++; E.save(); }
          if (kind === 'wild') { S.adv.battle = { kind: 'wild', enemies: [{ uid: 'w1', id: 19, shiny: true }] }; E.save(); }
        }
      }
      return origPost.call(this, x, ...args);
    };
  }, { day, isolated, kind });

  if(kind.startsWith('recover')){
    await page.addScriptTag({path:path.join(root,'pcplanner.user.js')});
    await page.waitForSelector('[data-pcp-ug-toggle]');
    await page.locator('[data-ug-slot="1.0"]').first().tap();
    try {
      await page.waitForFunction(()=>window.real440.Game.S.eventTeams['under:1']?.filter(Boolean).length===3,null,{timeout:10000});
    } catch(e) {
      console.log(await page.evaluate(()=>[window.__t566,document.body.innerText.split('\n').filter(x=>/配队|换队|水晶|重试|确认/.test(x)).slice(-12),window.real440.Game.S.eventTeams]),errors);
      throw e;
    }
    const result=await page.evaluate(()=>[window.__t566,window.real440.Game.S.eventTeams]);
    await page.screenshot({path:path.join(root,'dist',name+'.png')});
    console.log(name,result[1]['under:1'],result[0].edits);
    assert.deepEqual(result[1]['under:0'],[]);
    assert.deepEqual(result[1]['under:2'],[]);
    assert.deepEqual(result[1]['under:3'],[]);
    assert.equal(result[0].workers,1);
    assert.equal(new Set(result[1]['under:1']).size,3);
    await page.close();
    return result[1]['under:1'];
  }
  for (const f of JSON.parse(fs.readFileSync(path.join(extDir, 'manifest.json'), 'utf8')).content_scripts[0].js) {
    await page.addScriptTag({ path: path.join(extDir, f) });
  }
  await page.evaluate(()=>{
    const bays=new WeakMap();
    for(const key of ['loanTurns689','loanOptions535']){
      const solve=PCP[key];
      PCP[key]=(row,...args)=>{
        bays.set(row.team,row.bay);
        return solve(row,...args);
      };
    }
    const choose=PCP.jointDepartures689;
    PCP.jointDepartures689=(...args)=>{
      const best=choose(...args);
      if(best)__t566.plan={borrow:best.borrow,teams:best.picks.map((p,i)=>({
        bay:bays.get(args[2].bases689[i]),team:p.team.map(String)
      }))};
      return best;
    };
  });
  await page.locator('[data-pcp-ug-toggle]').waitFor({ state: 'visible' });
  await page.locator('[data-pcp-ug-toggle]').tap();
  await page.waitForFunction(() => /路线详情|收起详情/.test(document.querySelector('[data-pcp-ug-toggle]')?.innerText), null, { timeout: 20000 });
  const prepare = page.locator('[data-batch8=prepare]').first();
  const send = page.locator('[data-batch8=send]').first();
  await prepare.waitFor({ state: 'visible' });
  const cold=kind.startsWith('cold'),bays=cold?Number(kind.slice(-1)):4;
  let preview709;
  if(cold){
    assert.match(await prepare.innerText(),new RegExp(bays+'\\s*队'));
    if(kind.includes('Preview')){
      await page.waitForFunction(()=>/已比较好友/.test(document.querySelector('[data-ug-unified568]')?.innerText),null,{timeout:18000});
      assert(await page.evaluate(()=>__t566.workers>=1&&__t566.opens===0));
      preview709=await page.evaluate(()=>Object.fromEntries([...document.querySelectorAll('[data-ug-team]')].map(el=>
        ['under:'+el.dataset.ugBay,el.dataset.ugUids.split(',').filter(Boolean)])));
      assert.equal(Object.keys(preview709).length,bays);
      if(process.env.PCP_SHOTS)await page.screenshot({path:path.join(process.env.PCP_SHOTS,name+'.png')});
    }
  }
  const flight=kind.startsWith('flight');
  if(flight)await page.waitForFunction(()=>__t566.workers===2);
  const late=kind==='flightLate';
  const initialHold=late?await page.locator('[data-pcp-hold226]').first().textContent():'';
  if(late)assert.match(initialHold,/本批先派 3 队.*暂留 .*位.*后续批次/);
  const t0 = Date.now();
  await prepare.tap();
  if(flight){
    const cancel=page.locator('[data-batch8=cancel]');
    await cancel.waitFor({state:'visible'});
    if(kind==='flightCancel')await cancel.tap();
    await page.evaluate(kind=>{
      const a=window.real440,S=a.Game.S;
      if(kind==='flightWithdraw')a.Cloud.friends.list.forEach(f=>{f.lend=[]});
      if(kind==='flightSwitch'){S.trainer.id++;a.Game.save()}
      if(kind==='flightWild'){S.adv.battle={kind:'wild',enemies:[{uid:'w1',id:19,shiny:true}]};a.Game.save()}
      window.finish762();
    },kind);
    if(kind==='flightLocal'||kind==='flightLate')assert(await page.evaluate(()=>__t566.local762));
    if(kind!=='flight'&&kind!=='flightLocal'&&kind!=='flightLate'){
      await cancel.waitFor({state:'hidden',timeout:8000});
      const st=await page.evaluate(()=>({t:__t566,sent:real440.Game.S.under.sent}));
      assert.equal(st.t.edits,0);assert.equal(st.sent,0);assert.equal(st.t.leaked,false);
      assert.equal(await send.count(),0);assert.deepEqual(errors,[]);
      await page.close();
      console.log('PASS stopped before first edit',name);
      return;
    }
  }

  if (['withdraw', 'priorGone', 'switch', 'wild', 'actorXp'].includes(kind)) {
    await page.waitForFunction(() => window.__t566.faulted, null, { timeout: 15000 });
    await page.locator('[data-batch8=cancel]').waitFor({ state: 'hidden', timeout: 8000 });
    const st = await page.evaluate(() => ({ t: window.__t566, et: window.real440.Game.S.eventTeams, sent: window.real440.Game.S.under.sent }));
    assert.equal(st.t.edits, 0, name + ': zero edits on guard abort');
    assert.equal(st.t.leaked, false, name + ': zero privacy leak');
    assert.equal(st.sent, 0);
    assert.equal(await send.count(), 0);
    assert.deepEqual(errors, []);
    await page.close();
    console.log('PASS guard', name);
    return;
  }

  if(cold&&kind.includes('Cancel')){
    const stop=page.locator('[data-batch8=cancel]');
    await page.waitForFunction(()=>reads709&&document.querySelector('[data-pcp-batch8]')?.textContent.includes('正在读取好友'),null,{timeout:5000});
    const clicked=Date.now();
    await stop.tap();
    await stop.waitFor({state:'hidden',timeout:1300});
    assert.equal(await page.locator('#evt-pick.open').count(),0);
    assert.equal(await send.count(),0);
    assert(await page.evaluate(()=>__t566.edits===0&&__t566.workers===0));
    assert.equal(await page.evaluate(()=>real440.Game.S.under.sent),8+Math.min(2,bays-1)-bays);
    assert.deepEqual(errors,[]);
    console.log('PASS pending read interrupted',name,Date.now()-clicked);
    await page.close();return;
  }
  if(cold&&kind.includes('None')){
    await page.waitForFunction(()=>/未加载完成/.test(document.querySelector('[data-pcp-batch8]')?.innerText),null,{timeout:16000});
    assert.equal(await page.locator('#evt-pick.open').count(),0);
    assert.equal(await send.count(),0);
    assert(await page.evaluate(()=>__t566.edits===0&&__t566.workers===0));
    try{await prepare.waitFor({state:'visible',timeout:4000})}
    catch(e){console.log('retry',await page.evaluate(()=>[document.querySelector('[data-pcp-batch8]')?.innerText,document.querySelector('[data-pcp-ug-toggle]')?.innerText,document.querySelector('[data-ug-unified568]')?.innerText,document.querySelector('[data-pcp-batch8]')?.outerHTML.slice(0,450)]),errors);throw e}
    await page.evaluate(()=>{window.retry709=true});
    await prepare.tap();
  }
  try{await send.waitFor({ state: 'visible', timeout: 20000 })}
  catch(e){console.error(name,await page.evaluate(()=>[document.querySelector('[data-pcp-batch8]')?.innerText,__t566,window.reads709]),errors);throw e}
  const prepMs = Date.now() - t0;
  const st = await page.evaluate(() => ({
    t: window.__t566,
    teams: Object.fromEntries(Object.entries(window.real440.Game.S.eventTeams).filter(([k]) => k.startsWith('under:'))),
    sent: window.real440.Game.S.under.sent,
    picker: !!document.querySelector('#evt-pick.open')
  }));
  assert.equal(st.t.leaked, false, name + ': zero privacy leak');
  if(kind.endsWith('Xp'))assert.ok(st.t.faulted&&st.t.fixed,JSON.stringify(st.t));
  assert.equal(st.picker, false, name + ': picker closed');
  assert.equal(st.sent, cold?8+Math.min(2,bays-1)-bays:0, name + ': prepare never dispatches');
  assert.ok(st.t.opens <= 4, name + ': opens <= 4 (got ' + st.t.opens + ')');
  if (kind === 'empty') assert.equal(st.t.workers, 0, name + ': 0 workers when no friends');
  else assert.ok(st.t.workers >= 1 && st.t.workers <= 2, name + ': batched <=2 workers (got ' + st.t.workers + ')');
  if(preview709)for(const [key,team] of Object.entries(preview709)){
    assert.equal(team.length,3);
    assert.deepEqual(st.teams[key],team,name+' preview must match all three saved slots in '+key);
  }
  const flat = Object.values(st.teams).flat();
  if(late){
    assert.equal(flat.length,9);
    assert.equal(new Set(flat).size,9);
    const held=await page.locator('[data-batch-hold226]').textContent();
    assert(initialHold.startsWith(held));
    const bay=+held.match(/暂留 (\d+)号/)[1]-1;
    assert.equal(st.teams['under:'+bay]?.length||0,0);
    assert.equal(st.t.opens,3);assert.equal(st.t.workers,2);
    assert.match(await send.textContent(),/确认派出 3 队/);
    assert.deepEqual(errors,[]);
    if(process.env.PCP_SHOTS)await page.screenshot({path:path.join(process.env.PCP_SHOTS,name+'.png')});
    await page.close();
    console.log('PASS delayed bay',held);
    return;
  }
  assert.equal(flat.length, 3*bays, name + ': all 4 bays filled');
  assert.equal(new Set(flat).size, 3*bays, name + ': no duplicate mons');
  if (kind === 'priorLoan') assert.ok(!flat.includes('f:fA:z1'), name + ': weak prior loan replaced');
  // A fixed route no longer favours using three loans. Check the actual
  // proposal against every saved trio, and require real loans for loan tests.
  const borrowed=flat.filter(u=>u.startsWith('f:'));
  assert.equal(borrowed.length,st.t.plan.borrow,name+': saved loan count');
  assert.equal(new Set(st.t.plan.teams.map(r=>r.bay)).size,bays);
  for(const {bay,team} of st.t.plan.teams){
    assert.ok(Number.isInteger(bay),name+': missing bay in proposal');
    assert.deepEqual(st.teams['under:'+bay],team,name+': proposed trio saved in bay '+bay);
  }
  if(kind==='empty')assert.equal(borrowed.length,0);
  if(kind==='clean'||kind==='priorLoan'||doSend==='withdrawAtReady'||doSend==='withdrawBeforeSend')
    assert.ok(borrowed.length>0,name+': must exercise live loans');

  if (doSend === 'staleBridge'||doSend === 'lostBridge'||doSend==='liveBridge') {
    assert.ok(borrowed.length>0,name+': needs a borrowed card');
    const reads=await page.evaluate(kind=>{
      const log=window.__t566;
      log.clicks=[];
      document.addEventListener('click',e=>{
        const btn=e.target.closest('[data-ug-go]');
        if(btn)log.clicks.push(btn.dataset.ugGo);
      },true);
      if(kind!=='liveBridge')real440.Cloud.friends.list.forEach(f=>{f.lend=[]});
      if(kind==='lostBridge')browser.runtime.sendMessage=async()=>({ok:false,status:'loading'});
      return window.reads709;
    },doSend);
    await send.tap();
    await page.locator('[data-batch8=cancel]').waitFor({state:'hidden',timeout:25000});
    const state=await page.evaluate(()=>({...window.__t566,reads:reads709,sent:real440.Game.S.under.sent}));
    if(doSend==='liveBridge'){
      assert.equal(state.sent,st.sent+bays);
      assert.equal(state.clicks.length,bays);
    }else{
      assert.deepEqual(state.clicks,[],name+': unverified guest must prevent the first click');
      assert.equal(state.sent,st.sent);
    }
    if(doSend!=='lostBridge')assert.ok(state.reads>reads,name+': must read the native roster again');
  } else if (doSend === 'withdrawAtReady') {
    await page.evaluate(()=>{
      const log=window.__t566;
      log.clicks=[];
      document.addEventListener('click',e=>{
        const btn=e.target.closest('[data-ug-go]');
        if(btn)log.clicks.push(btn.dataset.ugGo);
      },true);
      const watch=new MutationObserver(()=>{
        if(!/已派 0\/4/.test(document.querySelector('[data-pcp-batch8]')?.textContent))return;
        watch.disconnect();
        log.faulted=true;
        window.real440.Cloud.friends.list.forEach(f=>{f.lend=[]});
      });
      watch.observe(document.body,{childList:true,subtree:true});
    });
    await send.tap();
    await page.locator('[data-batch8=cancel]').waitFor({state:'hidden',timeout:25000});
    const state=await page.evaluate(()=>({...window.__t566,sent:real440.Game.S.under.sent}));
    assert.equal(state.faulted,true);
    assert.deepEqual(state.clicks,[],'a stale guest must stop even the first native click');
    assert.equal(state.sent,0);
  } else if (doSend === 'withdrawBeforeSend') {
    await page.evaluate(() => {
      window.__t566.inSend = true;
      window.real440.Cloud.friends.list.forEach(f => { f.lend = []; });
    });
    await send.tap();
    await page.locator('[data-batch8=cancel]').waitFor({ state: 'hidden', timeout: 8000 });
    const after = await page.evaluate(() => ({ sent: window.real440.Game.S.under.sent, sendOpens: window.__t566.sendOpens, txt: document.querySelector('[data-pcp-batch8]')?.innerText }));
    assert.equal(after.sent, 0, name + ': withdrawn loan blocks dispatch');
    assert.equal(after.sendOpens, 0, name + ': MEM pre-dispatch verify uses 0 picker opens');
    assert.match(after.txt, /借宠.*变化/);
  } else if (doSend === 'dispatch') {
    await page.evaluate(() => { window.__t566.inSend = true; });
    await send.tap();
    await page.waitForFunction(() => window.real440.Game.S.under.sent === 4, null, { timeout: 22000 });
    const after = await page.evaluate(() => ({ sent: window.real440.Game.S.under.sent, sendOpens: window.__t566.sendOpens }));
    assert.equal(after.sent, 4);
    if (!isolated) assert.equal(after.sendOpens, 0, name + ': MEM send verify uses 0 opens');
  }
  assert.deepEqual(errors, []);
  await page.close();
  console.log('PASS', name, prepMs + 'ms', 'opens=' + st.t.opens, 'workers=' + st.t.workers);
}

(async () => {
  const pw = require(process.env.PCP_PLAYWRIGHT || 'playwright');
  const selected = process.argv[2] || process.env.ENGINE407;
  const engines = selected ? [selected] : ['chromium', 'firefox'];
  for (const engine of engines) {
    const browser = await pw[engine].launch({ headless: true });
    try {
      if(process.env.BRIDGE848||process.env.DISPATCH848==='all'){
        for(const mode of (process.env.BRIDGE848||'staleBridge,lostBridge,liveBridge').split(','))
          await runScenario(browser,{name:engine+'-'+mode,isolated:true,kind:'cold1',doSend:mode});
        if(process.env.BRIDGE848)continue;
      }
      if(process.env.DISPATCH848){
        await runScenario(browser,{name:engine+'-withdraw-at-ready',isolated:false,kind:'clean',doSend:'withdrawAtReady'});
        continue;
      }
      if(process.env.GROWTH82){
        for(const kind of process.env.GROWTH82.split(','))await runScenario(browser,{name:engine+'-'+kind,isolated:false,kind,doSend:kind==='otherXp'?'dispatch':undefined});
        continue;
      }
      if(process.env.COLD709){
        for(const kind of process.env.COLD709.split(','))await runScenario(browser,{name:engine+'-'+kind,isolated:true,kind});
        continue;
      }
      if(process.env.FLIGHT762){
        for(const kind of process.env.FLIGHT762.split(','))await runScenario(browser,
          {name:engine+'-'+kind,isolated:false,kind,doSend:kind==='flight'||kind==='flightLocal'?'dispatch':false});
        continue;
      }
      if(process.env.RECOVER612){
        let expected;
        for(const kind of ['recoverNormal','recover','recoverData','recoverChannel','recoverHang']){
          const team=await runScenario(browser,{name:engine+'-'+kind,isolated:false,kind});
          if(expected)assert.deepEqual(team,expected);
          expected=team;
        }
        continue;
      }
      await runScenario(browser, { name: engine + ' MEM clean + 0-open send', isolated: false, kind: 'clean', doSend: 'dispatch' });
      await runScenario(browser, { name: engine + ' MEM +priorLoan', isolated: false, kind: 'priorLoan' });
      await runScenario(browser, { name: engine + ' MEM pre-send withdraw (0 opens)', isolated: false, kind: 'clean', doSend: 'withdrawBeforeSend' });
      await runScenario(browser, { name: engine + ' MEM guard withdraw', isolated: false, kind: 'withdraw' });
      await runScenario(browser, { name: engine + ' MEM guard priorGone', isolated: false, kind: 'priorGone' });
      await runScenario(browser, { name: engine + ' MEM guard switch', isolated: false, kind: 'switch' });
      await runScenario(browser, { name: engine + ' MEM guard wild', isolated: false, kind: 'wild' });
      await runScenario(browser, { name: engine + ' ISO clean', isolated: true, kind: 'clean' });
      await runScenario(browser, { name: engine + ' ISO +priorLoan', isolated: true, kind: 'priorLoan' });
      await runScenario(browser, { name: engine + ' ISO empty (0 workers)', isolated: true, kind: 'empty' });
      await runScenario(browser, { name: engine + ' ISO guard priorGone', isolated: true, kind: 'priorGone' });
    } finally {
      await browser.close();
    }
  }
})().catch(e => { console.error(e); process.exitCode = 1; });
