#!/usr/bin/env node
/**
 * Poke'Catch Planner v4.0.0 — Build-Time Static Precomputation Pipeline (M1)
 * Precomputes unchanging graduation & static battle lookup tables into `src/data/precomputed/`
 * so the browser runtime NEVER burns CPU recomputing static species/boss/biome tables:
 *   - `ug-best.json`    (6 Underground biomes x obtainable/all 3-mon graduation teams + disjoint 6-trip set)
 *   - `bloc-best.json`  (Red & Blue Pokéblock global 10-mon teams prioritized + all 16 fixed bosses)
 *   - `candy-best.json` (18 types x dex caps [386, 493, 649, 721] x obtainable/all multi-day average 6-mon teams)
 *   - `giant-carry.json`(Giant Chasm Chapter 83 v0.6.31 1-carry-5 top carry rankings)
 *   - `meta.json`       (version 4.0.0, engine 0.6.31, table counts & SHA-256 digests)
 * Preserves `src/data/precomputed/skills.json`.
 */
'use strict';

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const ROOT = path.resolve(__dirname, '..');
const DATA_DIR = path.join(ROOT, 'src', 'data');
const OUT_DIR = path.join(DATA_DIR, 'precomputed');

const ENGINE_MOD = require('../src/engine/engine-core.js');
const SLIM = require('../src/core/save-slim.js');
const STATS = require('../src/core/stats-candy.js');
const LEGAL = require('../src/core/solvers/team-legality.js');
const UG = require('../src/core/solvers/underground.js');
const BLOC = require('../src/core/solvers/pokeblock.js');
const CANDY = require('../src/core/solvers/candy-factory.js');

function readJson(name) {
  return JSON.parse(fs.readFileSync(path.join(DATA_DIR, name), 'utf8'));
}

function writePrecomputed(fileName, payload) {
  fs.mkdirSync(OUT_DIR, { recursive: true });
  const text = JSON.stringify(payload);
  const fullPath = path.join(OUT_DIR, fileName);
  fs.writeFileSync(fullPath, text + '\n', 'utf8');
  const sha256 = crypto.createHash('sha256').update(text).digest('hex');
  return { file: fileName, bytes: Buffer.byteLength(text) + 1, sha256 };
}

function buildGradSpeciesMons(data, scope = 'obtainable', includeNormalAndShiny = false) {
  const allowed = scope === 'obtainable' && Array.isArray(data.obtainable?.ids)
    ? new Set(data.obtainable.ids.map(Number))
    : null;
  const mons = [];
  for (const rawId of Object.keys(data.bloc.sp)) {
    const id = +rawId;
    if (!(id > 0)) continue;
    if (allowed && !allowed.has(id)) continue;
    const baseStats = data.bloc.sp[id][0];
    const pref = baseStats[1] >= baseStats[3] ? 'atk' : 'spa';
    const hate = pref === 'atk' ? 'spa' : 'atk';
    const taste = { h: hate, up: { [pref]: 25, spe: 25 } };
    mons.push({
      u: `grad_s_${id}`,
      i: id,
      l: 100,
      r: 5,
      s: 1,
      w: 'box',
      taste
    });
    if (includeNormalAndShiny && !LEGAL.isMegaForm(id) && !LEGAL.singleBaseOf(id)) {
      mons.push({
        u: `grad_n_${id}`,
        i: id,
        l: 100,
        r: 5,
        s: 0,
        w: 'box',
        taste
      });
    }
  }
  return mons;
}

function precomputeUnderground(data) {
  const out = {};
  for (const scope of ['obtainable', 'all']) {
    // Allow normal + shiny of same species per v0.6.292+ Underground rules!
    const pool = buildGradSpeciesMons(data, scope, true);
    const snap = {
      today: '2026-12-23',
      ugGoal: 'legend',
      mons: pool,
      dexShiny: Object.keys(data.bloc.sp).map(Number),
      borrowedMons: []
    };

    const byBiome = {};
    for (const biome of UG.BIOMES) {
      const res = UG.solveUndergroundOptimal(snap, data, {
        themes: [biome],
        includeFriends: false,
        trials: 24,
        poolCapPerBiome: 18,
        topTriplesPerBiome: 36
      });
      byBiome[biome] = res.optimal.trips[0] || null;
    }

    // Disjoint 6-biome simultaneous graduation expedition set
    const disjoint6 = UG.solveUndergroundOptimal(snap, data, {
      themes: [...UG.BIOMES],
      includeFriends: false,
      trials: 20,
      poolCapPerBiome: 20,
      topTriplesPerBiome: 40
    }).optimal;

    out[scope] = {
      scope,
      allowsSameSpeciesNormalPlusShiny: true,
      byBiome,
      disjointAllBiomes: {
        themes: disjoint6.themes,
        totalPayoutScore: disjoint6.totalPayoutScore,
        trips: disjoint6.trips.map(t => ({
          biome: t.biome,
          biomeZh: t.biomeZh,
          expectedFloor: t.expectedFloor,
          payoutScore: t.payoutScore,
          team: t.team
        }))
      }
    };
  }
  return out;
}

function precomputePokeblock(data) {
  const out = {};
  for (const scope of ['obtainable', 'all']) {
    out[scope] = BLOC.solvePokeblockGraduation(data, { scope, cand: 14 });
  }
  return out;
}

function precomputeCandyFactory(data) {
  const out = {};
  const dexCaps = [386, 493, 649, 721];
  for (const scope of ['obtainable', 'all']) {
    out[scope] = {};
    for (const maxDex of dexCaps) {
      const res = CANDY.solveCandyAverageBest(data, {
        scope,
        maxDex,
        cand: 12,
        days: 4,
        rounds: 1,
        trialsPerDay: 2
      });
      out[scope][maxDex] = res.types;
    }
  }
  return out;
}

function precomputeGiantCarry(data) {
  const eng = ENGINE_MOD.getSharedEngine();
  const { Game, CONFIG } = eng;
  const allowed = new Set((data.obtainable?.ids || []).map(Number));

  function carryStrength(mon) {
    const st = Game.cardStats ? Game.cardStats(mon) : Game.statsOf(mon);
    const mv = Game.mainMove(mon);
    const atk = mv.cat === 'phys' ? st.atk : st.spa;
    const types = Game.DEX[mon.id]?.types || [];
    const stab = types.includes(mv.type) ? 1.5 : 1;
    const elec = types.includes('electric') ? 1.04 : 1.0; // v0.6.30 Electric paralysis immunity
    const dmg = ((2 * mon.level / 5 + 2) * mv.power * atk * mv.acc * stab) / 5000;
    const maxHp = st.maxHp || Game.maxHp(mon);
    return {
      raw: Math.sqrt(dmg * maxHp * Math.sqrt(st.def * st.spd)) * elec,
      mainMove: mv.key || mv.name || '',
      moveType: mv.type,
      movePower: mv.power
    };
  }

  const ref = carryStrength({ id: 73821, level: 100, rank: 5, shiny: true, taste: { up: { spa: CONFIG.TASTES.MAX } } }).raw || 1;
  const rows = [];

  for (const idStr of Object.keys(data.bloc.sp)) {
    const id = +idStr;
    if (!(id > 0) || !Game.DEX[id]) continue;
    let bestTaste = 'atk';
    let bestEval = null;
    for (const stat of ['atk', 'spa', 'spe', 'def', 'spd']) {
      const ev = carryStrength({
        id,
        level: 100,
        rank: 5,
        shiny: true,
        taste: { up: { [stat]: CONFIG.TASTES.MAX } }
      });
      if (!bestEval || ev.raw > bestEval.raw) {
        bestEval = ev;
        bestTaste = stat;
      }
    }
    rows.push({
      id,
      name: eng.ZH_NAMES[id] || data.species?.sp?.[id]?.n || String(id),
      obtainable: allowed.has(id),
      mega: LEGAL.isMegaForm(id),
      legend: SLIM.isLegendId(id),
      recommendedTaste: bestTaste,
      mainMove: bestEval.mainMove,
      moveType: bestEval.moveType,
      powerIndex: +(100 * bestEval.raw / ref).toFixed(2)
    });
  }

  rows.sort((a, b) => b.powerIndex - a.powerIndex || a.id - b.id);
  return {
    chapter: 83,
    mode: '1-carry-5',
    engineAligned: ENGINE_MOD.VERSION_ALIGNED,
    referenceId: 73821,
    obtainableTop40: rows.filter(r => r.obtainable).slice(0, 40),
    allTop40: rows.slice(0, 40)
  };
}

function runPrecompute() {
  const t0 = Date.now();
  const data = {
    bloc: readJson('bloc.json'),
    moves: readJson('moves.json'),
    species: readJson('species.json'),
    evo: readJson('evo.json'),
    ug: readJson('ug.json'),
    taste: readJson('taste.json'),
    obtainable: readJson('obtainable.json'),
    xp: readJson('xp.json')
  };

  console.log('[precompute-static] Generating v4.0.0 (game v0.6.31) static precomputed tables...');

  const ugBest = precomputeUnderground(data);
  const ugFile = writePrecomputed('ug-best.json', ugBest);
  console.log(`  - ${ugFile.file}: ${(ugFile.bytes / 1024).toFixed(1)} KB`);

  const blocBest = precomputePokeblock(data);
  const blocFile = writePrecomputed('bloc-best.json', blocBest);
  console.log(`  - ${blocFile.file}: ${(blocFile.bytes / 1024).toFixed(1)} KB`);

  const candyBest = precomputeCandyFactory(data);
  const candyFile = writePrecomputed('candy-best.json', candyBest);
  console.log(`  - ${candyFile.file}: ${(candyFile.bytes / 1024).toFixed(1)} KB`);

  const giantCarry = precomputeGiantCarry(data);
  const giantFile = writePrecomputed('giant-carry.json', giantCarry);
  console.log(`  - ${giantFile.file}: ${(giantFile.bytes / 1024).toFixed(1)} KB`);

  const skillsPath = path.join(OUT_DIR, 'skills.json');
  const skillsInfo = fs.existsSync(skillsPath)
    ? {
        file: 'skills.json',
        bytes: fs.statSync(skillsPath).size,
        sha256: crypto.createHash('sha256').update(fs.readFileSync(skillsPath)).digest('hex')
      }
    : null;

  const elapsedMs = Date.now() - t0;
  const meta = {
    version: '4.0.0',
    engineAligned: ENGINE_MOD.VERSION_ALIGNED,
    generatedOn: '2026-12-23',
    elapsedMs,
    tables: {
      ugBest: ugFile,
      blocBest: blocFile,
      candyBest: candyFile,
      giantCarry: giantFile,
      ...(skillsInfo ? { skills: skillsInfo } : {})
    },
    counts: {
      ugBiomes: UG.BIOMES.length,
      blocFixedBosses: BLOC.FIXED_16_BOSSES.length,
      candyTypes: CANDY.CANDY_TYPES.length,
      candyDexCaps: [386, 493, 649, 721].length,
      giantTopCarries: giantCarry.obtainableTop40.length
    }
  };
  writePrecomputed('meta.json', meta);
  console.log(`[precompute-static] Completed in ${(elapsedMs / 1000).toFixed(2)}s.`);
  return meta;
}

if (require.main === module) {
  runPrecompute();
}

module.exports = { runPrecompute };
