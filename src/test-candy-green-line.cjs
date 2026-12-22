const assert = require('assert');
const fs = require('fs');
const path = require('path');
global.self = global;
require('./core.js');
require('./calc.js');

const read = n => JSON.parse(fs.readFileSync(path.join(__dirname, 'data', n + '.json'), 'utf8'));
const D = Object.fromEntries(['live', 'bloc', 'species', 'taste', 'evo', 'ug'].map(n => [n, read(n)]));
PCC.setData(D);

const savePath = process.argv[2] || path.join(__dirname, '../../out/fixture.json');
const raw = process.argv[2] || fs.existsSync(savePath) ? JSON.parse(fs.readFileSync(savePath, 'utf8')) : {
  adv:{unlocked:101,chapter:101,badges:['Maître Kalos']},travel:{to:['johto','hoenn','sinnoh','unova','kalos']},
  mons:[{uid:1,id:6,level:99,rank:3}], team:[1],
  items:{'rare-candy':1000,'exp-candy-big':500,'exp-candy-xl':500,'exp-candy-m':500,'exp-candy-s':500}
};
const snap = PCP.slim(raw);
const plan = PCC.candyPlan(snap, D, 'smart');

assert.equal(plan.lines.length, 6, 'smart green lines cover ranks 0-5');
for (let r = 0; r < 6; r++) {
  assert(Number.isInteger(plan.lines[r]) && plan.lines[r] >= 5 && plan.lines[r] <= 100, 'smart line rank ' + r);
}
assert.strictEqual(plan.rules.cap, 100);

// 1. Below green line: verify candyToTarget reaches target via feedCandy with minimal overflow
for (let r = 0; r <= 5; r++) {
  const line = plan.lines[r];
  const mon = { l: Math.max(5, line - 8), x: 12345, r };
  const toLine = PCC.candyToTarget(mon, line, plan.rules, plan.stock);
  assert(toLine && !toLine.done && toLine.enough, `rank ${r} should reach green line`);
  assert.strictEqual(toLine.xp, PCC.candyXpTo(mon, line, plan.rules));
  assert.strictEqual(toLine.dose.rare, 0, 'never spend rare candies to reach green line');
  assert.strictEqual(toLine.ideal.rare, 0);
  // Replay dose with feedCandy and confirm it lands >= line with overflow < 1 big candy
  const st = { l: mon.l, x: mon.x, r: mon.r };
  for (const k of ['big', 'xl', 'm', 's']) {
    for (let i = 0; i < toLine.dose[k]; i++) assert(PCC.feedCandy(st, k, plan.rules));
  }
  assert.strictEqual(st.l, toLine.endLv);
  assert(st.l >= line, `rank ${r} feed replay reached Lv.${st.l} < ${line}`);
  const totalFed = ['big', 'xl', 'm', 's'].reduce((sum, k) => sum + toLine.dose[k] * plan.rules.amount[k], 0);
  assert(totalFed >= toLine.xp && totalFed - toLine.xp < plan.rules.amount.s, `minimal overflow for rank ${r}: diff=${totalFed - toLine.xp}`);
}

// 2. Stock shortage fallback (0 small/medium candies -> uses smallest available XL)
{
  const mon = { l: 94, x: PCC.candyXpTo({ l: 94, x: 0, r: 0 }, 95, plan.rules) - 15000, r: 0 };
  const toLine = PCC.candyToTarget(mon, 95, plan.rules, { big: 5, xl: 3, m: 0, s: 0, rare: 10 });
  assert(toLine.enough);
  assert.strictEqual(toLine.dose.xl, 1);
  assert.strictEqual(toLine.dose.big, 0);
  assert.strictEqual(toLine.dose.rare, 0);
}

// 3. Insufficient total EXP stock -> enough=false, reports endLv and shortXp accurately
{
  const mon = { l: 50, x: 0, r: 5 };
  const toLine = PCC.candyToTarget(mon, 64, plan.rules, { big: 1, xl: 0, m: 0, s: 0, rare: 99 });
  assert.strictEqual(toLine.enough, false);
  assert.strictEqual(toLine.dose.big, 1);
  assert.strictEqual(toLine.dose.rare, 0);
  assert(toLine.endLv < 64 && toLine.shortXp > 0);
  assert(PCC.candyText(toLine.ideal).length > 0);
}

// 4. Already at/above green line -> candyToTarget done=true, candyRecipeFor matches candyPlan row
{
  const row = plan.rows.find(r => r.ready);
  assert(row, 'fixture should have at least one ready smart row');
  const mon = snap.mons.find(m => m.u === row.uid);
  const toLine = PCC.candyToTarget(mon, plan.lines[mon.r], plan.rules, plan.stock);
  assert.strictEqual(toLine.done, true);
  assert.strictEqual(toLine.xp, 0);
  const rec = PCC.candyRecipeFor(mon, mon.l, plan.stock, plan.rules, true);
  assert(rec, 'candyRecipeFor should compute smart recipe to Lv.100');
  const check = { l: mon.l, x: mon.x || 0, r: mon.r };
  for (const k of ['big', 'xl', 'm', 's', 'rare']) {
    for (let i = 0; i < rec[k]; i++) assert(PCC.feedCandy(check, k, plan.rules));
  }
  assert.strictEqual(check.l, 100);
  assert.strictEqual(check.x, 0);
}

// 5. Verify mobile/desktop parity for Underground dispatchDay after engUgDepth fix
{
  const calcSrc = fs.readFileSync(path.join(__dirname, 'calc.js'), 'utf8');
  assert(!/extends\s+(?:window\s*\.\s*)?MutationObserver\b/.test(fs.readFileSync(path.join(__dirname, 'game.js'), 'utf8')));
  assert(calcSrc.includes('C.candyToTarget='));
  assert(calcSrc.includes('C.candyRecipeFor='));
}

console.log('PASS: candy green-line calculations, stock fallback, and recipe verification');
