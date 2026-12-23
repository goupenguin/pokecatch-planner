/**
 * Poke'Catch Planner v4.0.0 — Persistent Classic Workbench (`legacy-app.js`)
 * Provides classic multi-table reference & box/graduation explorer inside `legacy.html`
 * or inline floating container without EVER auto-closing when the player switches game screens!
 */
(function (root) {
  'use strict';

  let hostEl = null;
  let tab = 'dex';
  let dataCache = { blocGrad: null, candyAvg: null, ugGrad: null, species: null };

  const LEGACY_TABS = [
    { id: 'dex', label: '图鉴与盒子缺口' },
    { id: 'bloc16', label: '16首领方块全表' },
    { id: 'candy18', label: '18属性糖厂毕业' },
    { id: 'ug6', label: '地下6地貌毕业' }
  ];

  function requestWorker(action, payload = {}) {
    const ext = root.browser || root.chrome;
    const A = root.PCP_ACTIONS;
    if (root.PCP_V4?.requestCompute) return root.PCP_V4.requestCompute(action, payload);
    if (ext?.runtime?.sendMessage && A) {
      const req = A.createRequest(action, payload);
      return new Promise((resolve) => {
        ext.runtime.sendMessage(req, res => resolve(res || null));
      });
    }
    return Promise.resolve(null);
  }

  async function ensureLoaded() {
    const A = root.PCP_ACTIONS?.ACTIONS;
    if (!dataCache.species) {
      try {
        const url = root.chrome?.runtime?.getURL ? root.chrome.runtime.getURL('data/species.json') : '../data/species.json';
        const r = await fetch(url);
        if (r.ok) {
          dataCache.species = await r.json();
          root.PCP_MON_ICON?.setSpeciesMap?.(dataCache.species?.sp);
        }
      } catch (_) {}
    }
    if (A && !dataCache.blocGrad) {
      const [b, c, u] = await Promise.all([
        requestWorker(A.COMPUTE_BLOC_GRAD, { scope: 'obtainable' }),
        requestWorker(A.COMPUTE_CANDY_AVG, { maxDex: 721, scope: 'obtainable' }),
        requestWorker(A.COMPUTE_UG_SOLVE, { graduation: true, scope: 'obtainable' })
      ]);
      dataCache.blocGrad = b?.result || null;
      dataCache.candyAvg = c?.result || null;
      dataCache.ugGrad = u?.result || null;
    }
    render();
  }

  function readSnap() {
    try {
      const raw = root.localStorage?.getItem('gachamon-save-v1');
      if (raw && root.PCP_SAVE_SLIM?.slimFromRaw) return root.PCP_SAVE_SLIM.slimFromRaw(raw);
    } catch (_) {}
    return root.PCP_V4?.getSnapshot?.() || null;
  }

  function render() {
    if (!hostEl) return;
    const ic = root.PCP_MON_ICON;
    const snap = readSnap();
    const nav = LEGACY_TABS.map(t =>
      `<button type="button" class="pcp-seg-btn${tab === t.id ? ' active' : ''}" data-leg-tab="${t.id}">${t.label}</button>`
    ).join('');

    let content = '';
    if (tab === 'dex') {
      const spMap = dataCache.species?.sp || {};
      const allIds = Object.keys(spMap).map(Number).filter(id => id > 0 && id <= 721).sort((a, b) => a - b);
      const caught = new Set(snap?.dexCaught || []);
      const shiny = new Set(snap?.dexShiny || []);
      const missingNormal = allIds.filter(id => !caught.has(id));
      const missingShiny = allIds.filter(id => !shiny.has(id));
      content =
        `<section class="pcp-card">` +
        `<div class="pcp-card-hd"><span class="pcp-card-title">全国图鉴 #1–#721 收集总表</span>` +
        `<span class="pcp-badge-em">普通 ${caught.size}/${allIds.length || 721} · 异色 ${shiny.size}/${allIds.length || 721}</span></div>` +
        `<div style="font-size:11.5px;margin-bottom:6px;color:var(--pcp-text-secondary)">未捕获普通 (${missingNormal.length})：</div>` +
        `<div class="pcp-lineup-wrap">${missingNormal.slice(0, 36).map(id => ic ? ic.renderMonChipHtml({ id, name: ic.nameOf(id) }, { showLevel: false }) : `#${id}`).join('') || '🎉 普通全国图鉴已全齐！'}</div>` +
        `<div style="font-size:11.5px;margin:8px 0 6px;color:var(--pcp-text-secondary)">未拥有异色前36项 (${missingShiny.length})：</div>` +
        `<div class="pcp-lineup-wrap">${missingShiny.slice(0, 36).map(id => ic ? ic.renderMonChipHtml({ id, shiny: true, name: ic.nameOf(id) }, { showLevel: false }) : `#${id}`).join('') || '🎉 异色全国图鉴已全齐！'}</div>` +
        `</section>`;
    } else if (tab === 'bloc16') {
      const rows = (dataCache.blocGrad?.bosses || []).map(b =>
        `<tr><td>${ic ? ic.renderIconHtml(b.bossId, false, 22) : ''} <b>${ic ? ic.nameOf(b.bossId) : '#' + b.bossId}</b></td>` +
        `<td>${b.bestTeam?.stepLabel || ''}</td>` +
        `<td><div class="pcp-lineup-wrap">${(b.bestTeam?.ids || []).map(id => ic ? ic.renderIconHtml(id, true, 20) : id).join('')}</div></td></tr>`
      ).join('');
      content = `<section class="pcp-card"><table class="pcp-table"><thead><tr><th>首领</th><th>毕业阶段</th><th>10人毕业队</th></tr></thead><tbody>${rows || '<tr><td colspan="3">加载中…</td></tr>'}</tbody></table></section>`;
    } else if (tab === 'candy18') {
      const typesObj = dataCache.candyAvg?.types || {};
      const rows = Object.values(typesObj).filter(Boolean).map(t =>
        `<tr><td><b>${t.typeZh || t.type}</b></td><td style="color:var(--pcp-accent-emerald)">${t.avgFloor} 层</td>` +
        `<td><div class="pcp-lineup-wrap">${(t.ids || t.team?.map(x => x.id) || []).map(id => ic ? ic.renderIconHtml(id, true, 20) : id).join('')}</div></td></tr>`
      ).join('');
      content = `<section class="pcp-card"><table class="pcp-table"><thead><tr><th>属性</th><th>平均层数</th><th>6人毕业队</th></tr></thead><tbody>${rows || '<tr><td colspan="3">加载中…</td></tr>'}</tbody></table></section>`;
    } else {
      const biomes = dataCache.ugGrad?.biomes || dataCache.ugGrad || {};
      const rows = Object.entries(biomes).filter(([, v]) => v && typeof v === 'object' && (v.ids || v.team)).map(([k, v]) =>
        `<tr><td><b>${v.biomeZh || k}</b></td><td style="color:var(--pcp-accent-emerald)">${Math.round(v.expectedFloor || v.floor || 0)} 层</td>` +
        `<td><div class="pcp-lineup-wrap">${(v.ids || v.team?.map(x => x.id) || []).map(id => ic ? ic.renderIconHtml(id, true, 20) : id).join('')}</div></td></tr>`
      ).join('');
      content = `<section class="pcp-card"><table class="pcp-table"><thead><tr><th>地貌</th><th>预计层数</th><th>毕业三元组</th></tr></thead><tbody>${rows || '<tr><td colspan="3">加载中…</td></tr>'}</tbody></table></section>`;
    }

    hostEl.innerHTML =
      `<div class="pcp-app-shell" style="padding:8px">` +
      `<div class="pcp-topbar"><div class="pcp-seg-bar">${nav}</div></div>` +
      content +
      `</div>`;
  }

  function mountInline(el) {
    if (!el) return;
    hostEl = el;
    if (!el.dataset.bound) {
      el.dataset.bound = '1';
      el.addEventListener('click', (ev) => {
        const b = ev.target.closest?.('[data-leg-tab]');
        if (!b) return;
        tab = b.dataset.legTab;
        render();
      });
    }
    ensureLoaded();
  }

  if (root.document?.getElementById('pcp-legacy-root')) {
    mountInline(root.document.getElementById('pcp-legacy-root'));
  }

  root.PCP_LEGACY_V4 = Object.freeze({ version: '4.0.0', mountInline });
})(typeof globalThis !== 'undefined' ? globalThis : this);
