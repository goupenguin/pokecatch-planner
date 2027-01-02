'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {select,changes}=require('../scripts/qa-scope848.cjs');
const all=select(null);
assert.deepEqual(all.groups,['underground','combat','control','wild','feeding','park','sync','overnight','trade','shop']);
for(const file of ['chrome/game.js','chrome/core.js','chrome/save-worker.js','chrome/farm150.js','tests/sellqa505.test.cjs','tests/shop760-native.ui.cjs']){
  const plan=select([file]);
  assert(plan.units.includes('sellqa505'),file);
  assert.deepEqual(plan.browser.filter(([n])=>n==='shop760-native').map(([,env])=>env.ENGINE407),['chromium','firefox'],file);
}
for(const file of ['chrome/pen-fun.js','chrome/core.js','chrome/render-mode.js','chrome/save-worker.js','chrome/game.js','chrome/app.js','tests/pen-fun860-native.ui.cjs']){
  const plan=select([file]);
  assert(plan.units.includes('pen-fun860'),file);
  for(const name of ['pen-fun860','pen-fun860-native'])
    assert.deepEqual(plan.browser.filter(([n])=>n===name).map(([,env])=>env.ENGINE407),['chromium','firefox'],file);
}
// A split, rename or new entry point should never silently drop regressions.
for(const file of ['chrome/future-driver.js','chrome/ui/page.html','chrome/feature/style.css','manifests/test.json']){
  assert.deepEqual(select([file]),all,file);
  assert.deepEqual(select(['chrome/sync.js',file]),all,file);
}
for(const manifest of [require('../chrome/manifest.json'),require('../manifests/firefox-classic.json')]){
  for(const block of manifest.content_scripts)
    for(const name of block.js)assert(select(['chrome/'+name]).groups.length,name);
}
for(const [file,unit] of Object.entries({
  'candy-engine.js':'night689-candy','glue.js':'panel704-start','reminders.js':'night723-events',
  'tower.js':'tower721-weeks','wake-lock.js':'wake492','trade428.js':'trade688',
  'wild-options.js':'wild521','vault.js':'receipts485','drive-auto.js':'receipts485',
  'game.js':'save702-receipts','ug-batch.js':'save702-root','idle416.js':'night689'
})){
  assert(select(['chrome/'+file]).units.includes(unit),file+' needs '+unit);
}
for(const name of all.units){
  assert(select(['tests/'+name+'.test.cjs']).units.includes(name),name);
}
assert.deepEqual(select(['docs/guide.md','QA-EXAMPLE.md','chrome/icon-48.png']).groups,[]);
assert.deepEqual(select(['chrome/trade428.js']).groups,['trade']);
for(const file of ['chrome/game.js','chrome/market221.js','tests/npc482.test.cjs','tests/npc718-native.ui.cjs']){
  const plan=select([file]);
  assert(plan.units.includes('npc482')&&plan.units.includes('npc718'),file);
  assert.deepEqual(plan.browser.filter(([n])=>n==='npc718-native').map(([,env])=>env.ENGINE407),['chromium','firefox'],file);
}
for(const file of ['chrome/app.js','chrome/boss-calc584.js','tests/boss863-pair.test.cjs','tests/boss863-render.test.cjs']){
  const {units}=select([file]);
  for(const name of ['boss863-pair','boss863-render'])
    assert.equal(units.filter(t=>t===name).length,1,file+' '+name);
}
for(const file of ['chrome/app.js','tests/wild858.ui.cjs','tests/wild842.ui.cjs','tests/wild842-script.ui.cjs','tests/wild480.ui.cjs','tests/wild864.ui.cjs','tests/wild771.ui.cjs','tests/perf850.ui.cjs','tests/dex729.ui.cjs','tests/dex904.ui.cjs','chrome/render-mode.js','tests/ordinary506.ui.cjs','tests/ordinary506.test.cjs']){
  const {browser,units}=select([file]);
  assert(units.includes('wild480')&&units.includes('ordinary506'),file);
  for(const test of ['wild858','wild842','wild842-script','wild480','wild864','wild771','perf850','dex729','dex904','ordinary506'])
    assert.deepEqual(browser.filter(([n])=>n===test).map(([,env])=>env.ENGINE407),['chromium','firefox'],file+' '+test);
}
for(const file of ['chrome/app.js','tests/npc759-app.ui.cjs']){
  const {browser}=select([file]);
  assert.deepEqual(browser.filter(([n])=>n==='npc759-app').map(([,e])=>e.ENGINE407),['chromium','firefox'],file);
}
for(const f of ['chrome/compute.js','chrome/core.js','chrome/game.js','chrome/worker.js','chrome/joint-loans.js','chrome/ug-batch.js']){
  const {units,browser}=select([f]);
  assert(units.includes('ug689-joint')&&units.includes('ug-batch848'),f);
  assert(browser.some(([,env])=>env.GROWTH82?.includes('partialXp')),f);
  assert(browser.some(([name,,...args])=>name==='ug689-dispatch'&&args.includes('quickDenied')&&args.includes('cancelAfter')),f);
}
for(const f of ['chrome/worker.js','chrome/raid417.js','chrome/calc.js','chrome/app.js','chrome/data/moves.json'])
  assert(select([f]).units.includes('league848'),f);
assert.deepEqual(select(['HANDOVER.md']).groups,[]);
assert.deepEqual(select(['chrome/sync.js']).groups,['sync']);
assert.deepEqual(select(['chrome/sync.js']).browser,[['plan664-sync',{}]]);
for(const f of ['chrome/game.js','chrome/calc.js','chrome/core.js','chrome/farm150.js','chrome/save-worker.js','tests/feed714.ui.cjs','tests/candy514.ui.cjs']){
  const {units,browser}=select([f]);
  assert(units.includes('feed759')&&units.includes('feedcost554'),f);
  assert.deepEqual(browser.filter(([n])=>n==='feed851').map(([,env])=>env.ENGINE407),['chromium','firefox'],f);
}
assert.deepEqual(select(['tests/feed851.ui.cjs']).groups,['feeding']);
for(const f of ['chrome/data/endgame565.json','scripts/precompute-endgame565.cjs','chrome/bloc.js'])
  assert(select([f]).units.includes('team846-bloc'),f);
for(const f of ['chrome/evtworker.js','chrome/bloc.js','chrome/combat-core569.js','scripts/classic-build.cjs','tests/bloc905.test.cjs'])
  assert(select([f]).units.includes('bloc905'),f);
for(const f of ['chrome/data/endgame565.json','chrome/app.js','chrome/style.css']){
  const {units,browser}=select([f]);
  assert(units.includes('wild690'),f);
  for(const k of ['wild690','wild849','hold847'])assert.equal(browser.filter(([name])=>name===k).length,2,f);
}
for(const file of ['chrome/manifest.json','chrome/game-control.js','chrome/game.js'])assert.deepEqual(select([file]),all,file);
for(const file of ['tests/control855.test.cjs','tests/receipts485.test.cjs','tests/owner441.ui.cjs']){
  const plan=select([file]);
  assert(plan.units.includes('control855')&&plan.units.includes('receipts485'),file);
  assert.deepEqual(plan.browser.filter(([n])=>n==='owner441').map(([,env])=>env.ENGINE407),['chromium','firefox'],file);
}
assert.deepEqual(select(['chrome/game.js','chrome/core.js','chrome/core.js']),all);
assert.equal(new Set(all.units).size,all.units.length);
assert.equal(new Set(all.browser.map(x=>JSON.stringify(x))).size,all.browser.length);
for(const file of ['chrome/game.js','chrome/hud-health.js','chrome/idle416.js','chrome/grad-view403.js','tests/owner441.test.cjs','tests/power492.test.cjs']){
  const plan=select([file]);
  for(const name of ['away783','power492','idle707-rest','vx584-overnight-load'])assert(plan.units.includes(name),file);
  assert.deepEqual(plan.serial,[['vx600-soak-cdp'],['vx600-soak-cdp','--stale-replacement']],file);
}
assert.deepEqual(select(['chrome/sync.js']).serial,[]);
for(const [name] of all.serial)assert(fs.statSync(path.join(__dirname,name+'.test.cjs')).isFile(),name);
for(const file of [...all.units.map(n=>n+'.test.cjs'),...all.browser.map(([n])=>n+'.ui.cjs')])
  assert(fs.statSync(path.join(__dirname,file)).isFile(),file);
assert.throws(()=>changes('invalid-ref-does-not-exist-848'),/PCP_QA_BASE/);
console.log('PASS affected tests selected, shared files, missing base, no duplicates or omitted receipts');
