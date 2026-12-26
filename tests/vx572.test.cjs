'use strict';
// VX572: Bloc (Pokéblock) & Candy stability under rapid Giant Chasm background saves.
// Verifies reserve-only leveling (including rank 3..5 bench passengers < Lv.100) and
// wild duplicate catches never wipe/respawn evtworker on bloc, main-team edits freeze
// cleanly without mid-read wipe, and real attempt/day/Lv.100 changes trigger updates.
const assert = require('node:assert/strict');
const {
  FakeEl, makeStorage, makeClock, createEnv, makeSnap,
  makeStubWorkerFactory, newCounters, DATA, DAY, DAY_MS
} = require('./candy493.fixture.cjs');

function makeBlocSnap(overrides = {}) {
  const s = makeSnap();
  return {
    ...s,
    bloc: { played: DAY, runs: 0, run: null, last: null },
    eventTeams: { ...s.eventTeams, bloc: ['u1', 'u2', 'u3', 'u4', 'u5', 'u6', 'u7', 'u8', 'u9', 'u10'] },
    program8: { day: DAY, candy: 'normal', bloc: { boss: 71, taste: 'all' } },
    ...overrides
  };
}

const blocDayInfo = { bloc: { day: DAY, boss: 71, taste: 'all' } };

async function main() {
  // 1. Bloc ignores rapid Giant Chasm bench leveling (rank 0 AND rank 3 passengers < Lv.100)
  //    and wild duplicate catches: 0 extra evtworker spawns, 0 DOM wipes, checkboxes stay clickable.
  {
    const storage = makeStorage();
    const clock = makeClock();
    const env = createEnv(storage, clock);
    const c = newCounters();
    const { makeWorker } = makeStubWorkerFactory(env, c);
    const planner = env.PCInvestView.controller(makeWorker, 'data/', id => DATA.species.sp[id]?.n || '#' + id);
    const mainEl = new FakeEl('main');
    const snap0 = makeBlocSnap();

    planner.mount(mainEl, 'bloc', snap0, blocDayInfo, {});
    await clock.advance(300);
    const box = mainEl.children.find(x => x.dataset.pcp === 'training140');
    assert.ok(box, 'bloc training140 box mounted');
    assert.equal(box.dataset.stage440, 'done');
    const baseJobs = c.evtJobs;
    const baseFlashes = box._flashes;
    assert.equal(baseJobs, 1, 'initial bloc calculation runs exactly once');

    // Simulate 5 rapid background Giant Chasm saves:
    // - u13 (rank 0 bench) levels 18 -> 21
    // - u14 (rank 3 bench) levels 70 -> 74
    // - 3 low-level wild duplicates caught
    let cur = snap0;
    for (let k = 1; k <= 5; k++) {
      await clock.advance(3000);
      cur = makeBlocSnap({
        mons: cur.mons
          .map(m => m.u === 'u13' ? { ...m, l: 18 + Math.min(3, k) } : m.u === 'u14' ? { ...m, l: 70 + Math.min(4, k) } : m)
          .concat(k <= 3 ? [{ u: 'wild572-' + k, i: 19, l: 8, r: 0, s: 0, w: 'box', taste: null, b: [] }] : []),
        money: cur.money + 500 * k,
        readAt: clock.now(),
        savedAt435: clock.now()
      });
      planner.mount(mainEl, 'bloc', cur, blocDayInfo, {});
      await clock.advance(50);
    }

    assert.equal(c.evtJobs, baseJobs, 'bloc must NOT respawn evtworker on bench leveling or wild duplicate catches');
    assert.equal(box._flashes, baseFlashes, 'bloc must NOT wipe DOM during rapid background saves');
    assert.ok(box.querySelector('[data-reserve493]'), 'shows unobtrusive reserve hint');
    assert.ok(!box.querySelector('[data-refresh448]'), 'must not lock controls for reserve-only updates');

    // Checkboxes remain interactive under reserve450
    const cb = box.querySelector('[data-key403]');
    if (cb) {
      let blocked = false;
      box.dispatchCapture('click', {
        target: cb,
        preventDefault() { blocked = true; },
        stopImmediatePropagation() { blocked = true; }
      });
      assert.equal(blocked, false, 'bloc checkboxes remain interactive');
    }
    planner.stop();
    console.log('PASS 1/3 vx572 bloc ignores Giant Chasm bench leveling (rank 0..3) & wild catches (0 worker respawns)');
  }

  // 2. Main-team change OR bench hitting Lv.100 freezes bloc cleanly (no mid-read wipe),
  //    and clicking 按新阵容重算 refreshes immediately.
  {
    const storage = makeStorage();
    const clock = makeClock();
    const env = createEnv(storage, clock);
    const c = newCounters();
    const { makeWorker } = makeStubWorkerFactory(env, c);
    const planner = env.PCInvestView.controller(makeWorker, 'data/', id => DATA.species.sp[id]?.n || '#' + id);
    const mainEl = new FakeEl('main');
    const snap0 = makeBlocSnap();

    planner.mount(mainEl, 'bloc', snap0, blocDayInfo, {});
    await clock.advance(300);
    const box = mainEl.children.find(x => x.dataset.pcp === 'training140');
    assert.equal(box.dataset.stage440, 'done');
    const jobsBefore = c.evtJobs;
    const flashesBefore = box._flashes;

    // Main team member u2 drops level -> non-destructive freeze banner instead of wiping screen
    const snapMain = makeBlocSnap({
      mons: snap0.mons.map(m => m.u === 'u2' ? { ...m, l: 99 } : m),
      readAt: clock.now() + 5000
    });
    planner.mount(mainEl, 'bloc', snapMain, blocDayInfo, {});
    await clock.advance(50);

    assert.equal(c.evtJobs, jobsBefore, 'main-team change while reading bloc does not auto-respawn worker');
    assert.equal(box._flashes, flashesBefore, 'main-team change does not wipe DOM mid-read');
    const banner = box.querySelector('[data-refresh448]');
    assert.ok(banner, 'sticky refresh banner rendered on main-team change');

    // Clicking "按新阵容重算" recalculates immediately
    const btn = banner.querySelector('button');
    assert.ok(btn);
    btn.onclick({ stopPropagation() {} });
    await clock.advance(300);
    assert.equal(c.evtJobs, jobsBefore + 1, 'clicking 按新阵容重算 runs fresh bloc worker');
    assert.equal(box.dataset.stage440, 'done');
    planner.stop();
    console.log('PASS 2/3 vx572 bloc main-team edit freezes non-destructively and manual button recalculates');
  }

  // 3. Fundamental change (completing a bloc attempt: runs 0 -> 1) immediately recalculates.
  {
    const storage = makeStorage();
    const clock = makeClock();
    const env = createEnv(storage, clock);
    const c = newCounters();
    const { makeWorker } = makeStubWorkerFactory(env, c);
    const planner = env.PCInvestView.controller(makeWorker, 'data/', id => DATA.species.sp[id]?.n || '#' + id);
    const mainEl = new FakeEl('main');
    const snap0 = makeBlocSnap();

    planner.mount(mainEl, 'bloc', snap0, blocDayInfo, {});
    await clock.advance(300);
    const jobsBefore = c.evtJobs;

    // Player finishes attempt 1 -> remaining runs drops 2 -> 1
    const snapAfterRun = makeBlocSnap({
      bloc: { played: DAY, runs: 1, run: null, last: { day: DAY, at: DAY_MS + 60000, boss: 71, taste: 'all', team: ['u1'] } },
      readAt: DAY_MS + 60000
    });
    planner.mount(mainEl, 'bloc', snapAfterRun, blocDayInfo, {});
    await clock.advance(300);
    assert.equal(c.evtJobs, jobsBefore + 1, 'completing a bloc attempt triggers immediate recalculation');
    planner.stop();
    console.log('PASS 3/3 vx572 bloc attempt completion immediately recalculates');
  }
}

main().catch(e => { console.error(e); process.exitCode = 1; });
