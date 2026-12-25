'use strict';
// Public game 0.6.32 only. Synthetic parents and an empty nursery at #830.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const game=fs.readFileSync(process.env.PCP_PUBLIC_APP||'dist/public509-app.js','utf8');
function part(a,b){
  const i=game.indexOf(a),j=game.indexOf(b,i);
  assert(i>=0&&j>i&&j-i<2000,a);
  return game.slice(i,j);
}
assert(game.includes('v0.6.32 ·'));
const c=vm.runInNewContext('({'+part('LAYS:{490:489','NO_EGG_FORMS:')+part('HATCH_MIN:240,EGG_LEVEL:5','NO_EGG:[')+'})');
const y={trainer:{since:456,id:1}},pen={laid:829},ctx={c,y,a:{},ie:()=>pen,ne:()=>pen.laid,tr:()=>null,qo:()=>172,Qr:x=>x};
const engine=vm.runInNewContext(part('const Bs=h=>c.SHINY_RATE','function ir(){return Number.isFinite(y.wildN)')+
  part('function ra(h){return"shiny"in h',',Os=(h,ke=sa())')+';'+part('function si(h,ke=sa())','const Nr=()=>+ie().bx')+';({lay:si,shiny:ra})',ctx);
global.self=global;
require('../chrome/core');
const key=require('../chrome/data/wild.json').key;
const env={PCP:{...PCP}};
vm.runInNewContext(fs.readFileSync('chrome/pichu.js','utf8').replace('PCP.pichu={','PCP.pichu={getSequence166,slotResult207,'),env);
const p=env.PCP.pichu;
const mon=(i,s=false)=>({i,s,w:'pension'}),ditto=mon(132),normal=mon(25),star=mon(26,true);
const demo={seed:y.trainer,eggLaid:829,belue:0,eggs:Array.from({length:4},(_,i)=>({uid:i,k:825+i,id:172,known:true})),mons:[]};
let checks=0,stars=0,rare=0;
for(let id=1;id<=64;id++){
  const seed=y.trainer={since:456,id};
  for(const parents of [[normal],[star],[normal,star]])for(const belue of [0,4]){
    pen.bx=belue;pen.laid=829;
    const s={...demo,seed,mons:[ditto,...parents],belue},seq=p.getSequence166(s,key);
    const future=p.futureEggs207(s,seq,24);
    const orig=parents.map(m=>({mon:{id:m.i,shiny:m.s}}));
    for(const f of future){
      const egg=engine.lay(orig,0),hit=engine.shiny(egg);
      assert.equal(egg.k,828+f.n);
      assert.equal(f.result,hit);
      assert.equal(!!egg.bx,f.boost);
      assert.equal(p.slotResult207(egg,seq),hit);
      checks++;stars+=+hit;rare+=+(egg.id===17201);
    }
  }
}
assert(stars&&rare);assert.equal(checks,9216);
console.log('PASS public 0.6.32', {checks,stars,rare});
function display(mons){return p.eggTable166({...demo,mons},key)}
const empty=display([]);
assert.match(empty,/#830/);assert.match(empty,/#853/);
assert.equal((empty.match(/data-current446="unknown"/g)||[]).length,24);
assert.doesNotMatch(empty,/待核|待确认/);
assert.match(empty,/百变怪.*亲本/);
assert.match(display([normal]),/缺百变怪/);
assert.match(display([ditto]),/缺亲本/);
assert.match(display([ditto,mon(442)]),/任务蛋/);
assert.doesNotMatch(display([ditto,normal]),/缺百变怪|缺亲本|未放亲本/);
assert.equal(display([]),empty,'same sequence, changing parents invalidates the display cache');
assert.match(p.eggAdvice300(demo,key),/百变怪.*亲本/);
console.log('PASS empty slots, lone parents, quest, replacement and 24 forecasts');
