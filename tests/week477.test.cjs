'use strict';
const assert = require('node:assert/strict');
require('../chrome/tower.js');
const {week477}=PCT;
const path=require('node:path');
const file=process.env.PCP_PUBLIC_APP||(process.env.PCP_DIST633?
  path.join(process.env.PCP_DIST633,'public-'+(process.env.PCP_CLIENT||'0640')+'-app.js'):
  path.join(process.env.PCP_OFFICIAL||'dist/official453','game440.js'));
const src=require('node:fs').readFileSync(file,'utf8');
const tower=src.split('a.Tower=function(){')[1];
assert.ok(src.includes('THEME_FLOORS:10,BOSS_EVERY:10'));
assert.ok(src.includes('BP_FLOOR:5,BP_BOSS:20'));
assert.ok(src.includes('EVERY:10,BP:15,EGGS:[80,150,200],FRAME:90,GOLD:100,TOP:{from:110,bp:20,catchup:"2026-11-23"}'));
let theme,payout=PCT;
if(!tower){
  // The 0.6.35x/40 bundles rename private helpers. Use the fingerprinted
  // client's public functions for both themes and the complete payout oracle.
  require('./client673.cjs').client(file);
  payout=require('../scripts/audit-official569.cjs').loadOfficialBundle(file).win.Tower;
  theme=payout.themeOf;
}else{
  const current=tower.includes('function Da(ya,at=ja())');
  const types=JSON.parse(tower.match(current?/D=(\[.*?\]),X=/:/I=(\[.*?\]),V=/)[1]);
  theme=require('node:vm').runInNewContext(current?
  'const o=()=>({THEME_FLOORS:10}),'+tower.slice(tower.indexOf('ia=ya=>{let at=2166136261'),tower.indexOf('const Ee=ya=>ya%o().BOSS_EVERY'))+';Da':
  'const n=()=>({THEME_FLOORS:10}),'+
  tower.slice(tower.indexOf('ra=qa=>{let Ya=2166136261'),tower.indexOf('const be=qa=>qa%n().BOSS_EVERY'))+';La',
  {I:types,D:types},{timeout:500});
}
const week='2026-12-21', next='2026-12-28';
for(const w of [week,next,'2027-01-04']) for(const f of [1,10,11,21,90,91,200])
  assert.deepEqual(PCT.themeOf(f,w),Array.from(theme(f,w)));
const snap=(r,p)=>Object.freeze({bestWeek:week,bestFloor:r,paid:Object.freeze({[week]:p})});
const run=(r,p,f,b)=>week477(week,snap(r,p),f,b);
const sample=run(79,79,100,90);
assert.match(sample.themeText,/2026-12-28.*龙\/恶.*岩石\/钢.*水\/格斗/);
assert.deepEqual(sample,run(79,79,100,90));
assert.equal(sample.delta.bp,220);
assert.equal(sample.delta.gold,1);
assert.equal(sample.delta.look,1);
assert.equal(sample.delta.frame,0);
assert.equal(run(79,79,90,100).delta.bp,-220);
assert.equal(week477(next,snap(100,100),10).total.bp,85);
assert.equal(week477(next,null,10).nextWeek,'2027-01-04');
const orig=PCT.themeOf;
PCT.themeOf=()=>null;
assert.equal(week477(week,snap(0,0),0).themeText,'下周主题未知');
PCT.themeOf=orig;
assert.equal(week477(week,{bestWeek:null,paid:{}},10).total.bp,85);
assert.equal(week477(week,null,10).total,undefined);
for(const w of ['2026-02-30','2026-12-22',null,'2026-11-23'])
  assert.equal(week477(w,snap(0,0),100).total,undefined);
for(const bad of [NaN,-1,Infinity,null,'90',2.5])
  assert.equal(run(0,0,bad,0).total,undefined);
function oracle(r,p,f){
  let floorBP=0,stepBP=0,eggs=0,frame=0,gold=0,look=0;
  for(let i=r+1;i<=f;i++)floorBP+=payout.bpOf(i);
  for(const s of payout.steps(f))if(s.floor>p){
    stepBP+=s.bp; eggs+=+s.egg; frame+=+(s.frame==='tower');
    gold+=+(s.frame==='towerElite'); look+=+s.look;
    assert.ok(!s.item);
  }
  return {floorBP,stepBP,bp:floorBP+stepBP,eggs,frame,gold,look};
}
let count=0;
for(const [r,p] of [[0,0],[80,70],[79,100],[150,150],[201,199]]){
  for(let f=0;f<=310;f++){
    const b=310-f, actual=run(r,p,f,b), a=oracle(r,p,f), prior=oracle(r,p,b);
    assert.deepEqual(actual.total,a);
    for(const k of Object.keys(a))assert.equal(actual.delta[k],a[k]-prior[k]);
    count++;
  }
}
console.log(sample.themeText,sample.rewardText,count,'paired cases passed');
