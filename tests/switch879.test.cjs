'use strict';
// Offline Node stress & regression suite for real auto-team-switch code
// (chrome/team-switch630.js + real functions sliced from chrome/game.js + chrome/core.js + chrome/calc.js).
// Pure synthetic data only. No user Chrome, no private saves, no network.

const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const assert = require('node:assert/strict');

const root = path.resolve(__dirname, '..');
const readChrome = f => fs.readFileSync(path.join(root, 'chrome', f), 'utf8');
const gameSrc = readChrome('game.js');
const speciesData = JSON.parse(readChrome('data/species.json'));

function sliceGame(startMarker, endMarker) {
  const a = gameSrc.indexOf(startMarker);
  assert.ok(a >= 0, 'Missing start marker in chrome/game.js: ' + startMarker);
  const b = gameSrc.indexOf(endMarker, a + startMarker.length);
  assert.ok(b > a, 'Missing end marker in chrome/game.js: ' + endMarker);
  return gameSrc.slice(a, b);
}

// ---------------------------------------------------------------------------
// Minimal faithful DOM + CSS selector + PointerEvent + MutationObserver shim
// ---------------------------------------------------------------------------
function createDomHarness() {
  const listeners = new WeakMap();
  const observers = new Set();

  function parseSelectorPart(simple) {
    const conds = [];
    let s = simple.trim();
    // Handle :is(...)
    s = s.replace(/:is\(([^)]+)\)/g, (_, inner) => {
      const alts = splitTopLevel(inner, ',');
      conds.push(el => alts.some(a => matchSelector(el, a)));
      return '';
    });
    // Handle :not(...)
    let m;
    while ((m = /:not\(([^)]+)\)/.exec(s))) {
      const inner = m[1];
      const alts = splitTopLevel(inner, ',');
      conds.push(el => !alts.some(a => matchSelector(el, a)));
      s = s.slice(0, m.index) + s.slice(m.index + m[0].length);
    }
    // Handle :disabled / :enabled
    if (s.includes(':disabled')) {
      conds.push(el => !!el.disabled);
      s = s.replace(/:disabled/g, '');
    }
    if (s.includes(':enabled')) {
      conds.push(el => !el.disabled);
      s = s.replace(/:enabled/g, '');
    }
    // Handle attributes [name], [name="val"], [name^="val"], [name*="val"]
    while ((m = /\[([^\]=^$*]+)(?:([\^*$|~]?=)"?([^"\]]*)"?)?\]/.exec(s))) {
      const attr = m[1].trim(), op = m[2] || '', val = m[3] != null ? m[3].replace(/\\(.)/g, '$1') : m[3];
      conds.push(el => {
        if (attr === 'hidden') {
          const has = !!el.hidden || el.hasAttribute('hidden');
          return op ? String(el.getAttribute(attr) ?? '') === val : has;
        }
        const cur = el.getAttribute(attr);
        if (cur === null || cur === undefined) return false;
        if (!op) return true;
        if (op === '=') return String(cur) === val;
        if (op === '^=') return String(cur).startsWith(val);
        if (op === '*=') return String(cur).includes(val);
        return false;
      });
      s = s.slice(0, m.index) + s.slice(m.index + m[0].length);
    }
    // Tag, #id, .class
    const tagMatch = /^([a-zA-Z][a-zA-Z0-9-]*)/.exec(s);
    if (tagMatch) {
      const tag = tagMatch[1].toUpperCase();
      conds.push(el => el.tagName === tag);
      s = s.slice(tagMatch[0].length);
    }
    for (const idm of s.matchAll(/#([a-zA-Z0-9_-]+)/g)) {
      const id = idm[1];
      conds.push(el => el.id === id);
    }
    for (const clm of s.matchAll(/\.([a-zA-Z0-9_-]+)/g)) {
      const cl = clm[1];
      conds.push(el => el.classList.contains(cl));
    }
    return el => !!el && el.nodeType === 1 && conds.every(fn => fn(el));
  }

  function splitTopLevel(str, sep) {
    const out = [];
    let depth = 0, quote = '', cur = '';
    for (let i = 0; i < str.length; i++) {
      const ch = str[i];
      if (quote) {
        cur += ch;
        if (ch === quote && str[i - 1] !== '\\') quote = '';
        continue;
      }
      if (ch === '"' || ch === "'") { quote = ch; cur += ch; continue; }
      if (ch === '(' || ch === '[') { depth++; cur += ch; continue; }
      if (ch === ')' || ch === ']') { depth--; cur += ch; continue; }
      if (ch === sep && depth === 0) { out.push(cur.trim()); cur = ''; continue; }
      cur += ch;
    }
    if (cur.trim()) out.push(cur.trim());
    return out;
  }

  function tokenizeSelector(sel) {
    const tokens = [];
    let depth = 0, quote = '', cur = '';
    const flush = () => { if (cur.trim()) { tokens.push(cur.trim()); cur = ''; } };
    for (let i = 0; i < sel.length; i++) {
      const ch = sel[i];
      if (quote) { cur += ch; if (ch === quote && sel[i - 1] !== '\\') quote = ''; continue; }
      if (ch === '"' || ch === "'") { quote = ch; cur += ch; continue; }
      if (ch === '(' || ch === '[') { depth++; cur += ch; continue; }
      if (ch === ')' || ch === ']') { depth--; cur += ch; continue; }
      if (depth === 0 && (ch === '>' || ch === ' ')) {
        flush();
        if (ch === '>') {
          if (tokens.at(-1) === ' ') tokens.pop();
          tokens.push('>');
        } else if (tokens.length && tokens.at(-1) !== ' ' && tokens.at(-1) !== '>') tokens.push(' ');
        continue;
      }
      cur += ch;
    }
    flush();
    while (tokens.length && (tokens.at(-1) === ' ' || tokens.at(-1) === '>')) tokens.pop();
    return tokens;
  }

  function matchSingleSelector(el, sel) {
    const tokens = tokenizeSelector(sel);
    if (!tokens.length) return false;
    let idx = tokens.length - 1;
    if (!parseSelectorPart(tokens[idx])(el)) return false;
    let node = el;
    idx--;
    while (idx >= 0) {
      const comb = tokens[idx--];
      if (comb === '>') {
        const part = parseSelectorPart(tokens[idx--]);
        node = node.parentElement;
        if (!node || !part(node)) return false;
      } else if (comb === ' ') {
        const part = parseSelectorPart(tokens[idx--]);
        let p = node.parentElement, found = null;
        while (p) { if (part(p)) { found = p; break; } p = p.parentElement; }
        if (!found) return false;
        node = found;
      }
    }
    return true;
  }

  function matchSelector(el, selector) {
    return splitTopLevel(selector, ',').some(s => matchSingleSelector(el, s));
  }

  function notifyObservers(record) {
    for (const obs of [...observers]) obs._receive(record);
  }

  class FakeEvent {
    constructor(type, init = {}) {
      this.type = type;
      this.bubbles = !!init.bubbles;
      this.cancelable = !!init.cancelable;
      this.isTrusted = !!init.isTrusted;
      this.defaultPrevented = false;
      this.cancelBubble = false;
      this.immediateStopped = false;
      this.target = null;
      this.currentTarget = null;
      Object.assign(this, init);
    }
    preventDefault() { if (this.cancelable) this.defaultPrevented = true; }
    stopPropagation() { this.cancelBubble = true; }
    stopImmediatePropagation() { this.cancelBubble = true; this.immediateStopped = true; }
  }

  class FakePointerEvent extends FakeEvent {
    constructor(type, init = {}) {
      super(type, init);
      this.pointerId = init.pointerId ?? 1;
      this.pointerType = init.pointerType ?? 'mouse';
      this.isPrimary = init.isPrimary ?? true;
      this.button = init.button ?? 0;
      this.buttons = init.buttons ?? 0;
      this.clientX = init.clientX ?? 0;
      this.clientY = init.clientY ?? 0;
    }
  }

  function addListener(target, type, fn, opts) {
    let map = listeners.get(target);
    if (!map) { map = new Map(); listeners.set(target, map); }
    let list = map.get(type);
    if (!list) { list = []; map.set(type, list); }
    const capture = typeof opts === 'boolean' ? opts : !!opts?.capture;
    const once = typeof opts === 'object' && !!opts?.once;
    if (opts?.signal?.aborted || list.some(x => x.fn === fn && x.capture === capture)) return;
    list.push({ fn, capture, once });
    opts?.signal?.addEventListener('abort', () => removeListener(target, type, fn, capture), { once:true });
  }

  function removeListener(target, type, fn, opts) {
    const list = listeners.get(target)?.get(type);
    if (!list) return;
    const capture = typeof opts === 'boolean' ? opts : !!opts?.capture;
    const idx = list.findIndex(x => x.fn === fn && x.capture === capture);
    if (idx >= 0) list.splice(idx, 1);
  }

  function dispatchOn(target, event) {
    event.target = target;
    const pathNodes = [];
    for (let cur = target; cur; cur = cur.parentElement) pathNodes.push(cur);
    if (target !== doc && target !== win) pathNodes.push(doc, win);
    else if (target === doc) pathNodes.push(win);
    // Capture phase (window -> document -> ... -> target)
    for (let i = pathNodes.length - 1; i >= 0; i--) {
      const node = pathNodes[i];
      const list = [...(listeners.get(node)?.get(event.type) || [])];
      event.currentTarget = node;
      for (const entry of list) {
        if (!entry.capture && node !== target) continue;
        if (entry.capture || node === target) {
          if (entry.once) removeListener(node, event.type, entry.fn, entry.capture);
          entry.fn.call(node, event);
          if (event.immediateStopped) return !event.defaultPrevented;
        }
      }
      if (event.cancelBubble) return !event.defaultPrevented;
    }
    // Inline onclick on target for click events if not cancelled
    if (event.type === 'click' && typeof target.onclick === 'function') {
      event.currentTarget = target;
      target.onclick(event);
    }
    if (!event.bubbles || event.cancelBubble) return !event.defaultPrevented;
    // Bubble phase (parent -> ... -> window)
    for (let i = 1; i < pathNodes.length; i++) {
      const node = pathNodes[i];
      const list = [...(listeners.get(node)?.get(event.type) || [])];
      event.currentTarget = node;
      for (const entry of list) {
        if (entry.capture) continue;
        if (entry.once) removeListener(node, event.type, entry.fn, false);
        entry.fn.call(node, event);
        if (event.immediateStopped) return !event.defaultPrevented;
      }
      if (event.cancelBubble) return !event.defaultPrevented;
    }
    return !event.defaultPrevented;
  }

  class FakeElement {
    constructor(tagName) {
      this.nodeType = 1;
      this.tagName = String(tagName || 'DIV').toUpperCase();
      this.parentElement = null;
      this.children = [];
      this._attrs = new Map();
      this._classes = new Set();
      this._hidden = false;
      this._disabled = false;
      this._value = '';
      this._text = '';
      this.title = '';
      this.style = { visibility: 'visible', display: '', opacity: '1' };
      this.scrollTop = 0;
      this.scrollHeight = 100;
      this.clientHeight = 100;
      this._rect = { left: 10, top: 10, width: 32, height: 32 };
      this._animations = [];
      this.onclick = null;
      const self = this;
      this.classList = {
        add(...cs) {
          const old = self.className;
          for (const c of cs) if (c) self._classes.add(c);
          if (self.className !== old) self._attrChanged('class', old);
        },
        remove(...cs) {
          const old = self.className;
          for (const c of cs) self._classes.delete(c);
          if (self.className !== old) self._attrChanged('class', old);
        },
        toggle(c, force) {
          const has = self._classes.has(c);
          const next = force === undefined ? !has : !!force;
          if (next) this.add(c); else this.remove(c);
          return next;
        },
        contains(c) { return self._classes.has(c); }
      };
      this.dataset = new Proxy({}, {
        get(_, prop) {
          if (typeof prop !== 'string') return undefined;
          const attr = 'data-' + prop.replace(/[A-Z]/g, m => '-' + m.toLowerCase());
          return self._attrs.has(attr) ? self._attrs.get(attr) : undefined;
        },
        set(_, prop, val) {
          const attr = 'data-' + String(prop).replace(/[A-Z]/g, m => '-' + m.toLowerCase());
          self.setAttribute(attr, String(val));
          return true;
        },
        deleteProperty(_, prop) {
          const attr = 'data-' + String(prop).replace(/[A-Z]/g, m => '-' + m.toLowerCase());
          self.removeAttribute(attr);
          return true;
        }
      });
    }
    get id() { return this._attrs.get('id') || ''; }
    set id(v) { this.setAttribute('id', String(v)); }
    get className() { return [...this._classes].join(' '); }
    set className(v) {
      const old = this.className;
      this._classes = new Set(String(v || '').split(/\s+/).filter(Boolean));
      if (this.className !== old) this._attrChanged('class', old);
    }
    get hidden() { return this._hidden; }
    set hidden(v) {
      const next = !!v;
      if (this._hidden !== next) {
        const old = this._hidden ? '' : null;
        this._hidden = next;
        if (next) this._attrs.set('hidden', ''); else this._attrs.delete('hidden');
        this._attrChanged('hidden', old);
      }
    }
    get disabled() { return this._disabled; }
    set disabled(v) { this._disabled = !!v; }
    get value() { return this._value; }
    set value(v) { this._value = String(v ?? ''); }
    get textContent() {
      if (this.children.length) return this._text + this.children.map(c => c.textContent).join('');
      return this._text;
    }
    set textContent(v) {
      this._text = String(v ?? '');
      this.replaceChildren();
    }
    get isConnected() {
      let cur = this;
      while (cur.parentElement) cur = cur.parentElement;
      return cur === doc.documentElement;
    }
    get previousElementSibling() {
      if (!this.parentElement) return null;
      const idx = this.parentElement.children.indexOf(this);
      return idx > 0 ? this.parentElement.children[idx - 1] : null;
    }
    _attrChanged(name, oldValue) {
      notifyObservers({ type: 'attributes', target: this, attributeName: name, oldValue, addedNodes: [], removedNodes: [] });
    }
    setAttribute(name, value) {
      const old = this._attrs.has(name) ? this._attrs.get(name) : null;
      if (name === 'class') { this.className = value; return; }
      if (name === 'hidden') { this.hidden = true; return; }
      if (name === 'disabled') { this._disabled = true; }
      this._attrs.set(name, String(value));
      this._attrChanged(name, old);
    }
    getAttribute(name) {
      if (name === 'class') return this.className;
      if (name === 'hidden') return this._hidden ? '' : null;
      return this._attrs.has(name) ? this._attrs.get(name) : null;
    }
    hasAttribute(name) {
      if (name === 'hidden') return this._hidden;
      if (name === 'disabled') return this._disabled;
      return this._attrs.has(name);
    }
    removeAttribute(name) {
      const old = this._attrs.has(name) ? this._attrs.get(name) : null;
      if (name === 'hidden') { this.hidden = false; return; }
      if (name === 'disabled') { this._disabled = false; }
      this._attrs.delete(name);
      this._attrChanged(name, old);
    }
    append(...nodes) {
      const added = [];
      for (const n of nodes) {
        if (!n) continue;
        if (n.parentElement) n.remove();
        n.parentElement = this;
        this.children.push(n);
        added.push(n);
      }
      if (added.length) notifyObservers({ type: 'childList', target: this, addedNodes: added, removedNodes: [] });
    }
    remove() {
      if (!this.parentElement) return;
      const p = this.parentElement;
      const idx = p.children.indexOf(this);
      if (idx >= 0) p.children.splice(idx, 1);
      this.parentElement = null;
      notifyObservers({ type: 'childList', target: p, addedNodes: [], removedNodes: [this] });
    }
    replaceChildren(...nodes) {
      const removed = this.children.slice();
      for (const c of removed) c.parentElement = null;
      this.children = [];
      const added = [];
      for (const n of nodes) {
        if (!n) continue;
        if (n.parentElement) n.remove();
        n.parentElement = this;
        this.children.push(n);
        added.push(n);
      }
      if (removed.length || added.length) {
        notifyObservers({ type: 'childList', target: this, addedNodes: added, removedNodes: removed });
      }
    }
    contains(other) {
      for (let cur = other; cur; cur = cur.parentElement) if (cur === this) return true;
      return false;
    }
    matches(sel) { return matchSelector(this, sel); }
    closest(sel) {
      for (let cur = this; cur; cur = cur.parentElement) if (cur.matches(sel)) return cur;
      return null;
    }
    querySelectorAll(sel) {
      const out = [];
      const walk = node => {
        for (const c of node.children) {
          if (c.matches(sel)) out.push(c);
          walk(c);
        }
      };
      walk(this);
      return out;
    }
    querySelector(sel) {
      let found = null;
      const walk = node => {
        for (const c of node.children) {
          if (found) return;
          if (c.matches(sel)) { found = c; return; }
          walk(c);
        }
      };
      walk(this);
      return found;
    }
    getBoundingClientRect() {
      if (!this.isConnected || this.hidden || this.closest('[hidden]') || this.style.display === 'none') {
        return { left: 0, top: 0, right: 0, bottom: 0, width: 0, height: 0 };
      }
      const r = this._rect;
      return { left: r.left, top: r.top, right: r.left + r.width, bottom: r.top + r.height, width: r.width, height: r.height };
    }
    getClientRects() {
      const r = this.getBoundingClientRect();
      return r.width > 0 && r.height > 0 ? [r] : [];
    }
    scrollIntoView() {}
    getAnimations() { return this._animations; }
    addEventListener(type, fn, opts) { addListener(this, type, fn, opts); }
    removeEventListener(type, fn, opts) { removeListener(this, type, fn, opts); }
    dispatchEvent(event) { return dispatchOn(this, event); }
    click(opts = {}) {
      if (this.disabled) return;
      this.dispatchEvent(new FakeEvent('click', { bubbles: true, cancelable: true, isTrusted: !!opts.isTrusted }));
    }
  }

  class FakeMutationObserver {
    constructor(cb) { this._cb = cb; this._targets = []; }
    observe(target, opts = {}) {
      this._targets.push({ target, opts });
      observers.add(this);
    }
    disconnect() { this._targets = []; observers.delete(this); }
    _receive(record) {
      for (const { target, opts } of this._targets) {
        const hit = record.target === target || (opts.subtree && target.contains(record.target));
        if (!hit) continue;
        if (record.type === 'childList' && !opts.childList) continue;
        if (record.type === 'attributes') {
          if (!opts.attributes) continue;
          if (opts.attributeFilter && !opts.attributeFilter.includes(record.attributeName)) continue;
        }
        queueMicrotask(() => {
          if (observers.has(this)) this._cb([record], this);
        });
        break;
      }
    }
  }

  const htmlEl = new FakeElement('html');
  const bodyEl = new FakeElement('body');
  htmlEl.append(bodyEl);

  const doc = {
    documentElement: htmlEl,
    body: bodyEl,
    scrollingElement: htmlEl,
    hidden: false,
    createElement: tag => new FakeElement(tag),
    querySelector: sel => htmlEl.querySelector(sel),
    querySelectorAll: sel => htmlEl.querySelectorAll(sel),
    getElementById: id => htmlEl.querySelector('#' + id),
    addEventListener: (t, f, o) => addListener(doc, t, f, o),
    removeEventListener: (t, f, o) => removeListener(doc, t, f, o),
    dispatchEvent: ev => dispatchOn(doc, ev)
  };

  const win = {
    document: doc,
    innerWidth: 390,
    innerHeight: 844,
    scrollY: 0,
    ONLINE: 1,
    navigator: { onLine: true, userAgent: 'NodeSwitch879' },
    scrollTo(_, y) { win.scrollY = y; },
    getComputedStyle: el => ({ visibility: el?.style?.visibility || 'visible', display: el?.style?.display || 'block', opacity: el?.style?.opacity || '1' }),
    CSS: { escape: s => String(s).replace(/([^a-zA-Z0-9_-])/g, '\\$1') },
    Event: FakeEvent,
    CustomEvent: FakeEvent,
    PointerEvent: FakePointerEvent,
    MutationObserver: FakeMutationObserver,
    AbortController,
    AbortSignal,
    setTimeout,
    clearTimeout,
    setInterval,
    clearInterval,
    performance,
    Date,
    console,
    structuredClone,
    MessageChannel,
    addEventListener: (t, f, o) => addListener(win, t, f, o),
    removeEventListener: (t, f, o) => removeListener(win, t, f, o),
    dispatchEvent: ev => dispatchOn(win, ev)
  };
  win.window = win;
  win.self = win;
  win.globalThis = win;

  return { win, doc, FakeElement, FakeEvent, FakePointerEvent, FakeMutationObserver };
}

// ---------------------------------------------------------------------------
// Load real core.js, calc.js, team-switch630.js, and real game.js switch slices
// ---------------------------------------------------------------------------
function createSwitchRuntime() {
  const dom = createDomHarness();
  const { win, doc, FakeElement, FakeEvent } = dom;
  const ctx = vm.createContext(win);

  for (const f of ['core.js', 'calc.js', 'ug-batch.js', 'team-switch630.js']) {
    vm.runInContext(readChrome(f), ctx, { filename: f });
  }
  ctx.PCC.setData({ species: speciesData });

  // Build synthetic game DOM tree with ALL activity screens, battle buttons, picker & main team
  const tabs = doc.createElement('div'); tabs.id = 'tabs';
  const tabAdv = doc.createElement('button'); tabAdv.dataset.screen = 'adventure';
  const tabTeam = doc.createElement('button'); tabTeam.dataset.screen = 'team';
  const tabMap = doc.createElement('button'); tabMap.dataset.screen = 'map';
  const tabRaid = doc.createElement('button'); tabRaid.dataset.screen = 'raid';
  tabs.append(tabAdv, tabTeam, tabMap, tabRaid);

  const screenAdv = doc.createElement('section'); screenAdv.id = 'screen-adventure'; screenAdv.className = 'screen';
  const screenTeam = doc.createElement('section'); screenTeam.id = 'screen-team'; screenTeam.className = 'screen';
  const teamSlots = doc.createElement('div'); teamSlots.id = 'team-slots';
  const teamMini = doc.createElement('div'); teamMini.id = 'team-mini';
  const pcFilters = doc.createElement('div'); pcFilters.className = 'pc-filters';
  const pcSearch = doc.createElement('input'); pcSearch.id = 'pc-search';
  const pcShiny = doc.createElement('button'); pcShiny.id = 'pc-shiny';
  const pcShinyIco = doc.createElement('span'); pcShinyIco.className = 'shiny-ico'; pcShiny.append(pcShinyIco);
  const pcFav = doc.createElement('button'); pcFav.id = 'pc-fav';
  const pcActive = doc.createElement('div'); pcActive.id = 'pc-active'; pcActive.hidden = true;
  const pcClearAll = doc.createElement('button'); pcClearAll.dataset.clear = 'all'; pcActive.append(pcClearAll);
  pcFilters.append(pcSearch, pcShiny, pcFav, pcActive);
  const pcGrid = doc.createElement('div'); pcGrid.id = 'pc-grid';
  screenTeam.append(teamSlots, teamMini, pcFilters, pcGrid);

  const screenMap = doc.createElement('section'); screenMap.id = 'screen-map'; screenMap.className = 'screen';
  const mapRoot = doc.createElement('div'); mapRoot.id = 'map-root';
  screenMap.append(mapRoot);

  const screenRaid = doc.createElement('section'); screenRaid.id = 'screen-raid'; screenRaid.className = 'screen active';
  const raidRoot = doc.createElement('div'); raidRoot.id = 'raid-root';
  screenRaid.append(raidRoot);

  const picker = doc.createElement('div'); picker.id = 'evt-pick';
  const evtDialog = doc.createElement('div'); evtDialog.className = 'evt-pick';
  const evtHead = doc.createElement('div'); evtHead.id = 'evt-pick-head';
  const evtTeam = doc.createElement('div'); evtTeam.id = 'evt-team';
  const evtSearch = doc.createElement('input'); evtSearch.id = 'evt-search';
  const evtShiny = doc.createElement('button'); evtShiny.id = 'evt-shiny';
  const evtActive = doc.createElement('div'); evtActive.id = 'evt-active'; evtActive.hidden = true;
  const evtClearAll = doc.createElement('button'); evtClearAll.dataset.clear = 'all'; evtActive.append(evtClearAll);
  const evtLendLine = doc.createElement('div'); evtLendLine.id = 'evt-lendline'; evtLendLine.hidden = true;
  const evtSeg = doc.createElement('div'); evtSeg.id = 'evt-seg';
  const segPc = doc.createElement('button'); segPc.dataset.tab = 'pc'; segPc.className = 'on';
  const segLend = doc.createElement('button'); segLend.dataset.tab = 'lend';
  const segLendEm = doc.createElement('em'); segLend.append(segLendEm);
  const segLog = doc.createElement('button'); segLog.dataset.tab = 'log';
  evtSeg.append(segPc, segLend, segLog);
  const evtPc = doc.createElement('div'); evtPc.id = 'evt-pc';
  const evtLend = doc.createElement('div'); evtLend.id = 'evt-lend'; evtLend.hidden = true;
  const evtLog = doc.createElement('div'); evtLog.id = 'evt-log'; evtLog.hidden = true;
  const evtFoot = doc.createElement('div'); evtFoot.id = 'evt-foot';
  const evtGo = doc.createElement('button'); evtGo.id = 'evt-go'; evtGo.textContent = '开战';
  const evtClose = doc.createElement('button'); evtClose.dataset.evtClose = '';
  evtFoot.append(evtGo, evtClose);
  evtDialog.append(evtHead, evtTeam, evtSearch, evtShiny, evtActive, evtLendLine, evtSeg, evtPc, evtLend, evtLog, evtFoot);
  picker.append(evtDialog);

  doc.body.append(tabs, screenAdv, screenTeam, screenMap, screenRaid, picker);

  // Build synthetic roster (80 owned mons including Megas/Legends/twins + 6 friends x 3 loans)
  const day = ctx.PCP.ugDate();
  const baseSpecies = [
    16,17,18,19,20,21,25,26,34,36,38,40,45,51,55,57,59,62,65,68,
    71,73,76,78,80,85,89,91,94,97,99,103,112,115,121,123,130,131,143,149,
    150,248,260,376,382,383,384,445,483,484,485,487,643,644,646,691,692,693,700,660,
    9,134,226,230,272,70091,70801,72601,73821,493
  ];
  function makeAccount(id, since, prefix = 'm') {
    const mons = baseSpecies.map((sp, idx) => ({
      uid: prefix + idx, id: sp, level: 100, rank: 5, xp: 0, shiny: false, reg: 'kanto'
    }));
    // Add shiny twins for candy/bloc twin-conflict testing
    for (let k = 0; k < 10; k++) {
      mons.push({ uid: prefix + 'tw' + k, id: baseSpecies[10 + k], level: 95, rank: 4, xp: 0, shiny: false, reg: 'kanto' });
    }
    const friendPools = [
      [248, 376, 445], [149, 130, 143], [65, 68, 94],
      [59, 62, 131], [121, 123, 230], [260, 272, 134]
    ];
    const friends = Array.from({ length: 6 }, (_, fi) => ({
      uid: 'guest' + fi,
      name: 'Friend' + fi,
      since: 100 + fi,
      pts: [0, 5, 20, 50, 120, 120][fi],
      status: 'accepted',
      lend: friendPools[fi].map((sp, j) => ({
        u: 'p' + j, id: sp, level: 100, rank: 5, shiny: j === 2, ...(j === 2 ? { sb: 15 } : {})
      }))
    }));
    const save = {
      trainer: { id, since, name: 'Synth' + id },
      team: mons.slice(0, 6).map(m => m.uid),
      mons,
      adv: { chapter: 83, unlocked: 101, badges: ['Forêt', 'Maître Kanto', 'Maître Johto', 'Maître Hoenn', 'Maître Sinnoh', 'Maître Unys', 'Maître Kalos'], nodes: [{ type: 'wild', name: 'Giant' }], node: 0, gifts: {} },
      wb: { used: { [prefix + '59']: true } },
      fl: { day, under: {}, used: {}, copies: {}, steps: {} },
      eventTeams: {},
      under: { day, best: 150, extra: 2, used: {}, slots: [], sent: 0, n: 3, next: ['dark', 'crystal', 'volcanic'] },
      candy: { v: 3, best: 0 },
      bloc: { filled: 0 },
      league: { tiers: { kanto: 0 } },
      autoSwitch: true
    };
    return { save, friends };
  }

  const acctA = makeAccount(8791, 1001, 'm');
  const acctB = makeAccount(8792, 2002, 'b');

  // Shared mutable harness state
  const state = {
    raw: JSON.stringify(acctA.save),
    save: acctA.save,
    friends: acctA.friends,
    mode: 'none',
    eventKey: '',
    size: 6,
    daily: false,
    away: false,
    legacy: false,
    main: false,
    rule: null,
    tapKey: null,
    activePointer: null,
    saves: 0,
    taps: 0,
    drags: 0,
    cancels: 0,
    tabSwitches: 0,
    searchInputs: 0,
    closeClicks: 0,
    battleClicks: [],
    screenChanges: [],
    problems: [],
    progressLog: [],
    onPointerDownHook: null,
    dropReceiptDelayMs: 0,
    suppressReceipt: false,
    allowMutateSave: true,
    filterPcQuery: '',
    filterMainQuery: '',
    shinyOnly: false,
    favOnly: false,
    activeChip: false,
    busyUids: new Set(),
    lockedUids: new Set(),
    lenderMap: new Map()
  };

  // Global battle-start click trap: ANY click on any battle/dispatch trigger is recorded!
  const BATTLE_SEL = '#evt-go,[data-bb-go],[data-cr-go],[data-mr-go],[data-mr-hb-go],[data-wb-atk],[data-raid-go],[data-f15-go],[data-zone],[data-league],[data-ug-go],.mp-go:not([data-bb-team]):not([data-wb-pick]):not([data-lz-team]):not([data-mr-team]):not([data-lg-team])';
  doc.addEventListener('click', e => {
    const hit = e.target?.closest?.(BATTLE_SEL);
    if (hit) state.battleClicks.push({ id: hit.id, attrs: [...hit._attrs.entries()], className: hit.className, isTrusted: !!e.isTrusted });
  }, true);

  // Tab switching for #tabs
  for (const btn of [tabAdv, tabTeam, tabMap, tabRaid]) {
    btn.onclick = () => {
      const target = btn.dataset.screen;
      state.screenChanges.push(target);
      for (const s of [screenAdv, screenTeam, screenMap, screenRaid]) {
        s.classList.toggle('active', s.id === 'screen-' + target);
      }
      if (target === 'team') renderMain();
    };
  }

  // Picker tab switching
  for (const btn of [segPc, segLend, segLog]) {
    btn.onclick = () => {
      state.tabSwitches++;
      for (const b of [segPc, segLend, segLog]) b.classList.toggle('on', b === btn);
      evtPc.hidden = btn.dataset.tab !== 'pc';
      evtLend.hidden = btn.dataset.tab !== 'lend';
      evtLog.hidden = btn.dataset.tab !== 'log';
      if (btn.dataset.tab === 'lend') renderLend();
      if (btn.dataset.tab === 'pc') renderEvtPc();
    };
  }

  evtClose.onclick = () => {
    state.closeClicks++;
    picker.classList.remove('open');
  };
  evtShiny.onclick = () => {
    evtShiny.classList.toggle('on');
    state.shinyOnly = evtShiny.classList.contains('on');
    renderEvtPc();
  };
  evtClearAll.onclick = () => {
    state.activeChip = false;
    evtActive.hidden = true;
    renderEvtPc();
  };
  evtSearch.addEventListener('input', () => {
    state.searchInputs++;
    state.filterPcQuery = evtSearch.value.trim().toLowerCase();
    renderEvtPc();
    renderLend();
  });

  pcShiny.onclick = () => {
    pcShiny.classList.toggle('on');
    renderMain();
  };
  pcFav.onclick = () => {
    pcFav.classList.toggle('on');
    state.favOnly = pcFav.classList.contains('on');
    renderMain();
  };
  pcClearAll.onclick = () => {
    pcActive.hidden = true;
    renderMain();
  };
  pcSearch.addEventListener('input', () => {
    state.searchInputs++;
    state.filterMainQuery = pcSearch.value.trim().toLowerCase();
    renderMain();
  });

  function syncStorage(updateSnap = true) {
    state.raw = JSON.stringify(state.save);
    if (updateSnap) {
      const unpacked = ctx.PCP.unpack ? ctx.PCP.unpack(state.save) : state.save;
      ctx.saveRaw = state.raw;
      ctx.saveObject = {
        ...unpacked,
        ugLend440: state.save.fl ? ctx.PCP.ugLendSave440(state.save.fl) : null
      };
      const slim = ctx.PCP.slim(state.save);
      if (ctx.saveObject.ugLend440) Object.defineProperty(slim, 'ugLend440', { value: ctx.saveObject.ugLend440, configurable: true });
      ctx.saveSnapshot = slim;
      ctx.saveSequence++;
      ctx.saveApplied = ctx.saveSequence;
      win.dispatchEvent(new FakeEvent('pcp-save-ready'));
    }
  }

  function monInfo(uid) {
    const u = String(uid);
    if (u.startsWith('f:')) {
      const [, from, id] = u.split(':');
      const fr = state.friends.find(x => x.status === 'accepted' && String(x.uid) === from);
      const o = fr?.lend?.find(x => String(x.u) === id);
      if (o) return { uid: u, id: o.id, level: o.level, rank: o.rank || 0, shiny: !!o.shiny, sb: o.sb, taste: o.taste, borrowed: true, from, name: fr.name, pts: fr.pts };
      const cp = state.save.fl?.copies?.[u];
      if (cp) return { uid: u, id: cp.id, level: cp.level, rank: cp.rank || 0, shiny: !!cp.shiny, sb: cp.sb, taste: cp.taste, borrowed: true, from };
      return null;
    }
    return state.save.mons.find(m => String(m.uid) === u) || null;
  }

  function makeCell(uid, id, opts = {}) {
    const cell = doc.createElement('span');
    cell.className = 'pc-cell' + (opts.extraClass ? ' ' + opts.extraClass : '');
    cell.dataset.uid = uid;
    cell._rect = { left: 20 + (opts.idx || 0) * 36, top: 120, width: 30, height: 30 };
    if (opts.title) cell.title = opts.title;
    const spr = doc.createElement('span'); spr.className = 'sprbox';
    const img = doc.createElement('img'); img.dataset.id = String(id || 1); spr.append(img);
    const lvl = doc.createElement('span'); lvl.className = 'lvl'; lvl.textContent = 'Lv.' + (opts.level || 100);
    if (opts.shiny) { const mk = doc.createElement('span'); mk.className = 'shiny-mk'; lvl.append(mk); }
    const rk = doc.createElement('span'); rk.className = 'rk-n'; rk.textContent = ['', 'I', 'II', 'III', 'IV', 'V'][opts.rank || 0];
    cell.append(spr, lvl, rk);
    return cell;
  }

  function currentEventTeam() {
    return state.save.eventTeams[state.eventKey] || [];
  }

  function renderEvtTeam() {
    const row = currentEventTeam();
    evtTeam.replaceChildren();
    for (let i = 0; i < state.size; i++) {
      const uid = row[i];
      const slot = doc.createElement('span');
      slot._rect = { left: 10 + i * 40, top: 20, width: 32, height: 32 };
      if (uid) {
        const isLoan = String(uid).startsWith('f:');
        slot.className = 'slot filled' + (isLoan ? ' lent' : '');
        slot.dataset.uid = String(uid);
        const m = monInfo(uid);
        const spr = doc.createElement('span'); spr.className = 'sprbox';
        const img = doc.createElement('img'); img.dataset.id = String(m?.id || 1); spr.append(img);
        slot.append(spr);
      } else {
        slot.className = 'slot empty' + (state.away && i === row.length ? ' evt-gone' : '');
      }
      evtTeam.append(slot);
    }
  }

  function renderEvtPc() {
    evtPc.replaceChildren();
    const inTeam = new Set(currentEventTeam().map(String));
    const q = state.filterPcQuery;
    let idx = 0;
    for (const m of state.save.mons) {
      if (inTeam.has(String(m.uid))) continue;
      if (state.shinyOnly && !m.shiny) continue;
      if (state.activeChip) continue;
      const base = speciesData.sp?.[m.id]?.b || m.id;
      if (q && String(base) !== q && String(m.id) !== q && !String(speciesData.sp?.[m.id]?.n || '').toLowerCase().includes(q)) continue;
      const cls = state.busyUids.has(m.uid) ? 'ug-out' : state.lockedUids.has(m.uid) ? 'evt-lock' : '';
      evtPc.append(makeCell(m.uid, m.id, { level: m.level, rank: m.rank, shiny: m.shiny, extraClass: cls, idx: idx++ }));
    }
    evtPc.scrollHeight = Math.max(100, idx * 24);
  }

  function friendTierOf(fr) {
    const levels = [1, 15, 40, 80];
    return levels.filter(x => (fr.pts || 0) >= x).length;
  }

  function renderLend() {
    evtLend.replaceChildren();
    const inTeam = new Set(currentEventTeam().map(String));
    const q = state.filterPcQuery;
    let shown = 0;
    const byTier = new Map();
    for (const fr of state.friends) {
      if (fr.status !== 'accepted') continue;
      const tier = friendTierOf(fr);
      if (!byTier.has(tier)) byTier.set(tier, []);
      for (const o of fr.lend || []) {
        const uid = 'f:' + fr.uid + ':' + o.u;
        if (inTeam.has(uid)) continue;
        if (q && !fr.name.toLowerCase().includes(q) && String(o.id) !== q) continue;
        byTier.get(tier).push({ fr, o, uid, tier });
        shown++;
      }
    }
    segLendEm.textContent = String(shown);
    for (const [tier, list] of [...byTier.entries()].sort((a, b) => b[0] - a[0])) {
      const head = doc.createElement('div'); head.className = 'evt-lend-lv';
      const hb = doc.createElement('span'); hb.className = 'fg-hb';
      const sp = doc.createElement('span'); sp.textContent = String(tier);
      hb.append(sp); head.append(hb);
      const grid = doc.createElement('div'); grid.className = 'evt-lend-grid';
      let idx = 0;
      for (const { fr, o, uid } of list) {
        const cls = state.lockedUids.has(uid) ? 'evt-lock' : '';
        grid.append(makeCell(uid, o.id, {
          level: o.level, rank: o.rank, shiny: o.shiny, extraClass: cls,
          title: '#' + o.id + ' · ' + fr.name + ' 借出', idx: idx++
        }));
      }
      evtLend.append(head, grid);
    }
  }

  function renderMain() {
    teamSlots.replaceChildren();
    teamMini.replaceChildren();
    const row = state.save.team || [];
    for (let i = 0; i < 6; i++) {
      const uid = row[i];
      const slot = doc.createElement('span');
      slot._rect = { left: 10 + i * 40, top: 20, width: 32, height: 32 };
      slot.className = uid ? 'slot filled' : 'slot empty';
      if (uid) slot.dataset.uid = String(uid);
      teamSlots.append(slot);
      const mini = doc.createElement('span');
      mini.className = 'mini';
      mini._rect = { left: 10 + i * 36, top: 760, width: 28, height: 28 };
      teamMini.append(mini);
    }
    pcGrid.replaceChildren();
    const inTeam = new Set(row.map(String));
    const q = state.filterMainQuery;
    const shinyOnly = pcShiny.classList.contains('on');
    let idx = 0;
    for (const m of state.save.mons) {
      if (inTeam.has(String(m.uid))) continue;
      if (shinyOnly && !m.shiny) continue;
      if (state.favOnly && !m.fav) continue;
      if (!pcActive.hidden) continue;
      if (q && String(m.id) !== q && !String(speciesData.sp?.[m.id]?.n || '').toLowerCase().includes(q)) continue;
      const cls = state.busyUids.has(m.uid) ? 'ug-out' : state.lockedUids.has(m.uid) ? 'away' : '';
      pcGrid.append(makeCell(m.uid, m.id, { level: m.level, rank: m.rank, shiny: m.shiny, extraClass: cls, idx: idx++ }));
    }
    pcGrid.scrollHeight = Math.max(100, idx * 24);
  }

  // Native EventTeam / MainParty pointer transaction handler
  const hitRect = (el, e) => {
    const r = el.getBoundingClientRect();
    return r.width > 0 && r.height > 0 && e.clientX >= r.left && e.clientX < r.right && e.clientY >= r.top && e.clientY < r.bottom;
  };
  doc.addEventListener('pointerdown', e => {
    if (e.button || e.pointerType !== 'mouse') return;
    if (state.onPointerDownHook) state.onPointerDownHook(e);
    const tile = e.target?.closest?.('.pc-cell,.slot.filled');
    if (!tile || tile.matches('.evt-lock,.ug-out,[data-out],.evt-gone,.away')) return;
    state.activePointer = { id: e.pointerId, uid: tile.dataset.uid, x: e.clientX, y: e.clientY, moved: false, zone: null, slot: -1 };
  });
  doc.addEventListener('pointermove', e => {
    const a = state.activePointer;
    if (!a || a.id !== e.pointerId) return;
    const dist = Math.hypot(e.clientX - a.x, e.clientY - a.y);
    if (!a.moved && dist < 6) return;
    a.moved = true;
    const row = state.main ? (teamMini.classList.contains('show') ? teamMini : teamSlots) : evtTeam;
    a.slot = row.children.findIndex(el => hitRect(el, e));
    const back = state.main ? pcGrid : evtPc;
    a.zone = a.slot >= 0 ? 'team' : hitRect(back, e) ? 'pc' : null;
  });
  function finishPointer(e) {
    const a = state.activePointer;
    if (!a || a.id !== e.pointerId) return;
    const dist = Math.hypot(e.clientX - a.x, e.clientY - a.y);
    const tap = !a.moved || dist < 16;
    state.activePointer = null;
    if (e.type === 'pointercancel' && !tap && !a.zone) {
      state.cancels++;
      return;
    }
    if (state.suppressReceipt) return;
    const applyMutation = () => {
      if (!state.allowMutateSave) return;
      const uid = a.uid;
      if (state.main) {
        const team = state.save.team.slice();
        const at = team.indexOf(uid);
        if (tap) return;
        if (a.zone === 'team') {
          state.drags++;
          if (at >= 0) [team[at], team[a.slot]] = [team[a.slot], team[at]];
          else if (a.slot < team.length) team[a.slot] = uid;
          else team.push(uid);
        } else if (a.zone === 'pc' && at >= 0) {
          state.drags++;
          team.splice(at, 1);
        } else return;
        state.save.team = team.filter(Boolean);
        state.saves++;
        syncStorage(true);
        renderMain();
        return;
      }
      const team = currentEventTeam().slice();
      const at = team.indexOf(uid);
      const isLoan = u => String(u).startsWith('f:');
      const add = to => {
        // Native EventTeam: split raid full side replaces LAST seat on that side;
        // single-loan cap replaces existing loan; tapKey twin replaces departing twin.
        const side = team.filter(u => isLoan(u) === isLoan(uid));
        const full = state.daily ? side.length >= (isLoan(uid) ? 4 : 2) : isLoan(uid) && side.length >= 1;
        if (full) {
          team[team.indexOf(side.at(-1))] = uid;
        } else if (state.tapKey && to == null) {
          const incoming = monInfo(uid);
          const tk = incoming && state.tapKey({ i: incoming.id, s: incoming.shiny });
          const twinIdx = tk ? team.findIndex(u => {
            const cur = monInfo(u);
            return cur && state.tapKey({ i: cur.id, s: cur.shiny }) === tk;
          }) : -1;
          if (twinIdx >= 0) team[twinIdx] = uid;
          else if (team.length < state.size) team.push(uid);
        } else if (to != null && team[to] && (!state.daily || isLoan(team[to]) === isLoan(uid))) {
          team[to] = uid;
        } else if (team.length < state.size) {
          team.push(uid);
        }
        if (state.daily) team.sort((x, y) => Number(isLoan(x)) - Number(isLoan(y)));
      };
      if (tap) {
        if (state.legacy) return;
        state.taps++;
        if (at >= 0) team.splice(at, 1);
        else add(null);
      } else if (a.zone === 'team') {
        state.drags++;
        if (at >= 0) {
          team.splice(at, 1);
          team.splice(a.slot, 0, uid);
        } else {
          add(a.slot);
        }
      } else if (a.zone === 'pc' && at >= 0) {
        state.drags++;
        team.splice(at, 1);
      } else return;
      // Record loan copies just like native EventTeam
      if (isLoan(uid)) {
        const info = monInfo(uid);
        if (info) {
          const [, from, u] = uid.split(':');
          state.save.fl.copies[uid] = {
            uid, id: info.id, level: info.level, rank: info.rank, shiny: info.shiny,
            lent: { from, u },
            ...(info.sb != null ? { sb: info.sb } : {}),
            ...(info.taste ? { taste: info.taste } : {})
          };
        }
      }
      state.save.eventTeams[state.eventKey] = team.slice();
      state.saves++;
      syncStorage(true);
      renderEvtTeam();
      renderEvtPc();
      renderLend();
    };
    if (state.dropReceiptDelayMs > 0) setTimeout(applyMutation, state.dropReceiptDelayMs);
    else applyMutation();
  }
  doc.addEventListener('pointerup', finishPointer);
  doc.addEventListener('pointercancel', finishPointer);

  // Build real game.js bindings inside vm context
  ctx.AUTO = { who: '', until: 0, serial: 0 };
  ctx.tabOwner = { tick: () => true };
  ctx.conflict103 = () => false;
  ctx.conflictMsg103 = '冲突';
  ctx.paused = false;
  ctx.pureAFK = false;
  ctx.dead = () => false;
  ctx.busy = false;
  ctx.saveRaw = state.raw;
  ctx.saveObject = null;
  ctx.saveSnapshot = null;
  ctx.saveSequence = 0;
  ctx.saveApplied = 0;
  ctx.ugReadCache566 = { raw: '', key: '', s: null, roster: null };
  ctx.DATA_RESOLVED566 = new Map([['species', speciesData]]);
  ctx.loadDataOnce = async name => (name === 'species' ? speciesData : {});
  ctx.rawSave = () => state.raw;
  ctx.parsedSave = () => ctx.saveObject;
  ctx.snapshot20 = () => ctx.saveSnapshot;
  ctx.undergroundSnap106 = s => s;
  ctx.offerSave = () => { syncStorage(true); };
  ctx.swallow588 = (tag, err) => { state.problems.push({ tag, msg: err?.message || String(err || '') }); };
  ctx.qs588 = sel => doc.querySelector(sel);
  ctx.observe588 = (Type, fn) => new Type(fn);
  ctx.onGlobal588 = (t, type, fn, opts) => t.addEventListener(type, fn, opts);
  ctx.offGlobal588 = (t, type, fn, opts) => t.removeEventListener(type, fn, opts);
  ctx.wildDomGuard207 = rst => !!rst?.battleShiny;
  ctx.switchingTeam679 = false;
  ctx.switchingPicker679 = null;
  ctx.onSwitchEnd679 = () => {};
  ctx.progressPicker640 = (_, text) => state.progressLog.push(text);
  ctx.worldCache736 = () => null;
  ctx.PCGIANT = { carry503: () => null };
  ctx.PCFarm150 = { teams163: () => new Map() };
  ctx.checkPilot = () => true;
  ctx.program8 = () => null;
  ctx.stGet = async () => ({ pcpRem: { mark: true } });
  ctx.covered413 = () => false;
  ctx.visible = pk => !!pk?.isConnected && pk.classList.contains('open') && !pk.hidden;
  ctx.kick = () => {};
  ctx.bindPk = () => {};
  ctx.fightOf = () => null;
  ctx.splitRaid472 = pk => pk.querySelectorAll('#evt-team > .slot').length === 6 && !!pk.querySelector('#evt-seg:not([hidden]) [data-tab="lend"]') && /\/\s*4\b/.test(pk.querySelector('#evt-lendline:not([hidden]) b')?.textContent || '');
  ctx.stopFriend472 = () => {};
  ctx.setChip = () => {};
  ctx.chip = null;
  ctx.PKEL = picker;
  ctx.press416 = null;
  ctx.clearPress416 = () => { ctx.press416 = null; };
  ctx.DIRTY = false;
  ctx.SNAP = null;
  ctx.opening = null;
  ctx.mapActions = {
    wait: async (fn, ms = 1000, step = 10) => {
      const t0 = Date.now();
      for (;;) {
        const v = fn();
        if (v) return v;
        if (Date.now() - t0 >= ms) return false;
        await new Promise(r => setTimeout(r, step));
      }
    },
    roam224: {
      roamOwner222: s => ctx.__api879.owner179(s),
      roamRead222: () => ctx.roamRead222(),
      roamStart222: () => true,
      roamStop222: () => {},
      routeFree106: () => true,
      closePanel: () => {}
    }
  };
  ctx.waitSel = async (sels, ms = 400) => {
    const t0 = Date.now();
    for (;;) {
      for (const s of sels) {
        const el = doc.querySelector(s);
        if (el && el.getClientRects().length) return el;
      }
      if (Date.now() - t0 >= ms) return null;
      await new Promise(r => setTimeout(r, 10));
    }
  };
  ctx.Cloud = { user: { uid: 'self' }, friends: { loaded: true, list: state.friends, isTest: true } };
  ctx.Game = { get S() { return state.save; } };

  // Extract and evaluate the REAL production functions from chrome/game.js
  const slices = [
    sliceGame('const control20=(()=>{', 'let tickClockAFK='),
    'let roamRaw222=null,roamParsed222=null;',
    sliceGame('function roamOwner222(', 'function roamSame222('),
    'globalThis.roamRead222=roamRead222;',
    sliceGame('function receiptReader712(', '// Optional public signal in game builds'),
    sliceGame('function friendTab472(', '// Some builds expose only rendered rows.'),
    sliceGame('function friendSlots472(', 'let fillOpenPicker=null'),
    'let fillOpenPicker=null,bridgeFriends570=null,bridgePromise570=null,bridgeState709=null;const rosterWait709=9000;',
    sliceGame('function bridgeOwner570(', '// A missing badge is not a zero.'),
    sliceGame('  let visit447=null;', '  // Native adventure setup can append badges'),
    sliceGame('  function emptyRaidGo555(', '  // Touch browsers can hit-test again'),
    'const ugBatch=PCP.ugBatch.createBatch();',
    sliceGame('  function takeOverPicker(', '  onGlobal588(document,\'pointerdown\',takeOverPicker,true);'),
    'const sleep=ms=>control20.wait(ms);let arRawStr=null,arRawObj=null,readSwitch689=null;',
    sliceGame('  function beginSwitchRead689(', '  function advNow(){'),
    'let pilotTeam7,idleTeam164,fillRaid88,setTeamBusy=false;',
    sliceGame('  pilotTeam7=async', '  mapActions.restore224='),
    sliceGame('  function savedSlots440(', '  const yieldFast566='),
    'const yieldFast566=()=>Promise.resolve();',
    sliceGame('  async function setTeamDrag(', '  onWin(\'message\',async e=>{'),
    sliceGame('  function owner179(', '  function eligible179('),
    'globalThis.__api879={control20,autoTake,autoFree,receiptReader712,friendTab472,clearPickerFilters560,synced630,offerOwner678,friendCard472,friendOffers677,friendSlots472,cloudFriendTier555,friendRows472,sameFriend472,canBorrow472,verifyOffer472,cloudLiveList566,enter447,validEntry411,factoryKind456,factoryEditor456,emptyRaidGo555,beginEdit447,takeOverPicker,beginSwitchRead689,arReadSave,readFullSaveForTeam,pilotTeam7,idleTeam164,setTeamBlockWhy,setTeamDrag,setTeamReadSlots,setTeamSetSearch,setTeamFindCell,runSetTeam,openEventPicker,fillOpenPicker,fillRaid88,doSetEventTeam,doSetTeam,owner179,getOpening:()=>opening,setOpening:v=>{opening=v},getVisit:()=>visit447,setVisit:v=>{visit447=v},getSetTeamBusy:()=>setTeamBusy,setSetTeamBusy:v=>{setTeamBusy=v},getBusy:()=>busy,setBusy:v=>{busy=v},setBridge:v=>{bridgeFriends570=v},resetSaveCaches:()=>{fullSaveRaw566=null;fullSaveObj566=null;arRawStr=null;arRawObj=null}};'
  ];
  vm.runInContext(slices.join('\n'), ctx, { filename: 'game-switch-slices.js' });
  syncStorage(true);
  renderMain();

  function openMode(key, size, opts = {}) {
    state.main = false;
    state.eventKey = key;
    state.size = size;
    state.daily = !!opts.daily;
    state.away = !!opts.away;
    state.legacy = !!opts.legacy;
    state.rule = opts.rule || ctx.PCC.BOSSRULE.plain;
    state.tapKey = opts.tapKey || null;
    if (opts.start) {
      state.save.eventTeams[key] = opts.start.slice();
      for (const u of opts.start) {
        if (String(u).startsWith('f:') && !opts.skipCopySeed) {
          const info = monInfo(u);
          if (info) {
            const [, from, idPart] = String(u).split(':');
            state.save.fl.copies[u] = {
              uid: u, id: info.id, level: info.level, rank: info.rank, shiny: info.shiny,
              lent: { from, u: idPart },
              ...(info.sb != null ? { sb: info.sb } : {}),
              ...(info.taste ? { taste: info.taste } : {})
            };
          }
        }
      }
    } else state.save.eventTeams[key] = [];
    evtHead.replaceChildren();
    const h2 = doc.createElement('h2'); h2.textContent = opts.title || key;
    evtHead.append(h2);
    if (opts.bossId) {
      const leg = doc.createElement('span'); leg.className = 'evt-leg';
      const img = doc.createElement('img'); img.dataset.id = String(opts.bossId);
      leg.append(img); evtHead.append(leg);
    }
    if (opts.eliteBadge) {
      const badge = doc.createElement('span'); badge.className = 'evt-legends'; evtHead.append(badge);
    }
    if (opts.candyType) {
      const ty = doc.createElement('span'); ty.className = 'type'; ty.dataset.type = opts.candyType; evtHead.append(ty);
    }
    evtSeg.hidden = !opts.allowLend;
    evtLendLine.hidden = !opts.daily && !opts.allowLend;
    evtLendLine.replaceChildren();
    if (opts.daily) {
      const b = doc.createElement('b'); b.textContent = '0/4'; evtLendLine.append(b);
    } else if (opts.allowLend) {
      const g = doc.createElement('span'); g.className = 'evt-lend-gain'; g.textContent = '+15%'; evtLendLine.append(g);
    }
    evtGo.hidden = !!opts.legacy;
    if (opts.legacy) evtGo.remove();
    else if (!evtGo.isConnected) evtFoot.append(evtGo);
    picker.classList.add('open');
    state.filterPcQuery = opts.query || '';
    evtSearch.value = state.filterPcQuery;
    state.shinyOnly = !!opts.shinyOn;
    evtShiny.classList.toggle('on', state.shinyOnly);
    state.activeChip = !!opts.activeChip;
    evtActive.hidden = !state.activeChip;
    const initTab = opts.initialTab || 'pc';
    for (const b of [segPc, segLend, segLog]) b.classList.toggle('on', b.dataset.tab === initTab);
    evtPc.hidden = initTab !== 'pc';
    evtLend.hidden = initTab !== 'lend';
    evtLog.hidden = initTab !== 'log';
    syncStorage(true);
    renderEvtTeam();
    renderEvtPc();
    renderLend();
  }

  function makeFriendMeta(uids, opts = {}) {
    const local = new Map();
    for (const fr of state.friends) {
      if (fr.status !== 'accepted') continue;
      const tier = friendTierOf(fr);
      const bonus = [0, 3, 6, 10, 15][tier];
      for (const o of fr.lend || []) {
        const u = 'f:' + fr.uid + ':' + o.u;
        const m = {
          u, i: o.id, l: o.level, r: o.rank || 0, s: +!!o.shiny,
          ...(o.sb != null ? { sb: o.sb } : {}),
          ...(o.taste ? { taste: o.taste } : {}),
          tier, bonus, borrowed: true, group: ctx.PCP.inputHash(fr.uid),
          selected: (state.save.eventTeams[state.eventKey] || []).includes(u)
        };
        local.set(u, m);
      }
    }
    // Also include any already-selected copy that might have been withdrawn from Cloud
    for (const u of uids || []) {
      if (String(u).startsWith('f:') && !local.has(u)) {
        const cp = state.save.fl.copies[u];
        if (cp) {
          const from = u.split(':')[1];
          local.set(u, { u, i: cp.id, l: cp.level, r: cp.rank || 0, s: +!!cp.shiny, tier: 4, bonus: 15, borrowed: true, group: ctx.PCP.inputHash(from), selected: true });
        }
      }
    }
    return {
      local, day: opts.day || day, daily: !!opts.daily, ug: !!opts.ug,
      bay: opts.bay, b: opts.b || 'dark', size: opts.size || state.size,
      rule: opts.rule || state.rule, tab: opts.tab || 'pc', region: opts.region || 'kanto',
      ...(opts.points746 ? { points746: opts.points746 } : {})
    };
  }

  function monTeamObjects(uids, friendMeta) {
    return uids.map(u => {
      if (friendMeta?.local.has(u)) return friendMeta.local.get(u);
      const m = monInfo(u);
      assert.ok(m, 'Missing synthetic mon ' + u);
      return { u: m.uid, i: m.id, l: m.level, r: m.rank, s: +!!m.shiny, borrowed: !!m.borrowed };
    });
  }

  function switchAccount(acct, updateSnap = false) {
    state.save = acct.save;
    state.friends = acct.friends;
    ctx.Cloud.friends.list = acct.friends;
    state.raw = JSON.stringify(acct.save);
    if (updateSnap) syncStorage(true);
  }

  return {
    dom, ctx, win, doc, state, api: ctx.__api879,
    acctA, acctB, day,
    els: { tabs, tabAdv, tabTeam, tabMap, tabRaid, screenAdv, screenTeam, screenMap, screenRaid, mapRoot, raidRoot, picker, evtHead, evtTeam, evtSearch, evtShiny, evtActive, evtSeg, segPc, segLend, segLog, evtPc, evtLend, evtLog, evtGo, evtClose, teamSlots, teamMini, pcSearch, pcShiny, pcFav, pcActive, pcGrid },
    syncStorage, openMode, makeFriendMeta, monTeamObjects, switchAccount, renderMain, renderEvtTeam, renderEvtPc, renderLend, monInfo
  };
}

// ---------------------------------------------------------------------------
async function runAll() {
  const stats = { suites: 0, crossModeSwitches: 0, randomTransitions: 0, cancelChecks: 0, friendChecks: 0, accountChecks: 0, returnChecks: 0, battleChecks: 0 };

  // =========================================================================
  // SUITE 1: 跨模式重复切换压力回归 (Cross-Mode Repeated Switching)
  // =========================================================================
  {
    const rt = createSwitchRuntime();
    const { api, ctx, state, els, openMode, makeFriendMeta, monTeamObjects } = rt;
    const owner = ctx.PCP.ugOwner(ctx.saveSnapshot);
    const uids = (start, n) => Array.from({ length: n }, (_, i) => 'm' + (start + i));

    const script = [
      { key: 'fete15:kanto', size: 2, start: [], target: uids(0, 2), title: 'Festival 15' },
      { key: 'fete15:kanto', size: 2, start: uids(0, 2), target: ['m1', 'm0'], title: 'Festival 15 reorder' },
      { key: 'raid:johto', size: 6, daily: true, allowLend: true, start: ['m2', 'm1', 'f:guest0:p0', 'f:guest1:p0'], target: ['m0', 'm1', 'f:guest0:p0', 'f:guest0:p1', 'f:guest2:p0', 'f:guest3:p0'], loan: true, rule: ctx.PCC.BOSSRULE.daily, title: 'Daily Split' },
      { key: 'raid:johto', size: 6, daily: true, allowLend: true, start: ['m0', 'm1', 'f:guest0:p0', 'f:guest0:p1', 'f:guest2:p0', 'f:guest3:p0'], target: ['m0', 'm1', 'f:guest0:p0'], loan: true, rule: ctx.PCC.BOSSRULE.daily, title: 'Daily Shrink' },
      { key: 'under:0', size: 3, allowLend: true, away: true, start: ['m10'], target: ['m12', 'm13', 'f:guest4:p0'], loan: true, ug: true, bay: 0, b: 'dark', rule: ctx.PCC.BOSSRULE.ug, initialTab: 'log', title: 'Équipe 1 · Souterrain' },
      { key: 'under:1', size: 3, allowLend: true, start: [], target: ['f:guest5:p0', 'm14', 'm15'], loan: true, ug: true, bay: 1, b: 'crystal', closing566: true, rule: ctx.PCC.BOSSRULE.ug, title: 'Équipe 2 · Souterrain' },
      { key: 'zone:73831', size: 6, allowLend: true, bossId: 73831, eliteBadge: true, start: ['m65', 'm60', 'm2', 'm3', 'm4', 'm5'], target: ['m68', 'm24', 'm6', 'm7', 'f:guest4:p1', 'm8'], loan: true, rule: ctx.PCC.BOSSRULE.mega, shinyOn: true, activeChip: true, query: 'NoMatch', title: 'Mega Raid' },
      { key: 'zone:386', size: 6, allowLend: true, bossId: 386, eliteBadge: true, start: ['m40', 'm1', 'm2', 'm3', 'm4', 'm5'], target: ['m44', 'm9', 'm10', 'm11', 'm12', 'm13'], rule: ctx.PCC.BOSSRULE.elite, title: 'Deoxys Elite' },
      { key: 'league:kanto', size: 6, allowLend: true, start: ['m3', 'm4'], target: ['m20', 'm21', 'm22', 'm23', 'm24', 'f:guest5:p1'], loan: true, rule: ctx.PCC.BOSSRULE.league, title: 'Équipe · Ligue Élite' },
      { key: 'candy', size: 6, candyType: 'fire', start: ['mtw0', 'mtw1', 'mtw2', 'mtw3', 'mtw4', 'mtw5'], target: ['m10', 'm11', 'm12', 'm13', 'm14', 'm15'], tapKey: m => ctx.PCC.teamKey(m.i, m.s, ctx.PCC.BOSSRULE.plain), title: 'Candy Factory' },
      { key: 'bloc', size: 10, start: ['mtw0', 'mtw1', 'mtw2', 'mtw3', 'mtw4', 'mtw5', 'mtw6', 'mtw7', 'mtw8', 'mtw9'], target: ['m10', 'm11', 'm12', 'm13', 'm14', 'm15', 'm16', 'm17', 'm18', 'm19'], tapKey: m => ctx.PCC.teamKey(m.i, m.s, ctx.PCC.BOSSRULE.plain), title: 'Pokéblock' },
      { key: 'wb', size: 6, start: ['m0', 'm1'], target: ['m25', 'm26', 'm27', 'm28', 'm29', 'm30'], title: 'Arceus Shield' },
      { key: 'wb', size: 6, legacy: true, start: ['m25'], target: ['m20', 'm21', 'm22', 'm23', 'm24', 'm26'], title: 'Arceus Legacy Drag-Only' }
    ];

    // Repeat the full cross-mode cycle 3 times (36 event switches + 6 main party switches = 42 sequential switches)
    for (let round = 0; round < 3; round++) {
      for (const sc of script) {
        openMode(sc.key, sc.size, sc);
        const friendMeta = sc.loan ? makeFriendMeta(sc.target, { daily: sc.daily, ug: sc.ug, bay: sc.bay, b: sc.b, rule: sc.rule, tab: sc.initialTab || 'pc' }) : null;
        const teamObjs = monTeamObjects(sc.target, friendMeta);
        const msg = await api.fillOpenPicker(
          els.picker, sc.key, teamObjs,
          () => els.picker.classList.contains('open'),
          teamObjs.map(m => '#' + m.i), owner, null, friendMeta, false, !!sc.closing566
        );
        assert.match(msg, /已核对出战队伍 · 未开战|地下 3 只已选好 · 尚未出发/, sc.key + ' round ' + round + ' -> ' + msg);
        const actualSlots = [...els.evtTeam.children].map(x => x.dataset.uid || '').filter(Boolean);
        assert.deepEqual(actualSlots, sc.target, sc.key + ' slots mismatch');
        assert.deepEqual(state.save.eventTeams[sc.key], sc.target, sc.key + ' save mismatch');
        assert.equal(api.getSetTeamBusy(), false);
        assert.equal(ctx.switchingPicker679, null);
        assert.equal(ctx.AUTO.who, '');
        if (!sc.closing566 && sc.initialTab) {
          assert.equal(els.evtSeg.querySelector('[data-tab].on')?.dataset.tab, sc.initialTab, sc.key + ' tab restore');
        }
        if (sc.query) assert.equal(els.evtSearch.value, sc.query, sc.key + ' query restore');
        els.evtClose.click();
        stats.crossModeSwitches++;
      }

      // Main party switch between rounds (large >60 PC + #team-mini.show + #pc-fav.on + #pc-shiny.on)
      state.main = true;
      els.tabTeam.click();
      els.teamMini.classList.toggle('show', round % 2 === 0);
      if (round === 1) { els.pcFav.click(); els.pcShiny.click(); els.pcSearch.value = 'keepQ'; }
      const targetMain = round % 2 === 0 ? ['m30', 'm31', 'm32', 'm33', 'm34', 'm35'] : ['m35', 'm34', 'm33', 'm32', 'm31', 'm30'];
      const ids = targetMain.map(u => rt.monInfo(u).id);
      const rMain = await api.doSetTeam(targetMain, ids, ids.map(String), () => {}, { owner219: owner });
      assert.equal(rMain.ok, true, 'main round ' + round + ': ' + rMain.msg + ' slots=' + JSON.stringify(api.setTeamReadSlots()) + ' team=' + JSON.stringify(state.save.team) + ' snapTeam=' + JSON.stringify(ctx.saveSnapshot.team));
      assert.deepEqual(state.save.team, targetMain);
      assert.equal(api.getSetTeamBusy(), false);
      assert.equal(ctx.switchingTeam679, false);
      if (round === 1) assert.equal(els.pcSearch.value, 'keepQ');
      stats.crossModeSwitches++;
    }

    // Verify Arceus self-challenge block (#493) and resting wb.used block
    openMode('wb', 6, { start: ['m0', 'm1'] });
    let wbGodErr = '';
    try {
      await api.doSetEventTeam('wb', 6, ['m69', 'm0', 'm1', 'm2', 'm3', 'm4'], [493, 16, 17, 18, 19, 20], [], () => {}, { picker: els.picker, check: () => {} });
    } catch (e) { wbGodErr = e.message; }
    assert.match(wbGodErr, /阿尔宙斯不能挑战自己/, 'Arceus self-challenge must be rejected');
    let wbUsedErr = '';
    try {
      await api.doSetEventTeam('wb', 6, ['m59', 'm0', 'm1', 'm2', 'm3', 'm4'], [660, 16, 17, 18, 19, 20], [], () => {}, { picker: els.picker, check: () => {} });
    } catch (e) { wbUsedErr = e.message; }
    assert.match(wbUsedErr, /成员今天已经出战/, 'wb.used resting member must be rejected');
    els.evtClose.click();

    // Verify underground cross-bay conflict guard rejects reusing under:0 member in under:2
    openMode('under:2', 3, { allowLend: true, start: [], rule: ctx.PCC.BOSSRULE.ug });
    let ugConflictErr = '';
    try {
      await api.doSetEventTeam('under:2', 3, ['m12', 'm0', 'm1'], [45, 16, 17], [], () => {}, { picker: els.picker, check: () => {} });
    } catch (e) { ugConflictErr = e.message; }
    assert.match(ugConflictErr, /地下队员已被占用/, 'cross-bay underground reuse must be rejected');
    els.evtClose.click();

    // Randomized cross-mode permutation stress (40 transitions, seeded PRNG)
    state.save.eventTeams['under:0'] = [];
    state.save.eventTeams['under:1'] = [];
    rt.syncStorage(true);
    let seed = 879;
    const rnd = n => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) >>> 8) % n;
    const shuffle = arr => {
      const a = arr.slice();
      for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1); [a[i], a[j]] = [a[j], a[i]]; }
      return a;
    };
    const safeOwn = Array.from({ length: 16 }, (_, i) => 'm' + i);
    const loanPool = ['f:guest0:p0', 'f:guest1:p0', 'f:guest2:p0', 'f:guest3:p0', 'f:guest4:p0', 'f:guest5:p0'];
    for (let t = 0; t < 40; t++) {
      const pickKind = t % 5;
      if (pickKind === 0) {
        const otherLoans = new Set(Object.entries(state.save.eventTeams).filter(([k]) => k !== 'under:2').flatMap(([, v]) => (v || []).filter(u => String(u).startsWith('f:'))));
        const freeLoans = loanPool.filter(u => !otherLoans.has(u));
        const start = shuffle(safeOwn).slice(0, rnd(4));
        const target = shuffle(safeOwn).slice(0, 3);
        if (rnd(2) && freeLoans.length) target[rnd(3)] = freeLoans[rnd(freeLoans.length)];
        openMode('under:2', 3, { allowLend: true, start, rule: ctx.PCC.BOSSRULE.ug, away: rnd(2) === 1 });
        const fm = target.some(u => u.startsWith('f:')) ? makeFriendMeta(target, { ug: true, bay: 2, b: 'volcanic', rule: ctx.PCC.BOSSRULE.ug }) : null;
        const r = await api.doSetEventTeam('under:2', 3, target, target.map(u => rt.monInfo(u).id), [], () => {}, { picker: els.picker, friend472: fm, check: () => {} });
        assert.equal(r.ok, true, 'rand ug ' + t + ' ' + r.msg);
        assert.deepEqual(state.save.eventTeams['under:2'], target);
      } else if (pickKind === 1) {
        const ownStart = shuffle(safeOwn).slice(0, rnd(3));
        const loanStart = shuffle(loanPool).slice(0, rnd(5));
        const ownTarget = shuffle(safeOwn).slice(0, 2);
        const loanTarget = shuffle(loanPool).slice(0, 1 + rnd(4));
        const start = [...ownStart, ...loanStart], target = [...ownTarget, ...loanTarget];
        openMode('raid:johto', 6, { daily: true, allowLend: true, start, rule: ctx.PCC.BOSSRULE.daily });
        const fm = makeFriendMeta(target, { daily: true, rule: ctx.PCC.BOSSRULE.daily });
        const r = await api.doSetEventTeam('raid:johto', 6, target, target.map(u => rt.monInfo(u).id), [], () => {}, { picker: els.picker, friend472: fm, check: () => {} });
        assert.equal(r.ok, true, 'rand daily ' + t + ' ' + r.msg);
        assert.deepEqual(state.save.eventTeams['raid:johto'], target);
      } else if (pickKind === 2) {
        const start = shuffle(safeOwn).slice(0, rnd(7));
        const target = shuffle(safeOwn).slice(0, 6);
        openMode('candy', 6, { start, candyType: 'water', tapKey: m => ctx.PCC.teamKey(m.i, m.s, ctx.PCC.BOSSRULE.plain) });
        const r = await api.doSetEventTeam('candy', 6, target, target.map(u => rt.monInfo(u).id), [], () => {}, { picker: els.picker, check: () => {} });
        assert.equal(r.ok, true, 'rand candy ' + t + ' ' + r.msg);
        assert.deepEqual(state.save.eventTeams.candy, target);
      } else if (pickKind === 3) {
        const start = shuffle(safeOwn).slice(0, rnd(11));
        const target = shuffle(safeOwn).slice(0, 10);
        openMode('bloc', 10, { start, tapKey: m => ctx.PCC.teamKey(m.i, m.s, ctx.PCC.BOSSRULE.plain) });
        const r = await api.doSetEventTeam('bloc', 10, target, target.map(u => rt.monInfo(u).id), [], () => {}, { picker: els.picker, check: () => {} });
        assert.equal(r.ok, true, 'rand bloc ' + t + ' ' + r.msg);
        assert.deepEqual(state.save.eventTeams.bloc, target);
      } else {
        state.main = true;
        els.tabTeam.click();
        const target = shuffle(safeOwn).slice(0, 6);
        const r = await api.doSetTeam(target, target.map(u => rt.monInfo(u).id), [], () => {}, { owner219: owner });
        assert.equal(r.ok, true, 'rand main ' + t + ' ' + r.msg);
        assert.deepEqual(state.save.team, target);
      }
      if (els.picker.classList.contains('open')) els.evtClose.click();
      stats.randomTransitions++;
    }
    assert.deepEqual(state.battleClicks, [], 'Suite 1 triggered battle clicks');
    stats.suites++;
  }

  // =========================================================================
  // SUITE 2: 取消、并发争抢与人工接管压力回归 (Cancel & Takeover)
  // =========================================================================
  {
    const rt = createSwitchRuntime();
    const { api, ctx, state, els, openMode, monTeamObjects } = rt;
    const owner = ctx.PCP.ugOwner(ctx.saveSnapshot);

    // 2.1 Mid-gesture cancel in tapEl & dragEl must emit pointercancel at [-10000,-10000] with 0 saves
    openMode('zone:150', 6, { start: ['m0', 'm1', 'm2', 'm3', 'm4', 'm5'] });
    const savesBefore = state.saves;
    const filledSlot = els.evtTeam.querySelector('.slot.filled');
    const pcCell = els.evtPc.querySelector('.pc-cell[data-uid="m10"]');
    for (const kind of ['tap', 'drag']) {
      for (const src of [filledSlot, pcCell]) {
        let calls = 0, threw = false;
        const check = () => { if (++calls === 2) throw Error('换队被取消'); };
        try {
          if (kind === 'tap') ctx.PCTeamSwitch630.tapEl(src, check);
          else await ctx.PCTeamSwitch630.dragEl(src, els.evtTeam.children[0], { check });
        } catch (e) { threw = e.message === '换队被取消'; }
        assert.equal(threw, true, kind + ' mid-gesture cancel must throw');
        assert.equal(state.activePointer, null, 'active pointer must be cleared on cancel');
        assert.equal(state.saves, savesBefore, 'mid-gesture cancel must never save');
        stats.cancelChecks++;
      }
    }

    // 2.2 takeOverPicker: touching empty dialog space before filling617 does NOT cancel,
    //     touching .pc-cell / .slot / [data-tab] / #evt-go / keydown DOES cancel immediately
    const sess = { picker: els.picker, running: true, cancelled: false, friend472: { filling617: false } };
    api.setOpening(sess);
    api.takeOverPicker({ isTrusted: true, isPrimary: true, type: 'pointerdown', pointerId: 1, target: els.picker });
    assert.equal(sess.cancelled, false, 'touching empty picker space before drags must not cancel');
    sess.friend472.filling617 = true;
    api.takeOverPicker({ isTrusted: true, isPrimary: true, type: 'pointerdown', pointerId: 2, target: els.picker });
    assert.equal(sess.cancelled, true, 'touching picker once filling617=true must cancel');
    const sess2 = { picker: els.picker, running: true, cancelled: false };
    api.setOpening(sess2);
    api.takeOverPicker({ isTrusted: true, type: 'keydown', target: els.evtSearch });
    assert.equal(sess2.cancelled, true, 'trusted keydown must cancel');
    const sess3 = { picker: els.picker, running: true, cancelled: false };
    api.setOpening(sess3);
    api.takeOverPicker({ isTrusted: false, type: 'pointerdown', target: pcCell });
    assert.equal(sess3.cancelled, false, 'untrusted synthetic pointerdown must not cancel');
    api.setOpening(null);
    stats.cancelChecks += 4;

    // 2.3 External picker close mid-switch via MutationObserver aborts cleanly
    openMode('zone:150', 6, { start: ['m0', 'm1', 'm2', 'm3', 'm4', 'm5'] });
    let stepHookCount = 0;
    state.onPointerDownHook = () => {
      if (++stepHookCount === 2) els.picker.classList.remove('open');
    };
    const closeMsg = await api.fillOpenPicker(
      els.picker, 'zone:150', monTeamObjects(['m10', 'm11', 'm12', 'm13', 'm14', 'm15']),
      () => els.picker.classList.contains('open'), [], owner
    );
    state.onPointerDownHook = null;
    assert.match(closeMsg, /换队暂停/, 'external close must stop switch: ' + closeMsg);
    assert.equal(api.getSetTeamBusy(), false);
    assert.equal(ctx.AUTO.who, '');
    stats.cancelChecks++;

    // 2.4 control20.interrupt() mid-switch aborts cleanly and frees lease
    openMode('candy', 6, { start: ['m0', 'm1', 'm2', 'm3', 'm4', 'm5'], candyType: 'fire' });
    let intCount = 0;
    state.onPointerDownHook = () => { if (++intCount === 1) api.control20.interrupt('手动中断'); };
    const intMsg = await api.fillOpenPicker(
      els.picker, 'candy', monTeamObjects(['m10', 'm11', 'm12', 'm13', 'm14', 'm15']),
      () => els.picker.classList.contains('open'), [], owner
    );
    state.onPointerDownHook = null;
    assert.match(intMsg, /换队暂停.*已停止自动选队/);
    assert.equal(api.getSetTeamBusy(), false);
    assert.equal(ctx.AUTO.who, '');
    // While #evt-pick.open is open, doSetTeam must refuse to touch main party
    state.main = true;
    els.tabTeam.click();
    const blockedByPicker = await api.doSetTeam(['m20', 'm21', 'm22', 'm23', 'm24', 'm25'], [71, 73, 76, 78, 80, 85], [], () => {}, { owner219: owner });
    assert.equal(blockedByPicker.ok, false);
    assert.match(blockedByPicker.msg, /已停止自动换队/);
    els.evtClose.click();
    stats.cancelChecks += 2;

    // 2.5 doSetTeam trusted input cancellation preserves user's typed query (!cancelled guard)
    state.main = true;
    els.tabTeam.click();
    els.pcSearch.value = 'origQ';
    let mainStep = 0;
    state.onPointerDownHook = () => {
      if (++mainStep === 1) {
        els.pcSearch.value = 'userTyped';
        els.pcSearch.dispatchEvent(new rt.dom.FakeEvent('input', { bubbles: true, isTrusted: true }));
      }
    };
    const mainTarget = ['m20', 'm21', 'm22', 'm23', 'm24', 'm25'];
    const mainCancelRes = await api.doSetTeam(mainTarget, mainTarget.map(u => rt.monInfo(u).id), [], () => {}, { owner219: owner });
    state.onPointerDownHook = null;
    assert.equal(mainCancelRes.ok, false);
    assert.match(mainCancelRes.msg, /已停止自动换队/);
    assert.equal(els.pcSearch.value, 'userTyped', 'doSetTeam must preserve user input on manual cancel');
    assert.equal(api.getSetTeamBusy(), false);
    stats.cancelChecks++;

    // 2.6 Concurrent re-entry stress: 10 overlapping doSetTeam calls -> only 1 runs, 9 rejected cleanly, no lease leak
    state.dropReceiptDelayMs = 8;
    const targetA = ['m10', 'm11', 'm12', 'm13', 'm14', 'm15'];
    const targetB = ['m20', 'm21', 'm22', 'm23', 'm24', 'm25'];
    const burst = await Promise.all(Array.from({ length: 10 }, (_, i) => {
      const t = i % 2 === 0 ? targetA : targetB;
      return api.doSetTeam(t, t.map(u => rt.monInfo(u).id), [], () => {}, { owner219: owner });
    }));
    state.dropReceiptDelayMs = 0;
    const okCount = burst.filter(x => x.ok).length;
    const busyCount = burst.filter(x => !x.ok && /还在进行中|进行中/.test(x.msg)).length;
    assert.equal(okCount, 1, 'exactly one concurrent doSetTeam may succeed');
    assert.equal(busyCount, 9, 'all 9 concurrent re-entries must be rejected cleanly');
    assert.equal(api.getSetTeamBusy(), false);
    assert.equal(ctx.AUTO.who, '');
    stats.cancelChecks++;

    // A manual takeover owns both current tab and text.
    openMode('zone:150', 6, { allowLend: true, start: ['m0', 'm1', 'm2', 'm3', 'm4', 'm5'], initialTab: 'pc', query: '' });
    let userTookOver = false;
    state.onPointerDownHook = () => {
      if (!userTookOver) {
        userTookOver = true;
        // User clicks lend tab and types '248' to take over manually
        els.segLend.click({ isTrusted: true });
        els.evtSearch.value = '248';
      }
    };
    let caughtManual = false;
    try {
      await api.doSetEventTeam('zone:150', 6, ['m10', 'm11', 'm12', 'm13', 'm14', 'm15'], [71, 73, 76, 78, 80, 85], [], () => {}, {
        picker: els.picker,
        check: () => { if (userTookOver) throw Error('已停止自动选队'); }
      });
    } catch (e) { caughtManual = /已停止自动选队/.test(e.message); }
    state.onPointerDownHook = null;
    assert.equal(caughtManual, true);
    assert.equal(els.evtSeg.querySelector('[data-tab].on')?.dataset.tab, 'lend');
    assert.equal(els.evtSearch.value, '248');
    stats.cancelChecks++;

    // Interrupt a pending receipt without relying on the speed of the test host.
    openMode('zone:150', 6, { start: ['m0', 'm1', 'm2', 'm3', 'm4', 'm5'] });
    state.suppressReceipt = true;
    let cancelledEarly = false, expired = false, waits = 0;
    const timer = ctx.setTimeout;
    ctx.setTimeout = (fn, ms, ...args) => {
      if (ms !== 260) return timer(fn, ms, ...args);
      waits++;
      queueMicrotask(() => { cancelledEarly = true; api.control20.interrupt('用户立即取消'); });
      return timer(() => { expired = true; fn(...args); }, ms);
    };
    const stallMsg = await api.fillOpenPicker(
      els.picker, 'zone:150', monTeamObjects(['m10', 'm11', 'm12', 'm13', 'm14', 'm15']),
      () => !cancelledEarly && els.picker.classList.contains('open'), [], owner
    );
    ctx.setTimeout = timer;
    state.suppressReceipt = false;
    assert.match(stallMsg, /换队暂停/);
    assert.equal(waits, 1);
    assert.equal(expired, false, 'receipt must be cancelled before timeout');
    assert.equal(api.getSetTeamBusy(), false);
    assert.equal(api.control20.state().waiting, 0);
    stats.cancelChecks++;
    assert.deepEqual(state.battleClicks, [], 'Suite 2 triggered battle clicks');
    stats.suites++;
  }

  // =========================================================================
  // SUITE 3: 好友借宠全链路压力回归 (Friend Lending Stress)
  // =========================================================================
  {
    const rt = createSwitchRuntime();
    const { api, ctx, state, els, openMode, makeFriendMeta, monTeamObjects, syncStorage } = rt;
    const owner = ctx.PCP.ugOwner(ctx.saveSnapshot);

    // 3.1 Isolated world (window.Cloud = undefined) underground replacing an active weak loan with owned team
    const savedCloud = ctx.Cloud;
    ctx.Cloud = undefined;
    openMode('under:0', 3, { allowLend: true, start: ['m0', 'm1', 'f:guest0:p0'], rule: ctx.PCC.BOSSRULE.ug });
    const ugFm = makeFriendMeta(['m0', 'm1', 'f:guest0:p0'], { ug: true, bay: 0, rule: ctx.PCC.BOSSRULE.ug });
    const isoMsg = await api.fillOpenPicker(
      els.picker, 'under:0', monTeamObjects(['m0', 'm1', 'm2'], ugFm),
      () => els.picker.classList.contains('open'), [], owner, null, ugFm
    );
    ctx.Cloud = savedCloud;
    assert.match(isoMsg, /地下 3 只已选好 · 尚未出发/, 'isolated world ug loan replacement failed: ' + isoMsg);
    assert.deepEqual(state.save.eventTeams['under:0'], ['m0', 'm1', 'm2']);
    stats.friendChecks++;

    // 3.2 Daily split raid: 3-per-friend quota enforcement (>3 rejected before dragging)
    state.save.fl.used = { 'f:guest0:old1': true, 'f:guest0:old2': true };
    openMode('raid:johto', 6, { daily: true, allowLend: true, start: ['m0', 'm1'], rule: ctx.PCC.BOSSRULE.daily });
    const overQuotaTarget = ['m0', 'm1', 'f:guest0:p0', 'f:guest0:p1']; // 2 used + 2 requested = 4 > 3!
    const fmOver = makeFriendMeta(overQuotaTarget, { daily: true, rule: ctx.PCC.BOSSRULE.daily });
    const savesBeforeQuota = state.saves;
    const quotaMsg = await api.fillOpenPicker(
      els.picker, 'raid:johto', monTeamObjects(overQuotaTarget, fmOver),
      () => els.picker.classList.contains('open'), [], owner, null, fmOver
    );
    assert.match(quotaMsg, /好友今日可借次数不足/, 'expected quota rejection, got: ' + quotaMsg);
    assert.equal(state.saves, savesBeforeQuota);
    state.save.fl.used = {};
    stats.friendChecks++;

    // 3.3 Already-used friend loan rejected
    state.save.fl.used = { 'f:guest1:p0': true };
    openMode('zone:150', 6, { allowLend: true, start: ['m0', 'm1', 'm2', 'm3', 'm4', 'm5'], rule: ctx.PCC.BOSSRULE.legend });
    const usedTarget = ['m0', 'm1', 'm2', 'm3', 'm4', 'f:guest1:p0'];
    const fmUsed = makeFriendMeta(usedTarget, { rule: ctx.PCC.BOSSRULE.legend });
    const usedMsg = await api.fillOpenPicker(
      els.picker, 'zone:150', monTeamObjects(usedTarget, fmUsed),
      () => els.picker.classList.contains('open'), [], owner, null, fmUsed
    );
    assert.match(usedMsg, /好友借用状态已变化/, 'expected used-loan rejection, got: ' + usedMsg);
    state.save.fl.used = {};
    stats.friendChecks++;

    // 3.4 Day rollover mid-check rejected
    const fmOldDay = makeFriendMeta(usedTarget, { day: '2020-01-01', rule: ctx.PCC.BOSSRULE.legend });
    const dayMsg = await api.fillOpenPicker(
      els.picker, 'zone:150', monTeamObjects(usedTarget, fmOldDay),
      () => els.picker.classList.contains('open'), [], owner, null, fmOldDay
    );
    assert.match(dayMsg, /好友借用日期已变化/, 'expected day rollover rejection, got: ' + dayMsg);
    stats.friendChecks++;

    // 3.5 Friend withdraws / mutates offer before confirmation -> rejected
    openMode('zone:73831', 6, { allowLend: true, bossId: 73831, start: ['m0', 'm1', 'm2', 'm3', 'm4', 'm5'], rule: ctx.PCC.BOSSRULE.mega });
    const withdrawnTarget = ['m0', 'm1', 'm2', 'm3', 'm4', 'f:guest4:p0'];
    const fmWithdraw = makeFriendMeta(withdrawnTarget, { rule: ctx.PCC.BOSSRULE.mega });
    // Mutate live friend's offer level after plan snapshot was built
    state.friends[4].lend[0].level = 50;
    rt.renderLend();
    const withdrawMsg = await api.fillOpenPicker(
      els.picker, 'zone:73831', monTeamObjects(withdrawnTarget, fmWithdraw),
      () => els.picker.classList.contains('open'), [], owner, null, fmWithdraw
    );
    state.friends[4].lend[0].level = 100;
    assert.match(withdrawMsg, /好友已撤回或借位已锁定/, 'expected withdrawn/mutated offer rejection, got: ' + withdrawMsg);
    stats.friendChecks++;

    // 3.6 Zone boss loan-to-loan swap across different slots (0 -> 4)
    openMode('zone:73831', 6, { allowLend: true, bossId: 73831, start: ['f:guest4:p0', 'm1', 'm2', 'm3', 'm4', 'm5'], rule: ctx.PCC.BOSSRULE.mega });
    const swapLoanTarget = ['m10', 'm11', 'm12', 'm13', 'f:guest5:p1', 'm14'];
    const fmSwap = makeFriendMeta(swapLoanTarget, { rule: ctx.PCC.BOSSRULE.mega });
    const swapMsg = await api.fillOpenPicker(
      els.picker, 'zone:73831', monTeamObjects(swapLoanTarget, fmSwap),
      () => els.picker.classList.contains('open'), [], owner, null, fmSwap
    );
    assert.match(swapMsg, /已核对出战队伍 · 未开战/, 'loan-to-loan different slot failed: ' + swapMsg);
    assert.deepEqual(state.save.eventTeams['zone:73831'], swapLoanTarget);
    stats.friendChecks++;

    // 3.7 Offline localPair633: succeeds with 2 owned slots when no loans, refuses if loan exists
    rt.win.navigator.onLine = false;
    openMode('raid:johto', 6, { daily: true, allowLend: true, start: ['m8', 'm9'], rule: ctx.PCC.BOSSRULE.daily });
    const offOk = await api.fillOpenPicker(
      els.picker, 'raid:johto', monTeamObjects(['m0', 'm1']),
      () => els.picker.classList.contains('open'), [], owner, null, null
    );
    assert.match(offOk, /已核对出战队伍 · 未开战/, 'offline localPair633 must succeed: ' + offOk);
    assert.deepEqual(state.save.eventTeams['raid:johto'], ['m0', 'm1']);

    openMode('raid:johto', 6, { daily: true, allowLend: true, start: ['m0', 'm1', 'f:guest0:p0'], rule: ctx.PCC.BOSSRULE.daily });
    const offBlocked = await api.fillOpenPicker(
      els.picker, 'raid:johto', monTeamObjects(['m2', 'm3']),
      () => els.picker.classList.contains('open'), [], owner, null, null
    );
    rt.win.navigator.onLine = true;
    assert.match(offBlocked, /好友借用状态已变化/, 'offline localPair633 must refuse dropping existing loan: ' + offBlocked);
    assert.deepEqual(state.save.eventTeams['raid:johto'], ['m0', 'm1', 'f:guest0:p0']);
    stats.friendChecks += 2;

    // 3.8 friend746 points guard rejects mutated zones746
    openMode('zone:150', 6, { allowLend: true, start: ['m0', 'm1', 'm2', 'm3', 'm4', 'm5'], rule: ctx.PCC.BOSSRULE.legend });
    state.save.fl.steps = { 'zone:150': 1 };
    syncStorage(true);
    const fmPts = makeFriendMeta(['m0', 'm1', 'm2', 'm3', 'm4', 'f:guest5:p0'], {
      rule: ctx.PCC.BOSSRULE.legend,
      points746: { zone: 150, group: ctx.PCP.inputHash('guest5'), used: 0 }
    });
    const ptsMsg = await api.fillOpenPicker(
      els.picker, 'zone:150', monTeamObjects(['m0', 'm1', 'm2', 'm3', 'm4', 'f:guest5:p0'], fmPts),
      () => els.picker.classList.contains('open'), [], owner, null, fmPts
    );
    state.save.fl.steps = {};
    assert.match(ptsMsg, /本关好友计分状态已变化/, 'expected friend746 rejection, got: ' + ptsMsg);
    stats.friendChecks++;

    // 3.9 Missing/tampered fl.copies entry for already-selected loan rejected
    delete state.save.fl.copies['f:guest0:p0'];
    openMode('raid:johto', 6, { daily: true, allowLend: true, start: ['m0', 'm1', 'f:guest0:p0'], skipCopySeed: true, rule: ctx.PCC.BOSSRULE.daily });
    const fmMissingCopy = makeFriendMeta(['m0', 'm1', 'f:guest0:p0', 'f:guest1:p0'], { daily: true, rule: ctx.PCC.BOSSRULE.daily });
    const missingCopyMsg = await api.fillOpenPicker(
      els.picker, 'raid:johto', monTeamObjects(['m0', 'm1', 'f:guest0:p0', 'f:guest1:p0'], fmMissingCopy),
      () => els.picker.classList.contains('open'), [], owner, null, fmMissingCopy
    );
    assert.match(missingCopyMsg, /好友借用状态已变化/, 'missing fl.copies must be rejected');
    stats.friendChecks++;

    // 3.10 Daily split raid full-side last-seat forced-tap replacement on both own & loan sides
    openMode('raid:johto', 6, {
      daily: true, allowLend: true,
      start: ['m0', 'm1', 'f:guest0:p0', 'f:guest1:p0', 'f:guest2:p0', 'f:guest3:p0'],
      rule: ctx.PCC.BOSSRULE.daily
    });
    const fullSideTarget = ['m0', 'm2', 'f:guest0:p0', 'f:guest1:p0', 'f:guest2:p0', 'f:guest4:p0'];
    const fmFullSide = makeFriendMeta(fullSideTarget, { daily: true, rule: ctx.PCC.BOSSRULE.daily });
    const tapsBefore = state.taps;
    const fullSideMsg = await api.fillOpenPicker(
      els.picker, 'raid:johto', monTeamObjects(fullSideTarget, fmFullSide),
      () => els.picker.classList.contains('open'), [], owner, null, fmFullSide
    );
    assert.match(fullSideMsg, /已核对出战队伍 · 未开战/, 'daily full-side last-seat tap failed: ' + fullSideMsg);
    assert.deepEqual(state.save.eventTeams['raid:johto'], fullSideTarget);
    assert.ok(state.taps >= tapsBefore + 2, 'forced-tap path should execute native taps on full sides');
    stats.friendChecks++;

    // 3.11 friendCard472 / friendRows472 ignores locked/cooldown/aria-disabled cards
    state.lockedUids.add('f:guest5:p0');
    openMode('raid:johto', 6, { daily: true, allowLend: true, initialTab: 'lend', start: ['m0', 'm1'] });
    const rows = api.friendRows472(els.picker);
    assert.equal(rows.some(r => r.uid === 'f:guest5:p0'), false, 'locked friend card must be excluded');
    state.lockedUids.delete('f:guest5:p0');
    assert.deepEqual(state.battleClicks, [], 'Suite 3 triggered battle clicks');
    stats.suites++;
  }

  // =========================================================================
  // SUITE 4: 换号与并发存档切换压力回归 (Account Switch & Stale Save)
  // =========================================================================
  {
    const rt = createSwitchRuntime();
    const { api, ctx, state, els, acctA, acctB, openMode, monTeamObjects, switchAccount, syncStorage } = rt;
    const ownerA = ctx.PCP.ugOwner(ctx.saveSnapshot);

    // 4.1 Raw localStorage switches to Account B mid-switch while saveSnapshot is STILL Account A
    openMode('zone:150', 6, { start: ['m0', 'm1', 'm2', 'm3', 'm4', 'm5'], rule: ctx.PCC.BOSSRULE.legend });
    let switchedMid = false;
    state.onPointerDownHook = () => {
      if (!switchedMid) {
        switchedMid = true;
        // Account B replaces localStorage while async saveSnapshot still belongs to A!
        switchAccount(acctB, false);
      }
    };
    const acctBTeamBefore = JSON.stringify(acctB.save.eventTeams);
    const msgSwitch = await api.fillOpenPicker(
      els.picker, 'zone:150', monTeamObjects(['m10', 'm11', 'm12', 'm13', 'm14', 'm15']),
      () => els.picker.classList.contains('open'), [], ownerA
    );
    state.onPointerDownHook = null;
    assert.match(msgSwitch, /存档已切换/, 'fillOpenPicker must catch raw storage account switch: ' + msgSwitch);
    assert.equal(JSON.stringify(acctB.save.eventTeams), acctBTeamBefore, 'Account B eventTeams must remain untouched');
    assert.equal(api.getSetTeamBusy(), false);
    stats.accountChecks++;

    // Restore Account A cleanly
    els.evtClose.click();
    switchAccount(acctA, true);
    api.resetSaveCaches();

    // 4.2 Main party doSetTeam catches raw storage account switch mid-drag (zero mutations to Account B)
    state.main = true;
    els.tabTeam.click();
    const acctBPartyBefore = acctB.save.team.slice();
    let switchedMain = false;
    state.onPointerDownHook = () => {
      if (!switchedMain) {
        switchedMain = true;
        switchAccount(acctB, false);
      }
    };
    const mainTarget = ['m20', 'm21', 'm22', 'm23', 'm24', 'm25'];
    const mainSwRes = await api.doSetTeam(mainTarget, mainTarget.map(u => rt.monInfo(u).id), [], () => {}, { owner219: ownerA });
    state.onPointerDownHook = null;
    assert.equal(mainSwRes.ok, false);
    assert.match(mainSwRes.msg, /存档已切换/);
    assert.deepEqual(acctB.save.team, acctBPartyBefore, 'Account B main party must remain untouched');
    stats.accountChecks++;

    // 4.3 control20.bind(ownerB) immediately interrupts Account A's lease & pending waits
    switchAccount(acctA, true);
    api.control20.bind(ownerA);
    const leaseA = api.autoTake('set-team', 30000);
    assert.ok(leaseA);
    const waitP = api.control20.wait(5000);
    const changed = api.control20.bind(ctx.PCP.ugOwner({ seed: acctB.save.trainer }));
    assert.equal(changed, true);
    assert.equal(api.control20.valid(leaseA), false, 'old lease must be invalidated on bind');
    assert.equal(await waitP, false, 'pending wait must resolve false immediately on account switch');
    stats.accountChecks++;

    // 4.4 receiptReader712 (>8KB box) NEVER reuses Account A's mons after trainer.id or trainer.since changes
    const reader = api.receiptReader712();
    const rawA = JSON.stringify(acctA.save);
    assert.ok(rawA.length >= 8192 || acctA.save.mons.length > 60);
    const bigA = { ...acctA.save, pad: 'x'.repeat(9000) };
    const bigA2 = { ...bigA, eventTeams: { 'zone:150': ['m0'] } };
    const bigB = { ...bigA, trainer: { id: 8792, since: 2002, name: 'Synth8792' }, mons: acctB.save.mons };
    const parsedA1 = reader(JSON.stringify(bigA));
    const parsedA2 = reader(JSON.stringify(bigA2));
    assert.equal(parsedA2.mons, parsedA1.mons, 'same trainer unchanged box reuses array');
    const parsedB = reader(JSON.stringify(bigB));
    assert.notEqual(parsedB.mons, parsedA1.mons, 'different trainer MUST NOT reuse cached box');
    assert.equal(parsedB.mons[0].uid, 'b0');
    stats.accountChecks++;

    // 4.5 friendOffers677 returns empty Map when Game.S.trainer disagrees with saveSnapshot owner
    switchAccount(acctA, true);
    assert.ok(api.friendOffers677().size > 0);
    switchAccount(acctB, false); // Game.S.trainer is now B while saveSnapshot is still A
    assert.equal(api.friendOffers677().size, 0, 'friendOffers677 must return empty on trainer mismatch');
    stats.accountChecks++;

    // 4.6 validEntry411 returns false on account switch
    switchAccount(acctA, true);
    const entrySession = { target: 'zone:150', day: rt.day, owner: ownerA, picker: els.picker, cancelled: false };
    els.picker.classList.add('open');
    assert.equal(api.validEntry411(entrySession), true);
    switchAccount(acctB, true);
    assert.equal(api.validEntry411(entrySession), false, 'validEntry411 must reject switched owner');
    els.evtClose.click();
    stats.accountChecks++;

    // 4.6b Clean recovery on Account B immediately after Account A abort (zero cross-account bleed)
    switchAccount(acctB, true);
    api.resetSaveCaches();
    const ownerB = ctx.PCP.ugOwner(ctx.saveSnapshot);
    openMode('zone:150', 6, { start: ['b0', 'b1'], rule: ctx.PCC.BOSSRULE.legend });
    const acctBTarget = ['b10', 'b11', 'b12', 'b13', 'b14', 'b15'];
    const bOk = await api.fillOpenPicker(
      els.picker, 'zone:150', monTeamObjects(acctBTarget),
      () => els.picker.classList.contains('open'), [], ownerB
    );
    assert.match(bOk, /已核对出战队伍 · 未开战/, 'Account B switch after Account A abort failed: ' + bOk);
    assert.deepEqual(acctB.save.eventTeams['zone:150'], acctBTarget);
    els.evtClose.click();
    stats.accountChecks++;

    // Trainer changes before the save worker receives the new snapshot.
    switchAccount(acctA, true);
    els.raidRoot.replaceChildren();
    const pane = rt.doc.createElement('div'); pane.className = 'rh-pn'; pane.dataset.pn = 'mega';
    const link = rt.doc.createElement('button'); link.dataset.raidDrawer = 'mega';
    const editBtn = rt.doc.createElement('button'); editBtn.dataset.mrTeam = '73831';
    const editOwners = [];
    editBtn.onclick = () => editOwners.push(api.owner179(JSON.parse(state.raw)));
    pane.append(editBtn);
    els.raidRoot.append(link, pane);
    els.tabRaid.click();
    api.enter447(link);
    // Account B switches in localStorage BEFORE async saveSnapshot updates
    switchAccount(acctB, false);
    await new Promise(r => setTimeout(r, 40));
    api.setVisit(null);
    api.setOpening(null);
    assert.deepEqual(editOwners, []);
    switchAccount(acctA, true);
    for (const raw of ['', '{', JSON.stringify({trainer:acctA.save.trainer,adv:{battle:{kind:'wild',enemies:[{id:25,shiny:true}]}}})]) {
      api.enter447(link);
      state.raw = raw;
      await new Promise(resolve => setTimeout(resolve, 10));
      api.setVisit(null);
      assert.deepEqual(editOwners, []);
    }
    syncStorage(true);
    api.enter447(link);
    await new Promise(resolve => setTimeout(resolve, 15));
    assert.deepEqual(editOwners, [ownerA]);
    api.setOpening(null);
    stats.accountChecks += 5;

    // A's filter must never be replayed in another account.
    switchAccount(acctA, true);
    api.resetSaveCaches();
    state.main = true;
    els.tabTeam.click();
    els.pcSearch.value = 'acctA-secret-query';
    let sw4 = false;
    state.onPointerDownHook = () => { if (!sw4) { sw4 = true; switchAccount(acctB, false); } };
    const t4 = ['m25', 'm26', 'm27', 'm28', 'm29', 'm30'];
    const r4 = await api.doSetTeam(t4, t4.map(u => rt.monInfo(u).id), [], () => {}, { owner219: ownerA });
    state.onPointerDownHook = null;
    assert.equal(r4.ok, false);
    assert.match(r4.msg, /存档已切换/);
    assert.notEqual(els.pcSearch.value, 'acctA-secret-query');
    stats.accountChecks++;
    assert.deepEqual(state.battleClicks, [], 'Suite 4 triggered battle clicks');
    stats.suites++;
  }

  // =========================================================================
  // SUITE 5: 返回、退屏、切后台与恢复压力回归 (Return & Back Navigation)
  // =========================================================================
  {
    const rt = createSwitchRuntime();
    const { api, ctx, state, els, openMode, monTeamObjects, syncStorage } = rt;
    const owner = ctx.PCP.ugOwner(ctx.saveSnapshot);

    // The game owns a dialog again as soon as the operation is interrupted.
    els.raidRoot.replaceChildren();
    const blocPane = rt.doc.createElement('div'); blocPane.id = 'bloc-root';
    const blocEdit = rt.doc.createElement('button'); blocEdit.dataset.bbTeam = '';
    blocEdit.onclick = () => openMode('bloc', 10, { start: ['m0', 'm1'], title: 'Pokéblock' });
    blocPane.append(blocEdit);
    els.raidRoot.append(blocPane);
    els.tabRaid.click();
    const blocTarget = Array.from({ length: 10 }, (_, i) => 'm' + (10 + i));
    const closeBefore = state.closeClicks;
    const resBloc = await api.runSetTeam(
      blocTarget, blocTarget.map(u => rt.monInfo(u).id), [], () => {},
      { from: 'boss', cat: '宝可方块首领', bid: 71, teamTarget: 'event', teamKey: 'bloc', size: 10, owner219: owner }
    );
    assert.equal(resBloc.ok, true, 'runSetTeam bloc failed: ' + resBloc.msg);
    assert.equal(els.picker.classList.contains('open'), false, 'auto-opened picker must auto-close on success');
    assert.equal(state.closeClicks, closeBefore + 1);
    stats.returnChecks++;

    // Cancellation revokes permission to click Close.
    let failStep = 0;
    state.onPointerDownHook = () => { if (++failStep === 1) api.control20.interrupt('返回离开'); };
    const closeBeforeErr = state.closeClicks;
    const resBlocErr = await api.runSetTeam(
      Array.from({ length: 10 }, (_, i) => 'm' + (20 + i)),
      Array.from({ length: 10 }, (_, i) => rt.monInfo('m' + (20 + i)).id),
      [], () => {},
      { from: 'boss', cat: '宝可方块首领', bid: 71, teamTarget: 'event', teamKey: 'bloc', size: 10, owner219: owner }
    );
    state.onPointerDownHook = null;
    assert.equal(resBlocErr.ok, false);
    assert.equal(els.picker.classList.contains('open'), true);
    assert.equal(state.closeClicks, closeBeforeErr);
    els.evtClose.click();
    const badMember = await api.runSetTeam(
      ['missing',...blocTarget.slice(1)], blocTarget.map(u=>rt.monInfo(u).id), [], () => {},
      { from: 'boss', cat: '宝可方块首领', bid: 71, teamTarget: 'event', teamKey: 'bloc', size: 10, owner219: owner }
    );
    assert.equal(badMember.ok, false);
    assert.equal(els.picker.classList.contains('open'), false, 'auto-opened picker must auto-close on a rejected roster');
    assert.equal(state.closeClicks, closeBeforeErr + 2);
    stats.returnChecks += 2;

    // 5.2 closing566 turbo mode stays open on success, auto-closes on failure
    openMode('under:0', 3, { start: [], rule: ctx.PCC.BOSSRULE.ug });
    const turboOk = await api.doSetEventTeam('under:0', 3, ['m0', 'm1', 'm2'], [16, 17, 18], [], () => {}, {
      picker: els.picker, closing566: true, check: () => {}
    });
    assert.equal(turboOk.ok, true);
    assert.equal(els.picker.classList.contains('open'), true, 'closing566 stays open on success for caller receipt');
    let turboFail = false;
    try {
      await api.doSetEventTeam('under:0', 3, ['missing', 'm4', 'm5'], [19, 20, 21], [], () => {}, {
        picker: els.picker, closing566: true, check: () => {}
      });
    } catch { turboFail = true; }
    assert.equal(turboFail, true);
    assert.equal(els.picker.classList.contains('open'), false, 'closing566 must auto-close on failure');
    stats.returnChecks += 2;

    // The travel guard owns the decision to close its picker.
    els.mapRoot.replaceChildren();
    const lzBtn = rt.doc.createElement('button'); lzBtn.dataset.lzTeam = '9071301';
    lzBtn.onclick = () => openMode('zone:9071301', 6, { bossId: 71301, start: ['m0', 'm1', 'm2', 'm3', 'm4', 'm5'] });
    els.mapRoot.append(lzBtn);
    els.tabMap.click();
    const raidTarget = ['m10', 'm11', 'm12', 'm13', 'm14', 'm15'];
    const matchFn = await api.fillRaid88(9071301, raidTarget, () => true);
    assert.equal(matchFn(), true);
    assert.equal(els.picker.classList.contains('open'), false, 'fillRaid88 must close picker after success');
    let raidFailed = false;
    try { await api.fillRaid88(9071301, ['m20', 'm21', 'm22', 'm23', 'm24', 'm25'], pk => !pk); } catch { raidFailed = true; }
    assert.equal(raidFailed, true);
    assert.equal(els.picker.classList.contains('open'), true, 'do not close after losing travel permission');
    els.evtClose.click();
    stats.returnChecks += 2;

    // 5.4 document.hidden (tab switch / backgrounding) aborts and subsequent return succeeds
    openMode('zone:150', 6, { start: ['m0', 'm1', 'm2', 'm3', 'm4', 'm5'] });
    let hid = false;
    state.onPointerDownHook = () => { if (!hid) { hid = true; rt.doc.hidden = true; } };
    const hidMsg = await api.fillOpenPicker(
      els.picker, 'zone:150', monTeamObjects(['m10', 'm11', 'm12', 'm13', 'm14', 'm15']),
      () => els.picker.classList.contains('open'), [], owner
    );
    state.onPointerDownHook = null;
    assert.match(hidMsg, /换队暂停.*已停止自动选队/);
    rt.doc.hidden = false;
    const recoverMsg = await api.fillOpenPicker(
      els.picker, 'zone:150', monTeamObjects(['m10', 'm11', 'm12', 'm13', 'm14', 'm15']),
      () => els.picker.classList.contains('open'), [], owner
    );
    assert.match(recoverMsg, /已核对出战队伍 · 未开战/, 'switch after returning visible must recover: ' + recoverMsg);
    els.evtClose.click();
    stats.returnChecks += 2;

    // 5.5 Leaving #screen-team mid-switch (user clicked Back / another screen) aborts doSetTeam cleanly
    state.main = true;
    els.tabTeam.click();
    let leftScreen = false;
    state.onPointerDownHook = () => { if (!leftScreen) { leftScreen = true; els.tabRaid.click(); } };
    const backRes = await api.doSetTeam(['m20', 'm21', 'm22', 'm23', 'm24', 'm25'], [71, 73, 76, 78, 80, 85], [], () => {}, { owner219: owner });
    state.onPointerDownHook = null;
    assert.equal(backRes.ok, false);
    assert.match(backRes.msg, /已停止自动换队/);
    assert.equal(api.getSetTeamBusy(), false);
    stats.returnChecks++;

    // 5.6 validEntry411 checks screen.active, .det-out drawer closing, and pre-bind vs post-bind detach
    const host = rt.doc.createElement('div');
    const entry = rt.doc.createElement('button');
    host.append(entry); els.screenRaid.append(host);
    els.tabRaid.click();
    const s5 = { target: 'zone:150', day: rt.day, owner, screen: els.screenRaid, host, entry447: entry, cancelled: false };
    assert.equal(api.validEntry411(s5), true);
    els.tabMap.click();
    assert.equal(api.validEntry411(s5), false, 'inactive screen must invalidate entry');
    els.tabRaid.click();
    host.classList.add('det-out');
    assert.equal(api.validEntry411(s5), false, 'closing drawer (.det-out) must invalidate entry');
    host.classList.remove('det-out');
    entry.remove();
    assert.equal(api.validEntry411(s5), false, 'detached entry before picker bind must invalidate');
    els.picker.classList.add('open');
    s5.picker = els.picker;
    assert.equal(api.validEntry411(s5), true, 'detached entry AFTER picker bind stays valid while picker open');
    els.evtClose.click();
    host.remove();
    stats.returnChecks += 4;

    // 5.7 pilotTeam7 returns to adventure ONLY when r.ok && checkPilot(p)
    state.screenChanges.length = 0;
    const pTeam = ['m0', 'm1', 'm2', 'm3', 'm4', 'm5'].map(u => { const m = rt.monInfo(u); return { u: m.uid, i: m.id, l: m.level, r: m.rank }; });
    ctx.checkPilot = () => true;
    const pOk = await api.pilotTeam7(pTeam, { owner });
    assert.equal(pOk.ok, true);
    assert.equal(state.screenChanges.at(-1), 'adventure', 'pilotTeam7 must return to adventure on success');
    state.screenChanges.length = 0;
    state.save.adv.event = true; syncStorage(true);
    const pBlocked = await api.pilotTeam7(pTeam, { owner });
    state.save.adv.event = false; syncStorage(true);
    assert.equal(pBlocked.ok, false);
    assert.equal(state.screenChanges.includes('adventure'), false, 'pilotTeam7 must NOT return to adventure on failure');
    stats.returnChecks += 2;

    // A failed idle rotation cannot change screens.
    state.screenChanges.length = 0;
    state.save.adv.event = true; syncStorage(true);
    const leadRoute = { team: pTeam, carry: pTeam[0].i, until: Date.now() + 10000 };
    const idleRes = await api.idleTeam164(leadRoute, owner, () => true);
    state.save.adv.event = false; syncStorage(true);
    assert.equal(idleRes.ok, false);
    assert.equal(state.screenChanges.includes('adventure'), false);
    stats.returnChecks++;
    assert.deepEqual(state.battleClicks, [], 'Suite 5 triggered battle clicks');
    stats.suites++;
  }

  // =========================================================================
  // SUITE 6: 防误开战压力回归 (Anti-Accidental Battle Start)
  // =========================================================================
  {
    const rt = createSwitchRuntime();
    const { api, ctx, state, els, openMode, monTeamObjects, syncStorage } = rt;
    const owner = ctx.PCP.ugOwner(ctx.saveSnapshot);

    // 6.1 openEventPicker rejects clicking ANY guarded battle-start button (0 clicks!)
    const guardedAttrs = [
      ['id', 'evt-go'],
      ['data-bb-go', '1'],
      ['data-wb-atk', '1'],
      ['data-mr-go', '73831'],
      ['data-mr-hb-go', '1'],
      ['data-zone', '150'], ['data-league','kanto'], ['data-cr-go','1'], ['data-raid-go','1'], ['data-f15-go','1']
    ];
    for (const [k, v] of guardedAttrs) {
      els.raidRoot.replaceChildren();
      const wrap = rt.doc.createElement('div');
      if (k === 'id') wrap.id = v; else wrap.setAttribute(k, v);
      const inner = rt.doc.createElement('button'); inner.dataset.bbTeam = '';
      wrap.append(inner);
      els.raidRoot.append(wrap);
      els.tabRaid.click();
      let err = '';
      try {
        await api.openEventPicker('bloc', 10, { ctx: { from: 'boss', cat: '宝可方块首领', bid: 71 }, check: () => {} });
      } catch (e) { err = e.message; }
      assert.match(err, /没有可用的安全编队入口/, 'must reject battle wrapper ' + k + '=' + v);
      stats.battleChecks++;
    }
    // Bare .mp-go without team attr is rejected
    els.raidRoot.replaceChildren();
    const mpGo = rt.doc.createElement('button'); mpGo.className = 'mp-go'; mpGo.dataset.raidPage = 'bloc';
    els.raidRoot.append(mpGo);
    let mpErr = '';
    try {
      await api.openEventPicker('bloc', 10, { ctx: { from: 'boss', cat: '宝可方块首领', bid: 71 }, check: () => {} });
    } catch (e) { mpErr = e.message; }
    assert.match(mpErr, /没有可用的安全编队入口/);
    stats.battleChecks++;

    // 6.2 openEventPicker aborts if opened picker shows a DIFFERENT boss portrait ID
    els.mapRoot.replaceChildren();
    const wrongBtn = rt.doc.createElement('button'); wrongBtn.dataset.lzTeam = '150';
    wrongBtn.onclick = () => openMode('zone:150', 6, { bossId: 386 }); // Mismatched boss portrait!
    els.mapRoot.append(wrongBtn);
    els.tabMap.click();
    let bossSwitchErr = '';
    try {
      await api.openEventPicker('zone:150', 6, { ctx: { from: 'boss', cat: '传说首领', bid: 150 }, check: () => {} });
    } catch (e) { bossSwitchErr = e.message; }
    assert.match(bossSwitchErr, /首领已切换，已停止换队/);
    els.evtClose.click();
    stats.battleChecks++;

    // 6.3 runSetTeam refuses auto/force flags, wild shiny, active league, active battle states
    for (const badCtx of [
      { from: 'boss', cat: '宝可方块首领', bid: 71, teamTarget: 'event', teamKey: 'bloc', size: 10, auto: true, owner219: owner },
      { from: 'boss', cat: '宝可方块首领', bid: 71, teamTarget: 'event', teamKey: 'bloc', size: 10, force: true, owner219: owner }
    ]) {
      const r = await api.runSetTeam(Array.from({ length: 10 }, (_, i) => 'm' + i), [], [], () => {}, badCtx);
      assert.equal(r.ok, false);
      assert.match(r.msg, /参数无效/);
      stats.battleChecks++;
    }
    // Wild shiny blocks runSetTeam, fillOpenPicker, and doSetTeam with 0 gestures
    state.save.adv.battle = { kind: 'wild', enemies: [{ id: 25, shiny: true }] };
    syncStorage(true);
    openMode('zone:150', 6, { start: ['m0', 'm1', 'm2', 'm3', 'm4', 'm5'] });
    const shFill = await api.fillOpenPicker(
      els.picker, 'zone:150', monTeamObjects(['m10', 'm11', 'm12', 'm13', 'm14', 'm15']),
      () => els.picker.classList.contains('open'), [], owner
    );
    assert.match(shFill, /野生异色/);
    const shEvent = await api.runSetTeam(
      Array.from({ length: 10 }, (_, i) => 'm' + i), [], [], () => {},
      { from: 'boss', cat: '宝可方块首领', bid: 71, teamTarget: 'event', teamKey: 'bloc', size: 10, owner219: owner }
    );
    assert.equal(shEvent.ok, false);
    assert.match(shEvent.msg, /野生异色/);
    els.evtClose.click();
    state.save.adv.battle = null;
    // Active event/zone/tower/league blocks doSetTeam
    for (const flag of ['event', 'zone', 'tower', 'league']) {
      state.save.adv[flag] = true; syncStorage(true);
      const why = api.setTeamBlockWhy(state.save.adv);
      assert.ok(why.length > 0, flag + ' must block main party switch');
      state.save.adv[flag] = false;
    }
    syncStorage(true);
    stats.battleChecks += 6;

    // 6.4 emptyRaidGo555 rejects populated / done / run / lock raid cards (never misreads start button as empty edit)
    const card = rt.doc.createElement('div'); card.className = 'rc-det';
    const editArea = rt.doc.createElement('div'); editArea.dataset.raidEdit = 'johto';
    const goBtn = rt.doc.createElement('button'); goBtn.dataset.raidGo = 'johto';
    card.append(editArea, goBtn);
    assert.equal(api.emptyRaidGo555(goBtn), true, 'truly empty unlocked card allows emptyRaidGo555');
    const filledMon = rt.doc.createElement('span'); filledMon.className = 'rc-mon';
    editArea.append(filledMon);
    assert.equal(api.emptyRaidGo555(goBtn), false, 'populated raid card must NOT match emptyRaidGo555');
    filledMon.remove();
    for (const badCls of ['done', 'run', 'lock']) {
      card.classList.add(badCls);
      assert.equal(api.emptyRaidGo555(goBtn), false, badCls + ' card must NOT match emptyRaidGo555');
      card.classList.remove(badCls);
    }
    stats.battleChecks += 5;

    // 6.5 Cancelled gesture sends pointercancel to [-10000,-10000] even when #evt-go sits adjacent to slot 0
    openMode('zone:150', 6, { start: ['m0', 'm1', 'm2', 'm3', 'm4', 'm5'] });
    els.evtGo._rect = { left: 10, top: 20, width: 32, height: 32 }; // overlapping slot 0 deliberately
    let cancelCoords = null;
    const recCancel = e => { cancelCoords = [e.clientX, e.clientY]; };
    rt.doc.addEventListener('pointercancel', recCancel, true);
    let c2 = 0;
    try {
      await ctx.PCTeamSwitch630.dragEl(els.evtPc.querySelector('.pc-cell'), els.evtTeam.children[0], {
        check: () => { if (++c2 === 2) throw Error('abort'); }
      });
    } catch {}
    rt.doc.removeEventListener('pointercancel', recCancel, true);
    assert.deepEqual(cancelCoords, [-10000, -10000], 'pointercancel must move far off-screen');
    els.evtClose.click();
    stats.battleChecks++;

    // 6.5b Rapid 30-cycle cancel/reopen stress with battle buttons mounted -> 0 accidental battle clicks
    for (let k = 0; k < 30; k++) {
      openMode(k % 2 === 0 ? 'candy' : 'bloc', k % 2 === 0 ? 6 : 10, { start: ['m0', 'm1'] });
      let hits = 0;
      state.onPointerDownHook = () => { if (++hits === 1) api.control20.interrupt('rapid-cancel-' + k); };
      await api.fillOpenPicker(
        els.picker, k % 2 === 0 ? 'candy' : 'bloc',
        monTeamObjects(Array.from({ length: k % 2 === 0 ? 6 : 10 }, (_, i) => 'm' + (10 + i))),
        () => els.picker.classList.contains('open'), [], owner
      );
      state.onPointerDownHook = null;
      els.evtClose.click();
    }
    assert.deepEqual(state.battleClicks, [], '30-cycle rapid cancel stress triggered battle click');
    stats.battleChecks += 30;

    // Neither the label nor the visual class is proof of a battle button.
    els.mapRoot.replaceChildren();
    const rg = rt.doc.createElement('button'); rg.className = 'rg open active'; rg.dataset.rg = 'kanto';
    const chL = rt.doc.createElement('div'); chL.className = 'mp-row sel'; chL.dataset.ch = 'L';
    const eliteView = rt.doc.createElement('button'); eliteView.className = 'on'; eliteView.dataset.lgView = 'elite';
    const lgTeamMpGo = rt.doc.createElement('button'); lgTeamMpGo.className = 'mp-go'; lgTeamMpGo.dataset.lgTeam = 'kanto';
    lgTeamMpGo.onclick = () => openMode('league:kanto', 6, { allowLend: true });
    const lgFight = rt.doc.createElement('button'); lgFight.dataset.league = 'kanto'; lgFight.dataset.tier = '1';
    els.mapRoot.append(rg, chL, eliteView, lgTeamMpGo, lgFight);
    els.tabMap.click();
    const pickLeague = () => api.openEventPicker('league:kanto', 6, { ctx: { from: 'league', region: 'kanto', tier: 1 }, check: () => {} });
    assert.equal(await pickLeague(), els.picker);
    assert.equal(els.picker.classList.contains('open'), true);
    els.evtClose.click();
    stats.battleChecks++;

    // Delegated clicks bubble up from an otherwise valid team editor.
    els.mapRoot.replaceChildren();
    const lgFightWrap = rt.doc.createElement('button'); lgFightWrap.dataset.league = 'kanto'; lgFightWrap.dataset.tier = '1';
    const lgTeamInsideFight = rt.doc.createElement('span'); lgTeamInsideFight.dataset.lgTeam = 'kanto';
    lgFightWrap.append(lgTeamInsideFight);
    els.mapRoot.append(rg, chL, eliteView, lgFightWrap);
    await assert.rejects(pickLeague(), /没有可用的安全编队入口/);
    assert.deepEqual(state.battleClicks, []);
    stats.battleChecks++;
    stats.suites++;
  }

  console.log('PASS SWITCH879', JSON.stringify(stats));
}

runAll().catch(err => {
  console.error('FAIL SWITCH879', err);
  process.exitCode = 1;
});
