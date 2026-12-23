/**
 * Poke'Catch Planner v4.0.1 — Pokéblock Graduation & Daily 10-Mon Solver (v0.6.31)
 * Features:
 *   - 16 fixed bosses table prioritizing Red Pokéblock (`atk` / 辣味) & Blue Pokéblock (`spa` / 涩味) at the top.
 *   - Uses `cardStats` full-strength isolation (never polluted by active Deoxys / Elite `adv.zone`).
 *   - Fast deterministic 150s riposte timeline simulator + move-ban optimizer.
 */
(function (root, factory) {
  const stats = (typeof module === 'object' && module.exports) ? require('../stats-candy.js') : root.PCP_STATS_CANDY;
  const legal = (typeof module === 'object' && module.exports) ? require('./team-legality.js') : root.PCP_TEAM_LEGALITY;
  const rng = (typeof module === 'object' && module.exports) ? require('../rng.js') : root.PCP_RNG;
  const api = factory(stats, legal, rng);
  if (typeof module === 'object' && module.exports) module.exports = api;
  root.PCP_SOLVER_POKEBLOCK = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function (STATS, LEGAL, RNG) {
  'use strict';

  // Official 16 fixed Pokéblock bosses in CONFIG.BLOC_BOSS.BOSSES order
  const FIXED_16_BOSSES = Object.freeze([
    143, 217, 463, 631, 317, 89, 518, 321,
    71, 450, 306, 604, 473, 297, 214, 279
  ]);

  const TASTE_LABELS = Object.freeze({
    atk: { key: 'atk', color: 'red', zh: '红色宝可方块', flavor: '辣味 · 物攻' },
    spa: { key: 'spa', color: 'blue', zh: '蓝色宝可方块', flavor: '涩味 · 特攻' },
    def: { key: 'def', color: 'yellow', zh: '黄色宝可方块', flavor: '酸味 · 防御' },
    spd: { key: 'spd', color: 'green', zh: '绿色宝可方块', flavor: '苦味 · 特防' },
    spe: { key: 'spe', color: 'pink', zh: '粉色宝可方块', flavor: '甜味 · 速度' },
    all: { key: 'all', color: 'multi', zh: '全色宝可方块', flavor: '周末混合口味' }
  });

  const STAT_KEYS = ['hp', 'atk', 'def', 'spa', 'spd', 'spe'];

  function calcBlocRewardDelta(blocData, taste, stepBefore, stepAfter) {
    const steps = stepsForTaste(blocData || { multi: 'all', steps: [], msteps: [] }, taste);
    const s0 = Math.max(0, Math.floor(+stepBefore || 0));
    const s1 = Math.max(s0, Math.min((steps?.length || 1) - 1, Math.floor(+stepAfter || 0)));
    let blocks = 0;
    let mysteryCandies = 0;
    for (let idx = Math.max(1, s0 + 1); idx <= s1; idx++) {
      const st = steps[idx];
      if (!st) continue;
      blocks += +(st.g || 0);
      mysteryCandies += +(st.rb || 0);
    }
    const blockName = TASTE_LABELS[taste]?.zh || '宝可方块';
    const shortColor = taste === 'atk' ? '红方块'
      : taste === 'spa' ? '蓝方块'
      : taste === 'def' ? '黄方块'
      : taste === 'spd' ? '绿方块'
      : taste === 'spe' ? '粉方块'
      : '全色方块';
    const parts = [];
    if (blocks > 0) parts.push(`+${blocks} 个${shortColor}`);
    if (mysteryCandies > 0) parts.push(`+${mysteryCandies} 颗神秘糖果`);
    return {
      stepBefore: s0,
      stepAfter: s1,
      stepDelta: s1 - s0,
      blocks,
      mysteryCandies,
      blockName,
      shortColor,
      summary: parts.length ? parts.join('、') : '+0 个方块'
    };
  }

  function predictMysteryCandyTaste(mon, seed, opts = {}) {
    const uid = String(mon?.u ?? mon?.uid ?? '');
    const td = Math.max(0, Math.floor(+(mon?.td ?? 0)));
    const tasteStats = ['atk', 'def', 'spa', 'spd', 'spe'];
    const targetUp = tasteStats.includes(opts.targetUp) ? opts.targetUp : (opts.preferStat || 'atk');
    const targetHate = tasteStats.includes(opts.targetHate) ? opts.targetHate : (targetUp === 'atk' ? 'spa' : 'atk');
    const maxRerolls = Math.max(1, Math.min(256, +(opts.maxRerolls || 32)));
    const key = opts.key || RNG.CS_HASH_KEY;

    if (!uid || !seed || (seed.since === '' && seed.id === '')) {
      return { uid, td, nextRolls: [], hitTargetUpAt: null, hitPerfectAt: null };
    }

    const roll = RNG.mkRoll(key, seed.since, seed.id);
    let curHate = mon?.taste?.h || null;
    const nextRolls = [];
    let hitTargetUpAt = null;
    let hitRedOrBlueAt = null;
    let hitRedOrBlueFlavor = null;
    let hitPerfectAt = null;

    for (let step = 1; step <= maxRerolls; step++) {
      const hateChoices = tasteStats.filter(x => x !== curHate);
      const r0 = roll('taste', `${uid}:${td + step - 1}`, 0);
      const nextHate = hateChoices[Math.min(hateChoices.length - 1, Math.floor(r0 * hateChoices.length))];

      const upChoices = tasteStats.filter(x => x !== nextHate);
      const r1 = roll('taste', `${uid}:${td + step - 1}`, 1);
      const nextUp = upChoices[Math.min(upChoices.length - 1, Math.floor(r1 * upChoices.length))];

      curHate = nextHate;
      if (step <= 6) {
        nextRolls.push({ candyCost: step, up: nextUp, hate: nextHate });
      }
      if (hitTargetUpAt === null && nextUp === targetUp && nextHate !== targetUp) {
        hitTargetUpAt = step;
      }
      if (hitPerfectAt === null && nextUp === targetUp && nextHate === targetHate) {
        hitPerfectAt = step;
      }
      if (hitRedOrBlueAt === null && (nextUp === 'atk' || nextUp === 'spa') && nextUp === targetUp) {
        hitRedOrBlueAt = step;
        hitRedOrBlueFlavor = nextUp === 'atk' ? '红方块(辣/物攻)' : '蓝方块(涩/特攻)';
      }
    }

    return {
      uid,
      td,
      targetUp,
      targetHate,
      nextRolls,
      hitTargetUpAt,
      hitPerfectAt,
      hitRedOrBlueAt,
      hitRedOrBlueFlavor
    };
  }

  function findMysteryCandySnipes(snap, data, opts = {}) {
    const maxCandies = Math.max(1, Math.min(5, +(opts.maxCandies || 2)));
    const minBst = +(opts.minBst || 470);
    const seed = snap?.seed || { since: '', id: '' };
    const bagMystery = Math.max(0, Math.floor(+(snap?.items?.['mystery-candy'] || 0)));
    const results = [];

    for (const m of snap?.mons || []) {
      if (!m || m.borrowed || m.link89) continue;
      const sp = data?.bloc?.sp?.[m.i]?.[0];
      if (!sp) continue;
      const bst = sp[0] + sp[1] + sp[2] + sp[3] + sp[4] + sp[5];
      if (bst < minBst && (m.l || 1) < 80 && (m.r || 0) < 2) continue;

      const recStat = STATS.recommendedTasteStat(m, data);
      if (recStat !== 'atk' && recStat !== 'spa') continue;
      const idealHate = recStat === 'atk' ? 'spa' : 'atk';

      const curUp = +(m.taste?.up?.[recStat] || 0);
      if (curUp >= 10 && m.taste?.h !== recStat) continue;
      if (curUp > 0 && m.taste?.h === idealHate) continue;

      const pred = predictMysteryCandyTaste(m, seed, {
        targetUp: recStat,
        targetHate: idealHate,
        maxRerolls: maxCandies
      });

      const hitStep = pred.hitPerfectAt && pred.hitPerfectAt <= maxCandies
        ? pred.hitPerfectAt
        : (pred.hitTargetUpAt && pred.hitTargetUpAt <= maxCandies ? pred.hitTargetUpAt : null);

      if (hitStep != null) {
        const rollInfo = pred.nextRolls[hitStep - 1];
        results.push({
          uid: String(m.u),
          id: +m.i,
          name: data?.species?.sp?.[m.i]?.n || String(m.i),
          level: m.l || 1,
          rank: m.r || 0,
          shiny: !!(m.s || m.shiny),
          bst,
          candiesNeeded: hitStep,
          affordableNow: bagMystery >= hitStep,
          bagMystery,
          targetStat: recStat,
          targetColor: recStat === 'atk' ? 'red' : 'blue',
          rolledUp: rollInfo?.up || recStat,
          rolledHate: rollInfo?.hate || idealHate,
          perfectNature: rollInfo?.hate === idealHate,
          label: `${hitStep}颗神秘糖 → +${recStat === 'atk' ? '物攻(红)' : '特攻(蓝)'}/-${rollInfo?.hate || idealHate}`
        });
      }
    }

    results.sort((a, b) =>
      a.candiesNeeded - b.candiesNeeded ||
      (b.perfectNature ? 1 : 0) - (a.perfectNature ? 1 : 0) ||
      (b.rank - a.rank) ||
      (b.level - a.level) ||
      (b.bst - a.bst)
    );
    return results.slice(0, opts.limit || 12);
  }

  function stepsForTaste(blocData, taste) {
    return taste === blocData.multi ? blocData.msteps : blocData.steps;
  }

  function stepLabel(blocData, stepIdx, taste) {
    const steps = stepsForTaste(blocData, taste);
    const s = steps?.[stepIdx];
    if (!s) return '';
    const romans = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X'];
    return s.r ? `等阶${romans[Math.floor(s.r) - 1] || s.r}${s.r % 1 ? '+' : ''}` : `Lv.${s.lv}`;
  }

  function compileBossStage(blocData, bossId, stepIdx, taste) {
    const steps = stepsForTaste(blocData, taste);
    const pe = steps[stepIdx];
    const bs = blocData.bosses[bossId].st;
    const bst = bs.reduce((a, b) => a + b, 0);
    const norm = blocData.cfg.BST / bst;
    const lv = pe.lv;
    const rkMult = Math.pow(blocData.rs, pe.r || 0);
    const calc = (idx, key) =>
      Math.floor((Math.floor((2 * bs[idx] * norm * lv) / 100) + 5) * rkMult * (key === taste ? 1 + blocData.cfg.LIKE : 1));
    const rawHp = Math.floor((Math.floor((2 * bs[0] * norm * lv) / 100) + lv + 10) * rkMult);
    return {
      level: lv,
      types: blocData.bosses[bossId].t,
      stats: {
        atk: calc(1, 'atk'),
        def: calc(2, 'def'),
        spa: calc(3, 'spa'),
        spd: calc(4, 'spd'),
        spe: calc(5, 'spe')
      },
      hp: Math.round(rawHp * blocData.cfg.HP_K * (pe.hp ?? 1))
    };
  }

  function dmgFormula(lv, power, atk, def) {
    return Math.floor(Math.floor((Math.floor((2 * lv) / 5 + 2) * power * atk) / Math.max(1, def)) / 50) + 2;
  }

  function typeEff(blocData, moveType, defTypes) {
    let e = 1;
    for (const dt of defTypes) e *= blocData.tc?.[moveType]?.[dt] ?? 1;
    return e;
  }

  // Exact Game.bestMoveAgainst move selector (respecting move bans)
  function pickBlocMove(blocData, movesData, speciesId, lv, ban, bossTypes) {
    const sp = blocData.sp[speciesId];
    if (!sp) return null;
    if (!ban?.length && blocData._tk) {
      const tkIdx = blocData._tk[bossTypes.join('/')];
      const br = blocData.best?.[speciesId]?.[tkIdx];
      if (br) {
        let mi = null;
        for (let j = 0; j < br.length; j += 2) {
          if (br[j] <= lv) mi = br[j + 1];
          else break;
        }
        if (mi != null && blocData.moves?.[mi]) {
          const mv = blocData.moves[mi];
          return { key: mv[0], type: mv[1], cat: mv[2], power: mv[3] };
        }
      }
    }
    if (!movesData?.learn?.[speciesId]) return null;
    const row = movesData.learn[speciesId];
    const banSet = ban?.length ? new Set(ban) : null;
    const list = [];
    for (let j = 0; j < row.length; j += 2) {
      if (row[j] <= lv) list.push(movesData.mv[row[j + 1]]);
    }
    let allowed = banSet ? list.filter(mv => mv && !banSet.has(mv[0])) : list;
    if (!allowed.some(mv => mv && !mv[5] && mv[3] > 0)) allowed = list;

    const baseStats = sp[0], types = sp[1];
    let best = null, bv = -1;
    for (const mv of allowed) {
      if (!mv || mv[5] || mv[3] <= 0) continue;
      const e = typeEff(blocData, mv[1], bossTypes);
      const v = mv[3] * (mv[4] / 100) * (types.includes(mv[1]) ? 1.5 : 1) * e * (mv[2] === 'phys' ? baseStats[1] : baseStats[3]);
      if (v > bv) { bv = v; best = mv; }
    }
    if (!best || bv <= 0) {
      bv = -1;
      for (const mv of allowed) {
        if (!mv || mv[5] || mv[3] <= 0) continue;
        const v = mv[3] * (mv[4] / 100) * (types.includes(mv[1]) ? 1.5 : 1) * (mv[2] === 'phys' ? baseStats[1] : baseStats[3]);
        if (v > bv) { bv = v; best = mv; }
      }
    }
    return best ? { key: best[0], type: best[1], cat: best[2], power: best[3] } : null;
  }

  /**
   * Compiles an ally unit using v0.6.30+ `Game.cardStats`: own level, full rank, HP_BOOST always (zone-isolated!).
   */
  function compileBlocUnit(blocData, movesData, mon, shBonusFn, bossTypes) {
    const id = +(mon.i ?? mon.id);
    const sp = blocData.sp[id];
    if (!sp) return null;
    const lv = Math.min(100, Math.max(1, +(mon.l ?? mon.level ?? 1)));
    const rk = Math.min(blocData.rmax || 5, Math.max(0, Math.floor(+(mon.r ?? mon.rank ?? 0))));
    const shB = (mon.s || mon.shiny) ? (shBonusFn ? shBonusFn(mon) : 0.2) : 0;
    const scale = (1 + shB) * Math.pow(blocData.rs || 1.15, rk);
    const st = {};
    STAT_KEYS.forEach((k, idx) => {
      st[k] = k === 'hp'
        ? Math.floor((Math.floor((2 * sp[0][0] * lv) / 100) + lv + 10) * scale)
        : Math.floor((Math.floor((2 * sp[0][idx] * lv) / 100) + 5) * scale * STATS.tasteStatMult(mon.taste, k));
    });
    const maxHp = Math.floor(st.hp * Math.min(blocData.hlm || 2.5, 1 + ((blocData.hls || 1.5) * lv) / 100) * (blocData.hpb || 1.1));
    const mv = pickBlocMove(blocData, movesData, id, lv, mon.b || mon.ban, bossTypes);
    if (!mv) return null;
    return {
      mon,
      id,
      L: lv,
      st,
      mv,
      cat: mv.cat === 'spec' ? 'spa' : 'atk',
      stab: sp[1].includes(mv.type) ? 1.5 : 1,
      max: maxHp,
      types: sp[1]
    };
  }

  function ensureBlocIndexes(blocData) {
    if (!blocData._tk) {
      blocData._tk = {};
      (blocData.tk || []).forEach((k, i) => { blocData._tk[k] = i; });
    }
  }

  /**
   * Exact port of `BlocBoss.plan` 150s timeline battle simulator.
   */
  function simulateBlocPlan(blocData, movesData, teamMons, dayInfo, shBonusFn, explicitSeed = null, unitCache = null) {
    ensureBlocIndexes(blocData);
    if (!teamMons?.length || !LEGAL.isTeamLegal(teamMons, LEGAL.RULESETS.POKEBLOCK)) return null;
    const cfg = blocData.cfg;
    const bossId = +dayInfo.boss;
    const taste = dayInfo.taste || 'atk';
    const attempt = +(dayInfo.attempt || 1);
    const seedStr = `${dayInfo.day}|${teamMons.map(m => m.u ?? m.uid).join(',')}${attempt > 1 ? '|' + attempt : ''}`;
    const rand = RNG.lcg16807(explicitSeed ?? RNG.fnv1a(seedStr));
    const steps = stepsForTaste(blocData, taste);

    let step = 0;
    let M = compileBossStage(blocData, bossId, 0, taste);
    let bossHp = M.hp;
    let totalDmg = 0;
    let lastTime = 0;

    const units = [];
    for (const m of teamMons) {
      const base = unitCache?.get(m) || compileBlocUnit(blocData, movesData, m, shBonusFn, M.types);
      if (!base) return null;
      units.push({ ...base, hp: base.max, ko: null });
    }

    const n = units.length;
    const bossInterval = cfg.BOSS_S / (taste === 'spe' ? 1 + cfg.LIKE : 1);
    const bossMoves = blocData.bosses[bossId].mv;
    let nextBossAt = bossInterval;
    let bossMvCursor = Math.floor(rand() * bossMoves.length);
    const timers = units.map((_, i) => ({
      hit: 0.3 + (i * cfg.HIT_S) / n,
      sp: cfg.SPECIAL_S * (0.35 + (0.65 * i) / n)
    }));

    const dealHit = (t, u, mult) => {
      const def = u.cat === 'atk' ? M.stats.def : M.stats.spd;
      const crit = rand() < 1 / 16;
      const roll = 0.85 + 0.15 * rand();
      const base = dmgFormula(u.L, u.mv.power, u.st[u.cat], def) * u.stab * Math.max(0.25, typeEff(blocData, u.mv.type, M.types));
      const dmg = Math.round(base * roll * (crit ? 1.5 : 1) * mult * cfg.TEAM_K);
      totalDmg += dmg;
      let rem = dmg;
      while (rem >= bossHp && step < steps.length - 1) {
        rem -= bossHp;
        step++;
        M = compileBossStage(blocData, bossId, step, taste);
        bossHp = M.hp;
        lastTime = t;
      }
      bossHp = Math.max(0, bossHp - rem);
    };

    const alive = units.slice();
    for (let it = 0; it < 20000 && alive.length > 0; it++) {
      let nextT = nextBossAt, who = -1, action = 'boss';
      for (let i = 0; i < n; i++) {
        if (units[i].ko != null) continue;
        if (timers[i].sp < nextT) { nextT = timers[i].sp; who = i; action = 'sp'; }
        if (timers[i].hit < nextT) { nextT = timers[i].hit; who = i; action = 'hit'; }
      }
      if (nextT >= cfg.RIPOSTE_S) break;
      lastTime = nextT;

      if (action === 'hit') {
        dealHit(nextT, units[who], 1);
        timers[who].hit = nextT + cfg.HIT_S * (0.92 + 0.16 * rand());
      } else if (action === 'sp') {
        dealHit(nextT, units[who], cfg.SPECIAL_X);
        timers[who].sp = nextT + cfg.SPECIAL_S;
        timers[who].hit = Math.max(timers[who].hit, nextT + 1);
      } else {
        const mv = bossMoves[bossMvCursor++ % bossMoves.length];
        const isSpread = cfg.SPREAD.includes(mv[0]);
        const bAtk = mv[2] === 'spec' ? M.stats.spa : M.stats.atk;
        const bStab = blocData.bosses[bossId].t.includes(mv[1]) ? 1.5 : 1;
        const targets = isSpread ? alive : [alive[Math.floor(rand() * alive.length)]];
        for (const c of targets) {
          const cDef = mv[2] === 'spec' ? c.st.spd : c.st.def;
          const base = dmgFormula(M.level, mv[3], bAtk, cDef) * bStab * typeEff(blocData, mv[1], c.types);
          const dmg = Math.round(base * (0.85 + 0.15 * rand()) * (isSpread ? cfg.SPREAD_X : 1) * cfg.BOSS_K);
          c.hp = Math.max(0, c.hp - dmg);
          if (c.hp === 0) c.ko = nextT;
        }
        for (let i = alive.length - 1; i >= 0; i--) {
          if (alive[i].ko != null) alive.splice(i, 1);
        }
        nextBossAt = nextT + bossInterval;
      }
    }

    const got = steps.slice(1, step + 1).reduce((a, s) => a + (s.g || 0), 0);
    const rb = steps.slice(1, step + 1).reduce((a, s) => a + (s.rb || 0), 0);
    return {
      step,
      progress: +(step + (1 - bossHp / Math.max(1, M.hp))).toFixed(4),
      stepLabel: stepLabel(blocData, step, taste),
      dmg: totalDmg,
      got,
      rb,
      duration: units.every(c => c.ko != null) ? +lastTime.toFixed(2) : cfg.RIPOSTE_S,
      moves: units.map(c => c.mv.key)
    };
  }

  /**
   * Solves optimal 10-mon team for a single fixed boss & taste (today's deterministic seed or multi-day spread).
   */
  function solveBoss10Team(blocData, movesData, bossId, taste, poolMons, shBonusFn, opts = {}) {
    ensureBlocIndexes(blocData);
    if (!blocData?.bosses?.[bossId]) return null;
    const M0 = compileBossStage(blocData, bossId, 0, taste);
    const unitCache = new Map();

    const scored = [];
    for (const m of poolMons) {
      const u = compileBlocUnit(blocData, movesData, m, shBonusFn, M0.types);
      if (!u) continue;
      unitCache.set(m, u);
      const def = u.cat === 'atk' ? M0.stats.def : M0.stats.spd;
      const d = dmgFormula(u.L, u.mv.power, u.st[u.cat], def) * u.stab * Math.max(0.25, typeEff(blocData, u.mv.type, M0.types));
      const tough = u.max * Math.min(u.st.def, u.st.spd);
      scored.push({ m, score: d * Math.sqrt(tough) * ((m.s || m.shiny) ? 1.02 : 1) });
    }
    scored.sort((a, b) => {
      if (b.score !== a.score) return b.score - a.score;
      const sh = (!!(b.m.s || b.m.shiny) - !!(a.m.s || a.m.shiny));
      if (sh) return sh;
      const rk = (+(b.m.r || 0)) - (+(a.m.r || 0));
      if (rk) return rk;
      return (+(b.m.l || 0)) - (+(a.m.l || 0));
    });
    if (!scored.length) return null;

    const candLimit = opts.cand || 28;
    const cand = scored.slice(0, candLimit).map(x => x.m);
    const teamSize = blocData.cfg.TEAM || 10;

    let team = [];
    for (const x of scored) {
      if (team.length >= teamSize) break;
      if (LEGAL.canAddToTeam(team, x.m, LEGAL.RULESETS.POKEBLOCK)) team.push(x.m);
    }

    const daysCount = opts.days || 6;
    const sampleDays = opts.today
      ? [opts.today]
      : Array.from({ length: daysCount }, (_, i) => new Date(Date.UTC(2026, 0, 1 + i * 3)).toISOString().slice(0, 10));

    const evalLineup = (t) => {
      const runs = sampleDays
        .map(d => simulateBlocPlan(blocData, movesData, t, { day: d, boss: bossId, taste, attempt: opts.attempt || 1 }, shBonusFn, null, unitCache))
        .filter(Boolean);
      if (!runs.length) return null;
      const progs = runs.map(r => r.progress).sort((a, b) => a - b);
      const dmgs = runs.map(r => r.dmg).sort((a, b) => a - b);
      const mid = runs.length >> 1;
      const medProg = progs[mid];
      const medStep = Math.floor(medProg);
      return {
        medProgress: medProg,
        loProgress: progs[0],
        medStep,
        stepLabel: stepLabel(blocData, medStep, taste),
        dmg: dmgs[mid],
        got: runs.map(r => r.got).sort((a, b) => a - b)[mid],
        rb: runs.map(r => r.rb).sort((a, b) => a - b)[mid],
        value: opts.today ? medProg + dmgs[mid] * 1e-10 : medProg + progs[0] * 0.25 + dmgs[mid] * 1e-10
      };
    };

    let bestEval = evalLineup(team);
    const rounds = opts.rounds ?? 2;
    for (let r = 0; r < rounds; r++) {
      let improved = false;
      for (let i = 0; i < team.length; i++) {
        for (const c of cand) {
          if (team.includes(c)) continue;
          const trial = team.slice();
          trial[i] = c;
          if (!LEGAL.isTeamLegal(trial, LEGAL.RULESETS.POKEBLOCK)) continue;
          const ev = evalLineup(trial);
          if (ev && (!bestEval || ev.value > bestEval.value + 1e-9)) {
            team = trial;
            bestEval = ev;
            improved = true;
          }
        }
      }
      if (!improved) break;
    }

    // Seeded RNG Team-Ordering / UID Permutation Search (`H("${day}|${teamUids}")` Section 17.1 #2)
    if (opts.today && team.length > 1 && opts.permuteOrder !== false) {
      for (let i = 0; i < team.length; i++) {
        for (let j = i + 1; j < team.length; j++) {
          const permuted = team.slice();
          const tmp = permuted[i];
          permuted[i] = permuted[j];
          permuted[j] = tmp;
          const ev = evalLineup(permuted);
          if (ev && (!bestEval || ev.value > bestEval.value + 1e-9)) {
            team = permuted;
            bestEval = ev;
          }
        }
      }
    }

    return {
      bossId: +bossId,
      taste,
      tasteLabel: TASTE_LABELS[taste]?.zh || taste,
      team: team.map(m => ({
        uid: String(m.u ?? m.uid),
        id: +(m.i ?? m.id),
        level: +(m.l ?? m.level ?? 100),
        rank: +(m.r ?? m.rank ?? 5),
        shiny: !!(m.s || m.shiny)
      })),
      ids: team.map(m => +(m.i ?? m.id)),
      ...bestEval
    };
  }

  /**
   * Computes global cross-16-boss optimal 10-mon team for Red (`atk`) or Blue (`spa`) Pokéblock!
   */
  function solveGlobalFlavor10Team(blocData, movesData, taste, poolMons, shBonusFn, opts = {}) {
    ensureBlocIndexes(blocData);
    // Aggregate each candidate's offense*sqrt(toughness) across all 16 fixed bosses for this taste
    const totals = new Map();
    for (const bossId of FIXED_16_BOSSES) {
      const M0 = compileBossStage(blocData, bossId, 0, taste);
      for (const m of poolMons) {
        const u = compileBlocUnit(blocData, movesData, m, shBonusFn, M0.types);
        if (!u) continue;
        const def = u.cat === 'atk' ? M0.stats.def : M0.stats.spd;
        const d = dmgFormula(u.L, u.mv.power, u.st[u.cat], def) * u.stab * Math.max(0.25, typeEff(blocData, u.mv.type, M0.types));
        const tough = u.max * Math.min(u.st.def, u.st.spd);
        // Normalize per boss so tanky bosses don't skew weight
        totals.set(m, (totals.get(m) || 0) + Math.log1p(d * Math.sqrt(tough)));
      }
    }

    const ranked = [...totals.entries()].sort((a, b) => b[1] - a[1]).map(x => x[0]);
    const cand = ranked.slice(0, opts.cand || 18);
    let team = [];
    for (const m of ranked) {
      if (team.length >= 10) break;
      if (LEGAL.canAddToTeam(team, m, LEGAL.RULESETS.POKEBLOCK)) team.push(m);
    }

    const evalAcross16 = (t) => {
      let sumProg = 0, sumGot = 0, sumRb = 0, sumDmg = 0;
      const perBoss = [];
      for (const b of FIXED_16_BOSSES) {
        const res = simulateBlocPlan(blocData, movesData, t, { day: '2026-12-23', boss: b, taste }, shBonusFn);
        if (!res) continue;
        sumProg += res.progress;
        sumGot += res.got;
        sumRb += res.rb;
        sumDmg += res.dmg;
        perBoss.push({ bossId: b, step: res.step, dmg: res.dmg, got: res.got });
      }
      const count = Math.max(1, perBoss.length);
      return {
        avgProgress: +(sumProg / count).toFixed(3),
        avgBlocks: +(sumGot / count).toFixed(2),
        avgRainbow: +(sumRb / count).toFixed(2),
        avgDmg: Math.round(sumDmg / count),
        value: sumProg / count + sumDmg * 1e-11
      };
    };

    let best = evalAcross16(team);
    for (let i = 0; i < team.length; i++) {
      for (const c of cand) {
        if (team.includes(c)) continue;
        const trial = team.slice();
        trial[i] = c;
        if (!LEGAL.isTeamLegal(trial, LEGAL.RULESETS.POKEBLOCK)) continue;
        const ev = evalAcross16(trial);
        if (ev.value > best.value + 1e-9) {
          team = trial;
          best = ev;
        }
      }
    }

    return {
      taste,
      color: TASTE_LABELS[taste]?.color || taste,
      label: TASTE_LABELS[taste]?.zh || taste,
      team: team.map(m => ({
        uid: String(m.u ?? m.uid),
        id: +(m.i ?? m.id),
        level: +(m.l ?? m.level ?? 100),
        rank: +(m.r ?? m.rank ?? 5),
        shiny: !!(m.s || m.shiny)
      })),
      ids: team.map(m => +(m.i ?? m.id)),
      ...best
    };
  }

  /**
   * Returns complete Pokéblock graduation solution:
   *   1. Red Pokéblock (`atk`) & Blue Pokéblock (`spa`) global best teams prioritized FIRST!
   *   2. All 16 fixed bosses with their optimal 10-mon teams!
   */
  function solvePokeblockGraduation(data, opts = {}) {
    const scope = opts.scope === 'all' ? 'all' : 'obtainable';
    if (data?.precomputedBloc?.[scope]) {
      return data.precomputedBloc[scope];
    }

    const blocData = data.bloc;
    const movesData = data.moves;
    const allowedIds = scope === 'obtainable' && Array.isArray(data?.obtainable)
      ? new Set(data.obtainable.map(Number))
      : null;

    const makeGradPool = (preferStat) => {
      const ids = Object.keys(blocData.sp).map(Number).filter(id => !allowedIds || allowedIds.has(id));
      return ids.map(id => {
        const hate = preferStat === 'atk' ? 'spa' : 'atk';
        return {
          u: `grad_${preferStat}_${id}`,
          i: id,
          l: 100,
          r: 5,
          s: 1,
          taste: { h: hate, up: { [preferStat]: 25, spe: 0 } }
        };
      });
    };

    const poolAtk = makeGradPool('atk');
    const poolSpa = makeGradPool('spa');
    const shb = () => 0.2;

    const redBest = solveGlobalFlavor10Team(blocData, movesData, 'atk', poolAtk, shb, { cand: opts.cand || 16 });
    const blueBest = solveGlobalFlavor10Team(blocData, movesData, 'spa', poolSpa, shb, { cand: opts.cand || 16 });

    const bosses = FIXED_16_BOSSES.map((bid) => {
      const red = solveBoss10Team(blocData, movesData, bid, 'atk', poolAtk, shb, { cand: opts.cand || 16, days: 4, rounds: 1 });
      const blue = solveBoss10Team(blocData, movesData, bid, 'spa', poolSpa, shb, { cand: opts.cand || 16, days: 4, rounds: 1 });
      const preferred = (blue?.medProgress || 0) > (red?.medProgress || 0) ? blue : red;
      return {
        bossId: bid,
        bossTypes: blocData.bosses[bid]?.t || [],
        redTeam: red,
        blueTeam: blue,
        bestTeam: preferred
      };
    });

    return {
      kind: 'pokeblock_graduation',
      scope,
      priorityOrder: ['red', 'blue'],
      redBest,
      blueBest,
      fixedBossCount: FIXED_16_BOSSES.length,
      bosses
    };
  }

  /**
   * Solves player's live box optimal 10-mon team for today's `(bossId, taste)` + move-ban advice.
   */
  function solvePokeblockToday(snap, data, opts = {}) {
    const bossId = +(opts.bid ?? opts.bossId ?? FIXED_16_BOSSES[0]);
    const taste = ['atk', 'def', 'spa', 'spd', 'spe', 'all'].includes(opts.taste) ? opts.taste : 'atk';
    const day = opts.day || snap?.today || RNG.parisDate();
    const attempt = +(opts.attempt || (snap?.bloc?.played === day ? Math.min(2, (snap.bloc.runs ?? 1) + 1) : 1));
    const shCtx = STATS.createShinyBonusContext(snap, data?.species);

    const usable = (snap?.mons || []).filter(m =>
      m && !m.link89 && (!m.w || m.w === 'box' || m.w === 'team' || m.w === 'candy')
    );

    const solved = solveBoss10Team(
      data.bloc,
      data.moves,
      bossId,
      taste,
      usable,
      m => shCtx.bonus(m),
      { today: day, attempt, cand: opts.cand || 28, rounds: 2, permuteOrder: opts.permuteOrder !== false }
    );

    return {
      kind: 'pokeblock_today',
      day,
      bossId,
      taste,
      attempt,
      inLegendZoneWarning: !!(snap?.cur?.zone),
      zoneIsolatedCardStats: true,
      solution: solved
    };
  }

  return Object.freeze({
    FIXED_16_BOSSES,
    TASTE_LABELS,
    calcBlocRewardDelta,
    predictMysteryCandyTaste,
    findMysteryCandySnipes,
    compileBossStage,
    compileBlocUnit,
    simulateBlocPlan,
    solveBoss10Team,
    solveGlobalFlavor10Team,
    solvePokeblockGraduation,
    solvePokeblockToday
  });
});
