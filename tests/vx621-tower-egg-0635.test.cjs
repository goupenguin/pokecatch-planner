'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {execFileSync} = require('node:child_process');
global.self = global;
require('../chrome/core.js');
const data = require('../chrome/data/rewards.json');

for (const hash of ['443c0fff1a', 'cd5ebdd3b7']) {
  const audit = PCP.auditClient558('/bundle/app.' + hash + '.js');
  assert.equal(audit.known, true);
  assert.equal(audit.version, '0.6.35');
  assert.equal(audit.rewardsCurrent, true);
  assert.deepEqual(PCP.AUDITED_BUNDLES558[hash], {ver:'0.6.35', rewards:true, odds:true, solo:false});
}
const tag = PCP.auditClient558('', '4683d5b759');
assert.equal(tag.known, true);
assert.equal(tag.version, '0.6.35');
for (const build of ['', '4683d5b759']) {
  const unknown = PCP.auditClient558('/bundle/app.future.js', build);
  assert.equal(unknown.known, false);
  assert.equal(unknown.version, '\u672a\u767b\u8bb0');
  assert.equal(unknown.rewardsAllowed, false);
}

const week = '2026-12-28';
function fixture(eggs) {
  return {...data, by:{...data.by, kanto:{...data.by.kanto, eggs}}};
}
function preview(d, ids, {to, reg, trades=[], eggs=[]}={}) {
  const s = {seed:{id:1, since:2}, story:{chapter:1, unlocked:1}, travelTo:Object.keys(data.by),
    towerInput:{to}, mons:ids.map(i=>({i,s:true,towerRegion:reg}))};
  return PCP.rewards174(s, {trades,eggs}, d, week);
}
function only(rows, id) {
  assert.deepEqual([rows[0].size, rows[0].id], [1,id]);
}

// An evolved form removes its family from first priority, but its unevolved
// species remains missing. A form of the egg species removes both priorities.
let checked = 0;
for (const table of [data.forms,data.megas]) {
  for (const [base, forms] of Object.entries(table)) {
    const root = data.roots[base] || +base;
    const d = fixture([root,132]);
    for (const form of forms) {
      only(preview(d,[form]),132);
      const second = preview(d,[form])[1];
      assert.equal(second.chainId, root === +base ? null : root, 'form ' + form);
      checked++;
    }
  }
}
const mixed = fixture([710,669,664,422,172,1,132]);
const forms = [71001,71102,66901,66601,42201,17201,70031];
only(preview(mixed,forms),132);
only(preview(mixed,[],{trades:forms.map(id=>[id,'kanto'])}),132);
assert.equal(preview(mixed,forms.concat(132))[0].size,2); // Vt = 1, 664

const linked = fixture([172,132]);
only(preview(linked,[17201],{to:'johto',reg:'kanto2'}),132);
only(preview(linked,[],{to:'johto',trades:[[17201,'johto']]}),132);
assert.equal(preview(linked,[17201],{to:'johto',reg:'kanto'})[0].size,2);

const queue = [{w:'2026-12-21',f:80},{w:week,f:150}];
const rows = preview(fixture([710,664,132]),[71001,66601],{eggs:queue});
assert.deepEqual(rows.map(x=>x.chainId),[132,664,null,null]);
assert.deepEqual(rows.map(x=>x.waiting),[true,true,false,false]);
assert.ok(rows.every(x=>x.id===132 && x.size===1));

// With Vt exhausted, 71001 must not consume an exact 710 slot in Os.
const full = fixture([710,132]);
only(preview(full,[71001,710,711,132,132]),710);
assert.equal(preview(full,[71001,710,710,711,132,132])[0].size,2); // Pa
only(preview(fixture([]),[]),25);
console.log('VX621B audit + tower eggs OK (' + checked + ' forms/Megas, regions, trades, FIFO, Vt/Os/Pa)');

const roots = [path.resolve(__dirname,'..')];
try {
  roots.push(execFileSync('git',['rev-parse','--path-format=absolute','--git-common-dir'],
    {cwd:roots[0],encoding:'utf8',stdio:['ignore','pipe','ignore']}).trim() + '/..');
} catch {} // Source archives may have no git metadata.
const file = roots.map(r=>path.resolve(r,'dist/public-0635b-app.js')).find(f=>fs.existsSync(f));
if (file) {
  const src = fs.readFileSync(file,'utf8');
  const start = src.indexOf('function Kt(){const xt=t.STORY');
  assert.ok(start >= 0);
  const body = src.slice(start,start+1200);
  for (const part of ['Os=Pa.filter','FORMS?.baseOf?.(Je)??Je','Vt=Os.filter','dn(te.id)===Je',
    'famRoot(dn(te.id))','Vt,Os,Pa].find']) assert.ok(body.includes(part),part);
  console.log('0.6.35b official eggList source checks OK');
} else console.log('SKIP optional public-0635b-app.js (absent)');
