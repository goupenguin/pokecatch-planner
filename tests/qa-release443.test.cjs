'use strict';
const assert=require('node:assert/strict'),{matrix,checkNative}=require('../scripts/qa-release443.cjs');
require('node:child_process').execFileSync(process.env.PYTHON||(process.platform==='win32'?'python':'python3'),
  ['-B',require.resolve('./release-window.test.py')],{windowsHide:true,stdio:'inherit'});
const tasks=matrix();
assert.equal(tasks.length,12);
const start=tasks.map(({engine,form,width},j)=>'[START] #'+j+' tests/picker441.ui.cjs packed '+[form,engine,width].join(' '));
const rows=tasks.flatMap(({engine,width},j)=>['bloc','candy','native'].map(k=>'[#'+j+'] PASS '+[engine,width,k,'ok'].join(' ')));
const run=(r)=>checkNative([...start,...r].join('\r\n'));
run([...rows].reverse());
for(const r of [rows.slice(1),rows.concat(rows[0]),rows.concat('[#1] SKIP input'),rows.concat('[#2] FAIL other'),[rows[0].replace('firefox','chromium'),...rows.slice(1)]])assert.throws(()=>run(r));
console.log('PASS 36 unique expected receipts, missing, duplicate, skips, errors and mismatched engines');
