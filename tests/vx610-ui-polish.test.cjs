'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const play = require(process.env.PCP_PLAYWRIGHT || 'playwright');
const chrome = path.join(__dirname, '..', 'chrome');
const css = fs.readFileSync(path.join(chrome, 'style.css'), 'utf8')
  .replace(/\/\*[\s\S]*?\*\/|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'/g, '');

let depth = 0;
for (const c of css.match(/[{}]/g)) {
  depth += c === '{' ? 1 : -1;
  assert.ok(depth >= 0, 'unmatched closing brace');
}
assert.equal(depth, 0, 'unclosed rule');
assert.match(css, /prefers-reduced-motion\s*:\s*reduce[^{}]*\{[^{}]*\{[^{}]*animation:\s*none/);
assert.match(css, /prefers-reduced-transparency\s*:\s*reduce/);
for (const [, selector, declarations] of css.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
  if (/\.(?:bcard|dex-row|mon|stc|slot|gteam|dmini)\b/.test(selector)) {
    assert.doesNotMatch(declarations, /(?:backdrop-filter|will-change)\s*:/i, selector);
  }
}
for (const selector of ['#boxg .bcard', '#pcp-bytype,#pcp-gems']) {
  assert.match(css, new RegExp(selector.replace('.', '\\.') + '\\s*\\{[^{}]*content-visibility:\\s*auto'));
}
console.log('PASS VX610 CSS braces, reduced effects, list paint and content visibility');

global.self = global;
require('../chrome/core.js');
const now = Date.parse('2026-12-27T12:00:00+08:00');
const mons = Array.from({length:48}, (_, i) => ({
  uid:i+1, id:i+1, level:85, rank:3+i%3, shiny:i%4===0
}));
const snap = PCP.slim({
  trainer:{id:610, since:123}, updatedAt:now, mons, team:[1,2,3,4,5,6],
  adv:{chapter:100, unlocked:101, badges:['Maître','Maître Johto','Maître Hoenn','Maître Sinnoh','Maître Unys','Maître Kalos']},
  dex:Object.fromEntries(mons.map(m => [m.id, {caught:1, shiny:+m.shiny}])),
  under:{day:PCP.ugDate(now), slots:[], sent:2, extra:0, best:200, next:['flooded','dark']},
  items:{'rare-candy':20}
});
snap.readAt = now;

// Use the real app, storage path and tab handlers, with no live game or player data.
const views = [
  ['home', '.ck570-acts button'],
  ['ug', '#ug-start602'],
  ['raids', '.hub-nav567 [data-t=raids][aria-pressed=true]'],
  ['bosscalc', '#bc584-root .bc584-res b'],
  ['lv', '#endgame565-card [data-roi570]'],
  ['dex', '#dex-find'],
  ['box', '#boxg .bcard'],
  ['rem', '[data-settings570]']
];

function inspect() {
  const issues = [];
  const main = document.getElementById('main');
  // Composite translucent fills over their ancestors before measuring WCAG contrast.
  const rgba = value => value.match(/[\d.]+/g).map(Number);
  const over = ([r,g,b,a=1], bg) => [r,g,b].map((v,i) => v*a + bg[i]*(1-a));
  const luminance = rgb => rgb.reduce((sum,v,i) => {
    const x = v/255;
    return sum + [.2126,.7152,.0722][i] * (x <= .04045 ? x/12.92 : ((x+.055)/1.055)**2.4);
  }, 0);
  function background(el) {
    if (!el) return [0,0,0];
    const color = rgba(getComputedStyle(el).backgroundColor);
    return color.length === 3 ? color : over(color, background(el.parentElement));
  }
  if (!document.querySelector('#tabs .main-tabs button.on')?.offsetHeight) issues.push('missing active tab');
  if (main.dataset.page === 'box') {
    const shiny = main.querySelector('#boxg .mon.shiny .spr');
    if (!shiny || !getComputedStyle(shiny).backgroundImage.includes('radial-gradient')) issues.push('missing shiny glow');
    if (getComputedStyle(main.querySelector('#boxg .bcard')).contentVisibility !== 'auto') issues.push('box virtualization lost');
  }
  for (const el of [document.documentElement, main]) {
    const extra = el.scrollWidth - (el === main ? main.clientWidth : innerWidth);
    if (extra > 0) issues.push((el.id || 'page') + ' overflow +' + extra);
  }
  if (main.textContent.includes('这一页算的时候出错了')) issues.push('render error');
  const key = '#tabs button, .ck570-acts button, #ug-start602';
  const chips = '.chip, .hub-nav567 button, .train-sub567 button';
  const targets = document.querySelectorAll(key + ', ' + chips + ', button.primary');
  for (const el of targets) {
    const r = el.getBoundingClientRect();
    if (!r.height || el.disabled || getComputedStyle(el).visibility === 'hidden') continue;
    const required = el.matches(key) || (innerWidth <= 820 && el.matches(chips)) ? 44 : 40;
    if (r.height < required || (required === 44 && r.width < 44)) {
      issues.push((el.id || el.textContent.trim().slice(0, 16)) + ' ' + r.width + '×' + r.height);
    }
  }
  const labels = '.ck570-main b,.ck570-main small,.s570-tile>span,.s570-tile>small,.ug-start-row602>span,.ug-start-row602>small,#ver';
  for (const el of document.querySelectorAll(key + ', ' + chips + ', button.primary, ' + labels)) {
    if (!el.offsetHeight || el.disabled || !el.textContent.trim()) continue;
    const bg = background(el);
    const a = luminance(over(rgba(getComputedStyle(el).color), bg)), b = luminance(bg);
    const ratio = (Math.max(a,b)+.05)/(Math.min(a,b)+.05);
    if (ratio < 4.5) issues.push(el.textContent.trim().slice(0,16) + ' contrast ' + ratio.toFixed(2));
  }
  return [...new Set(issues)];
}

async function checkSkins(page) {
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.keyboard.press('Tab');
  assert.equal(await page.evaluate(() => getComputedStyle(document.activeElement).outlineColor), 'rgb(255, 218, 85)');
  for (const skin of ['native','blue','neon','oled','eco']) {
    const style = await page.evaluate(name => {
      document.documentElement.dataset.skin = name;
      const card = getComputedStyle(document.querySelector('.cockpit570'));
      const tabs = getComputedStyle(document.querySelector('#tabs'));
      return {radius:card.borderRadius, fill:card.backgroundColor, gradient:card.backgroundImage,
        shadow:card.boxShadow, nav:tabs.backgroundColor};
    }, skin);
    if (skin === 'native' || skin === 'blue') assert.equal(style.radius, '14px');
    if (skin === 'neon') assert.match(style.gradient, /linear-gradient\(125deg/);
    if (skin === 'oled') assert.deepEqual([style.fill, style.nav], ['rgb(0, 0, 0)', 'rgb(0, 0, 0)']);
    if (skin === 'eco') assert.equal(style.shadow, 'none');
    assert.deepEqual(await page.evaluate(inspect), [], skin + ' Home');
  }
  await page.evaluate(() => { document.documentElement.dataset.skin = 'native'; });
  await page.emulateMedia({reducedMotion:'no-preference'});
}

async function check(browser, width, height) {
  const page = await browser.newPage({viewport:{width,height}, hasTouch:width<=820, timezoneId:'Asia/Shanghai'});
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  page.setDefaultTimeout(10000);
  try {
    await page.route('**/*', route => {
      const url = new URL(route.request().url());
      if (route.request().resourceType() === 'image' && url.origin === 'https://pokecatch-online.app') {
        // Keep sprite layout active without fetching game assets.
        return route.fulfill({contentType:'image/svg+xml', body:'<svg xmlns="http://www.w3.org/2000/svg" width="68" height="56"/>'});
      }
      if (url.origin !== 'http://planner.test' || !/^\/(?:data\/|fonts\/)?[\w.-]+$/.test(url.pathname)) return route.abort();
      const file = path.join(chrome, url.pathname);
      return fs.existsSync(file) ? route.fulfill({path:file}) : route.fulfill({status:404});
    });
    await page.addInitScript(({now, snap}) => {
      Date.now = () => now;
      const store = {pcpSnap:snap};
      window.browser = {
        runtime:{id:'test610', getURL:x=>new URL(x,location.href).href, getManifest:()=>({version:'6.0.2'}),
          sendMessage:async()=>({}), onMessage:{addListener(){}}},
        storage:{onChanged:{addListener(){}}, local:{
          get:async k => {
            const keys = k == null ? Object.keys(store) : Array.isArray(k) ? k : typeof k === 'string' ? [k] : Object.keys(k);
            return structuredClone(Object.fromEntries(keys.filter(key=>key in store).map(key=>[key, store[key]])));
          },
          set:async v=>Object.assign(store, structuredClone(v)), remove:async()=>{}
        }}
      };
    }, {now, snap});
    await page.goto('http://planner.test/planner.html', {waitUntil:'domcontentloaded'});
    for (const [tab, marker] of views) {
      if (tab === 'box') await page.click('#tabs .main-tabs [data-t=lv]');
      if (tab !== 'home') {
        const nav = tab === 'bosscalc' ? '.hub-nav567' : '#tabs';
        await page.click(nav + ' button[data-t=' + tab + ']');
      }
      await page.waitForSelector('#main[data-page=' + tab + '] ' + marker);
      if (tab === 'home' && width === 390) await checkSkins(page);
      if (tab === 'ug') {
        await page.selectOption(marker, '150');
        await page.waitForSelector('#ug-start602 option[value="150"]:checked', {state:'attached'});
      }
      await page.evaluate(() => document.fonts.ready.then(() => new Promise(resolve => requestAnimationFrame(resolve))));
      const issues = await page.evaluate(inspect);
      if (issues.length) errors.push(tab + ': ' + issues.slice(0,5).join(', '));
    }
    const viewport = browser.browserType().name() + ' ' + width + '×' + height;
    assert.deepEqual(errors, [], viewport);
    console.log('PASS ' + viewport + ' 8 views, UG 150, no overflow/errors, touch targets, label/button contrast');
  } finally { await page.close(); }
}

(async () => {
  for (const engine of [play.chromium, play.firefox]) {
    const browser = await engine.launch();
    try {
      for (const [w,h] of [[320,844],[390,844],[820,1180],[1280,800]]) await check(browser,w,h);
    } finally { await browser.close(); }
  }
})().catch(e => { console.error(e); process.exitCode = 1; });
