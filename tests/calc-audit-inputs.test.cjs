'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const ROOT=path.resolve(__dirname,'..');
const view=fs.readFileSync(path.join(ROOT,'chrome','view140.js'),'utf8');
const training=fs.readFileSync(path.join(ROOT,'chrome','training140.js'),'utf8');

test('underground investment cache key includes mutable combat inputs',()=>{
  const start=view.indexOf("active==='under'?");
  const end=view.indexOf(']:null,pendingTypes735',start);
  assert.ok(start>=0&&end>start,'underground investment cache key was not found');
  const key=view.slice(start,end);
  assert.match(key,/m\.l/,'level must invalidate underground investment advice');
  assert.match(key,/m\.r/,'rank must invalidate underground investment advice');
  assert.match(key,/m\.taste/,'taste must invalidate underground investment advice');
  assert.match(key,/m\.statMult/,'stat multiplier must invalidate underground investment advice');
  assert.match(key,/s\.ugFriends/,'verified friend cards must invalidate underground investment advice');
});

test('candy simulation memo key includes every allyUnit input',()=>{
  const m=training.match(/const unitKey172=m=>\[[^\]]+\];/);
  assert.ok(m,'shared candy unit key was not found');
  assert.match(m[0],/m\.taste/,'taste must invalidate candy simulation');
  assert.match(m[0],/m\.b/,'form/ban must invalidate candy simulation');
  assert.match(m[0],/m\.god736/,'God bonus must invalidate candy simulation');
  assert.match(m[0],/m\.sb/,'borrowed shiny bonus must invalidate candy simulation');
  assert.doesNotMatch(m[0],/m\.w/,'unrelated storage location must not invalidate candy simulation');
  assert.match(training,/JSON\.stringify\(t\.map\(unitKey172\)\)/,'team memo must use shared unit key');
  assert.match(training,/JSON\.stringify\(unitKey172\(m\)\)/,'member memo must use shared unit key');
});
