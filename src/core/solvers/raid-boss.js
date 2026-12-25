/**
 * Poke'Catch Planner v4.0.0 — Daily Shiny Raid & Boss Optimal Solver (v0.6.31)
 * Implements exact live-game v0.6.31 `CONFIG.RAID` & `FriendLend` mechanics:
 *   - Daily Shiny Raid: 2 own Pokémon (`MINE: 2`) + up to 4 individually borrowed unlocked friend Pokémon (`LENT: 4`),
 *     each with its friend's exact `statMult` (`1.03 / 1.06 / 1.10 / 1.15`) applied across ALL stats including HP.
 *   - Enforces max 1 Legendary (`LEGENDS: 1`) & max 1 Mega (`maxMega: 1`) across the 6-mon raid team.
 *   - Fills remaining ally slots (`4 - borrowedCount`) with regional NPC bots (`Lv 97–100`, `rank 1–3`, `statMult: 1`).
 *   - Always returns `ownOnlyFallback` (best 2 own + 4 NPC bots) alongside the friend-assisted `optimal` lineup.
 *   - Also solves 6-mon LegendZone / Elite / Chapter Mega Raid bosses (including nerfed Mega Pidgeot 70181: 0.896 / 7.4).
 */
(function (root, factory) {
  const slim = (typeof module === 'object' && module.exports) ? require('../save-slim.js') : root.PCP_SAVE_SLIM;
  const stats = (typeof module === 'object' && module.exports) ? require('../stats-candy.js') : root.PCP_STATS_CANDY;
  const legal = (typeof module === 'object' && module.exports) ? require('./team-legality.js') : root.PCP_TEAM_LEGALITY;
  const rng = (typeof module === 'object' && module.exports) ? require('../rng.js') : root.PCP_RNG;
  const api = factory(slim, stats, legal, rng);
  if (typeof module === 'object' && module.exports) module.exports = api;
  root.PCP_SOLVER_RAID_BOSS = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function (SLIM, STATS, LEGAL, RNG) {
  'use strict';

  // Official v0.6.33 Boss & Chapter Mega Raid table (incl. Kalos legendaries 717-72001 & Mega Raid zones 71501-77191)
  const BOSS_CONFIGS = Object.freeze({
    144: { n: [9.11, 0.343], e: [6, 1.4], c: [4.98, 1.4], w: 'snow' },
    145: { n: [6.32, 0.35], e: [5.4, 1.05], c: [4.86, 1.1025], w: 'storm' },
    146: { n: [11.84, 0.268], e: [6, 1.01], c: [4.8, 1.01], w: 'ash' },
    150: { n: [5.29, 0.324], e: [6, 0.6], c: [5.1, 0.6], b: 'psystrike' },
    151: { n: [4.59, 0.509], e: [6, 1], c: [5.1, 1] },
    243: { n: [10, 0.6], e: [6, 1.5], c: [5.1, 1.5], w: 'storm' },
    244: { n: [10, 0.6], e: [6.12, 1], c: [4.896, 1], w: 'sun' },
    245: { n: [10, 0.6], e: [4.8, 0.97], c: [4.08, 0.97], w: 'rain' },
    249: { n: [4.33, 0.494], e: [3.78, 1], c: [3.024, 1], b: 'aeroblast' },
    250: { n: [10.89, 0.409], e: [6.12, 1.43], c: [4.896, 1.43], b: 'sacred-fire' },
    377: { n: [5.07, 0.784], e: [6.6, 1.08], c: [5.64, 0.9594], b: 'rock-slide' },
    378: { n: [7.79, 0.53], e: [7.08, 1.1], c: [7.02, 0.902], b: 'blizzard' },
    379: { n: [5.59, 0.7], e: [8.46, 1.2], c: [6.675, 1.1481], b: 'iron-head' },
    382: { n: [5.7, 0.38], e: [4.8, 0.77], c: [3.696, 0.75], b: 'origin-pulse', w: 'storm' },
    383: { n: [6.81, 0.4], e: [3.12, 1], c: [3.12, 0.93], b: 'precipice-blades', w: 'sun' },
    384: { n: [8.44, 0.288], e: [4.98, 0.94], c: [3.984, 0.93], b: 'dragon-ascent' },
    386: { n: [14.43, 0.549], e: [12, 1.03], c: [11.64, 0.8755], b: 'psycho-boost' },
    483: { n: [4.92, 0.239], e: [3.48, 0.5], c: [2.7144, 0.5], b: 'roar-of-time' },
    484: { n: [4.72, 0.218], e: [3.72, 0.55], c: [2.418, 0.66], b: 'spacial-rend' },
    485: { n: [6.93, 0.517], e: [6.24, 1.02], c: [5.9328, 0.8], b: 'magma-storm', w: 'ash' },
    486: { n: [6.81, 0.262], e: [2.16, 1.06], c: [1.9224, 0.9434], b: 'giga-impact' },
    487: { n: [3.03, 0.52], e: [1.38, 1.46], c: [1.2696, 1.314], b: 'shadow-force' },
    493: { n: [3.9, 0.8], e: [6, 1], c: [6, 1], b: 'judgment', wb: 1 },
    643: { n: [5.89, 0.245], e: [3.54, 0.6], c: [3.132, 0.551] },
    644: { n: [5.18, 0.282], e: [4.68, 0.7], c: [3.6432, 0.684] },
    646: { n: [4.95, 0.44], e: [3.58, 0.93], c: [3.1152, 0.8184], w: 'snow' },
    716: { n: [6.05, 0.63], e: [6, 0.97], c: [6, 0.97], b: 'moonblast' },
    717: { n: [5.62, 0.439], e: [6, 0.58], c: [6, 0.58], b: 'oblivion-wing' },
    718: { n: [10.01, 0.53], e: [6, 1.54], c: [6, 1.54], b: 'thousand-arrows' },
    719: { n: [10.07, 0.826], e: [6, 1.92], c: [6, 1.92], b: 'diamond-storm' },
    720: { n: [19.94, 0.542], e: [11.34, 1.61], c: [11.34, 1.61], b: 'hyperspace-hole' },
    721: { n: [6.72, 0.332], e: [6, 0.95], c: [6, 0.95], b: 'steam-eruption', w: 'snow' },
    70181: { n: [7.4, 0.896], mc: 1, w: 'gale' },
    70801: { n: [7.2, 0.6], mc: 1, w: 'rain' },
    71301: { n: [5.07, 0.419], mc: 1, w: 'storm' },
    71501: { n: [3, 0.925], e: [[3, 0.96], [3, 0.95], [3, 0.945], [3, 0.935], [3, 0.925]], c: [3, 0.925], b: 'psystrike', mg: 1, w: 'psyche', wd: { psychic: 1.1, flying: 0.75, fairy: 0.75 } },
    71502: { n: [3.6, 0.87], e: [[3.6, 0.925], [3.6, 0.91], [3.6, 0.9], [3.6, 0.885], [3.6, 0.87]], c: [3.6, 0.87], b: 'psystrike', mg: 1, w: 'psyche', wd: { psychic: 1.1, bug: 0.75, ghost: 0.75 } },
    72001: { n: [20.17, 0.168], e: [6, 1.19], c: [6, 1.19], b: 'hyperspace-hole' },
    73101: { n: [7.27, 2.15], mc: 1, w: 'storm' },
    73191: { n: [12.19, 0.43], mc: 1, w: 'rain' },
    73341: { n: [5.2, 0.82], mc: 1, w: 'gale' },
    73591: { n: [10.35, 0.575], mc: 1, w: 'storm' },
    73621: { n: [10.21, 0.635], mc: 1, w: 'snow' },
    73801: { n: [3.9, 0.89], e: [3.9, 0.89], c: [3.9, 0.89], b: 'mist-ball', w: 'breeze', mg: 1, wd: { ice: 0.75, bug: 0.75 } },
    73811: { n: [4.2, 0.875], e: [4.2, 0.875], c: [4.2, 0.875], b: 'luster-purge', w: 'breeze', mg: 1, wd: { ice: 0.75, bug: 0.75 } },
    73821: { n: [3.9, 0.64], e: [3.9, 0.64], c: [3.9, 0.64], b: 'origin-pulse', w: 'storm', mg: 1, wd: { water: 1.1, fire: 0.9, grass: 0.75 } },
    73831: { n: [3.6, 0.55], e: [3.6, 0.55], c: [3.6, 0.55], b: 'precipice-blades', w: 'sun', mg: 1, wd: { fire: 1.1, water: 0.5 } },
    73841: { n: [3.6, 0.615], e: [3.6, 0.615], c: [3.6, 0.615], b: 'dragon-ascent', w: 'gale', mg: 1, wd: { flying: 1.1, ice: 0.5, rock: 0.75 } },
    74481: { n: [10, 0.42], mc: 1, sh: 1 },
    74601: { n: [14.68, 0.5], mc: 1, w: 'blizzard' },
    77191: { n: [4.5, 1.225], e: [4.5, 1.225], c: [4.5, 1.225], b: 'diamond-storm', mg: 1, w: 'sand', wd: { steel: 0.5 } }
  });

  const RAID_WEATHER_BY_TYPE = Object.freeze({
    water: 'rain', electric: 'storm', fire: 'sun', grass: 'sun',
    ice: 'snow', ground: 'sand', rock: 'sand', steel: 'sand'
  });

  const WX_TYPE_MULT = Object.freeze({
    rain: { water: 1.1, fire: 0.9 },
    storm: { water: 1.1, electric: 1.1, fire: 0.9 },
    sun: { fire: 1.1, water: 0.9 },
    fog: { ghost: 1.1 },
    blizzard: { ice: 1.1, fire: 0.9 },
    gale: { flying: 1.1 }
  });

  const RADJ = Object.freeze({
    1:0.88,19:0.9,23:0.83,24:0.86,29:0.79,30:0.84,31:0.77,32:0.79,33:0.79,34:0.79,39:0.88,40:0.89,
    43:0.73,44:0.82,45:0.89,56:0.83,57:0.9,66:0.74,67:0.73,68:0.88,73:0.84,80:0.89,83:0.87,84:0.87,
    86:0.81,88:0.66,89:0.85,96:0.74,97:0.77,103:0.86,107:0.84,108:0.78,115:0.76,118:0.92,122:0.88,
    128:0.83,130:0.94,133:0.83,143:0.84,147:0.88,242:0.82,442:0.93,531:0.85
  });

  function typeEff(moveType, defTypes, tc) {
    if (!tc || !tc[moveType]) return 1;
    let e = 1;
    for (const dt of defTypes) {
      if (tc[moveType][dt] !== undefined) e *= tc[moveType][dt];
    }
    return Math.min(4, Math.max(0, e));
  }

  function bestDamagingMove(monId, level, ban, atkStats, monTypes, defStats, defTypes, data, weather, isRaidWeather) {
    const movesData = data?.moves;
    const tc = data?.bloc?.tc;
    if (!movesData?.learn?.[monId]) {
      const phys = atkStats.atk >= atkStats.spa;
      const t = monTypes[0] || 'normal';
      const eff = typeEff(t, defTypes, tc) || 1;
      const A = phys ? atkStats.atk : atkStats.spa;
      const D = Math.max(1, phys ? defStats.def : defStats.spd);
      const base = (((2 * level) / 5 + 2) * 80 * A / D / 50 + 2) * 1.5 * eff;
      return { key: 'stab-80', type: t, phys, power: 80, acc: 100, eff, base };
    }
    const row = movesData.learn[monId];
    const banSet = Array.isArray(ban) && ban.length ? new Set(ban) : null;
    let best = null, bestScore = -1;

    const scan = (ignoreBan) => {
      for (let j = 0; j < row.length; j += 2) {
        const learnLv = row[j];
        if (learnLv > level) continue;
        const mv = movesData.mv[row[j + 1]];
        if (!mv || mv[5] || !(mv[3] > 0)) continue;
        if (!ignoreBan && banSet && banSet.has(mv[0])) continue;
        const eff = typeEff(mv[1], defTypes, tc);
        if (eff <= 0) continue;
        const phys = mv[2] === 'phys';
        const A = phys ? atkStats.atk : atkStats.spa;
        const D = Math.max(1, phys ? defStats.def : defStats.spd);
        const stab = monTypes.includes(mv[1]) ? 1.5 : 1;
        let wx = (weather && typeof weather === 'object' ? weather[mv[1]] : WX_TYPE_MULT[weather]?.[mv[1]]) || 1;
        if (isRaidWeather && weather && defTypes.includes(mv[1])) wx *= 1.2;
        const base = (((2 * level) / 5 + 2) * mv[3] * A / D / 50 + 2) * stab * wx * eff;
        const score = base * (mv[4] / 100);
        if (score > bestScore) {
          bestScore = score;
          best = { key: mv[0], type: mv[1], phys, power: mv[3], acc: mv[4], eff, base };
        }
      }
    };
    scan(false);
    if (!best && banSet) scan(true);
    if (!best) {
      const A = atkStats.atk;
      const D = Math.max(1, defStats.def);
      const base = ((2 * level) / 5 + 2) * 50 * A / D / 50 + 2;
      best = { key: 'struggle', type: 'normal', phys: true, power: 50, acc: 90, eff: 1, base };
    }
    return best;
  }

  function buildBossSpec(bossId, mode, teamForAura, data, opts = {}) {
    const bid = +bossId;
    const spEntry = data?.species?.sp?.[bid];
    const spRow = data?.bloc?.sp?.[bid] || (spEntry?.b ? [spEntry.b, spEntry.t || ['normal'], []] : null);
    if (!spRow) throw new Error(`Unknown boss species ID: ${bid}`);
    const bBase = spRow[0];
    const bTypes = spRow[1] || ['normal'];
    const z = BOSS_CONFIGS[bid] || null;
    const isDailyShinyRaid = mode === 'daily_raid' || !z;

    let hpMult, pwrMult, bRank = 0, bShiny = false, weather = opts.weather || z?.w || null, isZone = false, isElite = false;
    const calcAura = (team, { isRaid = false } = {}) => {
      if (!team?.length) return 1;
      let sum = 0;
      for (const m of team) {
        // v0.6.311 Ba()/wa(): friend-lent, NPC bots, and shiny own mons count as 1 (do not inflate boss HP)
        const ownMon = isRaid && m && (m.borrowed || m.npc) ? null : m;
        if (!ownMon || ownMon.s || ownMon.shiny) {
          sum += 1;
        } else {
          const lv = Math.min(100, Math.max(1, +(ownMon.l ?? ownMon.level ?? 1)));
          const rk = Math.max(0, Math.min(5, +(ownMon.r ?? ownMon.rank ?? 0)));
          sum += Math.max(1, (lv / 100) * Math.pow(1.15, rk));
        }
      }
      return sum / team.length;
    };
    let aura = 1;
    if (isDailyShinyRaid) {
      const bst = bBase[0] + bBase[1] + bBase[2] + bBase[3] + bBase[4] + bBase[5];
      const no = 500 / Math.max(1, bst);
      const bo = RADJ[bid] ?? 1;
      // v0.6.311 t.RAID.AURA = 1: hpPower = f.hpPower * wa() (pwrMult unaffected)
      aura = calcAura(teamForAura, { isRaid: true });
      hpMult = 3.3 * Math.pow(no, 1.8) * bo * aura;
      pwrMult = 0.7 * no * bo;
      bShiny = true;
      weather = weather || RAID_WEATHER_BY_TYPE[bTypes[0]] || null;
    } else if (z.mc) {
      // Chapter Mega Raid (including nerfed Mega Pidgeot 70181: hp=7.4, power=0.896)
      aura = calcAura(teamForAura, { isRaid: false });
      hpMult = z.n[0] * aura;
      pwrMult = z.n[1] * aura * aura;
      bShiny = !!z.sh;
    } else {
      isZone = true;
      const tier = Math.max(0, Math.min(5, +(opts.tier ?? (z.mg ? 1 : 0))));
      isElite = tier > 0;
      const chroma = !!opts.chroma;
      aura = calcAura(teamForAura, { isRaid: false });
      if (isElite) {
        const rawE = z.e || z.n;
        const ePair = Array.isArray(rawE[0]) ? rawE[Math.min(rawE.length, tier) - 1] : rawE;
        const pair = chroma ? (z.c || ePair) : ePair;
        hpMult = pair[0] * aura;
        pwrMult = pair[1] * aura * aura;
        bRank = chroma ? 5 : tier;
        bShiny = chroma;
      } else {
        hpMult = z.n[0] * aura;
        pwrMult = z.n[1] * aura * aura;
      }
    }

    const bScale = (1 + (bShiny ? 0.1 : 0)) * Math.pow(1.15, bRank);
    const bStats = STATS.calcMonStats({ l: 100, r: bRank }, bBase, bShiny ? 0.1 : 0, {
      rank: 0,
      statMult: Math.pow(1.15, bRank),
      inZoneNoBoost: isZone
    });
    const ss = isZone ? 1.0 : 1.1;
    const bMaxHp = Math.max(1, Math.floor(bStats.hp * 2.5 * ss * 4.5 * hpMult));

    return {
      bid,
      bBase,
      bTypes,
      bLv: 100,
      bStats,
      bMaxHp,
      pwrMult,
      hpMult,
      aura,
      bScale,
      weather,
      wx: (isZone && z?.wd) || weather,
      isDailyShinyRaid,
      isZone,
      isElite,
      tier: isElite ? Math.max(1, +(opts.tier || 1)) : 0,
      ss
    };
  }

  function compileCombatant(mon, bossSpec, shCtx, data) {
    const id = +(mon.i ?? mon.id);
    const spRow = data?.bloc?.sp?.[id];
    if (!spRow) return null;
    const baseStats = spRow[0];
    const types = spRow[1] || ['normal'];
    const lv = Math.max(1, Math.min(100, +(mon.l ?? mon.level ?? 1)));
    const rk0 = Math.max(0, Math.min(5, +(mon.r ?? mon.rank ?? 0)));
    const fightRank = bossSpec.isElite && rk0 > bossSpec.tier
      ? bossSpec.tier + (rk0 - bossSpec.tier) * 0.1
      : rk0;
    const shinyBonus = shCtx ? shCtx.bonus(mon) : ((mon.s || mon.shiny) ? 0.1 : 0);
    // Crucial v0.6.31 mechanic: borrowed friend mon applies `statMult` (1.03/1.06/1.10/1.15) to ALL stats incl. HP!
    const friendStatMult = mon.borrowed ? (+(mon.statMult || 1)) : 1;

    const aStats = STATS.calcMonStats(mon, baseStats, shinyBonus, {
      level: lv,
      fightRank,
      statMult: friendStatMult,
      inZoneNoBoost: bossSpec.isZone
    });

    const allyMove = bestDamagingMove(id, lv, mon.b, aStats, types, bossSpec.bStats, bossSpec.bTypes, data, bossSpec.wx ?? bossSpec.weather, false);
    const bossMove = bestDamagingMove(bossSpec.bid, 100, null, bossSpec.bStats, bossSpec.bTypes, aStats, types, data, bossSpec.wx ?? bossSpec.weather, bossSpec.isDailyShinyRaid);

    const gapAlly = Math.pow(1.06, lv - 100);
    const gapBoss = Math.pow(1.06, 100 - lv);
    // v0.6.30 Electric-type paralysis immunity protects Electric allies from boss paralysis turns/speed drops!
    const electricImmune = types.includes('electric');

    const expAllyHit = Math.max(1, allyMove.base * gapAlly * 0.925 * (1 + 0.5 / 24) * (allyMove.acc / 100));
    const expBossHit = Math.max(1, bossMove.base * gapBoss * bossSpec.pwrMult * 0.925 * (1 + 0.5 / 24) * (bossMove.acc / 100));

    const offRatio = expAllyHit / bossSpec.bMaxHp;
    const defRounds = (aStats.maxHp / Math.max(1, expBossHit * 0.62)) * (electricImmune ? 1.05 : 1.0);
    const soloScore = offRatio * Math.min(18, Math.max(0.5, defRounds));

    return {
      mon,
      id,
      lv,
      types,
      aStats,
      maxHp: aStats.maxHp,
      spe: aStats.spe,
      electricImmune,
      allyMove,
      bossMove,
      gapAlly,
      gapBoss,
      expAllyHit,
      expBossHit,
      offRatio,
      defRounds,
      soloScore
    };
  }

  /**
   * Deterministic turn-by-turn 6v1 Raid/Boss battle simulator aligned to v0.6.31.
   */
  function simulate6v1Raid(bossSpec, compiledTeam, trials = 64, seedBase = 20261223) {
    const K = compiledTeam.length;
    if (!K) return { winRate: 0, dealtRatio: 0, meanTurns: 0, wins: 0, trials: 0 };

    const aHp = new Float64Array(K);
    const aPara = new Uint8Array(K);
    const order = Array.from({ length: K + 1 }, (_, i) => i);
    const bossHasPara = ['electric', 'normal', 'dragon', 'grass'].some(t => bossSpec.bTypes.includes(t));

    let wins = 0;
    let dealtSum = 0;
    let turnSum = 0;

    for (let run = 0; run < trials; run++) {
      const rand = RNG.mulberry32((seedBase + Math.imul(run + 1, 2246822519)) >>> 0);
      let bHp = bossSpec.bMaxHp;
      let rage = 0;
      let alive = K;
      for (let i = 0; i < K; i++) {
        aHp[i] = compiledTeam[i].maxHp;
        aPara[i] = 0;
      }

      let turn = 0;
      while (bHp > 0 && alive > 0 && turn < 200) {
        turn++;
        // Speed sort (paralyzed units at 0.25x speed; Electric types are 100% immune to paralysis in v0.6.30+!)
        order.sort((ia, ib) => {
          const sa = ia === K ? bossSpec.bStats.spe : compiledTeam[ia].spe * (aPara[ia] ? 0.25 : 1);
          const sb = ib === K ? bossSpec.bStats.spe : compiledTeam[ib].spe * (aPara[ib] ? 0.25 : 1);
          return sb - sa;
        });

        for (let qi = 0; qi < order.length && bHp > 0 && alive > 0; qi++) {
          const act = order[qi];
          if (act < K) {
            if (aHp[act] <= 0) continue;
            const u = compiledTeam[act];
            if (aPara[act]) {
              aPara[act]--;
              if (rand() < 0.25) continue;
            }
            if (rand() * 100 <= u.allyMove.acc) {
              const crit = rand() < 1 / 24 ? 1.5 : 1.0;
              const roll = 0.85 + 0.15 * rand();
              const dmg = Math.max(1, Math.floor(u.allyMove.base * u.gapAlly * crit * roll));
              bHp -= dmg;
              if (bHp <= 0) { bHp = 0; break; }

              // v0.6.311 t.LEGEND_ZONE.RAGE_TEAM: rage += 6 / (brought || 6) per action (cap 8)
              const brought = Math.max(1, Math.min(6, K || 6));
              rage = Math.min(8, rage + 6 / brought);
              if (rage >= 8 - 1e-9) {
                rage = 0;
                for (let ti = 0; ti < K; ti++) {
                  if (aHp[ti] <= 0) continue;
                  const tu = compiledTeam[ti];
                  const bd = Math.max(1, Math.round(tu.bossMove.base * tu.gapBoss * bossSpec.pwrMult * (0.85 + 0.15 * rand())));
                  aHp[ti] -= bd;
                  if (aHp[ti] <= 0) { aHp[ti] = 0; alive--; }
                }
              } else {
                // Riposte random living ally
                let pick = Math.floor(rand() * alive);
                for (let ti = 0; ti < K; ti++) {
                  if (aHp[ti] <= 0) continue;
                  if (pick-- === 0) {
                    const tu = compiledTeam[ti];
                    const rd = Math.max(1, Math.round(tu.bossMove.base * tu.gapBoss * bossSpec.pwrMult * 0.3 * (0.85 + 0.15 * rand())));
                    aHp[ti] -= rd;
                    if (aHp[ti] <= 0) { aHp[ti] = 0; alive--; }
                    break;
                  }
                }
              }
            }
          } else {
            // Boss main action
            let pick = Math.floor(rand() * alive);
            for (let ti = 0; ti < K; ti++) {
              if (aHp[ti] <= 0) continue;
              if (pick-- === 0) {
                const tu = compiledTeam[ti];
                if (rand() * 100 <= tu.bossMove.acc) {
                  const crit = rand() < 1 / 24 ? 1.5 : 1.0;
                  const bd = Math.max(1, Math.round(tu.bossMove.base * tu.gapBoss * bossSpec.pwrMult * crit * (0.85 + 0.15 * rand())));
                  aHp[ti] -= bd;
                  if (aHp[ti] <= 0) {
                    aHp[ti] = 0;
                    alive--;
                  } else if (bossHasPara && !tu.electricImmune && aPara[ti] === 0 && rand() < 0.15) {
                    aPara[ti] = 3;
                  }
                }
                break;
              }
            }
          }
        }
      }

      turnSum += turn;
      if (bHp <= 0) {
        wins++;
        dealtSum += 1;
      } else {
        dealtSum += (bossSpec.bMaxHp - bHp) / bossSpec.bMaxHp;
      }
    }

    return {
      winRate: +(wins / trials).toFixed(4),
      dealtRatio: +(dealtSum / trials).toFixed(4),
      meanTurns: +(turnSum / trials).toFixed(2),
      wins,
      trials
    };
  }

  /**
   * Generates deterministic regional NPC bot allies (`Lv 97–100`, `rank 1–3`, `statMult: 1`)
   * to fill `4 - borrowedCount` empty ally slots per official v0.6.31 `CONFIG.RAID`.
   */
  function generateRaidNpcBots(bossId, region, count, existingTeam, data, day = '2026-12-23') {
    if (count <= 0) return [];
    const regInfo = SLIM.REGION_RANGES.find(r => r.key === region) || SLIM.REGION_RANGES[0];
    const rand = RNG.lcg16807(RNG.fnv1a(`npc|${region}|${bossId}|${day}`));
    const candidates = [];
    for (let id = regInfo.lo; id <= regInfo.hi; id++) {
      if (!data?.bloc?.sp?.[id] || SLIM.isLegendId(id)) continue;
      const bst = data.bloc.sp[id][0].reduce((a, b) => a + b, 0);
      if (bst >= 470) candidates.push(id);
    }
    if (!candidates.length) candidates.push(6, 9, 130, 149);

    const bots = [];
    const workingTeam = existingTeam.slice();
    let guard = 0;
    while (bots.length < count && guard++ < 64) {
      const id = candidates[Math.floor(rand() * candidates.length)];
      const lv = 97 + Math.floor(rand() * 4); // BOT_LEVEL: [97, 100]
      const rk = 1 + Math.floor(rand() * 3);  // BOT_RANK: [1, 3]
      const botMon = {
        u: `npc:${region}:${bots.length + 1}:${id}`,
        uid: `npc:${region}:${bots.length + 1}:${id}`,
        i: id,
        id,
        l: lv,
        level: lv,
        r: rk,
        rank: rk,
        s: 0,
        shiny: false,
        statMult: 1, // BOT_STATS: 1
        npc: true,
        bot: true
      };
      if (LEGAL.canAddToTeam(workingTeam, botMon, LEGAL.RULESETS.DAILY_SHINY_RAID)) {
        workingTeam.push(botMon);
        bots.push(botMon);
      }
    }
    return bots;
  }

  function formatRaidMember(m) {
    if (m.npc) {
      return {
        uid: String(m.u),
        id: +m.i,
        level: +m.l,
        rank: +m.r,
        shiny: false,
        role: 'npc',
        borrowed: false,
        npc: true,
        statMult: 1,
        tag: `NPC支援 (Lv.${m.l} · ${m.r}阶)`
      };
    }
    if (m.borrowed) {
      return {
        uid: String(m.u),
        id: +m.i,
        level: +m.l,
        rank: +(m.r || 0),
        shiny: !!(m.s || m.shiny),
        role: 'friend',
        borrowed: true,
        npc: false,
        friendUid: m.friendUid,
        friendName: m.friendName,
        friendshipLevel: m.friendshipLevel,
        statMult: m.statMult,
        tag: `好友借用 · ${m.friendName} (×${Number(m.statMult || 1).toFixed(2)})`
      };
    }
    return {
      uid: String(m.u),
      id: +m.i,
      level: +m.l,
      rank: +(m.r || 0),
      shiny: !!(m.s || m.shiny),
      role: 'own',
      borrowed: false,
      npc: false,
      statMult: 1,
      tag: '自选主力'
    };
  }

  /**
   * Solves optimal Daily Shiny Raid team:
   *   2 own Pokémon + up to 4 unlocked borrowed friend Pokémon (with x1.03..x1.15 statMult) + NPC fallback
   *   Enforces max 1 Legendary & max 1 Mega across the 6-mon raid team!
   */
  function solveDailyShinyRaid(snap, data, opts = {}) {
    const bossId = +(opts.bid ?? opts.bossId ?? 130);
    const region = opts.region || SLIM.regionOfDexId(bossId);
    const day = opts.day || snap?.today || RNG.parisDate();
    const trials = opts.trials || 48;
    const shCtx = STATS.createShinyBonusContext(snap, data?.species);
    const bossSpec = buildBossSpec(bossId, 'daily_raid', null, data, opts);

    const rule = { ...LEGAL.RULESETS.DAILY_SHINY_RAID };

    const ownUsable = (snap?.mons || []).filter(m =>
      m && !m.link89 && (!m.w || m.w === 'box' || m.w === 'team')
    );
    const lentUsable = (snap?.borrowedMons || []).filter(m =>
      m && m.unlocked && !LEGAL.isLegend(m.i)
    );

    const compiledOwn = ownUsable
      .map(m => compileCombatant(m, bossSpec, shCtx, data))
      .filter(Boolean)
      .sort((a, b) => b.soloScore - a.soloScore);

    const compiledLent = lentUsable
      .map(m => compileCombatant(m, bossSpec, shCtx, data))
      .filter(Boolean)
      .sort((a, b) => b.soloScore - a.soloScore);

    // Keep diverse top candidates (regular, legend, mega) so 1-Legend / 1-Mega cap combinations never starve!
    function shortlist(list, limit) {
      const reg = [], leg = [], mega = [];
      const seen = new Set();
      for (const u of list) {
        const key = `${u.id}:${u.mon.s ? 1 : 0}:${u.mon.borrowed ? u.mon.u : ''}`;
        if (seen.has(key)) continue;
        seen.add(key);
        if (LEGAL.isMegaForm(u.id)) mega.push(u);
        else if (LEGAL.isLegend(u.id)) leg.push(u);
        else reg.push(u);
      }
      return [
        ...reg.slice(0, limit),
        ...leg.slice(0, Math.min(6, leg.length)),
        ...mega.slice(0, Math.min(6, mega.length))
      ];
    }

    const topOwn = shortlist(compiledOwn, opts.ownShortlist || 12);
    const topLent = shortlist(compiledLent, opts.lentShortlist || 12);

    function solveWithPool(allowFriends) {
      // Generate top own pairs (1 or 2 own mons)
      const ownPairs = [];
      if (topOwn.length === 1) {
        if (LEGAL.isTeamLegal([topOwn[0].mon], rule)) ownPairs.push([topOwn[0]]);
      } else {
        for (let i = 0; i < topOwn.length; i++) {
          for (let j = i + 1; j < topOwn.length; j++) {
            const pairMons = [topOwn[i].mon, topOwn[j].mon];
            if (LEGAL.isTeamLegal(pairMons, rule)) {
              ownPairs.push([topOwn[i], topOwn[j]]);
            }
          }
        }
      }
      ownPairs.sort((a, b) => (b[0].soloScore + (b[1]?.soloScore || 0)) - (a[0].soloScore + (a[1]?.soloScore || 0)));
      const candidateOwnPairs = ownPairs.slice(0, 18);

      let bestPlan = null;
      const compareSim = (a, b) =>
        b.sim.winRate - a.sim.winRate ||
        b.sim.dealtRatio - a.sim.dealtRatio ||
        a.sim.meanTurns - b.sim.meanTurns ||
        b.analyticScore - a.analyticScore;

      for (const ownUnits of candidateOwnPairs) {
        const ownMons = ownUnits.map(u => u.mon);
        let chosenLentUnits = [];

        if (allowFriends && topLent.length > 0) {
          // Greedily & branch-verify best up to 4 legal lent mons compatible with `ownMons` (respecting 1 Mega / 1 Legend / species apart!)
          const buildQuartet = (seedFirstIdx = -1) => {
            const accMons = ownMons.slice();
            const picked = [];
            if (seedFirstIdx >= 0 && seedFirstIdx < topLent.length) {
              const first = topLent[seedFirstIdx];
              if (LEGAL.canAddToTeam(accMons, first.mon, rule)) {
                accMons.push(first.mon);
                picked.push(first);
              }
            }
            for (const lu of topLent) {
              if (picked.length >= SLIM.RAID_CONFIG.LENT) break;
              if (picked.includes(lu)) continue;
              if (LEGAL.canAddToTeam(accMons, lu.mon, rule)) {
                accMons.push(lu.mon);
                picked.push(lu);
              }
            }
            return picked;
          };

          const quartets = [buildQuartet(-1)];
          // Also check if picking a Mega lent mon vs own Mega or alternate top-4 lent lead improves synergy
          for (let s = 0; s < Math.min(4, topLent.length); s++) quartets.push(buildQuartet(s));

          let bestQ = quartets[0];
          let bestQScore = -1;
          for (const q of quartets) {
            const sc = q.reduce((sum, u) => sum + u.soloScore, 0);
            if (sc > bestQScore) { bestQScore = sc; bestQ = q; }
          }
          chosenLentUnits = bestQ;
        }

        const humanMons = [...ownMons, ...chosenLentUnits.map(u => u.mon)];
        const npcSlotsNeeded = Math.max(0, SLIM.RAID_CONFIG.LENT - chosenLentUnits.length);
        const npcMons = generateRaidNpcBots(bossId, region, npcSlotsNeeded, humanMons, data, day);
        const npcUnits = npcMons.map(m => compileCombatant(m, bossSpec, shCtx, data)).filter(Boolean);

        const fullUnits = [...ownUnits, ...chosenLentUnits, ...npcUnits];
        const fullMons = fullUnits.map(u => u.mon);
        if (!LEGAL.isTeamLegal(fullMons, rule)) continue;

        const exactRaidSpec = buildBossSpec(bossId, 'daily_raid', fullMons, data, opts);
        const sim = simulate6v1Raid(exactRaidSpec, fullUnits, trials);
        const analyticScore = fullUnits.reduce((s, u) => s + u.soloScore, 0);

        let legends = 0, megas = 0;
        for (const m of fullMons) {
          if (LEGAL.isLegend(m.i)) legends++;
          if (LEGAL.isMegaForm(m.i)) megas++;
        }

        const entry = {
          bossId,
          region,
          day,
          ownTeam: ownMons.map(formatRaidMember),
          lentAllies: chosenLentUnits.map(u => formatRaidMember(u.mon)),
          npcAllies: npcMons.map(formatRaidMember),
          fullTeam: fullMons.map(formatRaidMember),
          eventTeamKey: `raid:${region}`,
          eventTeamUids: humanMons.map(m => String(m.u)),
          counts: {
            own: ownMons.length,
            borrowed: chosenLentUnits.length,
            npc: npcMons.length,
            legends,
            megas
          },
          sim,
          analyticScore: +analyticScore.toFixed(4)
        };

        if (!bestPlan || compareSim(bestPlan, entry) > 0) {
          bestPlan = entry;
        }
      }

      return bestPlan;
    }

    const ownOnlyFallback = solveWithPool(false);
    const optimal = lentUsable.length > 0 && opts.includeFriends !== false
      ? (solveWithPool(true) || ownOnlyFallback)
      : ownOnlyFallback;

    return {
      kind: 'daily_shiny_raid',
      bossId,
      region,
      day,
      optimal,
      ownOnlyFallback,
      usedFriendLend: (optimal?.counts?.borrowed || 0) > 0,
      unlockedFriendMonsCount: lentUsable.length
    };
  }

  /**
   * Solves 6-mon LegendZone / Elite / Chapter Mega Raid boss teams (including Mega Pidgeot 70181 at 0.896 / 7.4).
   */
  function solveBossTeam(snap, data, opts = {}) {
    const bossId = +(opts.bid ?? opts.bossId ?? 150);
    const z = BOSS_CONFIGS[bossId] || null;
    const isElite = !!(opts.tier > 0 || z?.mg);
    const rule = isElite
      ? { ...LEGAL.RULESETS.ELITE_BOSS, forbidBossBase: z?.mc ? null : bossId }
      : { ...LEGAL.RULESETS.LEGEND_BOSS, forbidBossBase: z?.mc ? null : bossId };

    const shCtx = STATS.createShinyBonusContext(snap, data?.species);
    const ownUsable = (snap?.mons || []).filter(m =>
      m && !m.link89 && (!m.w || m.w === 'box' || m.w === 'team')
    );
    // In LegendZone / Elite v0.6.31, player can also borrow 1 friend mon (marked used on win)
    const lentUsable = opts.includeFriends !== false && !z?.mc
      ? (snap?.borrowedMons || []).filter(m => m && m.unlocked && !LEGAL.isLegend(m.i))
      : [];

    const prelimSpec = buildBossSpec(bossId, 'boss', ownUsable.slice(0, 6), data, opts);

    function solveSix(poolMons, maxBorrowed) {
      const r = { ...rule, maxBorrowed };
      const units = poolMons
        .map(m => compileCombatant(m, prelimSpec, shCtx, data))
        .filter(Boolean)
        .sort((a, b) => b.soloScore - a.soloScore);

      const picked = [];
      const pickedMons = [];
      for (const u of units) {
        if (picked.length >= 6) break;
        if (LEGAL.canAddToTeam(pickedMons, u.mon, r)) {
          picked.push(u);
          pickedMons.push(u.mon);
        }
      }
      if (!picked.length) return null;

      const exactSpec = buildBossSpec(bossId, 'boss', pickedMons, data, opts);
      const recompiled = pickedMons.map(m => compileCombatant(m, exactSpec, shCtx, data));
      const sim = simulate6v1Raid(exactSpec, recompiled, opts.trials || 64);
      return {
        bossId,
        hpMult: exactSpec.hpMult,
        pwrMult: exactSpec.pwrMult,
        weather: exactSpec.weather,
        team: pickedMons.map(formatRaidMember),
        sim
      };
    }

    const ownOnlyFallback = solveSix(ownUsable, 0);
    const withFriend = lentUsable.length > 0 ? solveSix([...ownUsable, ...lentUsable], 1) : null;
    const optimal = withFriend && (
      !ownOnlyFallback ||
      withFriend.sim.winRate > ownOnlyFallback.sim.winRate ||
      (withFriend.sim.winRate === ownOnlyFallback.sim.winRate && withFriend.sim.meanTurns < ownOnlyFallback.sim.meanTurns)
    ) ? withFriend : ownOnlyFallback;

    return {
      kind: 'boss',
      bossId,
      bossKnobs: z ? { hp: z.n[0], power: z.n[1], weather: z.w || null } : null,
      optimal,
      ownOnlyFallback,
      usedFriendLend: !!optimal?.team?.some(m => m.borrowed)
    };
  }

  /**
   * Mega Raids & Legendary / Boss Raids Marginal Win-Rate ROI Solver (Section 15.1 `t1422u` & Section 14.1):
   *   - Computes baseline win rate X% (including friends' lent Pokémon where applicable)
   *   - Evaluates top ungraduated cultivation candidates raised to Lv100 / +1 Rank -> new win rate Y% (+Z% jump)
   *   - Supports `"一队通吃"` 6-tier sweep check STRICTLY ONLY for 6-tier Legendary/Mega Raids (e.g. Primal Groudon 73831),
   *     NEVER for Battle Tower!
   */
  function solveBossMarginalRoi(snap, data, opts = {}) {
    const bossId = +(opts.bid ?? opts.bossId ?? 73831);
    const mode = opts.mode === 'daily_raid' ? 'daily_raid' : 'boss';
    const tier = Math.max(0, Math.min(5, +(opts.tier ?? (BOSS_CONFIGS[bossId]?.mg ? 1 : 0))));
    const trials = Math.max(24, Math.min(128, +(opts.trials || 48)));
    const rules = STATS.resolveCandyRules(snap);

    const runBaseline = (customSnap) => {
      if (mode === 'daily_raid') {
        const r = solveDailyShinyRaid(customSnap, data, { ...opts, bid: bossId, trials });
        return { winRate: r.optimal?.sim?.winRate || 0, dealtRatio: r.optimal?.sim?.dealtRatio || 0, team: r.optimal?.fullTeam || [], usedFriendLend: r.usedFriendLend };
      }
      const r = solveBossTeam(customSnap, data, { ...opts, bid: bossId, tier, trials });
      return { winRate: r.optimal?.sim?.winRate || 0, dealtRatio: r.optimal?.sim?.dealtRatio || 0, team: r.optimal?.team || [], usedFriendLend: r.usedFriendLend };
    };

    const baseRes = runBaseline(snap);
    const basePct = +(baseRes.winRate * 100).toFixed(1);

    // Shortlist ungraduated candidates with highest combat score against this boss
    const shCtx = STATS.createShinyBonusContext(snap, data?.species);
    const bossSpec = buildBossSpec(bossId, mode === 'daily_raid' ? 'daily_raid' : 'boss', null, data, { ...opts, tier });

    const ungraduated = (snap?.mons || []).filter(m =>
      m && !m.borrowed && !m.link89 && (!m.w || m.w === 'box' || m.w === 'team') && !STATS.isGraduatedForCultivation(m, data)
    );

    const preRanked = ungraduated
      .map((m) => {
        const targetLv = rules.cap;
        const targetRk = (m.l || 1) < targetLv ? (m.r || 0) : Math.min(5, (m.r || 0) + 1);
        const upgraded = { ...m, l: targetLv, level: targetLv, r: targetRk, rank: targetRk };
        const uCur = compileCombatant(m, bossSpec, shCtx, data);
        const uUp = compileCombatant(upgraded, bossSpec, shCtx, data);
        const potJump = (uUp?.soloScore || 0) - (uCur?.soloScore || 0);
        return { m, targetLv, targetRk, upgraded, potJump, peakScore: uUp?.soloScore || 0 };
      })
      .filter(x => x.potJump > 1e-4)
      .sort((a, b) => b.peakScore - a.peakScore || b.potJump - a.potJump)
      .slice(0, opts.maxCandidates || 10);

    const upgrades = [];
    for (const cand of preRanked) {
      const m = cand.m;
      const cost = STATS.minCandyCostToTarget(m, cand.targetLv, rules, null, {
        targetRank: cand.targetRk,
        allowRare: false
      });
      const modSnap = {
        ...snap,
        mons: (snap?.mons || []).map(x => (String(x.u) === String(m.u) ? cand.upgraded : x))
      };
      const nextRes = runBaseline(modSnap);
      const nextPct = +(nextRes.winRate * 100).toFixed(1);
      const deltaPct = +(nextPct - basePct).toFixed(1);
      const dealtJump = +((nextRes.dealtRatio - baseRes.dealtRatio) * 100).toFixed(1);
      if (deltaPct <= 0 && dealtJump <= 0.5) continue;

      const name = data?.species?.sp?.[m.i]?.n || String(m.i);
      const bottleneck = (m.l || 1) < rules.cap ? '缺经验' : '缺升阶';
      const targetDesc = cand.targetRk > (m.r || 0)
        ? `Lv.${cand.targetLv} · ${cand.targetRk}阶`
        : `Lv.${cand.targetLv}`;

      upgrades.push({
        uid: String(m.u),
        id: +m.i,
        name,
        shiny: !!m.s,
        fromLevel: m.l || 1,
        fromRank: m.r || 0,
        toLevel: cand.targetLv,
        toRank: cand.targetRk,
        bottleneck,
        beforeWinPct: basePct,
        afterWinPct: nextPct,
        winDeltaPct: deltaPct,
        dealtDeltaPct: dealtJump,
        xlEquivalentCost: cost.xlEquivalent,
        candyDose: cost.dose,
        gemsNeeded: cost.gemsNeeded,
        roiPerXl: +((Math.max(0.2, deltaPct) + dealtJump * 0.1) / Math.max(0.2, cost.xlEquivalent)).toFixed(4),
        concreteText: `当前胜率 ${basePct}% → 练 ${name} 至 ${targetDesc} → 胜率 ${nextPct}% (+${deltaPct}%)`
      });
    }

    upgrades.sort((a, b) => b.winDeltaPct - a.winDeltaPct || b.roiPerXl - a.roiPerXl || b.dealtDeltaPct - a.dealtDeltaPct);

    // "一队通吃" 6-tier evaluation ONLY for 6-tier Legendary/Mega Raids (`BOSS_CONFIGS[bossId]` with `e`/`mg`), NEVER Battle Tower!
    let oneTeamAllTiers = null;
    const z = BOSS_CONFIGS[bossId];
    if (mode === 'boss' && z && !z.mc && opts.checkAllSixTiers !== false) {
      const topTeam = solveBossTeam(snap, data, { ...opts, bid: bossId, tier: 5, chroma: true, trials: 32 }).optimal;
      if (topTeam?.team?.length) {
        const tierSpecs = [
          { key: 'normal', label: '普通/I阶', tier: z.mg ? 1 : 0, chroma: false },
          { key: 'elite1', label: '精英I', tier: 1, chroma: false },
          { key: 'elite2', label: '精英II', tier: 2, chroma: false },
          { key: 'elite3', label: '精英III', tier: 3, chroma: false },
          { key: 'elite4', label: '精英IV', tier: 4, chroma: false },
          { key: 'chroma', label: '精英V/异色捕获', tier: 5, chroma: true }
        ];
        const rawTeamMons = topTeam.team.map(tm =>
          (snap?.mons || []).find(x => String(x.u) === tm.uid) ||
          (snap?.borrowedMons || []).find(x => String(x.u) === tm.uid)
        ).filter(Boolean);
        const tierResults = tierSpecs.map((ts) => {
          const sp = buildBossSpec(bossId, 'boss', rawTeamMons, data, { tier: ts.tier, chroma: ts.chroma });
          const units = rawTeamMons.map(m => compileCombatant(m, sp, shCtx, data)).filter(Boolean);
          const sim = simulate6v1Raid(sp, units, 24);
          return { ...ts, winPct: +(sim.winRate * 100).toFixed(1) };
        });
        oneTeamAllTiers = {
          appliesTo: '6档传说/超级团体战一队通吃',
          team: topTeam.team,
          tiers: tierResults,
          allClearable: tierResults.every(t => t.winPct > 0)
        };
      }
    }

    return {
      kind: 'boss_marginal_roi',
      bossId,
      mode,
      tier,
      baselineWinPct: basePct,
      baselineDealtPct: +(baseRes.dealtRatio * 100).toFixed(1),
      baselineTeam: baseRes.team,
      usedFriendLend: baseRes.usedFriendLend,
      upgrades: upgrades.slice(0, opts.topK || 8),
      oneTeamAllTiers
    };
  }

  return Object.freeze({
    BOSS_CONFIGS,
    buildBossSpec,
    compileCombatant,
    simulate6v1Raid,
    generateRaidNpcBots,
    solveDailyShinyRaid,
    solveBossTeam,
    solveBossMarginalRoi
  });
});
