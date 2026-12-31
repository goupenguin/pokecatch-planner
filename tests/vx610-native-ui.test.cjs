'use strict';
const assert = require('node:assert/strict');
const dockScreens694=['screen-team','screen-trade','screen-pension','screen-underground','screen-shop','screen-casino'];
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { chromium, firefox } = require(process.env.PCP_PLAYWRIGHT || 'playwright');

const chrome = path.resolve(__dirname, '../chrome');
const game = fs.readFileSync(path.join(chrome, 'game.js'), 'utf8').replace(/\r\n/g, '\n');
new vm.Script(game, { filename: 'game.js' });
function section(start, end) {
  const from = game.indexOf(start);
  const to = game.indexOf(end, from + start.length);
  assert.ok(from >= 0 && to > from, 'missing game.js section ' + start);
  return game.slice(from, to);
}

// Run the shipped renderers and click handlers. Only their game state, solver
// and unrelated lifecycle dependencies are replaced with offline fixtures.
const raid = section('function renderRaid8(){', 'function queueRaid8(){');
const underground = section("const grid=document.querySelector('#screen-underground.active [data-ug-bays]')", 'let advice226=');
const toggle = section("onWin('click',e=>{\n    if(e.target?.tagName!=='BUTTON')return;\n    const btn=e.target.closest?.('[data-pcp-ug-toggle],[data-ug-recheck739]')", "watchScreen('screen-underground'");
const hud = section("const mcss=document.createElement('style');mcss.setAttribute('data-pcp','minbar-style')", 'document.documentElement.appendChild(mcss);');
const marks = section("const css=document.createElement('style');css.setAttribute('data-pcp','mark-style')", 'document.documentElement.append(css,layer);');
const bar = section("Object.assign(line.style,{position:'fixed',left:'8px',top:'64px'", 'line.title=');
assert.doesNotMatch(raid + underground + hud + marks, /(?:backdrop-filter|will-change)\s*:/i);
assert.doesNotMatch(game, /\[data-pcp=["']?minbar["']?\][^{}\n]*\{[^{}]*pointer-events\s*:\s*none/i);
assert.doesNotMatch(bar, /pointerEvents\s*:\s*['"]none/);
assert.ok((game.match(/\bcatch\s*(?:\([^)]*\)\s*)?\{\s*\}/g) || []).length <= 4);
console.log('PASS VX610 native syntax and style invariants');

const fixture = `(() => {
  ${hud}
  ${marks}
  document.head.append(mcss,css);
  const noop=()=>{}, paused=false, pureAFK=false, dead=()=>false, saving110=()=>false;
  const saveSnapshot={seed:{},mons:[]}, raidHud416=null, clear224=noop, trainingNative140=noop, raid304=noop;
  const program8=()=>({day:'2026-12-27'}), TZH={};
  const sp=['卡咪龟','蓝鳄','沼跃鱼','波皇子','双刃丸','呱头蛙'].map(n=>({n}));
  const raidData8={species:{sp:[null,...sp]}};
  const rows=['关都','城都','丰缘','神奥','合众','卡洛斯'].map((region,k)=>({
    k,region,id:k+1,eligible:true,has:true,missing:[],family:[1,2,3],
    canKeep:k===0||k===2,keepLabel:'可+1·留超级',keepTag:'mega'
  }));
  const PCMega417={daily:()=>({rows,current:2,next:3,text:'每日闪光团体战',action:'建议保留 · 本次可+1（重抽会变糖）'})};
  let raidKey8='',raidBox8;
  ${raid}
  renderRaid8();

  ${section('const escUg=s=>', 'const fmtUgDur=')}
  ${section('function clientSource558(){', '// Optional public signal')}
  ${section('const fmtUgDur=sec=>', '\n')}
  ${section('const ugSearchNames=', '\n')}
  ${section('function localUnder689(){', 'function undergroundSnap106(')}
  ${section('function local252(){', 'const routeItem418=')}
  ${section('function fixedJob252(', "onWin('pcp-afk'")}
  const snap={under:{best:150,slots:[],day:PCP.ugDate(),used:{},regionBlocked:[]},ugStart:150,
    mons:[1,2,3].map(i=>({u:i,i,r:5,s:i===1}))}, ugStartPref602=150;
  const ugGem745='',ugRead709=null,savedRows689=null,historical=false,reviewPlan739=null,wave689=null;
  const ticket8=null,busy8=false,ready=true,ugUnified568=null,ugUnifiedTask568=null;
  const mount8=noop, previewUnified568=null, state35=null, saveApplied=0, saveSequence=1;
  const goal='legend', ugPreference=goal, roster=PCP.ugRoster(snap), names={ice:'冰雪洞穴'};
  const species=raidData8.species.sp;
  const row={number:1,bay:0,b:'ice',start:150,team:[1,2,3],value:3,seconds:1500,cleared:90,floor:239};
  const result={res:{goal,route:[row],plan:[row]}}, offer8={rows:[row],stamp:roster.stamp()}, ugShared8=result,trusted739=result;
  const reset483={count:1,scheduled:3,departures:[{today:true}]},live252=local252(),daily226=null,bayTask=null;
  let ugRequested=false,ugExpanded=false,ugSearch='standard',ugRouteSig='',localDayPlan=null;
  const invalidate8=noop,stopPreview=noop,cancelBays=noop,readGoal203=()=>false,readStart602=()=>false;
  const onWin=(...args)=>window.addEventListener(...args);
  async function paint(){
    ${underground}
    }
  }
  ${toggle}
  return paint();
})()`;

const controls = ['[data-ug-goal-sel]', '[data-ug-start602]', '[data-ug-mode]', '[data-pcp-ug-toggle]'];
const surfaces = ['[data-pcp=raid8]', '[data-pcp-maximize]', '[data-pcp-ug-route]'];
async function check(page) {
  await page.route('https://pokecatch-online.app/**', route => route.fulfill({
    contentType: 'image/svg+xml', body: '<svg xmlns="http://www.w3.org/2000/svg" width="36" height="36"/>'
  }));
  await page.setContent(`<!doctype html><style>
    body{margin:12px;background:#0e1120;color:white;font:14px system-ui}
    #raid-root{display:grid;grid-template-columns:minmax(0,1fr)}
    #ug-root{display:flex;flex-direction:column}
  </style>
  <div id="screen-raid" class="active"><div id="raid-root"><button data-raid-reroll>重抽</button></div></div>
  <div id="screen-underground" class="active"><div id="ug-root"><div data-ug-bays></div></div></div>`);
  for (const file of ['core.js', 'hud-style.js']) await page.addScriptTag({path:path.join(chrome,file)});
  await page.evaluate(fixture);
  await page.locator('[data-pcp=raid8] summary').click();
  const tiles = page.locator('[data-pcp=raid8] details > div:first-of-type > div');
  assert.equal(await tiles.count(), 6);
  assert.equal(await tiles.filter({hasText:'可+1'}).count(), 2);
  assert.equal(await tiles.filter({hasText:'拿不了·变糖'}).count(), 4);
  const toggleBtn = page.locator(controls[3]);
  await toggleBtn.click();
  assert.equal(await toggleBtn.getAttribute('aria-expanded'), 'true');
  const itinerary = await page.locator('[data-ug-itinerary]').innerText();
  assert.match(itinerary, /第1场/);
  assert.match(itinerary, /平均到 240 层/);
  assert.match(await page.locator('[data-ug-team]').innerText(), /沼跃鱼/);

  const problems = await page.evaluate(({controls, surfaces}) => {
    const errors = [];
    const summary = document.querySelector('[data-pcp=raid8] details > div:first-of-type + div');
    const range = document.createRange();
    range.selectNodeContents(summary);
    if (range.getBoundingClientRect().height > parseFloat(getComputedStyle(summary).lineHeight)+1)
      errors.push('two keepers should fit on one line');
    const lum = rgb => rgb.map(v => v/255).map(v => v <= .04045 ? v/12.92 : ((v+.055)/1.055)**2.4)
      .reduce((sum,v,i) => sum + v * [.2126,.7152,.0722][i], 0);
    const rgb = str => str.match(/[\d.]+/g).slice(0,3).map(Number);
    if (document.documentElement.scrollWidth > innerWidth) errors.push('page overflow');
    for (const sel of surfaces) {
      const el = document.querySelector(sel), style = getComputedStyle(el);
      if (!style.backgroundImage.includes('linear-gradient') || style.fontVariantNumeric !== 'tabular-nums')
        errors.push(sel+' surface');
      for (const child of [el,...el.querySelectorAll('*')]) {
        if (!child.clientWidth || child.tagName === 'SELECT') continue;
        if (child.scrollWidth > child.clientWidth + 1) errors.push(sel+' overflow '+child.outerHTML.slice(0,90));
      }
    }
    for (const sel of controls) {
      const el=document.querySelector(sel);
      if (el.disabled || el.getBoundingClientRect().height < 38) errors.push(sel+' touch target');
    }
    for (const el of document.querySelectorAll([...controls,...surfaces,'[data-pcp=raid8] details > div:first-of-type small:last-child'].join(','))) {
      const style=getComputedStyle(el);
      // The lighter end of each dark gradient gives the lowest text contrast.
      const bg=style.backgroundImage === 'none' ? style.backgroundColor : style.backgroundImage.match(/rgb\([^)]+\)/g).sort((a,b)=>lum(rgb(b))-lum(rgb(a)))[0];
      if ((lum(rgb(style.color))+.05)/(lum(rgb(bg))+.05) < 4.5) errors.push('contrast '+el.outerHTML.slice(0,80));
    }
    return errors;
  }, {controls,surfaces});
  assert.deepEqual(problems, []);
  await page.screenshot({fullPage:true});
  for (const [sel,value] of [[controls[0],'value'],[controls[1],'75']]) {
    const select = page.locator(sel);
    await select.click();
    await page.keyboard.press('Escape');
    await select.selectOption(value);
    assert.equal(await select.inputValue(), value);
  }
  const mode = page.locator(controls[2]);
  await mode.click();
  assert.match(await mode.innerText(), /深度/);
  assert.equal(await toggleBtn.getAttribute('aria-expanded'), 'false');

  // Compare the same compact bar with and without the new CSS overrides.
  const overlay = await page.evaluate(`(() => {
    const line=document.createElement('div');
    line.dataset.pcp='minbar';line.dataset.mode='small';line.className='mini';
    line.innerHTML='<span class="pcp-mini-ic"><span class="pcp-mini-time">12:34</span></span>';
    ${bar}
    line.style.display='flex';
    const marks=document.createElement('div');
    marks.dataset.pcp='picker-marks';
    marks.innerHTML='<div class="pm-chip">推荐队伍 · 98%</div>';
    document.body.append(line,marks);
    const sheet=document.querySelector('[data-pcp=minbar-style]'), full=sheet.textContent;
    const geometry=()=>{
      const s=getComputedStyle(line);
      return [line.offsetHeight,s.position,s.zIndex,s.pointerEvents,s.flexWrap];
    };
    sheet.textContent=pcpHudStyle220;
    const before=geometry();
    sheet.textContent=full;
    const after=geometry();
    const styles=[line,marks.firstChild].map(el=>{
      const s=getComputedStyle(el);
      return [s.borderColor,s.fontVariantNumeric,s.pointerEvents];
    });
    return {before,after,styles};
  })()`);
  assert.deepEqual(overlay.after,overlay.before);
  assert.ok(overlay.after[0]>0);
  assert.equal(overlay.after[4],'nowrap');
  assert.deepEqual(overlay.styles, ['auto','none'].map(events=>['rgba(128, 158, 255, 0.28)','tabular-nums',events]));
}

(async () => {
  for (const engine of [chromium, firefox]) {
    const browser = await engine.launch();
    try {
      for (const [width,height] of [[390,844],[820,1180],[1280,800]]) {
        const page = await browser.newPage({viewport:{width,height}});
        page.setDefaultTimeout(5000);
        const errors = [];
        page.on('pageerror', err => errors.push(err.message));
        await check(page);
        await page.close();
        assert.deepEqual(errors, []);
        console.log(`PASS VX610 ${engine.name()} ${width}x${height} native raid & underground, 0 overflow, contrast >= 4.5, controls >= 38px, 0 page errors`);
      }
    } finally { await browser.close(); }
  }
})().catch(err => { console.error(err); process.exitCode=1; });
