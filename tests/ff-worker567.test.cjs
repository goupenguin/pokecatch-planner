'use strict';
// VX567 regression suite:
// 1. Firefox Android Nightly (moz-extension://) native background Port Proxy (bg.js + game.js)
//    eliminates "配队资料加载失败" caused by Gecko blob:https:// worker cross-origin blocks
//    and synchronous URL.revokeObjectURL races.
// 2. Userscript localWorker403 delays URL.revokeObjectURL instead of synchronous finally revoke.
// 3. 4.2.0 consolidated navigation (6 daily tabs, 3 training tabs defaulting to Endgame,
//    merged battle hub & AFK/farm hub, backward-compatible deep links).
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const assert = require('node:assert/strict');

const ROOT = path.resolve(__dirname, '..');
const read = rel => fs.readFileSync(path.join(ROOT, rel), 'utf8');

// 1. Syntax check all modified files
for (const f of ['chrome/bg.js', 'chrome/game.js', 'chrome/app.js', 'chrome/compute.js', 'chrome/worker.js']) {
  new vm.Script(read(f), { filename: f });
}

// 2. Verify no synchronous finally URL.revokeObjectURL in createPCPWorker or userscript template
const gameSrc = read('chrome/game.js');
const tplSrc = read('scripts/classic-user.template.js');
assert.ok(!/finally\{\s*URL\.revokeObjectURL/.test(gameSrc), 'game.js must not revoke worker blob URL synchronously');
assert.ok(!/finally\{\s*URL\.revokeObjectURL/.test(tplSrc), 'classic-user.template.js must not revoke worker blob URL synchronously');
assert.ok(gameSrc.includes("base.startsWith('moz-extension://')"), 'game.js routes moz-extension:// workers via bg port proxy');

// 3. Test bg.js pcp-worker567 port proxy end-to-end with mock Firefox MV2 runtime + Worker
const bgSrc = read('chrome/bg.js');
const proxyIdx = bgSrc.indexOf('const BG_PORT_FILES567=');
assert.ok(proxyIdx > 0, 'bg.js has BG_PORT_FILES567');
const proxyBlock = bgSrc.slice(proxyIdx);

let connectHandler = null;
const spawned = [];
class MockNativeWorker {
  constructor(url) {
    this.url = url;
    this.terminated = false;
    this.posted = [];
    spawned.push(this);
  }
  postMessage(d) {
    this.posted.push(d);
    if (d?.t === 'run') {
      setTimeout(() => this.onmessage?.({ data: { t: 'done', tag: d.jobs[0].tag, res: { bay: 2, b: 'volcanic', team: ['u1', 'u2', 'u3'] } } }), 5);
    }
  }
  terminate() { this.terminated = true; }
}
const bgCtx = vm.createContext({
  Worker: MockNativeWorker,
  URL, Blob, setTimeout, clearTimeout,
  B: {
    runtime: {
      id: '{b527ddfa-b202-4855-9cf2-3094e3c1ab10}',
      getURL: p => 'moz-extension://fake-uuid/' + p,
      onConnect: { addListener: fn => { connectHandler = fn; } }
    }
  }
});
vm.runInContext(proxyBlock, bgCtx);
assert.equal(typeof connectHandler, 'function', 'onConnect listener registered');

function makePortPair(name, senderId) {
  const cMsg = [], bMsg = [], cDisc = [], bDisc = [];
  const clientPort = {
    name,
    postMessage: m => bMsg.forEach(fn => fn(m)),
    disconnect: () => bDisc.forEach(fn => fn()),
    onMessage: { addListener: fn => cMsg.push(fn) },
    onDisconnect: { addListener: fn => cDisc.push(fn) }
  };
  const bgPort = {
    name,
    sender: { id: senderId },
    postMessage: m => cMsg.forEach(fn => fn(m)),
    disconnect: () => cDisc.forEach(fn => fn()),
    onMessage: { addListener: fn => bMsg.push(fn) },
    onDisconnect: { addListener: fn => bDisc.push(fn) }
  };
  connectHandler(bgPort);
  return clientPort;
}

// Extract createBgPortWorker567 from game.js and wire it to our mock Firefox port
const fnStart = gameSrc.indexOf('function createBgPortWorker567');
const fnEnd = gameSrc.indexOf('async function createPCPWorker');
const clientCtx = vm.createContext({
  globalThis: {
    browser: {
      runtime: {
        connect: ({ name }) => makePortPair(name, '{b527ddfa-b202-4855-9cf2-3094e3c1ab10}')
      }
    }
  }
});
vm.runInContext(gameSrc.slice(fnStart, fnEnd), clientCtx);

(async () => {
  // 3a. Valid Firefox moz-extension:// worker.js proxy call
  const w = clientCtx.createBgPortWorker567('worker.js', false);
  const reply = await new Promise((resolve, reject) => {
    w.onerror = e => reject(new Error(e.message));
    w.onmessage = ({ data }) => resolve(data);
    w.postMessage({ t: 'run', jobs: [{ tag: 'ugPicker', job: { k: 'ugPicker', b: 'volcanic', bay: 2 } }] });
  });
  assert.equal(reply.t, 'done');
  assert.equal(reply.res.b, 'volcanic');
  assert.equal(spawned.length, 1);
  assert.equal(spawned[0].url, 'moz-extension://fake-uuid/worker.js', 'native moz-extension:// URL without blob:');
  w.terminate();
  assert.equal(spawned[0].terminated, true, 'port disconnect terminates native worker cleanly');

  // 3b. Foreign sender.id is rejected (spawns 0 workers)
  const foreignPort = makePortPair('pcp-worker567', 'evil@other');
  foreignPort.postMessage({ t: 'init567', file: 'worker.js' });
  assert.equal(spawned.length, 1, 'foreign extension cannot spawn workers');

  // 3c. Non-whitelisted file returns err567 without spawning a worker
  const badW = clientCtx.createBgPortWorker567('evil.js', false);
  const errMsg = await new Promise(resolve => { badW.onerror = e => resolve(e.message); });
  assert.match(errMsg, /Unsupported worker/);
  assert.equal(spawned.length, 1);

  // 4. Verify 4.2.0 consolidated navigation structure in chrome/app.js
  const appSrc = read('chrome/app.js');
  assert.ok(appSrc.includes("let trainingView='endgame';"), 'training defaults to Endgame');
  assert.ok(appSrc.includes("['home','今日',['home','bloc','candy','ug','raids','tower']]"), '今日 has 6 tabs (3x2)');
  assert.ok(appSrc.includes("['lv','培养',['lv','breed','box']]"), '培养 opens straight into lv/endgame');
  assert.ok(appSrc.includes("['farm','冒险',['farm','story']]"), '冒险 consolidated to 2 tabs');
  assert.ok(appSrc.includes('function battleHub567()'), 'merged battle hub present');
  assert.ok(appSrc.includes('function farmHub567()'), 'merged AFK/farm hub present');
  assert.ok(appSrc.includes('const trainingMain567='), '3-button training nav present');
  assert.ok(appSrc.includes("['casino','home','farm','giant','gain'].includes(TAB)"), 'embedded casino button active from Home/AFK');

  console.log('PASS ff-worker567 (moz-extension:// native worker proxy, security checks, delayed blob revoke, 4.2.0 consolidated UI)');
})().catch(e => { console.error(e); process.exitCode = 1; });
