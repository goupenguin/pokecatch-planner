import fs from 'fs';
import path from 'path';
import vm from 'vm';
const w = process.env.WORK_DIR;
const raw = JSON.parse(fs.readFileSync(process.env.SAVE_PATH || '', 'utf8'));
const df = JSON.parse(fs.readFileSync(path.join(w, 'data/dayfile-snapshot.json'), 'utf8'));
const ctx = { console, setTimeout, clearTimeout, performance, Math, Date, JSON, Number, String, Array, Object, Set, Map, WeakMap, RegExp, Error, Promise, Intl };
ctx.globalThis = ctx; ctx.window = ctx; ctx.self = ctx;
vm.createContext(ctx);
for (const f of ['core.js', 'calc.js', 'bloc.js', 'cf.js', 'giant.js', 'tower-engine.js', 'tower.js', 'training140.js', '../tools/whole140.js']) vm.runInContext(fs.readFileSync(path.join(w, f), 'utf8'), ctx, { filename: f });
const D = {};
for (const n of ['species', 'evo', 'bloc', 'moves', 'live', 'boss', 'taste', 'guides', 'mega']) D[n] = JSON.parse(fs.readFileSync(path.join(w, 'data/' + n + '.json'), 'utf8'));
ctx.D = D; ctx.PCC.setData(D); ctx.PCB.set(D.bloc); ctx.PCB.setMoves(D.moves); ctx.PCF.set(D.bloc, D.moves, D.species, D.evo);
const slim = ctx.PCP.slim(raw, { device: 't' });
const whole = JSON.parse(fs.readFileSync(path.join(w, 'data/whole403.json'), 'utf8'));
const sp = D.species.sp;
// owned best per species+shiny
const best = new Map();
for (const m of slim.mons) { const k = m.i + ':' + (m.s ? 1 : 0); const c = best.get(k); if (!c || (m.r||0) > (c.r||0) || ((m.r||0)===(c.r||0) && m.l > c.l)) best.set(k, m); }
const cands = [], virt = [];
for (const m of best.values()) cands.push(m);
for (const [id, info] of Object.entries(whole.mons)) for (const s of [0, 1]) {
  const k = id + ':' + s; if (best.has(k)) continue;
  const v = { u: 'vg:' + k, i: +id, l: info.l, r: 0, s, w: 'box', virt: true };
  virt.push(v); cands.push(v);
}
console.log('owned keys', best.size, 'virt', virt.length, 'cands', cands.length, 'mons', slim.mons.length);
const kind = process.argv[2] || 'bloc';
const limit = +(process.argv[3] || 60);
const budget = +(process.argv[4] || 240000);
const job = { kind, snap: slim, day: df.day, used: 0, left: 2, virt, candidates: cands, screenLimit: limit, keepAll: true, reserveMs: +(process.argv[5] || 1500), shardN: +(process.env.SHARDN||1), shard: +(process.env.SHARD||0), towerSamples: process.argv[7] ? +process.argv[7] : undefined,
  arg: kind === 'bloc' ? String(df.bloc.boss) : kind === 'candy' ? df.candy.type : '2026-12-21', taste: df.bloc.taste };
const t0 = Date.now();
const res = ctx.PCWhole.calculate(job, Date.now() + budget, () => {});
res.ms = Date.now() - t0;
fs.writeFileSync((process.env.OUT_DIR || '.') + '/whole-' + kind + (process.argv[6]||'') + '.json', JSON.stringify({ res, cands: cands.map(m => [m.u, m.i, m.l, m.r, m.s, !!m.virt]) }, null, 1));
console.log(kind, 'ms', res.ms, 'base', res.base.mean, 'next', JSON.stringify(res.next), 'checked', res.checked, 'positive', res.allPositive, JSON.stringify(res.log));
const nm = u => { const m = cands.find(x => String(x.u) === String(u)) || slim.mons.find(x => String(x.u) === String(u)); return m ? (m.s ? 'S' : 'N') + (sp[m.i]?.n || m.i) + ' L' + m.l + 'R' + m.r + (m.virt ? ' [unowned]' : ' [owned]') : u; };
for (const r of res.rows) console.log(nm(r.u), 'mean', r.mean.toFixed(2), 'gain', r.gain.toFixed(2), 'score', r.score.toFixed(3), JSON.stringify(r.delta), 'need', r.need, r.hits ?? '');
for (const j of res.joint) console.log('joint', JSON.stringify({ ...j, names: (j.uids || []).map(nm) }));
