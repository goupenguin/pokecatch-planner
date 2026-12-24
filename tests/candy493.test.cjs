'use strict';
const assert=require('node:assert/strict');
const {FakeEl,makeStorage,makeClock,createEnv,makeSnap,makeStubWorkerFactory,newCounters,DATA,DAY,TYPE}=require('./candy493.fixture.cjs');
async function main(){
  {
    // S1a: Steady-state 4x30s ticks with only money/xp/readAt changing -> 0 recalcs
    const storage = makeStorage();
    const clock = makeClock();
    const env = createEnv(storage, clock);
    const c = newCounters();
    const { makeWorker } = makeStubWorkerFactory(env, c);
    const view = env.PCInvestView.controller(makeWorker, 'data/', id => DATA.species.sp[id]?.n || '#' + id);
    const host = new FakeEl('div');
    const anchor = new FakeEl('div');
    host.append(anchor);
    const dayInfo = { candy: { day: DAY, type: TYPE } };
    const snap0 = makeSnap();

    view.mount(host, 'candy', snap0, dayInfo, {}, null, anchor);
    const fold = host.children.find(x => x.dataset.pcp === 'training-fold');
    const box = fold.children.find(x => x.dataset.pcp === 'training140');
    fold.open = true;
    fold.ontoggle({ currentTarget: fold });
    await clock.advance(300);
    assert.equal(box.dataset.stage440, 'done');
    const baselineEvt = c.evtJobs, baselineCandy = c.candyPosts, baselineFlashes = box._flashes;

    // 4 x 30s ticks: only money/xp/readAt/lastTick mutate
    for (let k = 1; k <= 4; k++) {
      await clock.advance(30000);
      const sTick = makeSnap({
        money: 10000 + k * 500,
        readAt: clock.now(),
        savedAt435: clock.now(),
        lastTick: clock.now(),
        mons: snap0.mons.map(m => m.u === 'u13' ? { ...m, x: k * 1200 } : m)
      });
      view.mount(host, 'candy', sTick, dayInfo, {}, null, anchor);
      await clock.advance(50);
    }
    assert.equal(c.evtJobs, baselineEvt, 'money/xp ticks must not relaunch evtworker');
    assert.equal(c.candyPosts, baselineCandy, 'money/xp ticks must not relaunch candy-worker');
    assert.equal(box._flashes, baselineFlashes, 'money/xp ticks must not flash DOM');


    // The search watchdog still has a hard limit of 45s.
    const storageB = makeStorage();
    const clockB = makeClock();
    const envB = createEnv(storageB, clockB);
    const cB = newCounters();
    const { makeWorker: makeWorkerB, pendingEvt: pendEvtB } = makeStubWorkerFactory(envB, cB, { asyncEvt: true });
    const viewB = envB.PCInvestView.controller(makeWorkerB, 'data/', id => DATA.species.sp[id]?.n || '#' + id);
    const hostB = new FakeEl('div'), anchorB = new FakeEl('div');
    hostB.append(anchorB);
    viewB.mount(hostB, 'candy', makeSnap(), dayInfo, {}, null, anchorB);
    const foldB = hostB.children.find(x => x.dataset.pcp === 'training-fold');
    const boxB = foldB.children.find(x => x.dataset.pcp === 'training140');
    foldB.open = true;
    foldB.ontoggle({ currentTarget: foldB });
    await clockB.advance(200);
    assert.equal(cB.evtJobs, 1);
    assert.equal(boxB.dataset.stage440, 'search');
    const flashesBeforeB = boxB._flashes;
    // a background tick after 30s, then two more: Lv.5 Rattata caught each time (irrelevant to candy top-32!)
    let curMons = makeSnap().mons;
    for (let k = 1; k <= 3; k++) {
      await clockB.advance(k===1?30000:5000);
      curMons = curMons.concat([{ u: 'wild-' + k, i: 19, l: 5, r: 0, s: 0, w: 'box', taste: null, b: [] }]);
      viewB.mount(hostB, 'candy', makeSnap({ mons: curMons, readAt: clockB.now() }), dayInfo, {}, null, anchorB);
      await clockB.advance(200);
    }

    assert.equal(cB.evtJobs,1);assert.equal(cB.terminates,0);
    assert.equal(boxB._flashes,flashesBeforeB);
    pendEvtB.shift()();await clockB.advance(350);
    assert.equal(boxB.dataset.stage440,'done');
    assert(!storageB.data.pcpChecked403_candy,'changed roster cannot publish an old team');
    assert(boxB.querySelector('[data-reserve493]'));
    viewB.stop();
    // A rank-0 bench level up during 12 -> 32 should not interrupt the worker.
    const storageC = makeStorage();
    const clockC = makeClock();
    const envC = createEnv(storageC, clockC);
    const cC = newCounters();
    let asyncCandyFlag = false;
    const heldCandy = [];
    const { makeWorker: makeWorkerC } = makeStubWorkerFactory(envC, cC, {
      onCandyMsg(w, exp, payload) {
        if (asyncCandyFlag) heldCandy.push(() => { if (!w.dead) w.onmessage?.({ data: payload }); });
        else w.onmessage?.({ data: payload });
      }
    });
    const viewC = envC.PCInvestView.controller(makeWorkerC, 'data/', id => DATA.species.sp[id]?.n || '#' + id);
    const hostC = new FakeEl('div'), anchorC = new FakeEl('div');
    hostC.append(anchorC);
    const sC0 = makeSnap();
    viewC.mount(hostC, 'candy', sC0, dayInfo, {}, null, anchorC);
    const foldC = hostC.children.find(x => x.dataset.pcp === 'training-fold');
    const boxC = foldC.children.find(x => x.dataset.pcp === 'training140');
    foldC.open = true;
    foldC.ontoggle({ currentTarget: foldC });
    await clockC.advance(300);
    assert.equal(boxC.dataset.samples405, '12');
    // Click "加算到 32 趟"
    asyncCandyFlag = true;
    const statusBar = boxC.querySelector('[data-status403]');
    const deepBtn = statusBar.querySelector('button');
    assert.ok(deepBtn && deepBtn.textContent.includes('32'));
    deepBtn.onclick({ stopPropagation() {} });
    await clockC.advance(20);
    assert.equal(boxC.dataset.comparing405, '32');
    const termsBeforeC = cC.terminates;
    // Rank-0 bench mon u13 gains +1 level (18 -> 19) while 32-trial upgrade is running
    const sC1 = makeSnap({ mons: sC0.mons.map(m => m.u === 'u13' ? { ...m, l: 19 } : m) });
    viewC.mount(hostC, 'candy', sC1, dayInfo, {}, null, anchorC);
    await clockC.advance(20);

    assert.equal(cC.terminates,termsBeforeC);
    assert(!boxC.querySelector('[data-refresh448]'));
    for(let i=0;i<200&&heldCandy.length;i++){heldCandy.shift()();await clockC.advance(5)}
    assert.equal(boxC.dataset.samples405,'32');assert(boxC.querySelector('[data-reserve493]'));
    viewC.stop();
    // A native redraw can detach the <details> for 140ms during either stage.
    const storageD = makeStorage();
    const clockD = makeClock();
    const envD = createEnv(storageD, clockD);
    const cD = newCounters();
    const { makeWorker: makeWorkerD, pendingEvt: pendEvtD } = makeStubWorkerFactory(envD, cD, { asyncEvt: true });
    const viewD = envD.PCInvestView.controller(makeWorkerD, 'data/', id => DATA.species.sp[id]?.n || '#' + id);
    const hostD = new FakeEl('div'), anchorD = new FakeEl('div');
    hostD.append(anchorD);
    const sD0 = makeSnap();
    viewD.mount(hostD, 'candy', sD0, dayInfo, {}, null, anchorD);
    const foldD = hostD.children.find(x => x.dataset.pcp === 'training-fold');
    const boxD = foldD.children.find(x => x.dataset.pcp === 'training140');
    foldD.open = true;
    foldD.ontoggle({ currentTarget: foldD });
    await clockD.advance(200);
    assert.equal(pendEvtD.length, 1);
    // Simulate #raid-root innerHTML redraw detaching foldD
    foldD.remove();
    assert.equal(boxD.isConnected, false);
    // evtworker finishes during the 140ms queueRaid8 delay
    pendEvtD.shift()();
    await clockD.advance(140);
    // 140ms later renderRaid8 reattaches foldD onto new host
    const hostD2 = new FakeEl('div'), anchorD2 = new FakeEl('div');
    hostD2.append(anchorD2);
    viewD.mount(hostD2, 'candy', sD0, dayInfo, {}, null, anchorD2);
    assert.equal(boxD.isConnected, true);

    await clockD.advance(300);
    assert.equal(boxD.dataset.stage440,'done');
    assert.equal(cD.evtJobs,1);
    viewD.stop();
    const storageD2 = makeStorage();
    const clockD2 = makeClock();
    const envD2 = createEnv(storageD2, clockD2);
    const cD2 = newCounters();
    const { makeWorker: makeWorkerD2, pendingCandy: pendCandyD2 } = makeStubWorkerFactory(envD2, cD2, { asyncCandy: true });
    const viewD2 = envD2.PCInvestView.controller(makeWorkerD2, 'data/', id => DATA.species.sp[id]?.n || '#' + id);
    const hostD3 = new FakeEl('div'), anchorD3 = new FakeEl('div');
    hostD3.append(anchorD3);
    viewD2.mount(hostD3, 'candy', sD0, dayInfo, {}, null, anchorD3);
    const foldD2 = hostD3.children.find(x => x.dataset.pcp === 'training-fold');
    const boxD2 = foldD2.children.find(x => x.dataset.pcp === 'training140');
    foldD2.open = true;
    foldD2.ontoggle({ currentTarget: foldD2 });
    await clockD2.advance(200);
    assert.ok(pendCandyD2.length >= 1);
    assert.equal(boxD2.dataset.comparing405, '12');
    // Detach during 140ms redraw gap, candy-worker delivers one message
    foldD2.remove();
    pendCandyD2.shift()();
    await clockD2.advance(140);
    const hostD4 = new FakeEl('div'), anchorD4 = new FakeEl('div');
    hostD4.append(anchorD4);
    viewD2.mount(hostD4, 'candy', sD0, dayInfo, {}, null, anchorD4);

    for(let i=0;i<200&&pendCandyD2.length;i++){pendCandyD2.shift()();await clockD2.advance(5)}
    await clockD2.advance(400);assert.equal(boxD2.dataset.stage440,'done');
    assert(!boxD2.dataset.stall476);assert.equal(cD2.evtJobs,1);
    viewD2.stop();
    console.log('PASS progress through small catches, reserve growth and transient detachment');
    for(const interrupted of ['timeout','stop','owner']){
      const clk=makeClock(),store=makeStorage(),x=createEnv(store,clk),counter=newCounters();
      const ctrl=makeStubWorkerFactory(x,counter,{asyncEvt:true});
      const view=x.PCInvestView.controller(ctrl.makeWorker,'data/',i=>'#'+i);
      const host=new FakeEl(),anchor=new FakeEl();host.append(anchor);
      view.mount(host,'candy',snap0,dayInfo,{},null,anchor);
      const pane=host.children.find(e=>e.dataset.pcp==='training-fold');
      pane.open=true;pane.ontoggle({currentTarget:pane});
      await clk.advance(200);
      pane.remove();ctrl.pendingEvt.shift()();
      await clk.advance(10);
      if(interrupted==='stop')view.stop();
      if(interrupted==='owner')view.mount(host,'candy',makeSnap({seed:{id:42,since:2}}),dayInfo,{},null,anchor);
      await clk.advance(550);
      assert(!store.data.pcpChecked403_candy&&!store.data.pcpGraduate403_candy);
      assert(counter.terminates>=1);
      view.stop();
    }
    console.log('PASS unmounted >500 ms, closed and changed owner reject stale replies');
  }
  {
    const storage = makeStorage();
    const clock = makeClock();
    const env = createEnv(storage, clock);
    const c = newCounters();
    const { makeWorker } = makeStubWorkerFactory(env, c);
    const dayInfo = { candy: { day: DAY, type: TYPE } };
    const snap = makeSnap();

    const host = new FakeEl('div'), anchor = new FakeEl('div');
    host.append(anchor);
    const view = env.PCInvestView.controller(makeWorker, 'data/', id => DATA.species.sp[id]?.n || '#' + id);

    // Open once & upgrade to 32 trials
    view.mount(host, 'candy', snap, dayInfo, {}, null, anchor);
    const fold = host.children.find(x => x.dataset.pcp === 'training-fold');
    const box = fold.children.find(x => x.dataset.pcp === 'training140');
    fold.open = true;
    fold.ontoggle({ currentTarget: fold });
    await clock.advance(300);
    box.querySelector('[data-status403]').querySelector('button').onclick({ stopPropagation() {} });
    await clock.advance(300);
    assert.equal(storage.data.pcpChecked403_candy.n, 32);

    storage.resetStats();
    const workersBefore = c.workers;
    for (let k = 0; k < 5; k++) {
      fold.open = false;
      fold.ontoggle({ currentTarget: fold });
      fold.open = true;
      fold.ontoggle({ currentTarget: fold });
      await clock.advance(50);
    }
    assert.equal(c.workers, workersBefore, 'repeated open spawns 0 workers');

    assert.equal(storage.stats.keySets.pcpChecked403_candy||0,0);
    storage.resetStats();
    const job = env.PCInvestView.request('candy', snap, dayInfo);
    const idleHit = await env.PCGraduateView.precompute416(job, {
      preparedSig: env.PCGraduateView.signature(job),
      plans: {},
      store: storage,
      url: 'data/',
      makeWorker,
      signal: new AbortController().signal,
      valid: () => true,
      resume: {}
    });
    assert.equal(idleHit, 'hit');
    assert.equal(storage.stats.sets, 0, 'precompute416 performs 0 writes on hit');

    // S5b: Seed pcpGraduate403_candy_all with 12-trial cache, then toggle "包含未开放" while at 32 trials!
    const allJob = { ...job, includeFuture: true };
    const allKey = env.PCGraduateView.signature(allJob) + '|';
    const baseEntry = structuredClone(storage.data.pcpGraduate403_candy);
    const exact12 = structuredClone(baseEntry.exact);
    exact12.n = 12;
    exact12.rows[0].floors = exact12.rows[0].floors.slice(0, 12);
    exact12.rows[0].receipts = exact12.rows[0].receipts.slice(0, 12);
    exact12.rows[0].score = exact12.rows[0].floors.reduce((a, b) => a + b, 0) / 12;
    exact12.rows[0].low = Math.min(...exact12.rows[0].floors);
    exact12.rows[0].high = Math.max(...exact12.rows[0].floors);
    await storage.set({ pcpGraduate403_candy_all: { key: allKey, res: baseEntry.res, exact: exact12 } });
    assert.equal(storage.data.pcpChecked403_candy.n, 32);

    // Track intermediate pcpChecked403_candy writes & storage reads when toggling scope(true)
    const proofNs = [];
    storage.onChanged(ch => {
      if (ch.pcpChecked403_candy?.newValue) proofNs.push(ch.pcpChecked403_candy.newValue.n);
    });
    storage.resetStats();
    const candyPostsBeforeScope = c.candyPosts;
    const toggle = box.querySelector('[data-future408]');
    toggle.checked = true;
    toggle.onchange();
    await clock.advance(300);

    assert.deepEqual(proofNs,[]);
    assert.equal(storage.data.pcpChecked403_candy.n,32);
    assert.equal(box.dataset.samples405,'12');
    assert.equal(c.candyPosts,candyPostsBeforeScope);
    await storage.remove('pcpGraduate403_candy_all');
    const toggleBack = box.querySelector('[data-future408]');
    toggleBack.checked = false;
    toggleBack.onchange();
    await clock.advance(100);
    const view2 = env.PCInvestView.controller(makeWorker, 'data/', id => DATA.species.sp[id]?.n || '#' + id);
    const main2 = new FakeEl('main');
    view2.mount(main2, 'candy', snap, dayInfo, {}); // hits 32-trial pcpGraduate403_candy -> sets depth=32!
    await clock.advance(100);
    const box2 = main2.children.find(x => x.dataset.pcp === 'training140');
    const trialsBefore2 = c.candyTrials, postsBefore2 = c.candyPosts;
    const t2 = box2.querySelector('[data-future408]');
    t2.checked = true;
    t2.onchange();
    await clock.advance(300);

    assert.equal(box2.dataset.samples405,'12');assert.equal(storage.data.pcpChecked403_candy.n,32);
    assert.equal(proofNs.length,0);
    assert(storage.stats.getKeys>0);
    console.log('PASS 5 reopens without proof writes, 32 preserved across 12 cache hit and cold scope',c.candyPosts-postsBefore2,c.candyTrials-trialsBefore2);
    view2.stop();view.stop();
  }
  {
    const storage = makeStorage();
    const clock = makeClock();
    const env = createEnv(storage, clock);
    const c = newCounters();
    const { makeWorker } = makeStubWorkerFactory(env, c);
    const dayInfo = { candy: { day: DAY, type: TYPE } };
    const snap0 = makeSnap();

    const planner = env.PCInvestView.controller(makeWorker, 'data/', id => DATA.species.sp[id]?.n || '#' + id);
    const mainEl = new FakeEl('main');
    planner.mount(mainEl, 'candy', snap0, dayInfo, {});
    await clock.advance(300);
    const box = mainEl.children.find(x => x.dataset.pcp === 'training140');
    assert.equal(box.dataset.stage440, 'done');

    // Rank-0 bench mon u13 gains +1 level -> enters silent reserve450 state (no banner)
    const snap1 = makeSnap({ mons: snap0.mons.map(m => m.u === 'u13' ? { ...m, l: 19 } : m) });
    planner.mount(mainEl, 'candy', snap1, dayInfo, {});
    await clock.advance(50);

    assert(box.querySelector('[data-reserve493]'));
    const cb = box.querySelector('[data-key403]');
    assert.ok(cb);
    const flashesBefore = box._flashes;
    const evtBefore = c.evtJobs;
    let prevented = false, stoppedImm = false;
    const fakeEvent = {
      target: cb,
      preventDefault() { prevented = true; },
      stopImmediatePropagation() { stoppedImm = true; this._stoppedImmediate = true; }
    };
    box.dispatchCapture('click', fakeEvent);
    await clock.advance(300);

    assert(!prevented&&!stoppedImm);assert.equal(c.evtJobs,evtBefore);
    assert.equal(box._flashes,flashesBefore);
    cb.checked=true;cb.onchange();
    assert(cb.checked);
    // A main member change still freezes the result immediately.
    const main=makeSnap({mons:snap1.mons.map(m=>m.u==='u2'?{...m,l:m.l-1}:m)});
    planner.mount(mainEl,'candy',main,dayInfo,{});
    assert(box.querySelector('[data-refresh448]'));
    planner.stop();
    console.log('PASS first click preserved, changed main roster still protected');
  }
}
main().catch(e=>{console.error(e);process.exitCode=1});
