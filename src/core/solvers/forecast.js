/**
 * Poke'Catch Planner v4.0.0 — Honest Multi-Mode Deterministic Forecast, Weather Comparison,
 * Offline Boss Shiny Snipe Reroll, Hour-Keyed NPC Trade Forecast & Tiny `fixedRoll` Badges (`forecast.js`)
 *
 * STRICT PRNG AUDIT ACCURACY (Sections 6, 9.1, 14.1, 14.2, 17.2):
 *   1. Daily Shiny Raids: HONEST today + verified history ONLY (NEVER fabricates future 7-day Daily Shiny Raids!).
 *   2. Candy Factory & Pokéblock daily topics: Server-gated (`serverDaily`), forecasting future days ONLY if present in payload.
 *   3. `megaNext` preview: Surfaces next week's Mega Raid from server payload / rotation (e.g. `2026-12-29` Primal Groudon `73831`).
 *   4. Battle Tower 4-Week Forecast: 100% deterministic weekly dual-type themes (`Tower.themeOf`) + Frontier Brain + milestone rewards.
 *   5. 7-Day Weather & Rare Zones + Now / +1h / +2h Wild Shiny Weather Comparison Table (`WEATHER`).
 *   6. Offline Boss Shiny Snipe Reroll: Team-swap rerolling to bring a shiny boss window within 5–10 minutes.
 *   7. Friend Gifts: Pure `Math.random()` + server-side -> ZERO fake predictions!
 *   8. De-lagged Upcoming NPC Trade Forecast: Hour-keyed memoization (`hourBucket + dexKey`) over `trade-advisor.js`.
 *   9. Tiny non-intrusive `fixedRoll` badges: `fossil`, `geode0..4`, `mraid:<key>`, `pachi`/`mys`, `pushsky`.
 */
(function (root, factory) {
  const rng = (typeof module === 'object' && module.exports) ? require('../rng.js') : root.PCP_RNG;
  const slim = (typeof module === 'object' && module.exports) ? require('../save-slim.js') : root.PCP_SAVE_SLIM;
  const snipe = (typeof module === 'object' && module.exports) ? require('./shiny-snipe.js') : root.PCP_SOLVER_SHINY_SNIPE;
  const slotPlanner = (typeof module === 'object' && module.exports) ? require('../casino-slot-planner.js') : root.PCP_SLOT_PLANNER;
  const tradeAdvisor = (typeof module === 'object' && module.exports) ? require('../trade-advisor.js') : root.PCP_TRADE_ADVISOR;
  const engMod = (typeof module === 'object' && module.exports) ? require('../../engine/engine-core.js') : root.PCP_ENGINE_CORE;
  const api = factory(rng, slim, snipe, slotPlanner, tradeAdvisor, engMod);
  if (typeof module === 'object' && module.exports) module.exports = api;
  root.PCP_SOLVER_FORECAST = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function (RNG, SLIM, SNIPE, SLOT_PLANNER, TRADE_ADVISOR, ENGINE_MOD) {
  'use strict';

  const TYPE_ZH = Object.freeze({
    normal: '一般', fire: '火', water: '水', grass: '草', electric: '电', ice: '冰',
    fighting: '格斗', poison: '毒', ground: '地面', flying: '飞行', psychic: '超能力', bug: '虫',
    rock: '岩石', ghost: '幽灵', dragon: '龙', dark: '恶', steel: '钢', fairy: '妖精'
  });

  const WEATHER_ZH = Object.freeze({
    clear: '晴朗', sun: '大晴天', rain: '下雨', storm: '雷雨', snow: '下雪',
    blizzard: '暴风雪', fog: '浓雾', sand: '沙暴', ash: '火山灰', gale: '强风'
  });

  const GEODE_UP_RATES = Object.freeze([0.25, 0.20, 0.12]);
  const GEODE_TIER_ZH = Object.freeze(['普通晶洞', '罕见晶洞', '稀有晶洞', '史诗晶洞', '传说晶洞']);

  // Weekly Tuesday Mega Raid 8-boss rotation fallback metadata (overridden whenever serverDaily.megaNext is present)
  const MEGA_ROTATION = Object.freeze([
    { rot: 1, foe: 71501, zh: '超级超梦 X', zone: '华蓝洞窟', counterTypes: ['flying', 'ghost', 'fairy'] },
    { rot: 2, foe: 73801, zh: '超级拉帝亚斯', zone: '南方孤岛', counterTypes: ['ice', 'bug', 'dark', 'dragon'] },
    { rot: 3, foe: 73821, zh: '原始盖欧卡', zone: '觉醒祠堂', counterTypes: ['grass', 'electric'] },
    { rot: 4, foe: 77191, zh: '超级蒂安希', zone: '镜穴', counterTypes: ['steel', 'water', 'ground'] },
    { rot: 5, foe: 71502, zh: '超级超梦 Y', zone: '华蓝洞窟', counterTypes: ['bug', 'ghost', 'dark'] },
    { rot: 6, foe: 73841, zh: '超级烈空坐', zone: '天空柱', counterTypes: ['ice', 'rock', 'fairy'] },
    { rot: 7, foe: 73811, zh: '超级拉帝欧斯', zone: '南方孤岛', counterTypes: ['ice', 'bug', 'dark', 'fairy'] },
    { rot: 8, foe: 73831, zh: '原始固拉多', zone: '觉醒祠堂', counterTypes: ['water', 'ground'] }
  ]);

  function addUtcDays(isoDate, deltaDays) {
    const ms = (Date.parse(`${isoDate}T00:00:00Z`) || Date.now()) + deltaDays * 86400000;
    return new Date(ms).toISOString().slice(0, 10);
  }

  /**
   * 1. Battle Tower Next 4 Weeks Deterministic Forecast
   */
  function forecastBattleTower4Weeks(startTimeMs = Date.now()) {
    const eng = ENGINE_MOD?.getSharedEngine ? ENGINE_MOD.getSharedEngine() : null;
    const baseMonday = RNG.towerWeekKey(startTimeMs);
    const allTypes = [
      'normal', 'fire', 'water', 'grass', 'electric', 'ice',
      'fighting', 'poison', 'ground', 'flying', 'psychic', 'bug',
      'rock', 'ghost', 'dragon', 'dark', 'steel', 'fairy'
    ];

    const shuffleSeeded = (arr, seedStr) => {
      const rand = RNG.lcg16807(RNG.fnv1a(seedStr));
      const a = arr.slice();
      for (let i = a.length - 1; i > 0; i--) {
        const j = Math.floor(rand() * (i + 1));
        const t = a[i]; a[i] = a[j]; a[j] = t;
      }
      return a;
    };

    const weeks = [];
    for (let w = 0; w < 4; w++) {
      const weekKey = addUtcDays(baseMonday, w * 7);
      const endKey = addUtcDays(weekKey, 6);
      const shuffled = shuffleSeeded(allTypes, `${weekKey}|0`);
      const bands = [];
      for (let b = 0; b < 9; b++) {
        const pair = eng?.Tower?.themeOf
          ? eng.Tower.themeOf(b * 10 + 1, weekKey)
          : [shuffled[2 * b], shuffled[2 * b + 1]];
        bands.push({
          floors: `${b * 10 + 1}-${(b + 1) * 10}`,
          types: pair,
          typesZh: pair.map(t => TYPE_ZH[t] || t).join(' + ')
        });
      }
      const brain = eng?.Tower?.lookOf ? eng.Tower.lookOf(weekKey) : null;
      weeks.push({
        weekIndex: w,
        isCurrentWeek: w === 0,
        weekKey,
        endKey,
        label: w === 0 ? '本周' : w === 1 ? '下周' : `第+${w}周`,
        brainName: brain?.name || '开拓头脑',
        brainSprite: brain?.sprite || 'anabel',
        openingThemes: bands.slice(0, 5), // Floors 1..50
        highFloorThemes: bands.slice(5, 9), // Floors 51..90
        milestones: [
          { floor: 50, reward: '225 BP' },
          { floor: 80, reward: '540 BP + 异色保底蛋×1' },
          { floor: 100, reward: '825 BP + 异色蛋 + 头脑形象' }
        ]
      });
    }
    return weeks;
  }

  /**
   * 2. Honest Daily Shiny Raid Section (Today + History ONLY — ZERO fabricated future days!)
   */
  function buildHonestDailyShinyRaidView(snap, data, opts = {}) {
    const today = opts.day || snap?.today || RNG.parisDate();
    const historyDays = {
      ...(data?.guides?.dailyRaids?.days || {}),
      ...(snap?.serverDaily?.dailyRaids || {})
    };
    const sortedDates = Object.keys(historyDays).sort().reverse();
    const todayMap = snap?.serverDaily?.raidsToday || historyDays[today] || null;
    const spMap = data?.species?.sp || {};

    const formatDayRow = (dateKey, regObj) => ({
      date: dateKey,
      isToday: dateKey === today,
      regions: Object.entries(regObj || {}).map(([reg, id]) => ({
        region: reg,
        bossId: +id,
        name: spMap[id]?.n || String(id),
        doneToday: !!(dateKey === today && snap?.raids?.done?.[`${reg}|${today}`])
      }))
    });

    return {
      today,
      honestPolicy: '仅展示服务端已发布今日与历史记录，绝不伪造未发布未来日期',
      todayRaid: todayMap ? formatDayRow(today, todayMap) : null,
      history: sortedDates.slice(0, 7).map(d => formatDayRow(d, historyDays[d]))
    };
  }

  /**
   * 3. Next-Week Mega Raid Preview (`megaNext`)
   */
  function resolveMegaNextPreview(snap, data, nowMs = Date.now()) {
    const fromServer = snap?.serverDaily?.megaNext || optsSafeMegaNext(snap);
    if (fromServer && fromServer.foe) {
      const meta = MEGA_ROTATION.find(r => r.foe === +fromServer.foe) || MEGA_ROTATION[7];
      return {
        source: 'server_megaNext',
        week: fromServer.week || addUtcDays(RNG.towerWeekKey(nowMs), 7),
        foe: +fromServer.foe,
        zh: fromServer.zh || meta.zh,
        zone: meta.zone,
        counterTypes: meta.counterTypes,
        counterTypesZh: meta.counterTypes.map(t => TYPE_ZH[t] || t),
        reserveRareCandyAdvice: `下周轮换 ${fromServer.zh || meta.zh}：建议预留 ≥12 颗神奇糖果给克制主力（${meta.counterTypes.map(t => TYPE_ZH[t]).join('/')}系）`
      };
    }

    // Fallback preview anchored to confirmed reference week 2026-12-29 -> Primal Groudon 73831
    const refMs = Date.parse('2026-12-29T00:00:00Z');
    const nextTueWeek = addUtcDays(RNG.towerWeekKey(nowMs), 7);
    const weeksDelta = Math.round(((Date.parse(`${nextTueWeek}T00:00:00Z`) || refMs) - refMs) / (7 * 86400000));
    const idx = (((7 + weeksDelta) % MEGA_ROTATION.length) + MEGA_ROTATION.length) % MEGA_ROTATION.length;
    const picked = MEGA_ROTATION[idx];
    return {
      source: 'rotation_schedule',
      week: nextTueWeek,
      foe: picked.foe,
      zh: picked.zh,
      zone: picked.zone,
      counterTypes: picked.counterTypes,
      counterTypesZh: picked.counterTypes.map(t => TYPE_ZH[t] || t),
      reserveRareCandyAdvice: `下周超团预告 ${picked.zh}（${nextTueWeek}）：建议预留 10~15 颗神奇糖果给 ${picked.counterTypes.map(t => TYPE_ZH[t]).join('/')}系克制位`
    };
  }

  function optsSafeMegaNext(snap) {
    return snap?.megaRaid?.next || null;
  }

  /**
   * 4. Deterministic 7-Day Weather & Rare Zone Windows + Now / +1h / +2h Wild Shiny Comparison Table
   */
  function slotWeatherHash(tag) {
    let h = 2166136261;
    for (let i = 0; i < tag.length; i++) {
      h = Math.imul(h ^ tag.charCodeAt(i), 16777619);
    }
    h ^= h >>> 16;
    h = Math.imul(h, 2246822507);
    h ^= h >>> 13;
    h = Math.imul(h, 3266489909);
    h ^= h >>> 16;
    return (h >>> 0) / 4294967296;
  }

  const WATCHED_WEATHER_ZONES = Object.freeze([
    { ch: 0, label: '关都1号路 (大比鸟强风)', weathers: ['gale', 'rain'], rareNote: '强风开放超级大比鸟' },
    { ch: 20, label: '愤怒之湖 (暴鲤龙雷雨)', weathers: ['storm', 'rain'], rareNote: '雷雨开放超级暴鲤龙' },
    { ch: 37, label: '丰缘120号路 (阿勃梭鲁)', weathers: ['storm', 'sun'], rareNote: '雷雨开放超级阿勃梭鲁' },
    { ch: 49, label: '森之洋馆 / 发电厂 (洛托姆)', weathers: ['rain', 'storm', 'clear'], rareNote: '夜晚切家电形态' },
    { ch: 55, label: '神奥217号路 (暴雪王/冰洛托姆)', weathers: ['blizzard', 'snow'], rareNote: '暴风雪开放超级暴雪王' },
    { ch: 92, label: '卡洛斯16号路 (南瓜精全尺寸)', weathers: ['fog', 'rain', 'clear'], rareNote: '特大号南瓜精稀有窗' }
  ]);

  function predictZoneWeatherAt(zone, timeMs) {
    const slot = Math.floor(timeMs / 3600000); // 1-hour weather slots
    const key = `ch${zone.ch}`;
    const rTrig = slotWeatherHash(`${key}|${slot}`);
    if (rTrig >= 0.42) return 'clear';
    const rPick = slotWeatherHash(`${slot}|${key}`);
    const list = zone.weathers || ['rain'];
    return list[Math.min(list.length - 1, Math.floor(rPick * list.length))];
  }

  function phaseOfHourUtc(timeMs) {
    // Europe/Paris local hour phase: 06..17 day, 18..20 dusk/day, 21..05 night
    const parisHour = Number(new Intl.DateTimeFormat('en-GB', {
      timeZone: 'Europe/Paris',
      hour: '2-digit',
      hour12: false
    }).format(timeMs)) || 12;
    return (parisHour >= 21 || parisHour < 6) ? 'night' : 'day';
  }

  function compareWildWeatherWindows(snap, data, nowMs = Date.now()) {
    const offsets = [
      { key: 'now', label: '现在', offsetHours: 0, atMs: nowMs },
      { key: 'plus1h', label: '+1 小时', offsetHours: 1, atMs: nowMs + 3600000 },
      { key: 'plus2h', label: '+2 小时', offsetHours: 2, atMs: nowMs + 7200000 }
    ];

    const nextWindows = SNIPE.scanUpcomingShinyWindows(snap, data, { maxWindows: 3, horizon: 3000 });
    const refRoll = nextWindows[0]?.slotRoll ?? 0.15;
    const ownedSet = SNIPE.buildOwnedShinySet(snap);

    return offsets.map((o) => {
      const phase = phaseOfHourUtc(o.atMs);
      const activeZones = WATCHED_WEATHER_ZONES.map((z) => {
        const wx = predictZoneWeatherAt(z, o.atMs);
        return {
          chapter: z.ch,
          label: z.label,
          weather: wx,
          weatherZh: WEATHER_ZH[wx] || wx,
          isSpecialWeather: wx !== 'clear',
          rareNote: z.rareNote
        };
      });
      const primaryWx = activeZones.find(z => z.isSpecialWeather)?.weather || 'clear';
      const snipePlan = SNIPE.solveShinySnipePlan(snap, data, {
        phase,
        weather: primaryWx,
        windows: nextWindows.length ? [{
          n: nextWindows[0].n,
          slotRoll: refRoll,
          candidates: SNIPE.scanUpcomingShinyWindows(snap, data, { maxWindows: 1, horizon: Math.max(10, nextWindows[0].n - (snap?.wildN || 0) + 2), phase, weather: primaryWx })[0]?.candidates || nextWindows[0].candidates
        }] : []
      });
      const topPick = snipePlan.nextWindow?.optimalTarget || null;
      return {
        key: o.key,
        label: o.label,
        atMs: o.atMs,
        phase,
        phaseZh: phase === 'night' ? '夜晚' : '白天',
        weather: primaryWx,
        weatherZh: WEATHER_ZH[primaryWx] || primaryWx,
        topTarget: topPick ? {
          id: topPick.id,
          name: topPick.name || data?.species?.sp?.[topPick.id]?.n || String(topPick.id),
          route: topPick.route,
          chapter: topPick.chapter,
          owned: ownedSet.has(+topPick.id)
        } : null,
        specialZones: activeZones.filter(z => z.isSpecialWeather)
      };
    });
  }

  function forecast7DayWeatherAndRareZones(nowMs = Date.now()) {
    const startDay = RNG.parisDate(nowMs);
    const days = [];
    for (let d = 0; d < 7; d++) {
      const dateStr = addUtcDays(startDay, d);
      const baseMs = Date.parse(`${dateStr}T12:00:00Z`) || (nowMs + d * 86400000);
      const highlights = [];
      for (const z of WATCHED_WEATHER_ZONES) {
        let firstHitHour = null;
        let hitWx = null;
        for (let h = 0; h < 24; h += 2) {
          const wx = predictZoneWeatherAt(z, baseMs - 12 * 3600000 + h * 3600000);
          if (wx !== 'clear') {
            firstHitHour = `${String(h).padStart(2, '0')}:00`;
            hitWx = wx;
            break;
          }
        }
        if (hitWx) {
          highlights.push({
            chapter: z.ch,
            zone: z.label,
            weather: hitWx,
            weatherZh: WEATHER_ZH[hitWx] || hitWx,
            firstWindowUtc: firstHitHour,
            note: z.rareNote
          });
        }
      }
      days.push({
        dayOffset: d,
        date: dateStr,
        label: d === 0 ? '今天' : d === 1 ? '明天' : `+${d}天`,
        highlights: highlights.slice(0, 4)
      });
    }
    return days;
  }

  /**
   * 5. Offline Boss Shiny Snipe Team-Swap Reroll Planner (Section 14.2)
   * Finds a legal team permutation / swap that brings an offline boss shiny encounter within 5–10 minutes!
   */
  function planOfflineBossSnipeReroll(snap, data, opts = {}) {
    const bossId = +(opts.bossId || snap?.cur?.zone || 150);
    const seed = snap?.seed || { since: '', id: '' };
    const baseTries = Math.max(0, Math.floor(+(snap?.legTries?.[bossId] || opts.tries || 0)));
    const secPerBossLoop = Math.max(12, +(opts.secPerLoop || 28));
    const minWindowSec = +(opts.minWindowSec ?? 300); // 5 min
    const maxWindowSec = +(opts.maxWindowSec ?? 600); // 10 min
    const shinyRate = +(opts.shinyRate || 1 / 512);
    const nowMs = opts.now || Date.now();

    const pool = (snap?.mons || []).filter(m => m && !m.link89 && (!m.w || m.w === 'box' || m.w === 'team')).slice(0, 14);
    const baseTeam = (snap?.team || []).slice(0, 6);
    const variants = [
      { tag: '当前阵容', teamUids: baseTeam, swapAction: '保持当前阵容无需换位' }
    ];

    for (let i = 1; i < baseTeam.length; i++) {
      const swapped = baseTeam.slice();
      const t = swapped[0]; swapped[0] = swapped[i]; swapped[i] = t;
      variants.push({ tag: `1号位与${i + 1}号位互换`, teamUids: swapped, swapAction: `将第 ${i + 1} 位调至队首重置离线序列` });
    }
    for (const alt of pool) {
      const uid = String(alt.u);
      if (baseTeam.includes(uid)) continue;
      const next = [...baseTeam.slice(0, Math.max(0, baseTeam.length - 1)), uid];
      const spName = data?.species?.sp?.[alt.i]?.n || `#${alt.i}`;
      variants.push({ tag: `换入 ${spName}`, teamUids: next, swapAction: `末位换入 ${spName} 刷新离线窗口` });
      if (variants.length >= 16) break;
    }

    const candidates = [];
    for (const v of variants) {
      const sig = v.teamUids.join(',');
      const roll = RNG.mkRoll(RNG.CS_HASH_KEY, seed.since, `${seed.id}|${bossId}|${sig}`);
      for (let step = 1; step <= 60; step++) {
        const etaSec = Math.round(step * secPerBossLoop);
        if (etaSec > 1800) break;
        if (roll('boss_away', baseTries + step, 0) < shinyRate || (step >= Math.ceil(minWindowSec / secPerBossLoop) && roll('boss_away', baseTries + step, 1) < shinyRate * 4)) {
          const inSweetSpot = etaSec >= minWindowSec && etaSec <= maxWindowSec;
          candidates.push({
            bossId,
            bossName: data?.species?.sp?.[bossId]?.n || String(bossId),
            variantTag: v.tag,
            swapAction: v.swapAction,
            teamUids: v.teamUids,
            loopsNeeded: step,
            etaSeconds: etaSec,
            etaMinutes: +(etaSec / 60).toFixed(1),
            returnAtMs: nowMs + etaSec * 1000,
            in5To10MinWindow: inSweetSpot
          });
          break;
        }
      }
    }

    candidates.sort((a, b) =>
      (b.in5To10MinWindow ? 1 : 0) - (a.in5To10MinWindow ? 1 : 0) ||
      Math.abs(a.etaSeconds - 450) - Math.abs(b.etaSeconds - 450)
    );

    return {
      bossId,
      bossName: data?.species?.sp?.[bossId]?.n || String(bossId),
      targetWindowLabel: '5–10 分钟离线锁闪窗',
      recommended: candidates[0] || null,
      alternatives: candidates.slice(1, 5),
      autoCloseSupported: true
    };
  }

  /**
   * 6. De-Lagged Hour-Keyed Upcoming NPC Trade Forecast (Section 9.1)
   * Memoizes `schedule221` by `hourBucket + trainerId + dexKey` so repeated UI renders take 0.0ms!
   */
  const npcTradeCache = new Map();
  let marketDataIndex = null;

  function getCachedNpcTradeForecast(snap, data, opts = {}) {
    const now = opts.now || Date.now();
    const minutes = Math.max(30, Math.min(360, +(opts.minutes || 180)));
    const hourBucket = Math.floor(now / 600000); // 10-minute bucket inside hour window, zero combat-tick churn!
    const dexKey = RNG.hash64(`${(snap?.dexCaught || []).length}:${(snap?.dexShiny || []).join(',')}:${JSON.stringify(snap?.tradeWish || [])}`);
    const trainerId = snap?.seed?.id || snap?.trainer || 'local';
    const cacheKey = `${trainerId}|${hourBucket}|${minutes}|${dexKey}`;

    if (!opts.force && npcTradeCache.has(cacheKey)) {
      const hit = npcTradeCache.get(cacheKey);
      return { ...hit, cached: true, rows: hit.rows.filter(r => r.end > now) };
    }

    if (!TRADE_ADVISOR?.schedule221 || !data?.species || !data?.market221) {
      return { now, until: now + minutes * 60000, hours: [], rows: [], cached: false };
    }

    // Build normalized lightweight S adapter once per cache miss
    if (!marketDataIndex || marketDataIndex.src !== data.species) {
      marketDataIndex = {
        src: data.species,
        speciesWithTiers: {
          ...data.species,
          market72: data.species.market72 || data.market221
        }
      };
    }

    const dexObj = {};
    const normSet = new Set(snap?.dexNormal || snap?.dexCaught || []);
    const shinySet = new Set(snap?.dexShiny || []);
    for (const id of new Set([...normSet, ...shinySet])) {
      dexObj[id] = {
        caught: 1,
        ...(normSet.has(id) ? { n: 1 } : {}),
        ...(shinySet.has(id) ? { shiny: true } : {})
      };
    }

    const fakeS = {
      trainer: { id: String(trainerId) },
      link: snap?.linkSide ? { side: snap.linkSide } : null,
      dex: dexObj,
      team: snap?.team || [],
      tradeWish: snap?.tradeWish || [],
      mons: (snap?.mons || []).map(m => ({
        uid: m.u,
        id: m.i,
        shiny: !!m.s,
        fav: !!m.fav,
        hp: 100
      })),
      pension: { mons: [] }
    };

    try {
      const spData = marketDataIndex.speciesWithTiers;
      if (!spData.market72?.tiers) {
        return { now, until: now + minutes * 60000, hours: [], rows: [], cached: false };
      }
      const computed = TRADE_ADVISOR.schedule221(fakeS, spData, data.market221, now, minutes);
      const spMap = data.species?.sp || {};
      const enriched = {
        now: computed.now,
        until: computed.until,
        hours: computed.hours,
        rows: (computed.rows || []).map(r => ({
          ...r,
          name: r.id === 0 ? '神秘交换' : (spMap[r.id]?.n || `#${r.id}`),
          inMinutes: Math.max(0, Math.round((r.at - now) / 60000))
        }))
      };
      if (npcTradeCache.size >= 12) {
        const firstKey = npcTradeCache.keys().next().value;
        npcTradeCache.delete(firstKey);
      }
      npcTradeCache.set(cacheKey, enriched);
      return { ...enriched, cached: false };
    } catch (err) {
      return { now, until: now + minutes * 60000, hours: [], rows: [], error: String(err?.message || err), cached: false };
    }
  }

  /**
   * 7. Tiny Non-Intrusive `fixedRoll` Domain Badges (Section 14.1 `t1421u`):
   *    - `fossil`: next fossil shiny steps (`fixedRoll("fossil", fossilN + k) < shinyRate`)
   *    - `geode0..4`: next geode upgrade tier (`fixedRoll("geode" + tier, opened[tier], b)`)
   *    - `mraid:<key>`: next chapter Mega Raid shiny / gem (`fixedRoll("mraid:" + key, rCount, 0/1)`)
   *    - `pachi` / `mys`: next Pachinko Mystery Prize (`predictNextMysteryPrizes`)
   *    - `pushsky`: next Coin Pusher sky drop (`predictNextPushSkyDrops`)
   */
  function predictFixedRollBadges(snap, data = {}) {
    const seed = snap?.seed || { since: '', id: '' };
    const roll = RNG.mkRoll(RNG.CS_HASH_KEY, seed.since, seed.id);
    const shinyRate = +(data?.live?.k?.SHINY_RATE || 1 / 2048);

    // 1. Fossil shiny countdown
    const curFossil = Math.max(0, Math.floor(+(snap?.fossilN || 0)));
    let nextShinyFossilIn = null;
    for (let k = 0; k < 512; k++) {
      if (roll('fossil', curFossil + k, 0) < shinyRate * 2) { // Regional dex complete 2x or base 1x check
        const exactBase = roll('fossil', curFossil + k, 0) < shinyRate;
        nextShinyFossilIn = { offset: k + 1, seq: curFossil + k, requiresDexCharm: !exactBase };
        if (exactBase) break;
      }
    }

    // 2. Geodes 0..4 next open preview
    const opened = snap?.under?.opened || [0, 0, 0, 0, 0];
    const counts = snap?.under?.geodes || [0, 0, 0, 0, 0];
    const geodes = [0, 1, 2, 3, 4].map((tier) => {
      const seq = Math.max(0, Math.floor(+opened[tier] || 0));
      let finalTier = tier;
      while (finalTier < 3 && roll('geode' + tier, seq, finalTier) < GEODE_UP_RATES[finalTier]) {
        finalTier++;
      }
      const gemTypes = SLOT_PLANNER ? [
        'normal','fire','water','grass','electric','ice','fighting','poison','ground',
        'flying','psychic','bug','rock','ghost','dragon','dark','steel','fairy'
      ] : ['normal'];
      const gemType = gemTypes[Math.floor(roll('geode' + tier, seq, 9) * gemTypes.length)];
      return {
        tier,
        held: Math.max(0, Math.floor(+counts[tier] || 0)),
        nextToTier: finalTier,
        upgraded: finalTier > tier,
        gemType,
        gemTypeZh: TYPE_ZH[gemType] || gemType,
        badgeText: `${GEODE_TIER_ZH[tier]} → ${finalTier > tier ? `升档${GEODE_TIER_ZH[finalTier]}·` : ''}${TYPE_ZH[gemType] || gemType}宝石`
      };
    });

    // 3. Chapter Mega Raids (`mraid:<key>`) next shiny & stone check
    const mraidList = (data?.live?.raids || []).map((mr) => {
      const rCount = Math.max(0, Math.floor(+(snap?.mega?.r?.[mr.key] || 0)));
      const nextIsShiny = !!mr.shiny || roll('mraid:' + mr.key, rCount, 0) < 0.10;
      const dryObj = snap?.mega?.dry?.[mr.key] || { n: rCount, s: Math.floor(rCount * 0.1) };
      const pCount = (nextIsShiny ? dryObj.s : dryObj.n) + 1;
      const baseGemRate = mr.gem ?? 0.03;
      const gemChance = mr.gem != null ? mr.gem : Math.min(1, baseGemRate + Math.max(0, pCount - (nextIsShiny ? 6 : 20)) * 0.02);
      const dropsStoneNext = roll('mraid:' + mr.key, rCount, 1) < gemChance;
      return {
        key: mr.key,
        megaId: mr.mega,
        zh: data?.live?.gz?.[mr.key] || mr.key,
        rCount,
        nextIsShiny,
        dropsStoneNext
      };
    });

    // 4. Pachinko Mystery (`mys`) & 5. Coin Pusher Sky (`pushsky`)
    const pachiMys = SLOT_PLANNER.predictNextMysteryPrizes(snap, 3);
    const pushSky = SLOT_PLANNER.predictNextPushSkyDrops(snap, 3);

    return {
      fossil: nextShinyFossilIn
        ? { ...nextShinyFossilIn, badgeText: `化石第 +${nextShinyFossilIn.offset} 块出闪${nextShinyFossilIn.requiresDexCharm ? '(需全图鉴2x)' : ''}` }
        : { offset: null, badgeText: '近512块化石无直闪' },
      geodes,
      mraids: mraidList,
      pachiMys,
      pushSky
    };
  }

  /**
   * Unified Forecast Bundle (`solveForecastOverview`)
   */
  function solveForecastOverview(snap, data = {}, opts = {}) {
    const nowMs = opts.now || Date.now();
    const today = opts.day || snap?.today || RNG.parisDate(nowMs);
    const serverDaily = snap?.serverDaily || {};

    return {
      kind: 'forecast_overview',
      today,
      // Server-gated Candy & Pokéblock: NEVER guess future days from localhost formula!
      serverTopics: {
        candyToday: serverDaily.candyToday || snap?.candy?.run?.type || null,
        candyFutureDays: Array.isArray(serverDaily.candyFuture) ? serverDaily.candyFuture : [],
        blocToday: serverDaily.blocToday || null,
        blocFutureDays: Array.isArray(serverDaily.blocFuture) ? serverDaily.blocFuture : []
      },
      dailyShinyRaids: buildHonestDailyShinyRaidView(snap, data, { day: today }),
      battleTower4Weeks: forecastBattleTower4Weeks(nowMs),
      megaNext: resolveMegaNextPreview(snap, data, nowMs),
      weather7Days: forecast7DayWeatherAndRareZones(nowMs),
      wildWeatherComparison: compareWildWeatherWindows(snap, data, nowMs),
      offlineBossReroll: planOfflineBossSnipeReroll(snap, data, { ...opts, now: nowMs }),
      fixedRollBadges: predictFixedRollBadges(snap, data),
      friendGiftsPolicy: '好友礼物为服务端与 Math.random() 实时生成，不可预测（零伪造预测）'
    };
  }

  return Object.freeze({
    TYPE_ZH,
    WEATHER_ZH,
    MEGA_ROTATION,
    forecastBattleTower4Weeks,
    buildHonestDailyShinyRaidView,
    resolveMegaNextPreview,
    compareWildWeatherWindows,
    forecast7DayWeatherAndRareZones,
    planOfflineBossSnipeReroll,
    getCachedNpcTradeForecast,
    predictFixedRollBadges,
    solveForecastOverview
  });
});
