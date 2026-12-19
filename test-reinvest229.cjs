const dir='chrome',fs=require('fs'),assert=require('assert/strict');
global.self=global.window=global;
require(require('path').resolve(dir,'core.js'));
const src=fs.readFileSync(dir+'/game.js','utf8');
const cut=(a,b)=>{const i=src.indexOf(a),j=src.indexOf(b,i);assert(i>=0&&j>i);return src.slice(i,j)};
const part=cut('const evo224=', 'let advisor217')+cut('const modes217=', '  advisor217=')+cut('function batches222','  function pending224')+cut('const preview229=', '  function balls222')+cut('  function enabled222','  function credit224')+cut('  function shown217','  onWin(\'blur\',()=>{if(pending169)');


const make=Function('PCP','preview105','budgetPct','quick225','enabled222','loop224',part+';return {select217,forecast229,time222}');
let calls=0;
const api=make({...PCP,casinoAnalyze(...args){calls++;return PCP.casinoAnalyze(...args)}},0,100,()=>true,()=>true,()=>true);
let multi=0,cache=0;
for(let id=1;id<=80;id++){
 const snap={money:1616238,seed:{id,since:1234},casino:{coins:1659,sq:{},mys:0}};
 const before=JSON.stringify(snap);
 for(const quick of [true,false]){
  const mode=quick?'quick':'full';
  const p=api.select217(snap,snap.money,mode,true,true);
  const calc=(balls,loop)=>api.forecast229(snap,p,snap.money,quick,balls,loop,undefined,undefined,mode);
  assert.equal(calc(false,false).count,0);
  const one=calc(true,false),f=calc(true,true);
  assert.equal(one.count,Math.floor((1659+p.out)/5));
  assert(f.count>=one.count&&f.spins>=one.spins&&f.batches>=one.batches);
  const n=calls;for(let i=0;i<20;i++)assert.strictEqual(calc(true,true),f);
  assert.equal(calls,n);cache+=20;
  if(f.rounds>1){multi++;assert(f.spins>one.spins);assert(f.overhead>one.overhead)}
  const a={autoBalls:true,loop:true,forecast229:f,turns:0,played:0,lastBalls:0};
  assert.match(api.time222(a),/预计剩余 .*预计再得升级糖.*颗.*复投/);
  if(quick)assert.match(api.time222(null,{...p,turns:one.spins},snap),/预计用时 .*预计升级糖 .*～.*颗/);
  assert.equal(JSON.stringify(snap),before);
 }
}
assert(multi>0);console.log({multi,cache,calls});
