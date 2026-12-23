/**
 * Poke'Catch Planner v4.0.1 — auto team-switch on battle enter + pink/green frames
 * Pink (#ff4fd8) = recommended but not yet in the active party (旧版粉框).
 * Green (#3dff8a) = recommended and already in the active party (旧版绿框).
 */
(function (root) {
  'use strict';
  const LS_AUTO = 'pcp_v4_auto_team';
  let appliedForSig = '';
  let layerEl = null;
  let styleEl = null;

  function framesEnabled() {
    try { return root.localStorage.getItem(LS_AUTO) !== '0'; } catch (_) { return true; }
  }

  function ensureFrameStyles() {
    const doc = root.document;
    if (!doc) return;
    if (!styleEl || !styleEl.isConnected) {
      styleEl = doc.getElementById('pcp-frame-style');
      if (!styleEl) {
        styleEl = doc.createElement('style');
        styleEl.id = 'pcp-frame-style';
        (doc.head || doc.documentElement).appendChild(styleEl);
      }
    }
    styleEl.textContent =
      '[data-pcp=mark]{position:fixed;left:0;top:0;width:0;height:0;z-index:2147483600;pointer-events:none}' +
      '[data-pcp=mark] .pm-box{position:fixed;box-sizing:border-box;border-radius:10px;pointer-events:none;' +
      'border:3px solid #ff4fd8;box-shadow:0 0 0 2px #2a0a26,0 0 12px #ff4fd8cc;animation:pcpPulse 1.6s ease-in-out infinite}' +
      '[data-pcp=mark] .pm-box.in{border-color:#3dff8a;box-shadow:0 0 0 2px #06301a,0 0 10px #3dff8a99;animation:none}' +
      '[data-pcp=mark] .pm-n{position:absolute;left:-9px;top:-9px;width:22px;height:22px;border-radius:50%;' +
      'background:#ff4fd8;color:#fff;font:800 13px/22px sans-serif;text-align:center;box-shadow:0 1px 4px #000a;border:2px solid #fff}' +
      '[data-pcp=mark] .pm-box.in .pm-n{background:#1fb866}' +
      '@keyframes pcpPulse{0%,100%{box-shadow:0 0 0 2px #2a0a26,0 0 6px #ff4fd899}50%{box-shadow:0 0 0 2px #2a0a26,0 0 16px #ff4fd8}}' +
      '[data-pcp-frame="pink"]{outline:3px solid #ff4fd8;outline-offset:1px;border-radius:8px;box-shadow:0 0 10px #ff4fd899}' +
      '[data-pcp-frame="green"]{outline:3px solid #3dff8a;outline-offset:1px;border-radius:8px;box-shadow:0 0 8px #3dff8a99}';
  }

  function ensureLayer() {
    const doc = root.document;
    if (!doc) return null;
    if (layerEl && layerEl.isConnected) return layerEl;
    layerEl = doc.querySelector('[data-pcp="mark"]');
    if (!layerEl) {
      layerEl = doc.createElement('div');
      layerEl.setAttribute('data-pcp', 'mark');
      (doc.body || doc.documentElement).appendChild(layerEl);
    }
    return layerEl;
  }

  function findMonEls(uid) {
    const doc = root.document;
    if (!doc || !uid) return [];
    const u = String(uid);
    const sels = [
      '#evt-pc [data-uid="' + u + '"]',
      '#evt-pick [data-uid="' + u + '"]',
      '#evt-team [data-uid="' + u + '"]',
      '[data-uid="' + u + '"]',
      '[data-mon-uid="' + u + '"]',
      '[data-u="' + u + '"]',
      '.slot[data-id="' + u + '"]',
      '[data-pokemon="' + u + '"]'
    ];
    const out = [];
    const seen = new Set();
    for (const s of sels) {
      doc.querySelectorAll(s).forEach((el) => {
        if (seen.has(el)) return;
        seen.add(el);
        out.push(el);
      });
    }
    return out;
  }

  function clearMarks() {
    const doc = root.document;
    if (!doc) return;
    doc.querySelectorAll('[data-pcp-frame]').forEach((el) => el.removeAttribute('data-pcp-frame'));
    const layer = ensureLayer();
    if (layer) layer.innerHTML = '';
  }

  function isPickerVisible() {
    const doc = root.document;
    if (!doc) return false;
    const els = doc.querySelectorAll('#evt-pick.open, #modal-root.open #evt-pc');
    for (const el of els) {
      const cs = root.getComputedStyle ? root.getComputedStyle(el) : null;
      if (cs && (cs.display === 'none' || cs.visibility === 'hidden' || cs.opacity === '0')) continue;
      if (el.offsetParent === null && (!cs || cs.position !== 'fixed')) continue;
      const r = el.getBoundingClientRect();
      if (r && r.width > 40 && r.height > 40) return true;
    }
    return false;
  }

  function markFrames(list, teamUids, opts) {
    ensureFrameStyles();
    const doc = root.document;
    if (!doc || !Array.isArray(list)) return;
    if (!opts?.force && !isPickerVisible()) { clearMarks(); return; }
    const team = new Set((teamUids || []).map(String));
    clearMarks();
    const layer = ensureLayer();
    let order = 0;
    for (const row of list) {
      const uid = typeof row === 'string' ? row : row && row.uid;
      if (!uid) continue;
      order += 1;
      const inTeam = team.has(String(uid)) || (row && row.frame === 'green');
      const els = findMonEls(uid);
      for (const el of els) {
        el.setAttribute('data-pcp-frame', inTeam ? 'green' : 'pink');
        try {
          const r = el.getBoundingClientRect();
          if (!r || r.width < 4 || r.height < 4) continue;
          if (!layer) continue;
          const box = doc.createElement('div');
          box.className = 'pm-box' + (inTeam ? ' in' : '');
          Object.assign(box.style, {
            left: Math.round(r.left - 2) + 'px',
            top: Math.round(r.top - 2) + 'px',
            width: Math.round(r.width + 4) + 'px',
            height: Math.round(r.height + 4) + 'px'
          });
          const n = doc.createElement('span');
          n.className = 'pm-n';
          n.textContent = String(order);
          box.appendChild(n);
          layer.appendChild(box);
        } catch (_) {}
      }
    }
  }

  function detectBattleEnter(snap) {
    const doc = root.document;
    const picker =
      !!(doc && doc.querySelector &&
        doc.querySelector('#evt-pick.open, #evt-pick:not([hidden]), #modal-root.open #evt-pc, #evt-pc'));
    const text = ((doc && doc.body && doc.body.innerText) || '').slice(0, 4000);
    const ray = /裂空座|Rayquaza/i.test(text);
    const bossish =
      picker ||
      !!(doc && doc.querySelector &&
        doc.querySelector('#screen-boss.active, #screen-raid.active, #screen-adventure.active, #modal-root.open .boss')) ||
      !!(snap && ((snap.ev && snap.ev.boss) || snap.boss || snap.raid));
    const sig = [
      ray ? 'ray' : '',
      picker ? 'pick' : '',
      (snap && snap.ev && snap.ev.id) || (snap && snap.boss && snap.boss.id) || '',
      ((snap && snap.team) || []).join(',')
    ].join('|');
    return { active: bossish || ray, ray: ray, picker: picker, sig: sig };
  }

  function writeTeamToSave(uids) {
    try {
      if (typeof root.applyTeam === 'function') { root.applyTeam(uids); return 'applyTeam'; }
    } catch (_) {}
    try {
      if (root.PCC && typeof root.PCC.applyTeam === 'function') { root.PCC.applyTeam(uids); return 'PCC.applyTeam'; }
    } catch (_) {}
    try {
      if (typeof root.setTeam === 'function') { root.setTeam(uids); return 'setTeam'; }
    } catch (_) {}
    return null;
  }

  function clickFillButtons() {
    const doc = root.document;
    if (!doc) return false;
    const btn = doc.querySelector(
      '[data-pcp-act="apply-team"], [data-action="apply-team"], button[data-fill-team], button[data-ug-fill], .pcp-fill-team, .pm-tg'
    );
    if (btn) {
      try { btn.click(); return true; } catch (_) {}
    }
    return false;
  }


  function resolveRecommendedUids(snap) {
    const shared = root.PCP_NATIVE_CARDS?.getSharedState?.() || {};
    const inst = snap ? root.PCP_IDLE_SCHEDULER?.readInstantBundle?.(snap)?.bundle : null;
    const doc = root.document;
    const text = ((doc?.querySelector('#modal-root.open, #evt-pick, #screen-adventure.active, #screen-raid.active')?.innerText) || '').slice(0, 1000);
    let cand = null;
    if (/能量方块|Pokéblock|方块/i.test(text)) cand = shared.blocToday?.team || inst?.pokeblockToday?.team;
    else if (/糖果|Candy/i.test(text)) cand = shared.candyToday?.team || inst?.candyLight?.team;
    else if (/团体战|Raid|异色/i.test(text)) cand = shared.dailyRaid?.team || inst?.dailyRaid?.team;
    else cand = shared.ug?.team || inst?.underground?.team || shared.blocToday?.team || shared.candyToday?.team || shared.dailyRaid?.team;
    if (Array.isArray(cand) && cand.length) {
      return cand.map(x => String(typeof x === 'string' ? x : (x?.u ?? x?.uid ?? ''))).filter(Boolean).slice(0, 6);
    }
    // Fallback: pick top 6 highest level+rank mons from save so frames are always visible in picker/team
    if (snap && Array.isArray(snap.mons) && snap.mons.length) {
      return [...snap.mons]
        .sort((a, b) => ((b.r || 0) * 100 + (b.l || 1)) - ((a.r || 0) * 100 + (a.l || 1)))
        .slice(0, 6)
        .map(m => String(m.u));
    }
    return [];
  }

  function autoPickMissingInDom(uids, teamUids) {
    const doc = root.document;
    if (!doc || !doc.querySelector('#evt-pick, #evt-pc')) return false;
    const inSet = new Set((teamUids || []).map(String));
    let clicked = 0;
    for (const uid of uids) {
      if (inSet.has(String(uid))) continue;
      const el = doc.querySelector('#evt-pc [data-uid="' + uid + '"], #evt-pick [data-uid="' + uid + '"], #evt-pc [data-u="' + uid + '"]');
      if (el) {
        try { el.click(); clicked++; } catch (_) {}
      }
    }
    return clicked > 0;
  }

  function tryAutoSwitch(snap, recommendUids) {
    if (!framesEnabled()) return { switched: false, reason: 'disabled' };
    const det = detectBattleEnter(snap);
    if (!det.active) return { switched: false, reason: 'idle' };
    const rawUids = (Array.isArray(recommendUids) && recommendUids.length) ? recommendUids : resolveRecommendedUids(snap);
    const uids = rawUids.map(String).filter(Boolean);
    if (!uids.length) return { switched: false, reason: 'empty' };
    if (det.sig && det.sig === appliedForSig) return { switched: false, reason: 'already' };
    markFrames(uids.map((uid) => ({ uid: uid })), (snap && snap.team) || []);
    let how = writeTeamToSave(uids);
    if (!how) how = clickFillButtons() ? 'click-fill' : (autoPickMissingInDom(uids, (snap && snap.team) || []) ? 'dom-pick' : null);
    if (how) appliedForSig = det.sig;
    return { switched: !!how, reason: how || 'marked-only', sig: det.sig };
  }

  function initAutoTeamFrames() {
    ensureFrameStyles();
    const doc = root.document;
    if (!doc || doc.documentElement?.dataset?.pcpFramesInit) return;
    doc.documentElement.dataset.pcpFramesInit = '1';
    const kick = () => {
      try {
        const snap = root.PCP_V4?.getSnapshot?.() || null;
        tick(snap, null);
      } catch (_) {}
    };
    doc.addEventListener('click', () => setTimeout(kick, 50), true);
    try {
      new MutationObserver(() => setTimeout(kick, 80)).observe(doc.documentElement, { childList: true, subtree: true });
    } catch (_) {}
    setTimeout(kick, 600);
  }

  function tick(snap, recommendUids) {
    const det = detectBattleEnter(snap);
    if (!det.active) {
      if (appliedForSig) {
        appliedForSig = '';
        clearMarks();
      }
      return { active: false };
    }
    markFrames((recommendUids || []).map((uid) => (typeof uid === 'string' ? { uid: uid } : uid)), (snap && snap.team) || []);
    return tryAutoSwitch(snap, (recommendUids || []).map((u) => (typeof u === 'string' ? u : u && u.uid)).filter(Boolean));
  }

  root.PCP_AUTO_TEAM_FRAMES = Object.freeze({
    framesEnabled: framesEnabled,
    markFrames: markFrames,
    clearMarks: clearMarks,
    detectBattleEnter: detectBattleEnter,
    tryAutoSwitch: tryAutoSwitch,
    tick: tick,
    ensureFrameStyles: ensureFrameStyles,
    initAutoTeamFrames: initAutoTeamFrames,
    version: '4.0.1'
  });
})(typeof globalThis !== 'undefined' ? globalThis : this);
