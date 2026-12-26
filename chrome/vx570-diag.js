/* Real-device 5-minute health/battery sampler & plain-Chinese automation diagnostics (VX570).
   Zero overhead when idle (0 timers, 0 observers). Strictly anonymized output (never includes saves, UIDs or emails). */
(function(G){
'use strict';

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
  let active = false, startAt = 0, timer = 0, raf = 0, po = null;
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
    longTasks = 0; longMaxMs = 0; longSumMs = 0;
    frames = 0; slowFrames = 0; lastFrame = 0;
    batStart = null; batEnd = null; charging = null;
    memStart = readHeapMB(); memEnd = memStart;
    readBattery().then(b => { if(b && active){ batStart = b.pct; batEnd = b.pct; charging = b.charging; notify(); } });
    try{
      if(typeof PerformanceObserver === 'function'){
        po = new PerformanceObserver(list => {
          if(!active) return;
          for(const e of list.getEntries()){
            if(e.duration >= 50){
              longTasks++;
              longSumMs += e.duration;
              if(e.duration > longMaxMs) longMaxMs = e.duration;
            }
          }
        });
        po.observe({ entryTypes: ['longtask'] });
      }
    }catch(_){ po = null; }
    if(typeof requestAnimationFrame === 'function') raf = requestAnimationFrame(frameTick);
    timer = setTimeout(() => stop(), durationMs);
    notify();
    return status();
  }

  function stop(){
    if(!active) return status();
    active = false;
    if(timer){ clearTimeout(timer); timer = 0; }
    if(raf && typeof cancelAnimationFrame === 'function'){ cancelAnimationFrame(raf); raf = 0; }
    if(po){ try{ po.disconnect(); }catch(_){} po = null; }
    memEnd = readHeapMB();
    readBattery().then(b => { if(b){ batEnd = b.pct; charging = b.charging; } notify(); });
    notify();
    return status();
  }

  function status(){
    const elapsedMs = startAt ? Math.max(0, (active ? Date.now() : Date.now()) - startAt) : 0;
    const elapsedSec = Math.round(elapsedMs / 1000);
    const fps = frames > 1 && elapsedMs > 500 ? +(frames * 1000 / Math.min(elapsedMs, durationMs)).toFixed(1) : null;
    const batDelta = batStart != null && batEnd != null ? batStart - batEnd : null;
    return {
      active,
      durationSec: Math.round(durationMs / 1000),
      elapsedSec,
      longTasks,
      longMaxMs: Math.round(longMaxMs),
      longSumMs: Math.round(longSumMs),
      frames,
      slowFrames,
      fps,
      batStart,
      batEnd,
      batDelta,
      charging,
      memStart,
      memEnd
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
      sec: s.elapsedSec,
      lt: s.longTasks,
      ltMax: s.longMaxMs,
      ltSum: s.longSumMs,
      slowF: s.slowFrames,
      fps: s.fps,
      bat: s.batStart != null ? `${s.batStart}->${s.batEnd}%${s.charging ? '(chg)' : ''}` : 'N/A',
      heapMB: s.memStart != null ? `${s.memStart}->${s.memEnd}` : 'N/A',
      reason: meta.reason ? explainReason(meta.reason).title : 'ok'
    };
    return 'PCP-DIAG-570 ' + JSON.stringify(env);
  }

  return {
    start,
    stop,
    status,
    formatReport,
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
})(typeof globalThis !== 'undefined' ? globalThis : self);
