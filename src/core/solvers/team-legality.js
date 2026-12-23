/**
 * Poke'Catch Planner v4.0.0 — Unified Official v0.6.31 Team Legality Rules
 * Single Source of Truth for Underground, Pokéblock, Candy Factory, Daily Shiny Raid, and Bosses.
 */
(function (root, factory) {
  const slim = (typeof module === 'object' && module.exports) ? require('../save-slim.js') : root.PCP_SAVE_SLIM;
  const api = factory(slim);
  if (typeof module === 'object' && module.exports) module.exports = api;
  root.PCP_TEAM_LEGALITY = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function (SLIM) {
  'use strict';

  // Official FORMS.single bases: all forms (and normal + shiny) share ONE team slot
  const SINGLE_BASES = new Set([386, 479, 487, 492, 493, 641, 642, 645, 646, 648, 649, 720]);

  const MEGA_FORMS = new Set([
    70031, 70061, 70062, 70091, 70151, 70181, 70651, 70801, 70941, 71151,
    71271, 71301, 71421, 71501, 71502, 71811, 72081, 72121, 72141, 72291,
    72481, 72541, 72571, 72601, 72821, 73021, 73031, 73061, 73081, 73101,
    73191, 73231, 73341, 73541, 73591, 73621, 73731, 73761, 73801, 73811,
    73821, 73831, 73841, 74281, 74451, 74481, 74601, 74751, 75311, 77191
  ]);

  // Reshiram (643) <-> White Kyurem (64602), Zekrom (644) <-> Black Kyurem (64601)
  const TEAM_APART = Object.freeze([
    [643, [64602]],
    [644, [64601]]
  ]);

  function monId(m) {
    return +(m?.i ?? m?.id ?? 0);
  }

  function monUid(m) {
    const u = m?.u ?? m?.uid;
    return u != null ? String(u) : null;
  }

  function monShiny(m) {
    return !!(m?.s || m?.shiny);
  }

  function isMegaForm(id) {
    return MEGA_FORMS.has(+id || 0);
  }

  function singleBaseOf(id) {
    const n = +id || 0;
    const b = n >= 10000 && !MEGA_FORMS.has(n) ? Math.floor(n / 100) : n;
    return SINGLE_BASES.has(b) ? b : 0;
  }

  function isLegend(id, speciesMap = null) {
    const n = +id || 0;
    if (speciesMap && speciesMap[n]) return !!speciesMap[n].L;
    return SLIM.isLegendId(n);
  }

  function isTeamApart(idA, idB) {
    const a = +idA || 0;
    const b = +idB || 0;
    if (isMegaForm(a) && Math.floor((a - 70000) / 10) === b) return true;
    if (isMegaForm(b) && Math.floor((b - 70000) / 10) === a) return true;
    for (const [x, ys] of TEAM_APART) {
      if ((a === x && ys.includes(b)) || (b === x && ys.includes(a))) return true;
    }
    return false;
  }

  /**
   * Computes team uniqueness key (`beingOf`):
   * - In normal modes (Underground v0.6.292+, Pokéblock, Candy Factory, Daily Raid):
   *   Normal and Shiny of the same non-single, non-Mega species HAVE DISTINCT KEYS (`mon:445` vs `shiny:445`),
   *   allowing normal + shiny of the same species on the same team!
   * - In `eliteSpeciesDedupe: true` modes (Elite Zone / Elite League):
   *   Normal and Shiny share `'sp:' + id`.
   */
  function beingKey(mon, rule = {}) {
    const id = monId(mon);
    if (isMegaForm(id)) return 'mega';
    const sb = singleBaseOf(id);
    if (sb) return 'single:' + sb;
    if (rule.eliteSpeciesDedupe) return 'sp:' + id;
    return (monShiny(mon) ? 'shiny:' : 'mon:') + id;
  }

  function canAddToTeam(team, cand, rule = {}) {
    if (!cand) return false;
    const maxSize = rule.maxSize ?? 6;
    if (team.length >= maxSize) return false;

    const id = monId(cand);
    if (!(id > 0)) return false;
    if (rule.forbidBossBase != null && SLIM.baseOfId(id) === SLIM.baseOfId(rule.forbidBossBase)) return false;

    const uid = monUid(cand);
    if (uid != null) {
      for (const m of team) {
        if (monUid(m) === uid) return false;
      }
    }

    const maxMega = rule.maxMega ?? 1;
    if (isMegaForm(id)) {
      let megas = 0;
      for (const m of team) if (isMegaForm(monId(m))) megas++;
      if (megas >= maxMega) return false;
    }

    if (rule.maxLegends != null && isLegend(id, rule.speciesMap)) {
      let legs = 0;
      for (const m of team) if (isLegend(monId(m), rule.speciesMap)) legs++;
      if (legs >= rule.maxLegends) return false;
    }

    if (rule.maxBorrowed != null && cand.borrowed) {
      let lent = 0;
      for (const m of team) if (m.borrowed) lent++;
      if (lent >= rule.maxBorrowed) return false;
    }

    const key = beingKey(cand, rule);
    if (key !== 'mega') {
      for (const m of team) {
        if (beingKey(m, rule) === key) return false;
      }
    }

    for (const m of team) {
      if (isTeamApart(monId(m), id)) return false;
    }

    return true;
  }

  function isTeamLegal(team, rule = {}) {
    if (!Array.isArray(team)) return false;
    const maxSize = rule.maxSize ?? 6;
    if (team.length > maxSize) return false;
    const acc = [];
    for (const m of team) {
      if (!canAddToTeam(acc, m, rule)) return false;
      acc.push(m);
    }
    return true;
  }

  const RULESETS = Object.freeze({
    UNDERGROUND: Object.freeze({ maxSize: 3, maxMega: 1, maxBorrowed: 1 }),
    POKEBLOCK: Object.freeze({ maxSize: 10, maxMega: 1, maxBorrowed: 0 }),
    CANDY_FACTORY: Object.freeze({ maxSize: 6, maxMega: 1, maxBorrowed: 0 }),
    DAILY_SHINY_RAID: Object.freeze({ maxSize: 6, maxMega: 1, maxLegends: 1, maxBorrowed: 4 }),
    ELITE_BOSS: Object.freeze({ maxSize: 6, maxMega: 1, maxLegends: 1, eliteSpeciesDedupe: true }),
    LEGEND_BOSS: Object.freeze({ maxSize: 6, maxMega: 1 })
  });

  return Object.freeze({
    SINGLE_BASES,
    MEGA_FORMS,
    TEAM_APART,
    RULESETS,
    monId,
    monUid,
    monShiny,
    isMegaForm,
    singleBaseOf,
    isLegend,
    isTeamApart,
    beingKey,
    canAddToTeam,
    isTeamLegal
  });
});
