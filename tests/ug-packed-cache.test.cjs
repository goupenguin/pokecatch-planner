'use strict';
// Run the shipped key function, not a copy of its source or the game itself.
const assert = require('node:assert/strict');
const {execFileSync} = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const root = path.resolve(__dirname, '..');
const python = process.env.PYTHON || (process.platform === 'win32' ? 'python' : 'python3');
const extensions = JSON.parse(execFileSync(python, ['-c', String.raw`
import json,sys,zipfile
out=[]
for name in sys.argv[1:]:
    with zipfile.ZipFile(name) as z:
        out.append([name, json.loads(z.read('manifest.json'))['version'], z.read('game.js').decode('utf8')])
print(json.dumps(out))
`, 'pcplanner-chrome.zip', 'pcplanner-firefox-android-nightly.xpi'],
{cwd:root, windowsHide:true, encoding:'utf8', maxBuffer:16*1024*1024}));
const name = 'pcplanner.user.js';
const script = fs.readFileSync(path.join(root, name), 'utf8');
const version = script.match(/@version\s+(\d+\.\d+\.\d+)/)?.[1];
assert.ok(version, 'missing userscript version');

function exercise() {
  const cases = [
    ['level 99 to 100', s => { s.mons[0].l++; }],
    ['borrowed', s => { s.mons[1].borrowed = true; }],
    ['lent', s => { s.mons[1].lent = true; }],
    ['nested taste', s => { s.mons[0].taste[0]++; }],
    ['position', s => { s.mons[0].w = 'under1'; }],
    ['slot', s => { s.under.slots[0].mons[0] = 'b'; }],
    ['used member', s => { s.under.used.b = true; }],
    ['fixed reserve XP', s => { s.mons[1].x++; }],
    ['in-flight XP', s => { s.mons[0].x++; }, false],
    ['unrelated item', s => { s.items.other++; }, false],
  ];
  for (const [label, mutate, changed=true] of cases) {
    const snap = {
      mons: [{u:'a',i:1,l:99,w:'under0',taste:[1],x:10}, {u:'b',i:2,l:65,w:'box',x:40}],
      under:{used:{},slots:[{mons:['a']}]}, items:{other:1}
    };
    const key = (state, owner='A', day=1) => friendKey507(owner, day, 'under:sample',
      {snap:state,jobs:[{job:{fixed252:true}}]}, null);
    const before = key(snap);
    assert.equal(key(snap), before, label + ': unstable on repeat');
    mutate(snap);
    const warm = key(snap);
    const cold = key(JSON.parse(JSON.stringify(snap)));
    assert.equal(warm, cold, label + ': stale cache after in-place change');
    assert.equal(warm !== before, changed, label + ': unexpected invalidation');
    assert.notEqual(key(snap, 'B'), warm, label + ': shared across owners');
    assert.notEqual(key(snap, 'A', 2), warm, label + ': shared across days');
  }
  return cases.length;
}

for (const [file, v, source] of [[name, version, script], ...extensions]) {
  assert.equal(v, version, file + ': mixed releases');
  const from = source.indexOf('const friendRosterJson617=');
  const to = source.indexOf('function remember507(', from);
  assert.ok(from >= 0 && to > from && to-from < 10000, file + ': cannot isolate friend key');
  // Stub only the external dependencies. The fixture has one eligible reserve.
  const scope = {
    assert, PCC:{bossModel677:()=>0},
    PCP:{ugRoster:s=>({fixedStamp646:()=>s.mons[1].x})}
  };
  const cases = vm.runInNewContext("'use strict';let scope507;const memo507=new Map();\n" +
    source.slice(from, to) + '\n(' + exercise.toString() + ')()', scope,
    {filename:file, timeout:1500, contextCodeGeneration:{strings:false,wasm:false}});
  console.log('PASS', file, version, cases, 'packed friend key cases');
}
