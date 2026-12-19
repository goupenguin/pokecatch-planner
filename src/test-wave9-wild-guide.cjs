const assert=require('assert'),fs=require('fs'),vm=require('vm');
const ctx={Date,Math,Set,Map,Number,Object,Array,JSON,globalThis:null};ctx.globalThis=ctx;ctx.self=ctx;vm.runInNewContext(fs.readFileSync(__dirname+'/core.js','utf8'),ctx);
const P=ctx.PCP,raw=JSON.parse(fs.readFileSync(__dirname+'/../save/save-real.json','utf8')),W=JSON.parse(fs.readFileSync(__dirname+'/data/wild.json','utf8')),snap=P.slim(raw,{}),R=P.mkRoll(W.key,raw.trainer.since,raw.trainer.id);
assert.equal(snap.rst.battleWk,raw.adv.battle?.wk??null);assert.equal(snap.wildN,raw.wildN);
const fighting=JSON.parse(fs.readFileSync(__dirname+'/../save/historical.json'));
assert(Number.isInteger(fighting.adv.battle.wk));
assert.equal(P.slim(fighting,{}).rst.battleWk,fighting.adv.battle.wk);
const chapter=W.ch.find(c=>c.i===raw.adv.chapter);assert(chapter);
const target=chapter.routes.find(r=>r.wild>0);const off=chapter.routes.slice(0,chapter.routes.indexOf(target)).reduce((s,r)=>s+r.wild,0), lock={ci:chapter.i,nm:target.nm,id:25,at:snap.wildN+off+target.wild+5};
let t={...snap,rst:{...snap.rst,ch:chapter.i+1,why:''}};
assert.equal(P.wildLockGuide(lock,t,chapter).state,'wait');
const mid=off+1+Math.floor((target.wild-1)/2);t={...t,wildN:lock.at-mid+1};assert.equal(P.wildLockGuide(lock,t,chapter).state,'switch');assert.strictEqual(P.wildLockGuide(lock,t,chapter).afterBattle,false);
t={...t,rst:{...t.rst,ch:chapter.i,node:0,nodeName:target.nm,battle:false,battleKind:null,battleWk:null,nodes:[{name:'elsewhere',type:'wild'}]},wildN:lock.at-mid+1};assert.equal(P.wildLockGuide(lock,t,chapter).state,'restart');
t={...t,wildN:lock.at+1,rst:{...t.rst,battle:true,battleKind:'wild',battleWk:lock.at,battleShiny:true}};assert.equal(P.wildLockGuide(lock,t,chapter).state,'done');
const next=P.predictWildShiny(R,snap.wildN,W.shinyRate||1/2048);assert(next&&next.at>=snap.wildN);
const source=fs.readFileSync(__dirname+'/../src-live/app.js','utf8');assert(source.includes('p.wildN++'));assert(source.includes('n.S.wildN=k.wk'));assert(source.includes('Yn.type="item"'));assert(source.includes('bt.tide&&bt.tide'));
console.log('real-save snapshot, selected-entry and synthetic guidance transitions pass; source confirms reset, tide and random phenomenon caveats');

