'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const { auditBundle, loadOfficialBundle, undergroundRules } = require('../scripts/audit-official569.cjs');

const root = path.resolve(__dirname, '..');
const dirs = [path.join(root, 'dist')];
if (process.env.PCP_PUBLIC_APP) dirs.push(path.dirname(process.env.PCP_PUBLIC_APP));
// A linked worktree does not contain the ignored public bundles in the primary checkout.
try {
  const git = execFileSync('git', ['rev-parse', '--path-format=absolute', '--git-common-dir'],
    { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
  dirs.push(path.resolve(git, '..', 'dist'));
} catch { /* Source archives can run the offline checks. */ }
const bundle = v => dirs.map(dir => path.join(dir, 'public-' + v + '-app.js')).find(p => fs.existsSync(p));
const target = require('./client673.cjs').selected?.id || '0635';
const current = bundle(target);
if (target !== '0635') {
  assert.ok(current, 'Supply public-' + target + '-app.js in dist');
  assert.equal(require('./client673.cjs').client(current).id, target);
}
const official = current && loadOfficialBundle(current).win;

global.self = global;
for (const f of ['combat-core569', 'engine-data570', 'core', 'calc']) require('../chrome/' + f + '.js');
const C = global.PCC;
const data = Object.fromEntries(['species', 'ug', 'xp', 'taste', 'evo', 'bloc', 'moves']
  .map(k => [k, require('../chrome/data/' + k + '.json')]));
const themes = ['flooded', 'volcanic', 'crystal', 'dark', 'ancient', 'galleries',
  'lush', 'industrial', 'frozen', 'ossuary', 'hideout', 'meteor'];
const { biomes } = data.ug;
assert.deepEqual(C.UG_THEMES, themes);
assert.deepEqual(Object.keys(biomes), themes);
C.validateCombat(data);
C.setData(data);
const team = [384, 150, 483].map(i => ({ i, u: 'u' + i, l: 100, r: 5, s: 1, w: 'box' }));
const sh = { ugLimit: 721, bonus: () => 0.12 };
for (const b of themes.slice(6)) {
  const missing = { ...data.ug, biomes: { ...biomes, [b]: undefined } };
  assert.throws(() => C.validateCombat({ ...data, ug: missing }), new RegExp(b));
  assert.deepEqual(biomes[b].cand, {});
  assert(team.every(m => C.ugSupports(b, m.i)));
  assert.equal(C.ugPool(b, team, sh).length, 3);
  assert(C.ugDepthFast(b, team, sh, 1, 2) > 0);
  const meta = {};
  assert(C.ugDepth(b, team, sh, 1, 2, 7, null, meta) > 0);
  assert(meta.seconds > 0 && meta.steps > 0);
}
const limits = [151, 251, 386, 721];
for (const limit of limits) assert(C.ugWild('hideout', limit).includes(132));
console.log('PASS vx620 6/6 new themes: validation, synthesized grids, pool, fast and battle depth, Ditto');

if (official) {
  const { Game, EVOLUTIONS, Underground, CONFIG } = official;
  const dex = Object.values(Game.DEX);
  const title = t => t[0].toUpperCase() + t.slice(1);
  assert.deepEqual(Array.from(CONFIG.UNDERGROUND.THEMES, t => t.key), themes);
  for (const limit of limits) {
    Game.regionDone = key => official.STORY.REGIONS.find(r => r.key === key)?.dex?.[1] <= limit;
    for (const { key, types } of CONFIG.UNDERGROUND.THEMES) {
      // Independent regional finals from the live DEX. Guards always use the Sinnoh range.
      const expected = dex.filter(p => p.id >= 1 && p.id <= limit &&
        !p.legendary && !p.mythical && !p.baby && !p.unique && p.types.some(t => types.includes(t)) &&
        !(EVOLUTIONS[p.id] || []).some(e => e.to <= limit && Game.DEX[e.to])).map(p => p.id);
      assert.deepEqual(C.ugWild(key, limit), expected, key + ' wild ' + limit);
      assert.deepEqual(C.ugGuards(key), [...Underground.guardsOf(key)], key + ' guards ' + limit);
      if (limit === 721 && themes.indexOf(key) >= 6) {
        assert.deepEqual(biomes[key].types, Array.from(types, title));
        assert.deepEqual(biomes[key].wild, expected);
      }
    }
  }
  console.log('PASS vx620 official ' + target + ' wild and guards: 12/12 themes x 151, 251, 386, 721');
} else console.log('SKIP vx620 official pools (public-0635-app.js absent)');

const oldFrom = { 25: 40000, 50: 35000, 75: 30000, 100: 25000, 150: 10000 };
const from = { 25: 28000, 50: 25000, 75: 22000, 100: 18000, 150: 10000 };
const slow = [1.8, 1.8, 1.2, 1];
const wall = (alive, start, floor) =>
  (floor >= 250 ? 5000 : from[start] ?? 30000) * slow[Math.max(0, Math.min(3, alive))];
const config = { THEMES: themes.slice(0, 6).map(key => ({ key })), WALL_MS: 45000, WALL_FROM: oldFrom, WALL_SLOW: slow };
const engine = { CONFIG: { UNDERGROUND: config }, Game: {} };
global.__pcpEngineUnderground581(engine, x => x);
assert.deepEqual(config.THEMES.map(t => t.key), themes);
for (const b of themes.slice(6)) {
  const theme = engine.Underground.themeOf(b);
  assert.deepEqual(theme.types, biomes[b].types.map(t => t.toLowerCase()));
  if (official) assert.deepEqual(theme, structuredClone(official.Underground.themeOf(b)));
}
const starts = [1, 25, 50, 75, 100, 150];
for (const start of starts) for (const floor of [1, 249, 250, 251, 1000]) for (const alive of [-1, 0, 1, 2, 3, 4]) {
  const ms = wall(alive, start, floor);
  assert.equal(engine.Underground.wallMs(alive, start, floor), ms);
  if (official) assert.equal(official.Underground.wallMs(alive, start, floor), ms);
}
// Force a camp after each cleared floor so the exact alive count is known for both loops.
// A solo team takes the general path. Three members take statFast.
C.setData({ ug: { ...data.ug, rules: { ...data.ug.rules, CAMP: 1, GUARD_EVERY: 1000 } } });
for (const start of starts) for (const alive of [1, 3]) {
  const meta = {};
  const end = C.ugDepth('lush', team.slice(0, alive), sh, start, 1, 7, null, meta);
  assert(end > 250 && end < 1000);
  let extra = 0, oldExtra = 0;
  for (let floor = start; floor <= end; floor++) {
    const ms = (official?.Underground.wallMs || wall)(alive, start, floor);
    extra += 0.83 + ms / 2800;
    oldExtra += 0.83 + (oldFrom[start] ?? 45000) * slow[alive] / 2800;
  }
  const seconds = steps => (Math.round(meta.steps + steps) + 1) * 2.8;
  assert.equal(meta.seconds, seconds(extra), 'duration start=' + start + ' alive=' + alive);
  assert(meta.seconds < seconds(oldExtra));
}
console.log('PASS vx620 wall timing: 6 starts, 249/250/251, alive clamping, 12/12 exact faster trips');

const calcJs = fs.readFileSync(path.join(root, 'chrome/calc.js'), 'utf8');
const wrong = { ...config, WALL_DEEP: { FROM: 251, MS: 5000 }, WALL_FROM: oldFrom, WALL_MS: 45000 };
const checks = undergroundRules(wrong, calcJs, { biomes: { ...biomes, extra: {} } });
for (const key of ['Themes', 'WallMs', 'WallFrom', 'WallDeep']) assert.equal(checks['underground' + key], false);
for (const v of ['06354', '06353', '06351', '0635', '06342', '0633']) {
  const file = bundle(v);
  if (!file) { console.log('SKIP vx620 audit public-' + v + '-app.js absent'); continue; }
  const report = auditBundle(file);
  assert.equal(report.driftCount, 0, JSON.stringify(report.diffs));
  assert.equal(report.summary.rules.detail.undergroundThemes, v.startsWith('0635') ? true : undefined);
  console.log('PASS vx620 audit ' + path.basename(file) + ' drift=0');
}
