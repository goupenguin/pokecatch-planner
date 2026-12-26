'use strict';
// Offline parity test for 0.6.332 chapter mega raid weather triggers & merged spans.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

global.self = global;
const root = path.resolve(__dirname, '..');
require(path.join(root, 'chrome/core.js'));

const H = 3600000;
const baseSlot = Math.floor(Date.parse('2026-12-26T00:00:00Z') / H);

// 1. Verify natural weather triggers + Watmel + multi-hour contiguous span merging
for (const key of ['slowbronite', 'sharpedonite', 'glalitite']) {
  let naturalOnly = 0, merged2hPlus = 0, rowapExtended = 0;
  for (let i = 0; i < 400; i++) {
    const slot = baseSlot + i;
    const t = slot * H + 1000;
    const open = PCP.raidHour445(key, t);
    // Check raw event-only roll to confirm natural weather adds real slots
    let n = 0;
    const zc = s => {
      let h = 2166136261;
      for (const ch of s) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
      h = Math.imul(h ^ (h >>> 16), 2246822507);
      h = Math.imul(h ^ (h >>> 13), 3266489909);
      return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
    };
    while (n < 16 && zc('mraid:' + key + '|' + (slot - n)) < 0.075) n++;
    const eventOnly = n % 2 === 1;
    if (open && !eventOnly) naturalOnly++;
    if (open) {
      const end = PCP.raidEnd445(key, t);
      const start = PCP.raidSpanStart565(key, t);
      assert.ok(end >= (slot + 1) * H && start <= slot * H);
      if (end >= (slot + 2) * H) merged2hPlus++;
      if (!PCP.raidHour445(key, (slot + 1) * H)) {
        const snapRowap = { buffs: { roam: { at: slot * H + 60000, until: (slot + 1) * H + 60000 } } };
        assert.equal(PCP.raidHour445(key, (slot + 1) * H + 1000, snapRowap), true);
        assert.ok(PCP.raidEnd445(key, t, snapRowap) >= (slot + 2) * H);
        assert.equal(PCP.raidSpanStart565(key, (slot + 1) * H + 1000, snapRowap), start);
        rowapExtended++;
      }
    }
  }
  assert.ok(naturalOnly > 0, key + ' must have natural weather raid slots');
  assert.ok(rowapExtended > 0, key + ' must support rowap-berry extension');
  console.log('PASS', key, { naturalOnly, merged2hPlus, rowapExtended });
}

// 2. Verify 3-hour merged span: 2 contiguous natural/event hours + Watmel overlapping 2nd hour -> 3h span!
{
  let found3h = false;
  for (let i = 0; i < 600 && !found3h; i++) {
    const slot = baseSlot + i;
    if (PCP.raidHour445('slowbronite', slot * H) &&
        PCP.raidHour445('slowbronite', (slot + 1) * H) &&
        !PCP.raidHour445('slowbronite', (slot + 2) * H)) {
      const snapRowap = { buffs: { roam: { at: (slot + 1) * H + 10000, until: (slot + 2) * H + 10000 } } };
      assert.equal(PCP.raidHour445('slowbronite', (slot + 2) * H + 1000, snapRowap), true);
      assert.equal(PCP.raidEnd445('slowbronite', slot * H + 1000, snapRowap), (slot + 3) * H);
      found3h = true;
    }
  }
  assert.ok(found3h, 'must verify 3h continuous merged span with Watmel');
}

// 3. Verify 1:1 parity against local official 0.6.332 bundle if present
const bundlePath = path.join(root, 'dist/public-0633-app.js');
if (fs.existsSync(bundlePath)) {
  const src = fs.readFileSync(bundlePath, 'utf8');
  assert.ok(src.includes('Ot=["rain","snow"]') && src.includes('t.WEATHER.roll(ge,X)===b.when'), '0.6.332 MegaChapters natural weather hook present');
  assert.ok(src.includes('H<12&&i(X.r,ee+H+1)'), '0.6.332 MegaChapters 12h span merge present');
  // Check non-rain/snow keys stay event-only (no storm/blizzard/gale false triggers)
  for (const key of ['pidgeotite', 'gyaradosite', 'absolite', 'abomasite', 'manectite', 'altarianite', 'lucarionite']) {
    for (let i = 0; i < 120; i++) {
      const slot = baseSlot + i;
      let n = 0;
      const zc = s => {
        let h = 2166136261;
        for (const ch of s) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
        h = Math.imul(h ^ (h >>> 16), 2246822507);
        h = Math.imul(h ^ (h >>> 13), 3266489909);
        return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
      };
      while (n < 16 && zc('mraid:' + key + '|' + (slot - n)) < 0.075) n++;
      assert.equal(PCP.raidHour445(key, slot * H + 1000), n % 2 === 1, key + ' slot ' + slot);
    }
  }
  console.log('PASS 0.6.332 MegaChapters non-rain/snow exclusion & bundle signature parity');
}
console.log('PASS v06332_565');
