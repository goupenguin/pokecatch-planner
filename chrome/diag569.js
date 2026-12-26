/* Poke'Catch Planner 5.0 · Zero-Privacy One-Click Diagnostic Exporter (diag569)
 * Ring-buffer telemetry + Long Task observer with strict recursive PII scrubbing.
 * Never exports seeds, trainer IDs, raw saves, friend UIDs/names, tokens or local paths. */
(function (G) {
  'use strict';

  const MAX_EVENTS = 80;
  const events = [];
  // Only static call-site tags and known error classes. Messages and stacks
  // can contain the entire save, a URL or an account identifier.
  const swallowed = [], lastSwallow = new Map();
  const errorNames = new Set(['TypeError','RangeError','SyntaxError','ReferenceError','AbortError',
    'QuotaExceededError','SecurityError','DataCloneError','InvalidStateError','NetworkError','TimeoutError']);
  function swallow(tag, err) {
    try {
      if (typeof tag !== 'string' || !/^[a-z][a-z0-9_.:-]{0,47}$/i.test(tag) || SENSITIVE_VAL.test(tag)) return;
      const now = Date.now();
      if (now - lastSwallow.get(tag) < 30000) return;
      // Keep throttling even if an event has already left the 64-entry ring.
      for (const [key, at] of lastSwallow) {
        if (now - at < 30000) break;
        lastSwallow.delete(key);
      }
      if (lastSwallow.size >= 256) return;
      const name = err?.name;
      lastSwallow.set(tag, now);
      if (swallowed.length >= 64) swallowed.shift();
      swallowed.push({ t: now, tag, name: errorNames.has(name) ? name : 'Error' });
    } catch { /* Reporting must never disrupt the original fallback. */ }
  }
  const perfStats = { longTasks: 0, maxLongTaskMs: 0, workerCalls: 0, maxWorkerMs: 0 };
  let observerStarted = false;

  const SENSITIVE_KEY = /seed|trainer|uid|save|token|secret|password|auth|cookie|bearer|email|friend|nick|owner|chat|private|raw|account/i;
  const SENSITIVE_VAL = /(?:f:[a-z0-9_-]+:[a-z0-9_-]+|gachamon-save|[A-Za-z]:\\Users\\|\/Users\/|\/home\/|@gmail\.com|@outlook\.com|@qq\.com|eyJ[A-Za-z0-9_-]{12,}|[a-f0-9]{40,})/i;

  function sanitizeValue(val, depth = 0) {
    if (depth > 5) return '[depth]';
    if (val === null || val === undefined) return val;
    const t = typeof val;
    if (t === 'number') return Number.isFinite(val) ? Math.round(val * 100) / 100 : null;
    if (t === 'boolean') return val;
    if (t === 'string') {
      const s = val.slice(0, 160);
      return SENSITIVE_VAL.test(s) ? '[redacted]' : s;
    }
    if (Array.isArray(val)) return val.slice(0, 20).map(x => sanitizeValue(x, depth + 1));
    if (t === 'object') {
      const out = {};
      let n = 0;
      for (const [k, v] of Object.entries(val)) {
        if (n++ >= 24) break;
        if (SENSITIVE_KEY.test(k)) continue;
        out[k] = sanitizeValue(v, depth + 1);
      }
      return out;
    }
    return undefined;
  }

  function startObserver() {
    if (observerStarted) return;
    observerStarted = true;
    const onDur = dur => {
      if (dur >= 25) {
        perfStats.longTasks++;
        if (dur > perfStats.maxLongTaskMs) perfStats.maxLongTaskMs = Math.round(dur);
      }
    };
    // VX581: Prefer the single shared longtask observer hosted by render-mode.js.
    if (typeof G.PCP?.onLongTask581 === 'function') {
      G.PCP.onLongTask581(onDur);
      return;
    }
    if (typeof G.PerformanceObserver !== 'function') return;
    try {
      const obs = new G.PerformanceObserver(list => {
        for (const e of list.getEntries()) onDur(e.duration);
      });
      obs.observe({ entryTypes: ['longtask'] });
    } catch (_) {}
  }

  function record(mod, code, ms = 0, meta = null) {
    if (events.length >= MAX_EVENTS) events.shift();
    const dur = Number.isFinite(+ms) ? Math.round(+ms) : 0;
    if (mod === 'worker' && dur > 0) {
      perfStats.workerCalls++;
      if (dur > perfStats.maxWorkerMs) perfStats.maxWorkerMs = dur;
    }
    events.push({
      t: Math.floor(Date.now() / 1000),
      m: String(mod || 'app').slice(0, 20),
      c: String(code || '').slice(0, 48),
      ms: dur,
      ...(meta ? { d: sanitizeValue(meta, 0) } : {})
    });
  }

  function exportBundle(info = {}) {
    startObserver();
    const nav = G.navigator || {};
    const ua = String(nav.userAgent || '');
    const env = {
      mobile: /Android|Mobile|iPhone|iPad/i.test(ua),
      firefox: /Firefox|Gecko\//.test(ua),
      chromium: /Chrome|Chromium|Edg/.test(ua),
      viewport: typeof G.innerWidth === 'number' ? G.innerWidth + 'x' + G.innerHeight : 'headless',
      online: nav.onLine !== false
    };
    const bundle = {
      schema: '5.0.0-diag569',
      exportedAt: new Date().toISOString(),
      privacy: 'zero-pii-scrubbed',
      version: String(info.version || G.PCP_VERSION || '5.0.0'),
      modules: {
        combatCore: G.PCPCombatCore569?.VERSION || null,
        actionGuard: G.PCPActionGuard569?.VERSION || null,
        plannerStore: G.PCPStore569?.VERSION || null
      },
      env,
      perf: { ...perfStats },
      audit: info.audit ? sanitizeValue(info.audit, 0) : null,
      extra: info.extra ? sanitizeValue(info.extra, 0) : null,
      swallowed: swallowed.map(entry => ({ ...entry })),
      events: events.slice(-MAX_EVENTS)
    };
    return bundle;
  }

  function clear() {
    events.length = 0;
    swallowed.length = 0;
    lastSwallow.clear();
    perfStats.longTasks = 0;
    perfStats.maxLongTaskMs = 0;
    perfStats.workerCalls = 0;
    perfStats.maxWorkerMs = 0;
  }

  // VX581: Lazy longtask subscription — avoids spawning an idle PerformanceObserver on every page load.
  // Subscribes on demand when exportBundle() runs or if render-mode.js registers the shared hub.

  const api = Object.freeze({
    VERSION: '5.5.0-diag581',
    record,
    swallow,
    sanitize: sanitizeValue,
    exportBundle,
    clear,
    stats: () => ({ ...perfStats, buffered: events.length })
  });

  G.PCPDiag569 = api;
  G.PCPD = api;

  /* ---------- Consolidated Real-Device 5-min Sampler & Plain-Chinese Automation Diagnostics (PCP_DIAG570) ---------- */
  const REASONS = {
    manual: { title: '已暂停 · 手动接管冷却中', hint: '检测到你的手动操作，等待冷却结束后可继续，或点按钮立刻恢复。', tone: 'warn' },
    wild: { title: '让路中 · 野生异色优先保护', hint: '当前有临近异色狙击或野生异色保护生效，自动任务已礼让防止丢闪。', tone: 'info' },
    conflict: { title: '已停止 · 检测到存档冲突', hint: '多设备或后台存档状态不一致，已安全暂停所有自动操作，请核对最新存档。', tone: 'bad' },
    offline: { title: '等待中 · 网络已断开', hint: '当前离线，联机功能（好友借宠/交易/云同步）将在联网后自动恢复。', tone: 'warn' },
    hidden: { title: '休眠中 · 页面在后台', hint: '页面切到后台时自动停止非必要重绘与计算以省电，切回前台即恢复。', tone: 'muted' },
    withdraw: { title: '已中止 · 好友刚撤回借宠', hint: '选中的好友借宠已不可用，点「重排」将自动剔除该好友并重新合排。', tone: 'warn' },
    sync: { title: '等待中 · 游戏存档同步中', hint: '等待游戏落盘确认，防止基于过期快照误操作。', tone: 'info' },
    paused: { title: '已手动暂停', hint: '你已主动暂停规划器自动化，点击「继续」恢复。', tone: 'muted' },
    ok: { title: '运行正常', hint: '所有守卫与同步状态正常。', tone: 'ok' }
  };

  function explainReason(raw){
    if(!raw) return REASONS.ok;
    const s = String(raw);
    if(/手动|接管|manual/i.test(s)) return { ...REASONS.manual, raw: s };
    if(/异色|锁闪|狙击|shiny|wild/i.test(s)) return { ...REASONS.wild, raw: s };
    if(/冲突|conflict|换号|owner/i.test(s)) return { ...REASONS.conflict, raw: s };
    if(/离线|断网|offline|网络/i.test(s)) return { ...REASONS.offline, raw: s };
    if(/后台|隐藏|hidden/i.test(s)) return { ...REASONS.hidden, raw: s };
    if(/撤回|好友|借宠|withdraw|loan/i.test(s)) return { ...REASONS.withdraw, raw: s };
    if(/同步|落盘|sync|等待/i.test(s)) return { ...REASONS.sync, raw: s };
    if(/暂停|pause/i.test(s)) return { ...REASONS.paused, raw: s };
    return { title: s.slice(0, 48), hint: '如需排查，可复制脱敏诊断码反馈。', tone: 'info', raw: s };
  }

  function createSampler(durationMs = 300000){
    let active = false, startAt = 0, endAt = 0, timer = 0, raf = 0, po = null, unsubLt = null;
    let longTasks = 0, longMaxMs = 0, longSumMs = 0;
    let frames = 0, slowFrames = 0, lastFrame = 0;
    let batStart = null, batEnd = null, charging = null;
    let memStart = null, memEnd = null;
    let listeners = new Set();

    const notify = () => {
      const snap = status();
      for(const fn of listeners) try{ fn(snap); }catch(_){}
    };

    function readHeapMB(){
      try{
        const m = performance?.memory;
        return m && Number.isFinite(m.usedJSHeapSize) ? +(m.usedJSHeapSize / 1048576).toFixed(1) : null;
      }catch(_){ return null; }
    }

    async function readBattery(){
      try{
        if(typeof navigator?.getBattery !== 'function') return null;
        const b = await navigator.getBattery();
        if(!b || !Number.isFinite(b.level)) return null;
        return { pct: Math.round(b.level * 100), charging: !!b.charging };
      }catch(_){ return null; }
    }

    function frameTick(ts){
      if(!active) return;
      if(lastFrame){
        const dt = ts - lastFrame;
        frames++;
        if(dt > 25) slowFrames++;
      }
      lastFrame = ts;
      raf = requestAnimationFrame(frameTick);
    }

    function start(){
      if(active) return status();
      active = true;
      startAt = Date.now();
      endAt = 0;
      longTasks = 0; longMaxMs = 0; longSumMs = 0;
      frames = 0; slowFrames = 0; lastFrame = 0;
      batStart = null; batEnd = null; charging = null;
      memStart = readHeapMB(); memEnd = memStart;
      readBattery().then(b => { if(b && active){ batStart = b.pct; batEnd = b.pct; charging = b.charging; notify(); } });
      try{
        const onDur = dur => {
          if(!active) return;
          if(dur >= 50){
            longTasks++;
            longSumMs += dur;
            if(dur > longMaxMs) longMaxMs = dur;
          }
        };
        if(typeof G.PCP?.onLongTask581 === 'function'){
          unsubLt = G.PCP.onLongTask581(onDur);
        }else if(typeof PerformanceObserver === 'function'){
          po = new PerformanceObserver(list => {
            if(!active) return;
            for(const e of list.getEntries()) onDur(e.duration);
          });
          po.observe({ entryTypes: ['longtask'] });
        }
      }catch(_){ po = null; unsubLt = null; }
      if(typeof requestAnimationFrame === 'function') raf = requestAnimationFrame(frameTick);
      timer = setTimeout(() => stop(), durationMs);
      notify();
      return status();
    }

    function stop(){
      if(!active) return status();
      active = false;
      endAt = Date.now();
      if(timer){ clearTimeout(timer); timer = 0; }
      if(raf && typeof cancelAnimationFrame === 'function'){ cancelAnimationFrame(raf); raf = 0; }
      if(unsubLt){ try{ unsubLt(); }catch(_){} unsubLt = null; }
      if(po){ try{ po.disconnect(); }catch(_){} po = null; }
      memEnd = readHeapMB();
      readBattery().then(b => { if(b){ batEnd = b.pct; charging = b.charging; } notify(); });
      notify();
      return status();
    }

    function status(){
      const elapsedMs = startAt ? Math.max(0, (active ? Date.now() : (endAt || Date.now())) - startAt) : 0;
      const elapsedSec = Math.round(elapsedMs / 1000);
      const fps = frames > 1 && elapsedMs > 500 ? +(frames * 1000 / Math.min(elapsedMs, durationMs)).toFixed(1) : null;
      const batDelta = batStart != null && batEnd != null ? batStart - batEnd : null;
      return {
        active, durationSec: Math.round(durationMs / 1000), elapsedSec,
        longTasks, longMaxMs: Math.round(longMaxMs), longSumMs: Math.round(longSumMs),
        frames, slowFrames, fps, batStart, batEnd, batDelta, charging, memStart, memEnd
      };
    }

    function formatReport(meta = {}){
      const s = status();
      const env = {
        v: meta.version || (G.browser || G.chrome)?.runtime?.getManifest?.()?.version || 'unknown',
        vw: typeof window !== 'undefined' ? window.innerWidth : 0,
        vh: typeof window !== 'undefined' ? window.innerHeight : 0,
        dpr: typeof window !== 'undefined' ? +(window.devicePixelRatio || 1).toFixed(2) : 1,
        lite: typeof document !== 'undefined' ? document.documentElement?.hasAttribute?.('data-pcp-lite') : false,
        sec: s.elapsedSec, lt: s.longTasks, ltMax: s.longMaxMs, ltSum: s.longSumMs,
        slowF: s.slowFrames, fps: s.fps,
        bat: s.batStart != null ? `${s.batStart}->${s.batEnd}%${s.charging ? '(chg)' : ''}` : 'N/A',
        heapMB: s.memStart != null ? `${s.memStart}->${s.memEnd}` : 'N/A',
        reason: meta.reason ? explainReason(meta.reason).title : 'ok'
      };
      return 'PCP-DIAG-570 ' + JSON.stringify(env);
    }

    return {
      start, stop, status, formatReport,
      onChange(fn){ listeners.add(fn); return () => listeners.delete(fn); }
    };
  }

  function buildAnonDiagCode(meta = {}){
    const sampler = G.__pcpSampler570;
    if(sampler) return sampler.formatReport(meta);
    const env = {
      v: meta.version || (G.browser || G.chrome)?.runtime?.getManifest?.()?.version || 'unknown',
      vw: typeof window !== 'undefined' ? window.innerWidth : 0,
      vh: typeof window !== 'undefined' ? window.innerHeight : 0,
      dpr: typeof window !== 'undefined' ? +(window.devicePixelRatio || 1).toFixed(2) : 1,
      online: typeof navigator !== 'undefined' ? navigator.onLine !== false : true,
      tab: meta.tab || '',
      reason: meta.reason ? explainReason(meta.reason).title : 'ok',
      err: meta.error ? String(meta.error).replace(/f:[^:\s]+:[^:\s]+/g, 'f:MASKED').slice(0, 120) : ''
    };
    return 'PCP-DIAG-570 ' + JSON.stringify(env);
  }

  G.PCP_DIAG570 = { REASONS, explainReason, createSampler, buildAnonDiagCode };
  if(!G.__pcpSampler570) G.__pcpSampler570 = createSampler(300000);
  if (typeof module === 'object' && module.exports) module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : self);
