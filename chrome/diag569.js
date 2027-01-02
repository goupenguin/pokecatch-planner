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
      // Only previously validated string literals can be in this map.
      const previous=lastSwallow.get(tag);
      if(!previous&&(typeof tag!=='string'||!/^[a-z][a-z0-9_.:-]{0,47}$/i.test(tag)||SENSITIVE_VAL.test(tag)))return;
      const now = Date.now();
      if(previous&&now>=previous.t&&now-previous.t<30000){
        if(tag.startsWith('ui.')&&previous.name===(errorNames.has(err?.name)?err.name:'Error'))
          previous.count=Math.min(9999,(previous.count||1)+1);
        return;
      }
      // Keep throttling even if an event has already left the 64-entry ring.
      for (const [key, entry] of lastSwallow) {
        if (now >= entry.t && now - entry.t < 30000) break;
        lastSwallow.delete(key);
      }
      if (lastSwallow.size >= 256) return;
      const name = err?.name;
      const entry={ t: now, tag, name: errorNames.has(name) ? name : 'Error' };
      lastSwallow.set(tag,entry);
      if (swallowed.length >= 64) swallowed.shift();
      swallowed.push(entry);
    } catch { /* Reporting must never disrupt the original fallback. */ }
  }
  const perfStats = { longTasks: 0, maxLongTaskMs: 0, workerCalls: 0, maxWorkerMs: 0 };
  let observerStarted = false;

  const SENSITIVE_KEY = /seed|trainer|uid|save|token|secret|password|auth|cookie|bearer|email|friend|nick|owner|chat|private|raw|account/i;
  const SENSITIVE_VAL = /(?:f:[a-z0-9_-]+:[a-z0-9_-]+|gachamon-save|[A-Za-z]:\\Users\\|\/Users\/|\/home\/|@[a-z0-9.-]+\.[a-z]{2,}|eyJ[A-Za-z0-9_-]{12,}|[a-f0-9]{40,})/i;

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

  // Values sent to a report or to the panel must be built from known labels.
  // Keep this list independent of the name or message supplied by an exception.
  const sourceFiles = 'combat-core569.js cf.js reminders.js glue.js diag569.js planner-store569.js core.js panel-data.js sync-targets.js legend-pace.js pichu.js pension-view.js pen-fun.js outcomes.js wild-panel.js calc.js bloc.js tower.js graduation403.js grad-view403.js endgame-view565.js view140.js compute.js cache.js giant.js decisions.js farm150.js idle416.js raid417.js vx570-ui.js boss-calc584.js mega-shiny-guide630.js elite-earnings.js app.js report669.js'.split(' ');
  let reportTags;
  function publicTag(tag) {
    if (typeof tag !== 'string' || tag.length > 48) return 'other';
    const match = /^ui\.(?:load\.)?([a-z0-9-]+\.js)(?::[1-9]\d{0,5})?$/.exec(tag);
    if (match && sourceFiles.includes(match[1])) return tag;
    if (!reportTags) reportTags = new Set((
      'berry.read berry.write bloc.cache.read bloc.cache.write bloc.init bloc.render bloc.stop boost.set '+
      'boost.write boss.daily boss.friends.bridge boss.friends.post boss.friends.prefs boss.load '+
      'boss.loanCompare boss.mode boss.priority boss.recommend boss.render boss.sizes boss.tiers bridge.inspect '+
      'bridge.origin bridge.panel bridge.ping bridge.raid bridge.reset bridge.story bridge.summary bridge.sync '+
      'bridge.team casino.read casino.write clipboard.write copy.focus daily.read daily.write diag.download '+
      'doc:change doc:click doc:input doc:submit doc:toggle duel.spawn event.retry factory.ask factory.listen '+
      'factory.read factory.refresh factory.render factory.resume factory.select factory.send farm.lines '+
      'farm.tick filter.read filter.write friend.bind friend.bridge friend.cancel friend.close friend.list '+
      'friend.loaded friend.loan.extra friend.loan.stop friend.loan.warm friend.page friend.read friend.release '+
      'friend.reply584 friend.request584 friend.stop game.cleanup game.observer game.owner game.perf '+
      'game.reinject game.visibility giant.read giant.write grad.cache.load grad.cache.remove grad.cache.save '+
      'grad.checkpoint.read grad.proof.read hud.compact hud.compact.store hud.dismiss hud.fold hud.footer '+
      'hud.health hud.keep hud.layout hud.lock hud.mini hud.mini.store hud.notice hud.paint hud.pause '+
      'hud.pointer hud.read hud.refresh hud.reminder hud.reset hud.store hud.sync hud.warning hud.wild hud.write '+
      'hunt.panel hunt.store idle.boss.read idle.boss.store idle.invest.read idle.invest.store idle.market.read '+
      'idle.market.store idle.recall idle.restore idle.return idle.route idle.route.read idle.route.store '+
      'idle.store idle.tower.store idle.travel index.decode job.stop level.history lock.alert lock.bridge '+
      'lock.changed lock.check lock.commit lock.dismiss lock.fast lock.hud lock.listen lock.notice '+
      'lock.notice.changed lock.notice.clear lock.notice.store lock.notice.sync lock.panel lock.pauseReset '+
      'lock.queue lock.read lock.receive lock.recheck lock.refresh lock.request lock.restore lock.retry '+
      'lock.subscribe lock.sync lock.takeover lock.write log.xp mega.bridge mega.sync mega.write memo.clear '+
      'memo.read memo.write mode.read mode.set mode.sync mode.write name.read news.read news.request news.sync '+
      'night.read night.write notice.bridge notice.clear notice.read notice.receive notice.restore notice.sync '+
      'notify order.read order.write pair.now pair.read pair.write panel.animate panel.close panel.diagnosis '+
      'panel.layout panel.media panel.mega panel.open panel.partial panel.pref panel.refresh panel.rem '+
      'panel.restore panel.test panel.upgrade pause.local pause.read pause.stop pause.store pilot.read '+
      'pilot.tick pref.read pref.restore pref.write queue.read queue.write raid.history raid.load.read '+
      'raid.load.store raid.sim rare.read rare.write render.clock render.priority render.tiers replay.spawn '+
      'replay.write reserve.write reset.close reset.disconnect reset.finish reset.map reset.observe '+
      'reset.progress reset.queue reset.reply reset.save reset.subscribe save.backup save.broadcast save.changed '+
      'save.continue save.eggServer save.fallback save.listen save.pace save.post save.read save.subscribe '+
      'save.terminate save.worker skill.clear skill.send skill.spawn skill.write snap.tiers snap.write '+
      'snipe.listen snipe.read snipe.sync story.send story.spawn style.read sync.local tab.jump tab.message '+
      'tab.scroll tab.team tab.url taste.write team.cleanup team.find team.order team.receipt team.refresh '+
      'team.reply team.save team.scroll team.search team.species team.sync team.unexpected team.window '+
      'theory.init theory.priority todo.render tower.ask tower.sync trade.forecast trade.pref trade.read '+
      'trade.write ug.audit ui.error ui.load ui.promise underground.cache underground.read update.retry '+
      'version.check version.listen version.read version.request wild.candy win:message worker.candy.close '+
      'worker.candy.connect worker.candy.post worker.candy.reply worker.disconnect worker.event worker.listener '+
      'worker.stop world.render'
    ).split(' '));
    return reportTags.has(tag) ? tag : 'other';
  }
  function publicErrors(rows=swallowed,limit=6) {
    if (!Array.isArray(rows)) return [];
    const now=Date.now(),out=[];
    for(const row of rows.slice(-limit)) {
      if(!row||typeof row!=='object')continue;
      const item={tag:publicTag(row.tag),name:errorNames.has(row.name)?row.name:'Error'};
      if(Number.isSafeInteger(row.t)&&row.t>0&&row.t<=now)item.t=row.t;
      if(item.tag.startsWith('ui.')&&Number.isInteger(row.count)&&row.count>1&&row.count<=9999)item.count=row.count;
      out.push(item);
    }
    return out;
  }
  function recent() {
    // Keep errors from generating the report itself out of the short message.
    return publicErrors(swallowed.filter(r=>r.tag!=='clipboard.write'&&r.tag!=='diag.download'));
  }
  function versionOf(meta={}) {
    try {
      const version=meta.version||(G.browser||G.chrome)?.runtime?.getManifest?.()?.version||G.PCP_VERSION;
      if(typeof version==='string'&&/^\d{1,5}(?:\.\d{1,5}){2,3}$/.test(version))return version;
    } catch { /* An extension may have been updated in this tab. */ }
    return 'unknown';
  }
  function shortReason(reason) {
    if(!reason)return 'ok';
    if(typeof reason!=='string')return 'unknown';
    const label=explainReason(reason).title;
    return Object.values(REASONS).some(r=>r.title===label)?label:'unknown';
  }
  function compactErrors(){
    return recent().map(r=>r.tag+' '+r.name+(r.count?' ×'+r.count:''));
  }
  function publicBundle(info={}) {
    const bundle=exportBundle({version:versionOf(info)});
    bundle.swallowed=publicErrors(swallowed,64);
    bundle.modules=Object.fromEntries(Object.entries(bundle.modules).map(([key,v])=>
      [key,typeof v==='string'&&/^\d+\.\d+\.\d+(?:-(?:combat|core|guard|store|combatCore|plannerStore|actionGuard)\d+)?$/i.test(v)?v:null]));
    // Only the fixed guard vocabulary is exported. Preserve durations, omit arbitrary payloads.
    bundle.events=events.map(({t,m,c,ms})=>({
      t,ms,m:m==='guard'||m==='worker'?m:'app',
      c:/^(?:(?:acquire|release|preempt):(?:wild-shiny|manual-takeover|account-switch|page-leave|ug-batch|boss-pick|candy-feed|casino-push|idle-precalc|preempted)|ugday)$/.test(c)?c:'other'
    }));
    return bundle;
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

  function environment() {
    const nav = G.navigator || {};
    const ua = String(nav.userAgent || '');
    return {
      mobile: /Android|Mobile|iPhone|iPad/i.test(ua),
      firefox: /Firefox|Gecko\//.test(ua),
      chromium: /Chrome|Chromium|Edg/.test(ua),
      viewport: typeof G.innerWidth === 'number' ? G.innerWidth + 'x' + G.innerHeight : 'headless',
      online: nav.onLine !== false
    };
  }

  function exportBundle(info = {}) {
    startObserver();
    const env=environment();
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
    publicBundle, recent, publicErrors, publicTag, versionOf, environment,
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
        v: versionOf(meta),
        vw: typeof window !== 'undefined' ? window.innerWidth : 0,
        vh: typeof window !== 'undefined' ? window.innerHeight : 0,
        dpr: typeof window !== 'undefined' ? +(window.devicePixelRatio || 1).toFixed(2) : 1,
        lite: typeof document !== 'undefined' ? document.documentElement?.hasAttribute?.('data-pcp-lite') : false,
        sec: s.elapsedSec, lt: s.longTasks, ltMax: s.longMaxMs, ltSum: s.longSumMs,
        slowF: s.slowFrames, fps: s.fps,
        bat: s.batStart != null ? `${s.batStart}->${s.batEnd}%${s.charging ? '(chg)' : ''}` : 'N/A',
        heapMB: s.memStart != null ? `${s.memStart}->${s.memEnd}` : 'N/A',
        reason: shortReason(meta.reason), issues: compactErrors()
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
      v: versionOf(meta),
      vw: typeof window !== 'undefined' ? window.innerWidth : 0,
      vh: typeof window !== 'undefined' ? window.innerHeight : 0,
      dpr: typeof window !== 'undefined' ? +(window.devicePixelRatio || 1).toFixed(2) : 1,
      online: typeof navigator !== 'undefined' ? navigator.onLine !== false : true,
      reason: shortReason(meta.reason), issues: compactErrors()
    };
    return 'PCP-DIAG-570 ' + JSON.stringify(env);
  }

  G.PCP_DIAG570 = { REASONS, explainReason, createSampler, buildAnonDiagCode };
  if(!G.__pcpSampler570) G.__pcpSampler570 = createSampler(300000);
  if (typeof module === 'object' && module.exports) module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : self);
