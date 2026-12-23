/**
 * Poke'Catch Planner v4.0.1 — Today’s Candy / Pokéblock topic resolver
 * Sources (in order): in-memory cache → DOM scrape (3.0.15 parity) → supabase day JSON → localStorage cache.
 * Attaches onto slim snapshots as `serverDaily` so cultivation / forecast never fall back to 一般/水.
 */
(function (root) {
  'use strict';

  const LS_KEY = 'pcp_v4_day_topics';
  const SUPABASE_DAY = 'https://qglircqqrtgdvxawisoz.supabase.co/storage/v1/object/public/day/';
  const CANDY_TYPES = Object.freeze([
    'normal', 'fire', 'water', 'grass', 'electric', 'ice', 'fighting', 'poison',
    'ground', 'flying', 'psychic', 'bug', 'rock', 'ghost', 'dragon', 'dark', 'steel', 'fairy'
  ]);
  const CANDY_TYPE_ZH = Object.freeze({
    normal: '一般', fire: '火', water: '水', grass: '草', electric: '电', ice: '冰',
    fighting: '格斗', poison: '毒', ground: '地面', flying: '飞行', psychic: '超能力',
    bug: '虫', rock: '岩石', ghost: '幽灵', dragon: '龙', dark: '恶', steel: '钢', fairy: '妖精'
  });
  const TASTES = Object.freeze(['atk', 'spa', 'def', 'spd', 'spe', 'all']);

  let mem = null;
  let inflight = null;

  function parisDate(ts) {
    try {
      if (root.PCP_RNG?.parisDate) return root.PCP_RNG.parisDate(ts);
    } catch (_) {}
    const d = new Date(ts || Date.now());
    // Europe/Paris calendar day approximation via locale (good enough for topic keying)
    return new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Paris', year: 'numeric', month: '2-digit', day: '2-digit' }).format(d);
  }

  function readCache(day) {
    try {
      const raw = root.localStorage?.getItem(LS_KEY);
      if (!raw) return null;
      const j = JSON.parse(raw);
      if (j && j.day === day) return j;
    } catch (_) {}
    return null;
  }

  function writeCache(payload) {
    try {
      root.localStorage?.setItem(LS_KEY, JSON.stringify(payload));
    } catch (_) {}
  }

  function scrapeDom(day) {
    const doc = root.document;
    if (!doc) return null;
    const out = { day };
    try {
      const typeEl = doc.querySelector(
        '.cr-type .type[data-type], .cr-hero .type[data-type], [data-raid-page=candy] .type[data-type], .rh-hb.candy .type[data-type]'
      );
      const ty = typeEl?.dataset?.type;
      if (ty && CANDY_TYPES.includes(ty)) out.candyToday = ty;

      const im = doc.querySelector('.bb-boss img[src]');
      if (im) {
        const m = /\/(\d+)\.(?:gif|png)/.exec(im.getAttribute('src') || '');
        const id = m && +m[1];
        if (id) {
          const ch = doc.querySelector('.bb-chip');
          let taste = null;
          if (ch) {
            const TM = { spicy: 'atk', sour: 'def', dry: 'spa', bitter: 'spd', sweet: 'spe' };
            const im2 = ch.querySelector('img');
            const mm = /taste-(spicy|sour|dry|bitter|sweet)/.exec((im2 && im2.getAttribute('src')) || '');
            if (/所有颜色|Toutes les couleurs|All colors/i.test(ch.textContent || '')) taste = 'all';
            else if (mm) taste = TM[mm[1]];
          }
          out.blocToday = { boss: id, taste: taste || 'atk' };
        }
      }
    } catch (_) {}
    if (!out.candyToday && !out.blocToday) return null;
    return out;
  }

  function normalizeDayJson(data, day) {
    if (!data || data.day !== day) return null;
    const out = { day, source: 'supabase' };
    const c = data.candy;
    if (c && c.day === day && CANDY_TYPES.includes(c.type)) out.candyToday = c.type;
    const b = data.bloc;
    if (b && b.day === day && Number.isFinite(+b.boss)) {
      const taste = TASTES.includes(b.taste) ? b.taste : 'atk';
      out.blocToday = { boss: +b.boss, taste };
    }
    if (data.raids?.days?.[day]) out.raidsToday = data.raids.days[day];
    if (data.megaNext) out.megaNext = data.megaNext;
    else if (data.mega) out.megaNext = data.mega;
    return out.candyToday || out.blocToday ? out : null;
  }

  async function fetchSupabase(day) {
    const ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
    const timer = ctrl ? setTimeout(() => ctrl.abort(), 8000) : null;
    try {
      const r = await fetch(SUPABASE_DAY + day + '.json', {
        credentials: 'omit',
        referrerPolicy: 'no-referrer',
        signal: ctrl?.signal
      });
      if (!r.ok) return null;
      const data = await r.json();
      return normalizeDayJson(data, day);
    } catch (_) {
      return null;
    } finally {
      if (timer) clearTimeout(timer);
    }
  }

  function mergeTopics(...parts) {
    const day = parts.find((p) => p && p.day)?.day || parisDate();
    const out = { day };
    for (const p of parts) {
      if (!p || p.day !== day) continue;
      if (p.candyToday && CANDY_TYPES.includes(p.candyToday)) out.candyToday = p.candyToday;
      if (p.blocToday && Number.isFinite(+p.blocToday.boss)) {
        out.blocToday = {
          boss: +p.blocToday.boss,
          taste: TASTES.includes(p.blocToday.taste) ? p.blocToday.taste : (out.blocToday?.taste || 'atk')
        };
      }
      if (p.raidsToday) out.raidsToday = p.raidsToday;
      if (p.megaNext) out.megaNext = p.megaNext;
      if (p.source) out.source = p.source;
    }
    return out;
  }

  function getServerDaily(snap) {
    const day = snap?.today || parisDate();
    if (mem && mem.day === day) return mem;
    const cached = readCache(day);
    if (cached) {
      mem = cached;
      return mem;
    }
    const scraped = scrapeDom(day);
    if (scraped) {
      mem = mergeTopics(scraped);
      writeCache(mem);
      return mem;
    }
    return snap?.serverDaily && snap.serverDaily.day === day ? snap.serverDaily : null;
  }

  async function ensureDayTopics(snap) {
    const day = snap?.today || parisDate();
    const scraped = scrapeDom(day);
    const cached = readCache(day);
    let cur = mergeTopics(mem, cached, scraped, snap?.serverDaily);
    if (cur.candyToday && cur.blocToday) {
      mem = cur;
      writeCache(mem);
      return mem;
    }
    if (inflight && inflight.day === day) return inflight.promise;
    const promise = fetchSupabase(day).then((remote) => {
      mem = mergeTopics(cur, remote, scrapeDom(day));
      if (mem.candyToday || mem.blocToday) writeCache(mem);
      return mem;
    }).finally(() => {
      if (inflight && inflight.day === day) inflight = null;
    });
    inflight = { day, promise };
    return promise;
  }

  function attachToSnapshot(snap) {
    if (!snap) return snap;
    const daily = getServerDaily(snap);
    if (!daily) return snap;
    snap.serverDaily = Object.assign({}, snap.serverDaily || {}, daily);
    return snap;
  }

  // Light DOM watcher so opening Candy / Pokéblock pages updates topics without a full refetch.
  function initDomScanner() {
    const doc = root.document;
    if (!doc || doc.documentElement?.dataset?.pcpDayScan) return;
    doc.documentElement.dataset.pcpDayScan = '1';
    let t = 0;
    const kick = () => {
      clearTimeout(t);
      t = setTimeout(() => {
        const day = parisDate();
        const scraped = scrapeDom(day);
        if (!scraped) return;
        mem = mergeTopics(mem, readCache(day), scraped);
        writeCache(mem);
      }, 400);
    };
    doc.addEventListener('click', kick, true);
    try {
      new MutationObserver(kick).observe(doc.documentElement, { childList: true, subtree: true });
    } catch (_) {}
  }

  root.PCP_DAY_TOPICS = Object.freeze({
    version: '4.0.1',
    parisDate,
    getServerDaily,
    ensureDayTopics,
    attachToSnapshot,
    scrapeDom,
    initDomScanner,
    CANDY_TYPES,
    CANDY_TYPE_ZH
  });
})(typeof globalThis !== 'undefined' ? globalThis : this);
