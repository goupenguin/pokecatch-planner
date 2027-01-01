'use strict';
const fs = require('node:fs');
const assert = require('node:assert/strict');
const vm = require('node:vm');

const read = p => fs.readFileSync(__dirname + '/' + p, 'utf8').replace(/\r\n/g, '\n');

const appSource=read('../chrome/app.js');
new vm.Script(appSource, { filename: 'chrome/app.js' });

// Helper to extract a top-level function declaration by name from source text.
function extractFn(src, name) {
  const sig = 'function ' + name + '(';
  const idx = src.indexOf(sig);
  assert(idx >= 0, 'missing function ' + name);
  let i = idx + sig.length - 1, pdepth = 0;
  for (; i < src.length; i++) {
    if (src[i] === '(') pdepth++;
    else if (src[i] === ')') { pdepth--; if (pdepth === 0) break; }
  }
  i = src.indexOf('{', i);
  let depth = 0, str = null, escNext = false;
  const tpl = [];
  for (; i < src.length; i++) {
    const ch = src[i];
    if (str) {
      if (escNext) { escNext = false; continue; }
      if (ch === '\\') { escNext = true; continue; }
      if (str === '`' && ch === '$' && src[i + 1] === '{') { tpl.push(depth); depth++; i++; str = null; continue; }
      if (ch === str) str = null;
      continue;
    }
    if (ch === '/' && src[i + 1] === '/') { i = src.indexOf('\n', i); if (i < 0) break; continue; }
    if (ch === "'" || ch === '"' || ch === '`') { str = ch; continue; }
    if (ch === '{') depth++;
    else if (ch === '}') {
      depth--;
      if (tpl.length && tpl[tpl.length - 1] === depth) { tpl.pop(); str = '`'; continue; }
      if (depth === 0) return src.slice(idx, i + 1);
    }
  }
  throw new Error('unterminated function ' + name);
}

function createHarness() {
  const listeners = { click: [] };
  const dom = {
    '#wild-results': { innerHTML: '' },
    '#wild-owned': { value: 'miss' }
  };
  const doc = {
    getElementById: id => dom['#' + id] || null,
    querySelector: () => null,
    querySelectorAll: () => [],
    addEventListener: (ev, fn) => { if (listeners[ev]) listeners[ev].push(fn); }
  };
  const ctx = vm.createContext({
    console, Math, Number, String, Array, Object, Set, Map, WeakMap, Date, JSON, RegExp, Infinity, NaN, isFinite,
    parseInt, parseFloat,
    document: doc,
    localStorage: { getItem: () => null, setItem: () => {} },
    requestAnimationFrame: () => {},
    setTimeout: () => 0, clearTimeout: () => {},
    window: {}, self: {}, globalThis: {}
  });
  ctx.window = ctx.self = ctx.globalThis = ctx;
  vm.runInContext(read('../chrome/core.js'), ctx, { filename: 'chrome/core.js' });

  // Extract patched functions verbatim from appSource.
  const fnNames = [
    'megaSeed', 'saveWildFilt', 'capRate', 'capTxt', 'stageTxt', 'wildName', 'wildBadge',
    'wildLocation', 'wildPhaseAt', 'condition103', 'wildConditions', 'wildLabels', 'rowCanKeep679', 'wildCounts',
    'wildFree729', 'wildMatcher729', 'livingCard729', 'wildTabs', 'wildFallback', 'wildOrder',
    'wildOwnerOk479', 'wildReachable479', 'wildRowForms479', 'wildFormState479', 'wildAnalyzeRows479',
    'wildDex722', 'wildChance722', 'wildOwnedRarity479', 'wildRankOwned479', 'wildOwnedBasis479', 'findNextWildGap479', 'wildPeriodEmpty479',
    'findText842', 'wildHighlights', 'wildTags842', 'wildRow', 'wildRoutes', 'wildRescueMarkup516', 'quickWildFilters', 'wildSort719', 'wildSortBar719', 'wildQueryMatch312', 'waitSelection312', 'wildResults', 'updateWildResults', 'wildEntryText',
    'sameWildInputs850', 'previewFor', 'waitClock312', 'waitTabs312', 'waitWild311', 'stopOrdinary506', 'ordinaryPanel506', 'wildPanel'
  ];
  const extracted = fnNames.map(n => extractFn(appSource, n)).join('\n');

  // Extract the patched click listener containing [data-wfilt] verbatim.
  const filtClickIdx = appSource.indexOf("const filtBtn=e.target.closest?.('#wild-results [data-wfilt]');");
  assert(filtClickIdx > 0, 'patched [data-wfilt] listener missing');
  const listenerStart = appSource.lastIndexOf("document.addEventListener('click',e=>{", filtClickIdx);
  const listenerEnd = appSource.indexOf('\n});', filtClickIdx) + 4;
  const filtClickSnippet = appSource.slice(listenerStart, listenerEnd);

  // Extract the native [data-wperiod] click listener verbatim.
  const perClickIdx = appSource.indexOf("const tab=e.target.closest('[data-wperiod]");
  assert(perClickIdx > 0, '[data-wperiod] listener missing');
  const perStart = appSource.lastIndexOf("document.addEventListener('click',e=>{", perClickIdx);
  const perEnd = appSource.indexOf('\n});', perClickIdx) + 4;
  const perClickSnippet = appSource.slice(perStart, perEnd);

  const names = {
    1: '妙蛙种子', 2: '妙蛙草', 3: '妙蛙花',
    10: '绿毛虫', 11: '铁甲蛹',
    25: '皮卡丘', 26: '雷丘',
    133: '伊布', 147: '迷你龙', 150: '超梦', 151: '梦幻',
    152: '菊草叶', 153: '月桂叶', 155: '火球鼠', 158: '小锯鳄',
    251: '时拉比', 666: '彩粉蝶', 66603: '彩粉蝶(大陆)', 66616: '彩粉蝶(高雅)'
  };

  vm.runInContext(`
    const WILD_PAGE_SIZE = 20, WPERIOD_COUNT = 7, CAP_BONUS = 1, CAP_MAX = 1, GOLD_RAZZ = 2.5;
    const WREGZ = [['kanto','关都'],['johto','城都'],['hoenn','丰缘'],['sinnoh','神奥'],['unova','合众'],['kalos','卡洛斯']];
    const WFILT_OPTS = [['all','全部状态'],['miss','未收集'],['gone','曾有'],['unowned','未持有'],['have','已有']];
    const normWFilt = v => PCP.wildFilterNorm(v);
    const WZH2 = { clear:'晴', rain:'雨', sun:'大晴天', storm:'雷雨', snow:'雪' };
    const ITEMZH = {};
    const wildSpecialNames = PCP.wildSpecialNames;
    let D = { wild: null, species: { regions: {}, sp: {} }, wx: null, evo: null, capture: {} };
    let SNAP = null, MAINHTML = null;
    // Exercise the complete raw encounter list here. Capture filtering is checked separately below.
    let WCATCH505=false,ordinary506=null,wildSuggest690=false; // explicit historical collection filters
    let WMAP = '', WCH = null, WREG = 'all', WFILT = 'miss', WPERIOD = 0;
    let WQUEUE = { v: 1, updatedAt: 0, items: [] }, WLOCK = null, WLOCK_NOTICE = null, WLOCK_MSG = '', WLOCK_TOAST = '', WCHOICES = [];
    let wildMode = 'all', wildEdit = null, guide105 = false, huntByPeriod = true, huntOpen = true, MSCROLL = false;
    let wildView = null, wildQuery = '', wildPage = 0, nearest842 = null;
    const wildNav719={list:false,queue:false,routes:true,sort:'smart'};
    let previewMemo;
    let delay312 = 0, change312 = 'all', owner312 = null;
    let wildRareCache = { index: new Map(), best: new Map() };
    let snipeLog = [], huntPanelState = { id: null, msg: '' };
    let renderCalls = 0;
    const render = () => { renderCalls++; if (SNAP && D.wild) wildPanel(); else if (wildView) {
      document.getElementById('wild-owned').value = WFILT;
      updateWildResults();
    } };
    const esc = s => String(s ?? '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
    const esc0 = esc;
    const nm = id => namesMap[+id] || ('#' + id);
    const namesMap = ${JSON.stringify(names)};
    const sprImg = id => '<img>';
    const familyIndex = () => ({ byId: new Map() });
    const familyStatus = () => '';
    const ensureWildRareIndex = () => wildRareCache.index;
    const travelButton = () => '';
    const huntLink = () => '';
    const syncSnipeLog = () => {};
    const snipeBook = () => '';
    const huntMarkup = () => '';
    const defaultWild105 = () => { WREG='all'; WFILT='miss'; WPERIOD=0; wildMode='all'; wildEdit=null; wildPage=0; wildQuery=''; };
    const normQueueUi = (q, l) => q || { v: 1, updatedAt: 0, items: [] };
    const activeOfQueueUi = q => (q && q.items && q.items[0]) || null;
    ${extracted}
    ${filtClickSnippet}
    ${perClickSnippet}
    globalThis.__api = {
      setState(st) {
        if ('SNAP' in st) SNAP = st.SNAP;
        if ('D' in st) D = st.D;
        if ('WREG' in st) WREG = st.WREG;
        if ('WFILT' in st) WFILT = st.WFILT;
        if ('WPERIOD' in st) WPERIOD = st.WPERIOD;
        if ('WCATCH505' in st) WCATCH505=st.WCATCH505;
        if ('WQUEUE' in st) WQUEUE = st.WQUEUE;
        if ('WLOCK' in st) WLOCK = st.WLOCK;
        if ('wildMode' in st) wildMode = st.wildMode;
        if ('wildEdit' in st) wildEdit = st.wildEdit;
        if ('wildQuery' in st) wildQuery = st.wildQuery;
        if ('wildPage' in st) wildPage = st.wildPage;
        if ('delay312' in st) delay312 = st.delay312;
        if ('change312' in st) change312 = st.change312;
        if ('wildView' in st) wildView = st.wildView && {snap690: SNAP, ...st.wildView};
        if ('rareIndex' in st) wildRareCache = { index: st.rareIndex, best: st.rareBest || new Map() };
      },
      getState: () => ({ WREG, WFILT, WPERIOD, WQUEUE, WLOCK, WCHOICES, wildMode, wildEdit, wildQuery, wildPage, delay312, wildView, previewMemo, renderCalls }),
      wildResults: () => wildResults(),
      wildHighlights: (o, p) => wildHighlights(o, p),
      wildPanel: () => wildPanel(),
      previewFor: (...a) => previewFor(...a),
      findNextWildGap479: (...a) => findNextWildGap479(...a),
      wildRankOwned479: (...a) => wildRankOwned479(...a),
      wildOwnedBasis479: (...a) => wildOwnedBasis479(...a),
      PCP
    };
  `, ctx, { filename: 'period479-harness.js' });

  return { ctx, api: ctx.__api, listeners, dom };
}

function makeRow({
  id = 25, formId, state = 'have', reg = 'kanto', ci = 0, part = 1, nm = 'Route 1', label = '关都1',
  at = 100, left = 10, wildBefore = 0, wildCount = 4, locked = false, stages, myth = false,
  rare, best, tier = '', share = 0.25, score = 0
} = {}) {
  const fid = formId ?? id;
  return {
    id: fid,
    part,
    state,
    locked,
    score,
    rare,
    best,
    tier,
    covered: state === 'have',
    viaEgg: false,
    shot: { ok:true, why:'hit' },
    tags: { label: '', hint: '', missing: [], search: '' },
    region: { reg, rate: 1 / 2048, done: false, next: left == null ? null : { at, left } },
    entry: {
      id, formId: fid, part, ci, nm, label, phase: 'day', wx: null, indoor: false,
      myth, shinyState: state, own: state === 'have', share, stages, wildBefore, wildCount
    }
  };
}

function makeIdx(monIds = [], dexIds = monIds) {
  const monShiny = new Set(monIds), dexShiny = new Set([...dexIds, ...monIds]);
  return {
    monShiny, dexShiny,
    dexSig: [...dexShiny].sort((a, b) => a - b).join(','),
    monSig: [...monShiny].sort((a, b) => a - b).join(','),
    sig: [...dexShiny].sort((a, b) => a - b).join(',') + '|' + [...monShiny].sort((a, b) => a - b).join(','),
    stateOf: id => monShiny.has(+id) ? 'have' : dexShiny.has(+id) ? 'gone' : 'miss'
  };
}

// =====================================================================
// TEST SUITE 1: Unit & Counterexample Matrix for wildResults / wildHighlights
// =====================================================================
{
  const { api, listeners, dom } = createHarness();
  const snapA = { seed: { since: 1, id: 'acctA' }, story: { unlocked: 20 }, patternZone: 'cn', mons: [], dexShiny: [] };
  const ownerA = api.PCP.ugOwner(snapA);

  // 1A. Default all-held current period -> next-period jump button (skips unreachable/locked/0%-prob Period 1 -> jumps to Period 2)
  {
    const shIdx = makeIdx([25, 1, 10]);
    const p0 = [makeRow({ id: 25, state: 'have', at: 100, left: 10 })];
    const p1 = [
      makeRow({ id: 133, state: 'miss', at: 200, left: 3, wildBefore: 10, wildCount: 4 }), // unreachable: 来不及进章
      makeRow({ id: 147, state: 'miss', at: 200, left: 20, ci: 25 }), // locked: ci > unlocked(20)
      makeRow({ id: 150, state: 'miss', at: 200, left: 20, locked: true }), // locked flag
      makeRow({ id: 155, state: 'miss', at: 200, left: 20, wildCount: 0 }), // wildCount === 0
      makeRow({ id: 1, state: 'have', at: 200, left: 20, stages: [{ id: 1, p: 1 }, { id: 2, p: 0 }] }) // p=0 ignored!
    ];
    const p2 = [makeRow({ id: 152, state: 'miss', reg: 'johto', ci: 14, at: 300, left: 42 })];
    const scanned = [];
    const view = {
      period: 0, count: 7, owner: ownerA, reg: 'all', unlocked: 20, complete: true, allUnlocked: true,
      patternZone: 'cn', rewind: 0, shIdx,
      regions: [{ reg: 'kanto', next: { at: 100, left: 10 } }, { reg: 'johto', next: { at: 110, left: 20 } }],
      filtered: () => p0,
      nextGap: () => api.findNextWildGap479(0, 7, i => { scanned.push(i); return i === 1 ? p1 : i === 2 ? p2 : []; }, shIdx, 0, 20, 'cn')
    };
    api.setState({ SNAP: snapA, WREG: 'all', WFILT: 'miss', wildMode: 'all', wildQuery: '', wildEdit: null, delay312: 0, wildView: view });
    const html = api.wildResults();
    assert.match(html, /本期可达候选已齐/);
    assert.doesNotMatch(html, /全图鉴已齐/);
    assert.match(html, /data-wempty="next-gap"/);
    assert.match(html, /data-wperiod="2"/);
    assert.match(html, /跳到第 3 期 · 菊草叶（还差 42 只）/);
    assert.deepEqual(scanned, [1, 2], 'must short-circuit at first real gap period (do not scan 3..6)');
    const hi = api.wildHighlights(p0, 0);
    assert.match(hi, /本期可达候选已齐/);
    assert.match(hi, /皮卡丘/);
  }

  // 1B. Random non-zero probability form still missing in CURRENT period -> MUST NOT say 已齐, MUST NOT scan future periods
  {
    let nextCalls = 0;
    const shIdx = makeIdx([1]); // owns 1, misses 2
    const p0 = [makeRow({ id: 1, state: 'have', at: 100, left: 12, stages: [{ id: 1, p: 0.7 }, { id: 2, p: 0.3 }] })];
    const view = {
      period: 0, count: 7, owner: ownerA, reg: 'all', unlocked: 20, complete: true, allUnlocked: true,
      patternZone: 'cn', rewind: 0, shIdx,
      regions: [{ reg: 'kanto', next: { at: 100, left: 12 } }],
      filtered: () => p0,
      nextGap: () => { nextCalls++; return { period: 1, kind: 'miss', count: 1, formId: 152, left: 50, row: p0[0] }; }
    };
    api.setState({ SNAP: snapA, WREG: 'all', WFILT: 'miss', wildMode: 'all', wildQuery: '', wildEdit: null, delay312: 0, wildView: view });
    const html = api.wildResults();
    assert.equal(nextCalls, 0, 'random-miss in current period must not scan future periods');
    assert.doesNotMatch(html, /本期可达候选已齐/);
    assert.doesNotMatch(html, /全图鉴已齐/);
    assert.match(html, /data-wempty="random-miss"/);
    assert.match(html, /妙蛙草 30%/);
    const hi = api.wildHighlights(p0, 0);
    assert.match(hi, /优先 · 妙蛙草/);
  }

  // 1C. Zero-probability missing stage (p=0) does NOT block current period from being all-held
  {
    const shIdx = makeIdx([1]);
    const p0 = [makeRow({ id: 1, state: 'have', at: 100, left: 12, stages: [{ id: 1, p: 1 }, { id: 2, p: 0 }] })];
    const view = {
      period: 0, count: 7, owner: ownerA, reg: 'all', unlocked: 20, complete: true, allUnlocked: true,
      patternZone: 'cn', rewind: 0, shIdx,
      regions: [{ reg: 'kanto', next: { at: 100, left: 12 } }],
      filtered: () => p0,
      nextGap: () => null
    };
    api.setState({ SNAP: snapA, WREG: 'all', WFILT: 'miss', wildMode: 'all', wildQuery: '', wildEdit: null, delay312: 0, wildView: view });
    const html = api.wildResults();
    assert.match(html, /本期可达候选已齐/);
    assert.match(html, /data-wempty="owned"/);
  }

  // 1D. Random non-zero probability missing form in FUTURE Period 1 -> nextGap jumps to Period 1!
  {
    const shIdx = makeIdx([25, 1]);
    const p0 = [makeRow({ id: 25, state: 'have', at: 100, left: 10 })];
    const p1 = [makeRow({ id: 1, state: 'have', at: 200, left: 25, stages: [{ id: 1, p: 0.75 }, { id: 2, p: 0.25 }] })];
    const view = {
      period: 0, count: 7, owner: ownerA, reg: 'all', unlocked: 20, complete: true, allUnlocked: true,
      patternZone: 'cn', rewind: 0, shIdx,
      regions: [{ reg: 'kanto', next: { at: 100, left: 10 } }],
      filtered: () => p0,
      nextGap: () => api.findNextWildGap479(0, 7, i => i === 1 ? p1 : [], shIdx, 0, 20, 'cn')
    };
    api.setState({ SNAP: snapA, WREG: 'all', WFILT: 'miss', wildMode: 'all', wildQuery: '', wildEdit: null, delay312: 0, wildView: view });
    const html = api.wildResults();
    assert.match(html, /data-wperiod="1"/);
    assert.match(html, /随机形态 25%/);
    assert.match(html, /妙蛙草/);
  }

  // 1E. Current period has GONE (primary or random stage) -> prompt 曾有可补持有, NOT 本期可达候选已齐, ZERO future scan
  {
    let nextCalls = 0;
    const shIdx = makeIdx([25], [25, 26]); // 25 have, 26 gone
    const p0PrimaryGone = [makeRow({ id: 26, state: 'gone', at: 100, left: 10 })];
    const view1 = {
      period: 0, count: 7, owner: ownerA, reg: 'all', unlocked: 20, complete: true, allUnlocked: true,
      patternZone: 'cn', rewind: 0, shIdx,
      regions: [{ reg: 'kanto', next: { at: 100, left: 10 } }],
      filtered: () => p0PrimaryGone,
      nextGap: () => { nextCalls++; return null; }
    };
    api.setState({ SNAP: snapA, WREG: 'all', WFILT: 'miss', wildMode: 'all', wildQuery: '', wildEdit: null, delay312: 0, wildView: view1 });
    const html1 = api.wildResults();
    assert.equal(nextCalls, 0);
    assert.doesNotMatch(html1, /本期可达候选已齐/);
    assert.match(html1, /data-wempty="gone"/);
    assert.match(html1, /曾有形态可补持有/);
    assert.match(html1, /data-wfilt="gone"/);
    assert.match(api.wildHighlights(p0PrimaryGone, 0), /可补持有 · 雷丘/);

    // Random stage gone (25 have, 26 gone at 30%)
    const p0RandomGone = [makeRow({ id: 25, state: 'have', at: 100, left: 10, stages: [{ id: 25, p: 0.7 }, { id: 26, p: 0.3 }] })];
    const view2 = { ...view1, filtered: () => p0RandomGone };
    api.setState({ wildView: view2 });
    const html2 = api.wildResults();
    assert.equal(nextCalls, 0);
    assert.doesNotMatch(html2, /本期可达候选已齐/);
    assert.match(html2, /data-wempty="gone"/);
    assert.match(html2, /随机形态曾有可补持有：雷丘 30%/);
    assert.doesNotMatch(html2, /data-wfilt="gone"/, 'no primary gone row so do not show empty gone-filter button');
  }

  // 1F. Future period priority: miss (Period 2) beats gone (Period 1); fallback to gone (Period 1) when no future miss
  {
    const shIdx = makeIdx([25], [25, 26]); // 26 gone, 152 miss
    const p1Gone = [makeRow({ id: 26, state: 'gone', at: 200, left: 20 })];
    const p2Miss = [makeRow({ id: 152, state: 'miss', at: 300, left: 40 })];
    const gapPreferMiss = api.findNextWildGap479(0, 5, i => i === 1 ? p1Gone : i === 2 ? p2Miss : [], shIdx, 0, 20, 'cn');
    assert.equal(gapPreferMiss.period, 2);
    assert.equal(gapPreferMiss.kind, 'miss');
    const gapFallbackGone = api.findNextWildGap479(0, 5, i => i === 1 ? p1Gone : [], shIdx, 0, 20, 'cn');
    assert.equal(gapFallbackGone.period, 1);
    assert.equal(gapFallbackGone.kind, 'gone');
  }

  // 1G. Vivillon 666 with unknown patternZone (null) -> MUST NOT claim 本期可达候选已齐
  {
    const shIdx = makeIdx([666]);
    const p0 = [makeRow({ id: 666, state: 'have', at: 100, left: 10, stages: [{ id: 666, p: 1 }] })];
    const view = {
      period: 0, count: 7, owner: ownerA, reg: 'all', unlocked: 20, complete: true, allUnlocked: true,
      patternZone: null, rewind: 0, shIdx,
      regions: [{ reg: 'kalos', next: { at: 100, left: 10 } }],
      filtered: () => p0,
      nextGap: () => null
    };
    api.setState({ SNAP: { ...snapA, patternZone: null }, wildView: view });
    const html = api.wildResults();
    assert.doesNotMatch(html, /本期可达候选已齐/);
    assert.match(html, /data-wempty="unknown"/);
    assert.equal(api.wildHighlights(p0, 0), '');

    // With valid patternZone='cn' and resolved 66603 owned -> all held!
    const shIdxCn = makeIdx([66603]);
    const p0Cn = [makeRow({ id: 666, formId: 66603, state: 'have', at: 100, left: 10, stages: [{ id: 66603, p: 1 }] })];
    api.setState({ SNAP: snapA, wildView: { ...view, patternZone: 'cn', shIdx: shIdxCn, filtered: () => p0Cn } });
    assert.match(api.wildResults(), /本期可达候选已齐/);
  }

  // 1H. No subsequent gap -> owned candidates ranked by reachability, rarity (NOT covered score=0!), steps, and manual reservation untouched!
  {
    const shIdx = makeIdx([25, 133, 147, 151, 152]);
    const commonFast = makeRow({ id: 25, state: 'have', at: 120, left: 5, best: 0.30, tier: '常见', score: 0 });
    const rareMid = makeRow({ id: 147, state: 'have', at: 121, left: 15, rare: { score: 85 }, best: 0.02, tier: '稀有', score: 0 });
    const mythSlow = makeRow({ id: 151, state: 'have', at: 122, left: 30, myth: true, tier: '幻兽', score: 0 });
    const unreachableMyth = makeRow({ id: 251, state: 'have', at: 123, left: 2, wildBefore: 5, wildCount: 4, myth: true, tier: '幻兽', score: 0 });
    const collidingRare = makeRow({ id: 133, state: 'have', at: 100, left: 8, rare: { score: 95 }, best: 0.01, tier: '极稀有', score: 0 });
    const p0 = [commonFast, unreachableMyth, collidingRare, rareMid, mythSlow];

    const manualQueue = {
      v: 1, updatedAt: 12345,
      items: [
        { uid: 'manual-1', id: 152, formId: 152, ci: 14, nm: 'Route 29', part: 1, at: 100, reg: 'johto' },
        { uid: 'manual-2', id: 151, formId: 151, ci: 0, nm: 'Route 1', part: 1, at: 122, reg: 'kanto' }
      ]
    };
    const queueSnapshot = JSON.stringify(manualQueue);
    const qExactMap = new Map([
      ['14|Route 29|1|100', { idx: 0, item: manualQueue.items[0] }],
      ['0|Route 1|1|122', { idx: 1, item: manualQueue.items[1] }]
    ]);
    const qByAtMap = new Map([
      [100, { idx: 0, item: manualQueue.items[0] }],
      [122, { idx: 1, item: manualQueue.items[1] }]
    ]);
    const view = {
      period: 0, count: 7, owner: ownerA, reg: 'all', unlocked: 20, complete: true, allUnlocked: false,
      patternZone: 'cn', rewind: 0, shIdx, qExactMap, qByAtMap, qLen: 2,
      chByIdx: new Map(), arrival: () => Date.now(), clock: () => '当前环境',
      regions: [{ reg: 'kanto', next: { at: 100, left: 5 } }],
      filtered: () => p0,
      nextGap: () => null
    };
    api.setState({ SNAP: snapA, WREG: 'all', WFILT: 'miss', wildMode: 'all', wildQuery: '', wildEdit: null, delay312: 0, WQUEUE: manualQueue, WLOCK: manualQueue.items[0], wildView: view });
    const html = api.wildResults();

    // Must preserve manual queue & never claim full dex complete
    assert.equal(JSON.stringify(api.getState().WQUEUE), queueSnapshot, 'WQUEUE must remain untouched');
    assert.equal(api.getState().WLOCK.uid, 'manual-1', 'WLOCK must remain untouched');
    assert.match(html, /<b>本期可达候选已齐<\/b>（仅计当前已解锁可达地点）/);
    assert.doesNotMatch(html, /全图鉴已齐/);
    assert.match(html, /data-wempty="owned"/);
    assert.match(html, /data-wfilt="have"/);
    assert.doesNotMatch(html, /时拉比/, 'unreachable myth must be excluded');
    // Check order: mythSlow (151) before rareMid (147) before commonFast (25), and collidingRare (133 at booked slot 100) demoted to end & no replace!
    const iMyth = html.indexOf('data-wid="151"');
    const iRare = html.indexOf('data-wid="147"');
    const iCommon = html.indexOf('data-wid="25"');
    const iCollide = html.indexOf('data-wid="133"');
    assert(iMyth > 0 && iRare > iMyth && iCommon > iRare && iCollide > iCommon, 'owned rank order mismatch');
    assert.match(html, /依据：可达.*稀有度 幻兽.*还差 30 只/);
    assert.match(html, /已预约 #2/, 'exact manual reservation shown as read-only in fallback');
    assert.match(html, /同次已有预约 #1/);
    assert.doesNotMatch(html, /替换 #1/, 'must never render a replace button in empty-state recommendations');
    assert.doesNotMatch(html, /移出 #2/, 'must never render a remove button in empty-state recommendations');
    assert(api.getState().WCHOICES.every(c => c.expectedUid === null), 'WCHOICES must not contain replacement entries');

    // Clicking [data-wfilt="have"] switches WFILT to 'have' and renders owned list!
    const btn = { dataset: { wfilt: 'have' } };
    const fakeEvent = { target: { closest: sel => sel === '#wild-results [data-wfilt]' ? btn : null } };
    for (const fn of listeners.click) fn(fakeEvent);
    assert.equal(api.getState().WFILT, 'have');
    assert.equal(dom['#wild-owned'].value, 'have');
    assert.match(dom['#wild-results'].innerHTML, /5 处/);
    api.setState({ WFILT: 'miss' });
  }

  // 1I. Rewind boundary check (left=3, wildBefore=3, wildCount=4: rewind=0 unreachable, rewind=1 reachable)
  {
    const shIdx = makeIdx([25]);
    const borderRow = [makeRow({ id: 25, state: 'have', at: 100, left: 3, wildBefore: 3, wildCount: 4 })];
    const baseView = {
      period: 0, count: 7, owner: ownerA, reg: 'all', unlocked: 20, complete: true, allUnlocked: true,
      patternZone: 'cn', shIdx,
      regions: [{ reg: 'kanto', next: { at: 100, left: 3 } }],
      filtered: () => borderRow,
      nextGap: () => null
    };
    api.setState({ SNAP: snapA, WREG: 'all', WFILT: 'miss', wildMode: 'all', wildQuery: '', wildEdit: null, delay312: 0, wildView: { ...baseView, rewind: 0 } });
    assert.match(api.wildResults(), /当前条件没有匹配地点/, 'rewind=0 should treat left<=wildBefore as unreachable');
    api.setState({ wildView: { ...baseView, rewind: 1 } });
    assert.match(api.wildResults(), /本期可达候选已齐/, 'rewind=1 makes left+rewind>wildBefore reachable');
  }

  // 1J. Strict Guard Counterexamples (NONE may claim 本期可达候选已齐 or call nextGap!)
  {
    const shIdx = makeIdx([25]);
    const okRow = [makeRow({ id: 25, state: 'have', at: 100, left: 10 })];
    let guardNextCalls = 0;
    const baseView = {
      period: 0, count: 7, owner: ownerA, reg: 'all', unlocked: 20, complete: true, allUnlocked: true,
      patternZone: 'cn', rewind: 0, shIdx,
      regions: [{ reg: 'kanto', next: { at: 100, left: 10 } }],
      filtered: () => okRow,
      nextGap: () => { guardNextCalls++; return { period: 1, kind: 'miss', count: 1, formId: 152, left: 20, row: okRow[0] }; }
    };
    const cases = [
      ['single region WREG=kanto', { WREG: 'kanto', wildView: baseView }],
      ['view.reg=kanto', { WREG: 'all', wildView: { ...baseView, reg: 'kanto' } }],
      ['WFILT=gone', { WFILT: 'gone', wildView: baseView }],
      ['WFILT=unowned', { WFILT: 'unowned', wildView: baseView }],
      ['WFILT=all with empty', { WFILT: 'all', wildView: { ...baseView, filtered: () => [] } }],
      ['search query active', { wildQuery: '皮卡丘', wildView: baseView }],
      ['wildMode=forms', { wildMode: 'forms', wildView: baseView }],
      ['wildMode=special', { wildMode: 'special', wildView: baseView }],
      ['wildMode=honey', { wildMode: 'honey', wildView: baseView }],
      ['wildEdit active', { wildEdit: 'uid-1', wildView: baseView }],
      ['delay312=1', { delay312: 1, wildView: baseView }],
      ['view.preview set', { wildView: { ...baseView, preview: { prior: new Set() } } }],
      ['view.complete=false', { wildView: { ...baseView, complete: false } }],
      ['missing region next (预测不足)', { wildView: { ...baseView, regions: [{ reg: 'kanto', next: { at: 100, left: 10 } }, { reg: 'johto', next: null }] } }],
      ['empty regions', { wildView: { ...baseView, regions: [] } }],
      ['empty rows', { wildView: { ...baseView, filtered: () => [] } }],
      ['all locked rows', { wildView: { ...baseView, filtered: () => [makeRow({ id: 25, state: 'have', locked: true })] } }],
      ['all ci > unlocked', { wildView: { ...baseView, unlocked: 0, filtered: () => [makeRow({ id: 25, state: 'have', ci: 5 })] } }],
      ['all unreachable wildBefore', { wildView: { ...baseView, filtered: () => [makeRow({ id: 25, state: 'have', left: 2, wildBefore: 5, wildCount: 4 })] } }],
      ['cross-account stale wildView (owner mismatch)', { SNAP: { ...snapA, seed: { since: 1, id: 'acctB' } }, wildView: baseView }],
      ['null owner on wildView', { wildView: { ...baseView, owner: null } }]
    ];
    for (const [label, overrides] of cases) {
      api.setState({ SNAP: snapA, WREG: 'all', WFILT: 'miss', wildMode: 'all', wildQuery: '', wildEdit: null, delay312: 0, ...overrides });
      const html = api.wildResults();
      assert.doesNotMatch(html, /本期可达候选已齐/, 'guard failed for: ' + label);
      assert.doesNotMatch(html, /全图鉴已齐/, 'guard failed for: ' + label);
      assert.doesNotMatch(html, /data-wperiod=/, 'unexpected jump button for: ' + label);
    }
    assert.equal(guardNextCalls, 0, 'guards must never call nextGap');
  }
}

// =====================================================================
// TEST SUITE 2: End-to-end wildPanel() + real PCP (core.js)
//   - No extra resident scanning (spy on PCP.predictWildRegions)
//   - Real multi-region predictions & short-circuiting
//   - Account isolation across previewFor / memo.nextGap / wildView
// =====================================================================
{
  const { api, listeners } = createHarness();

  // Build a deterministic compact 2-region synthetic world (no real save, no network).
  const synthWorld = {
    key: [11, 22, 33, 44],
    shinyRate: 1 / 16, // high rate so periods 0..6 are quick & deterministic
    mew: 0,
    evo: {},
    dexHi: { kanto: 151, johto: 251 },
    ch: [
      {
        i: 0, reg: 'kanto', label: '关都1',
        routes: [
          { nm: 'Route 1', wild: 4, pools: [[[25, 1], [10, 1], [133, 1], [147, 1]]], cb: { 'day|clear': 0, 'morning|clear': 0, 'night|clear': 0 } }
        ]
      },
      {
        i: 14, reg: 'johto', label: '城都1',
        routes: [
          { nm: 'Route 29', wild: 4, pools: [[[152, 1], [155, 1], [158, 1]]], cb: { 'day|clear': 0, 'morning|clear': 0, 'night|clear': 0 } }
        ]
      }
    ]
  };
  const synthD = {
    wild: synthWorld,
    species: { regions: { kanto: [25, 10, 133, 147], johto: [152, 155, 158] }, sp: {} },
    wx: null,
    evo: null,
    capture: {}
  };

  // Pre-compute Period 0 & Period 1 species for Account A so we can craft exact owned sets!
  const seedA = { since: 100, id: 'acctA' };
  const seedB = { since: 200, id: 'acctB' };
  const RA = api.PCP.mkRoll(synthWorld.key, seedA.since, seedA.id);
  const now = Date.parse('2026-12-25T04:00:00Z');
  const regsP0 = api.PCP.predictWildRegions(RA, 10, synthWorld, { unlocked: 20, buff: 1, phase: 'day', registered: new Set(), shiny: [], regions: synthD.species.regions, regs: ['kanto', 'johto'], enterAt: now, period: 0 });
  const regsP1 = api.PCP.predictWildRegions(RA, 10, synthWorld, { unlocked: 20, buff: 1, phase: 'day', registered: new Set(), shiny: [], regions: synthD.species.regions, regs: ['kanto', 'johto'], enterAt: now, period: 1 });
  const p0Ids = [...new Set(regsP0.flatMap(r => r.maps.map(m => m.formId || m.id)))];
  const p1Ids = [...new Set(regsP1.flatMap(r => r.maps.map(m => m.formId || m.id)))];
  // Ensure Period 1 has at least one species not in Period 0 (adjust wildN if needed).
  let wildN = 10;
  let ownP0 = p0Ids;
  for (let n = 10; n < 200; n++) {
    const a0 = api.PCP.predictWildRegions(RA, n, synthWorld, { unlocked: 20, buff: 1, phase: 'day', registered: new Set(), shiny: [], regions: synthD.species.regions, regs: ['kanto', 'johto'], enterAt: now, period: 0 });
    const a1 = api.PCP.predictWildRegions(RA, n, synthWorld, { unlocked: 20, buff: 1, phase: 'day', registered: new Set(), shiny: [], regions: synthD.species.regions, regs: ['kanto', 'johto'], enterAt: now, period: 1 });
    const s0 = new Set(a0.flatMap(r => r.maps.map(m => m.formId || m.id)));
    const s1 = new Set(a1.flatMap(r => r.maps.map(m => m.formId || m.id)));
    if ([...s1].some(id => !s0.has(id))) { wildN = n; ownP0 = [...s0]; break; }
  }
  assert(ownP0.length > 0);

  // Spy on PCP.predictWildRegions call count
  const origPredict = api.PCP.predictWildRegions;
  const predictLog = [];
  api.PCP.predictWildRegions = function (R, n, W, opt) {
    predictLog.push({ period: opt?.period ?? 0, regs: (opt?.regs || []).slice() });
    return origPredict.apply(this, arguments);
  };

  // 2A. Account A with NO shinies (Period 0 has normal miss) -> ZERO extra future period scans!
  const snapAEmpty = {
    seed: seedA, wildN, story: { unlocked: 20 }, patternZone: 'cn',
    dexCaught: [], dexShiny: [], mons: [], buffs: {}, rst: { ch: 0, nodeName: 'Route 1' }
  };
  predictLog.length = 0;
  api.setState({ D: synthD, SNAP: snapAEmpty, WREG: 'all', WFILT: 'miss', WPERIOD: 0, wildMode: 'all', wildQuery: '', wildEdit: null, delay312: 0 });
  const htmlNormal = api.wildPanel();
  assert.equal(predictLog.length, 1, 'normal render with miss must only predict current period (no resident scan)');
  assert.equal(predictLog[0].period, 0);
  assert.doesNotMatch(htmlNormal, /本期可达候选已齐/);

  // 2B. Account A owns all Period 0 species, misses Period 1 -> lazily scans ONLY Period 1 (short-circuits before 2..6!) and caches!
  const snapAP0Done = {
    seed: seedA, wildN, story: { unlocked: 20 }, patternZone: 'cn',
    dexCaught: ownP0, dexShiny: ownP0, mons: ownP0.map((id, idx) => ({ u: 'a' + idx, i: id, s: 1 })),
    buffs: {}, rst: { ch: 0, nodeName: 'Route 1' }
  };
  predictLog.length = 0;
  api.setState({ SNAP: snapAP0Done, WREG: 'all', WFILT: 'miss', WPERIOD: 0, wildMode: 'all', wildQuery: '', wildEdit: null, delay312: 0 });
  const htmlJump = api.wildPanel();
  assert.match(htmlJump, /本期可达候选已齐/);
  assert.match(htmlJump, /data-wperiod="1"/);
  assert.deepEqual(predictLog.map(x => x.period), [0, 1], 'must stop scanning immediately at Period 1 (no scan of 2..6)');

  // Re-calling wildResults() hits memo.nextGap cache -> 0 additional predictWildRegions calls!
  const beforeRe = predictLog.length;
  const htmlJumpAgain = api.wildResults();
  assert.match(htmlJumpAgain, /data-wperiod="1"/);
  assert.equal(predictLog.length, beforeRe, 'cached nextGap must not trigger extra predict calls');

  // 2C. Account isolation: switch SNAP to Account B BEFORE re-rendering wildPanel -> stale Account A wildView rejected!
  const snapB = {
    seed: seedB, wildN, story: { unlocked: 20 }, patternZone: 'cn',
    dexCaught: [], dexShiny: [], mons: [], buffs: {}, rst: { ch: 0, nodeName: 'Route 1' }
  };
  api.setState({ SNAP: snapB });
  assert.equal(api.getState().wildView.nextGap(), null, 'stale Account A nextGap closure must return null after switching to Account B');
  assert.doesNotMatch(api.wildResults(), /本期可达候选已齐/, 'stale Account A wildView must not emit Account A recommendations for Account B');
  assert.equal(api.wildHighlights(api.getState().wildView.rows, 0), '', 'stale Account A wildHighlights must return empty for Account B');

  // Re-rendering wildPanel for Account B -> fresh previewMemo, 1 predict call, zero cross-account bleed!
  const memoA = api.getState().previewMemo;
  predictLog.length = 0;
  const htmlB = api.wildPanel();
  const memoB = api.getState().previewMemo;
  assert.notEqual(memoB, memoA, 'Account B must get an isolated previewMemo');
  assert.equal(predictLog.length, 1, 'Account B has miss in Period 0 -> 1 predict call only');
  assert.doesNotMatch(htmlB, /本期可达候选已齐/);

  // 2D. Even mutating the SAME snapshot object in-place to change seed/owner or shiny set invalidates previewFor!
  const mutableSnap = { ...snapAP0Done };
  const shIdx1 = api.PCP.wildShinyIndex(mutableSnap, true);
  const m1 = api.previewFor(mutableSnap, now, null, false, shIdx1);
  mutableSnap.seed = seedB;
  const m2 = api.previewFor(mutableSnap, now, null, false, shIdx1);
  assert.notEqual(m2, m1, 'in-place owner change must invalidate previewFor cache');
  mutableSnap.dexShiny = [];
  mutableSnap.mons = [];
  const shIdx2 = api.PCP.wildShinyIndex(mutableSnap, true);
  const m3 = api.previewFor(mutableSnap, now, null, false, shIdx2);
  assert.notEqual(m3, m2, 'in-place shiny index change must invalidate previewFor cache');

  // 2E. Click [data-wperiod="1"] on Account A -> jumps WPERIOD to 1 and lands on real miss candidates!
  api.setState({ SNAP: snapAP0Done, WREG: 'all', WFILT: 'miss', WPERIOD: 0, wildMode: 'all', wildQuery: '', wildEdit: null, delay312: 0 });
  api.wildPanel();
  const jumpBtn = { dataset: { wperiod: '1' } };
  const jumpEvent = { target: { closest: sel => sel.split(',').includes('[data-wperiod]') ? jumpBtn : null } };
  for (const fn of listeners.click) fn(jumpEvent);
  assert.equal(api.getState().WPERIOD, 1, 'clicking data-wperiod must advance WPERIOD to 1');
  const htmlAfterJump = api.wildResults();
  assert.doesNotMatch(htmlAfterJump, /当前条件没有匹配地点/);
  assert.match(htmlAfterJump, /第 2 期/);

  // 2F. End-to-end: Account A owns ALL pool species across Periods 0..6 -> owned fallback + cached null (0 extra scans on re-call)
  const allPoolIds = [25, 10, 133, 147, 152, 155, 158];
  const snapAAllDone = {
    seed: seedA, wildN, story: { unlocked: 20 }, patternZone: 'cn',
    dexCaught: allPoolIds, dexShiny: allPoolIds, mons: allPoolIds.map((id, idx) => ({ u: 'all' + idx, i: id, s: 1 })),
    buffs: {}, rst: { ch: 0, nodeName: 'Route 1' }
  };
  predictLog.length = 0;
  api.setState({ SNAP: snapAAllDone, WREG: 'all', WFILT: 'miss', WPERIOD: 0, wildMode: 'all', wildQuery: '', wildEdit: null, delay312: 0 });
  const htmlAllDone = api.wildPanel();
  assert.match(htmlAllDone, /本期可达候选已齐/);
  assert.doesNotMatch(htmlAllDone, /全图鉴已齐/);
  assert.match(htmlAllDone, /data-wempty="owned"/);
  assert.match(htmlAllDone, /data-wfilt="have"/);
  assert.deepEqual(predictLog.map(x => x.period), [0, 1, 2, 3, 4, 5, 6], 'scans existing 7-period range once when no gap exists');
  const afterAllDone = predictLog.length;
  assert.match(api.wildResults(), /data-wempty="owned"/);
  assert.equal(predictLog.length, afterAllDone, 'cached null nextGap must cause 0 extra scans');

  api.PCP.predictWildRegions = origPredict;
  // The actual UI starts with only predicted wins. Raw rows remain available
  // when the player explicitly opens all encounters.
  assert.match(appSource,/let WCATCH505=true/);
  const data505={...synthD,capture:Object.fromEntries(allPoolIds.map(id=>[id,[255,0]]))};
  let shown=0,excluded=0;
  for(let n=10;n<40;n++){
    api.setState({D:data505,SNAP:{...snapAEmpty,wildN:n*2401},WCATCH505:true,WPERIOD:0,WFILT:'all'});
    const html=api.wildPanel(),list=api.getState().wildView.sourceRows();
    assert.match(html,/data-wcatch505="hit" aria-pressed="true"/);
    assert.doesNotMatch(html,/data-catch505="escape"/);
    assert(list.length);
    const expect=list.filter(r=>api.PCP.huntCatch(RA,r.id,r.region.next.at,1,255));
    const shownRows=api.getState().wildView.filtered();
    assert.deepEqual(shownRows.map(r=>r.id),expect.map(r=>r.id));
    assert(api.getState().WCHOICES.every(r=>r.requireCatch505));
    shown+=shownRows.length;excluded+=list.length-shownRows.length;
    api.setState({WCATCH505:false});
    const full=api.wildPanel();
    assert.equal(api.getState().wildView.filtered().length,list.length);
    if(expect.length<list.length)assert.match(full,/预计会挣脱/);
  }
  assert(shown>0&&excluded>0);
  api.setState({WCATCH505:true,SNAP:{...snapAEmpty,capture505:{on:false}}});
  const disabled=api.wildPanel();
  assert.match(disabled,/data-wrescue516/);
  let advice=0;
  for(let n=10;n<60&&!advice;n++){
    const snap={...snapAEmpty,wildN:n*2401,items:{'razz-berry':1,'golden-razz-berry':1}};
    api.setState({D:data505,SNAP:snap,WCATCH505:true,WPERIOD:0,WFILT:'all'});
    const markup=api.wildPanel();
    if(!markup.includes('data-wrescue516')||!markup.includes('蔓莓果 ×'))continue;
    advice++;
    assert.match(markup,/本期最低门槛/);
    assert.equal(api.getState().WCHOICES.length,0);
    assert.equal(api.getState().WQUEUE.items.length,0);
    const view=api.getState().wildView;
    const cached=view.rescue516(view.sourceRows(),'all');
    assert.equal(view.rescue516(view.sourceRows(),'all'),cached);
    api.setState({SNAP:snapB});
    assert.equal(view.rescue516(view.sourceRows(),'all'),null);
    api.setState({SNAP:{...snap,items:{}}});
    assert.doesNotMatch(api.wildPanel(),/蔓莓果 ×/);
  }
  assert.equal(advice,1,'empty-period remedies rendered once, no auto actions');
  assert.match(disabled,/游戏已关闭捕捉/);assert.equal(api.getState().WCHOICES.length,0);
  console.log('505 visible, excluded',shown,excluded);
}

console.log('period479 OK: forms/gone/reachability/owned-rank/no-replace/guards/account-isolation/no-resident-scan all passed');
