/**
 * Poke'Catch Planner v4.0.0 — Global Native Pokémon Sprite Icon Helper (`mon-icon.js`)
 * Renders crisp native game Pokémon sprites (`assets/pokemon/[shiny/]<id>.png`) everywhere
 * Pokémon appear across native cards, HUD popovers, and Hi-Tech panel views.
 *
 * GUARANTEES:
 *   - Fixed `width` & `height` pixel dimensions -> ZERO Cumulative Layout Shift (CLS = 0)!
 *   - `loading="lazy"`, `decoding="async"`, `image-rendering: pixelated` -> ZERO main-thread lag!
 *   - Automatic fallback from special form ID -> base species ID -> inline SVG pixel Pokéball!
 */
(function (root, factory) {
  const slim = (typeof module === 'object' && module.exports) ? require('../core/save-slim.js') : root.PCP_SAVE_SLIM;
  const api = factory(slim, root);
  if (typeof module === 'object' && module.exports) module.exports = api;
  root.PCP_MON_ICON = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function (SLIM, root) {
  'use strict';

  const GAME_ASSET_ORIGIN = 'https://pokecatch-online.app';
  const FALLBACK_BALL_SVG =
    "data:image/svg+xml;utf8,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'%3E%3Ccircle cx='12' cy='12' r='9' fill='%23232c40' stroke='%238896b3' stroke-width='2'/%3E%3Cpath d='M3 12h18' stroke='%238896b3' stroke-width='2'/%3E%3Ccircle cx='12' cy='12' r='3' fill='%23eef2f9'/%3E%3C/svg%3E";

  let speciesNameMap = null;

  function setSpeciesMap(spMap) {
    if (spMap && typeof spMap === 'object') {
      speciesNameMap = spMap;
    }
  }

  function nameOf(id, fallback = null) {
    const n = +id || 0;
    if (speciesNameMap?.[n]?.n) return speciesNameMap[n].n;
    if (speciesNameMap?.[n] && typeof speciesNameMap[n] === 'string') return speciesNameMap[n];
    const base = SLIM?.baseOfId ? SLIM.baseOfId(n) : n;
    if (base !== n && speciesNameMap?.[base]?.n) return speciesNameMap[base].n;
    return fallback || `#${n}`;
  }

  function resolveAssetOrigin() {
    if (root?.location?.hostname === 'pokecatch-online.app') {
      return '';
    }
    return GAME_ASSET_ORIGIN;
  }

  function spriteUrl(id, shiny = false) {
    const cleanId = Math.max(1, Math.floor(+id || 1));
    const prefix = resolveAssetOrigin();
    return `${prefix}/assets/pokemon/${shiny ? 'shiny/' : ''}${cleanId}.png`;
  }

  function escapeAttr(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/"/g, '&quot;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
  }

  /**
   * Returns deterministic zero-CLS HTML string for a Pokémon sprite icon.
   */
  function renderIconHtml(id, opts = {}) {
    const numId = Math.max(1, Math.floor(+id || 1));
    const shiny = !!(opts.shiny || opts.s);
    const size = Math.max(16, Math.min(64, Math.floor(+(opts.size || 26))));
    const baseId = SLIM?.baseOfId ? SLIM.baseOfId(numId) : numId;
    const primarySrc = spriteUrl(numId, shiny);
    const baseSrc = baseId !== numId ? spriteUrl(baseId, shiny) : FALLBACK_BALL_SVG;
    const label = escapeAttr(opts.name || nameOf(numId));

    return (
      `<span class="pcp-mon-ic${shiny ? ' is-shiny' : ''}" style="width:${size}px;height:${size}px" title="${label}">` +
      `<img src="${escapeAttr(primarySrc)}" data-fallback="${escapeAttr(baseSrc)}" data-ball="${FALLBACK_BALL_SVG}" ` +
      `width="${size}" height="${size}" loading="lazy" decoding="async" alt="${label}">` +
      (shiny ? '<span class="pcp-sh-star" aria-hidden="true">✦</span>' : '') +
      `</span>`
    );
  }

  /**
   * Returns compact icon + name + level/rank/friend chip HTML used across lineups & forecasts.
   */
  function renderMonChipHtml(mon, opts = {}) {
    if (!mon) return '';
    const id = +(mon.id ?? mon.i ?? 1);
    const shiny = !!(mon.shiny || mon.s);
    const lv = mon.level ?? mon.l;
    const rk = mon.rank ?? mon.r;
    const borrowed = !!mon.borrowed;
    const nm = escapeAttr(mon.name || nameOf(id));
    const size = opts.size || 22;

    const metaParts = [];
    if (lv != null && opts.showLevel !== false) metaParts.push(`Lv${lv}`);
    if (rk > 0 && opts.showRank !== false) metaParts.push(`${rk}阶`);
    if (borrowed && mon.friendName) {
      const bonusPct = mon.statMult > 1
        ? `×${Number(mon.statMult).toFixed(2)}`
        : mon.lootBonus > 0
        ? `+${Math.round(mon.lootBonus * 100)}%`
        : '';
      metaParts.push(`友:${escapeAttr(mon.friendName)}${bonusPct}`);
    } else if (mon.npc) {
      metaParts.push('NPC');
    }

    return (
      `<span class="pcp-mon-chip${borrowed ? ' is-friend' : ''}">` +
      renderIconHtml(id, { shiny, size, name: nm }) +
      `<span class="nm">${nm}</span>` +
      (metaParts.length ? `<span style="color:var(--pcp-text-secondary);font-size:10.5px">${metaParts.join('·')}</span>` : '') +
      `</span>`
    );
  }

  // Global capture-phase image fallback handler (CSP-compliant: zero inline `onerror=` needed!)
  if (typeof root?.document?.addEventListener === 'function' && !root.__PCP_ICON_FALLBACK_BOUND__) {
    root.__PCP_ICON_FALLBACK_BOUND__ = true;
    root.document.addEventListener('error', (ev) => {
      const img = ev?.target;
      if (!img || img.tagName !== 'IMG' || !img.closest?.('.pcp-mon-ic')) return;
      const fb = img.dataset.fallback;
      const ball = img.dataset.ball || FALLBACK_BALL_SVG;
      if (fb && img.src !== fb && img.dataset.triedFallback !== '1') {
        img.dataset.triedFallback = '1';
        img.src = fb;
      } else if (img.src !== ball) {
        img.src = ball;
      }
    }, true);
  }

  return Object.freeze({
    FALLBACK_BALL_SVG,
    setSpeciesMap,
    nameOf,
    spriteUrl,
    renderIconHtml,
    renderMonChipHtml
  });
});
