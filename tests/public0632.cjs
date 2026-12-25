'use strict';
// Headless public client, local synthetic inputs only.
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const ROOT = path.resolve(__dirname, '..');
const readDisk = rel => fs.readFileSync(path.join(ROOT, rel), 'utf8');

module.exports = function loadOfficial0632(name='public509-app.js') {
  const hashes={'public478-app.js':'a209244c0ee7265284ae49e44d7bfd1a301a923fc2432ec23890ff89291ccbf5',
    'public509-app.js':'84d26a2ecc717f1928f64b7470f8b66652a7e8346cae6fb7f8c07fb768cbfe40'};
  assert.ok(Object.hasOwn(hashes,name));
  const appSrc=readDisk('dist/'+name);
  assert.equal(
    crypto.createHash('sha256').update(appSrc).digest('hex'),
    hashes[name],name+' 0.6.32 sha256 mismatch'
  );
  const sfxCut = appSrc.indexOf(',a.Sfx=new Proxy');
  assert.ok(sfxCut > 0, 'public478-app.js headless cut marker not found');
  const noop = () => {};
  const win = {
    document: { documentElement: {}, addEventListener: noop, querySelector: () => null, querySelectorAll: () => [] },
    location: { hostname: 'localhost', search: '' },
    navigator: { language: 'fr' },
    localStorage: { getItem: () => null, setItem: noop, removeItem: noop },
    LANG_PICK: { pref: 'fr', lang: 'fr', LANGS: ['fr'] },
    fetch: () => new Promise(noop),
    performance: { now: () => Date.now() },
    setTimeout: () => 1, clearTimeout: noop,
    setInterval: () => 1, clearInterval: noop,
    requestAnimationFrame: () => 1, cancelAnimationFrame: noop,
    addEventListener: noop, removeEventListener: noop, dispatchEvent: noop,
    CustomEvent: function (t, o) { this.type = t; this.detail = o && o.detail; },
    Node: function () {},
    AbortController, crypto, structuredClone, atob, btoa, TextEncoder, TextDecoder, URL, URLSearchParams, Intl,
    console: { log: noop, warn: noop, error: noop, info: noop }
  };
  win.window = win;
  win.self = win;
  win.globalThis = win;
  const ctx = vm.createContext(win);
  const patched = appSrc.slice(0, sfxCut)
    .replace('a.Game={get S()',name==='public509-app.js'?'a.Game={pen528:{At,As,br,rr,Qt,mi,ta,yr,xi,nt,j,bs,si,ra,wo528:wo,levelCost:ls},get S()':'a.Game={get S()')
    .replace(
      'function Kn(l){return{mon:l,level:l.level}}',
      'globalThis.e4={Ra,wo:'+(name==='public509-app.js'?'vo':'wo')+',$o,H,ee,Ae,ls};function Kn(l){return{mon:l,level:l.level}}'
    )
    .replace(
      '(){const Q=t.now()+V;return Be?Math.max(Q,G):Q<G?(V+=G-Q,G):G=Q}',
      '(){if(globalThis.__SIM_NOW!=null)return globalThis.__SIM_NOW;const Q=t.now()+V;return Be?Math.max(Q,G):Q<G?(V+=G-Q,G):G=Q}'
    );
  assert(patched.includes('globalThis.__SIM_NOW!=null')&&patched.includes('globalThis.e4='),'missing public test hooks');
  vm.runInContext(patched + ';globalThis.__APP=a})();', ctx);
  return {
    APP: win.__APP,
    e4: {...win.e4,...win.__APP.Game.pen528},
    g: win.__APP.Game,
    win,
    vmMath: vm.runInContext('Math', ctx),
    setNow(t) {
      win.__SIM_NOW = t;
      win.__APP.Game.setClock(t);
      assert.equal(win.__APP.Game.time(),t,'sandbox clock');
    }
  };
}
