global.window=global;require(process.cwd()+'/chrome/core.js')
const assert=require('node:assert/strict'),s=require('fs').readFileSync('chrome/game.js','utf8');
eval(s.slice(s.indexOf('function trim225'),s.indexOf('function sugar225'))+s.slice(s.indexOf('function batches222'),s.indexOf('function pending224')))
for(let i=0;i<100;i++){
 const get=mys=>PCP.casinoAnalyze({seed:{id:i+1,since:1234},casino:{mys}},{tab:'pachi'}).pachi
 const hits=Array.from({length:10},(_,j)=>get(j*8).mysNext).flat().filter(x=>x.item==='rare-candy')
 assert.equal(get(0).rareCount,hits.length);assert.equal(get(0).mysHighlights.rareCandy?.seq,hits[0]?.seq)
}
const p={turns:100,out:1000,cost:250000,picks:[{steps:40,coinsOut:800,cost:100000},{steps:60,coinsOut:200,cost:150000}]}
assert.equal(trim225(p,0,true).turns,40);assert.equal(p.turns,100)
console.log('OK')
