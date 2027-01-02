'use strict';
const assert=require('node:assert/strict');
const {spawnSync}=require('node:child_process');
const r=spawnSync('python',['scripts/project-db.py','import-requests'],{encoding:'utf8'});
assert.equal(r.status,0);
assert.match(r.stdout,/imported\t\d+/);
const a=spawnSync('python',['scripts/project-db.py','audit'],{encoding:'utf8'});
assert.equal(a.status,0);
const n=Number((a.stdout.match(/requirements\t(\d+)/)||[])[1]);
assert.ok(n>=100,'request ledger should be imported into SQLite');
console.log(`PASS project DB imports REQUESTS.md stable IDs (${n})`);
const list=spawnSync('python',['scripts/project-db.py','list'],{encoding:'utf8'});
assert.equal(list.status,0);
for(const id of ['UG909','PAD881','TOWER-NEXT10','CACHE-REPLAY'])
  assert.match(list.stdout,new RegExp('^'+id+'\\t','m'));
assert.doesNotMatch(list.stdout,/^QA[^\t]*\t/m);
console.log('PASS stable requirement IDs are present without QA evidence pollution');
