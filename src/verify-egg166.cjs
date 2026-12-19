'use strict';
// Check the public offline client without any player save.
const fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict');
const s=fs.readFileSync(process.argv[2],'utf8');
assert.equal(require('crypto').createHash('sha256').update(s).digest('hex'),'242da9ca976ca824b11b516c325ac10c03c24214dd2c5acd6d47382d368ee280');
assert(s.includes('SOLO:!0')&&s.includes('get eggServer(){if(de().SOLO'));
const i=s.lastIndexOf('const ',s.indexOf('=>ke.SHINY_RATE,')),j=s.indexOf('function An()',i);
const m=s.indexOf('function oo(y){return"shiny"'),n=s.indexOf(',Xo=',m);
const g={},ctx={g,ke:{SHINY_RATE:1/512,SHINY_PARENT_RATE:1/16,SHINY_PARENT_RATE_OLD:.1,SHINY_BERRY_MULT:2}};
vm.runInNewContext(s.slice(i,j)+s.slice(m,n)+';this.local=oo',ctx,{timeout:500});
global.self=global;
require('./core');require('./pichu');
const key=require('./data/wild.json').key;
let count=0;
for(const seed of [{since:123,id:456},{since:777,id:'test'}]){
 g.trainer=seed;
 for(let start=0;start<12000;start+=24){
  const html=PCP.pichu.eggTable166({seed,eggLaid:start},key);
  const cells=Array.from(html.matchAll(/<td[^>]*>(普|✨)<\/td>/g),a=>a[1]);
  assert.equal(cells.length,96);
  for(let k=start;k<start+24;k++)for(const sp of [0,2])for(const bx of [0,1]){
    assert.equal(cells.shift()==='✨',ctx.local({k,sp,bx}));count++;
  }
 }
}
console.log('PASS SOLO offline client',count);
