// Offline public rules only. Pass an unmodified public game JS bundle as argv[2].
// No game execution, account, save or generated offers are needed.
const fs=require('node:fs'),assert=require('node:assert/strict'),crypto=require('node:crypto');
const text=fs.readFileSync(process.argv[2]||'src-live/app.js','utf8');
const hash=crypto.createHash('sha256').update(text).digest('hex');
assert.equal(hash,'a81aa0cb634356f4add01c70aa1139d6d1aab2d91e9c1815d44a2a0dcea20dca','New bundle requires review');
assert(text.includes('v0.6.26 · New features'));
const config=text.match(/WORLD_TRADE:\{([^{}]+)\}/)[1];
function read(name){return +config.match(new RegExp('(?:^|,)'+name+':([.0-9]+)'))[1]}
const rates=config.match(/SHINY_ACCEPT:\[([.0-9]+),([.0-9]+)\]/).slice(1).map(Number);
assert.equal(read('WISH_MAX'),5);
assert.equal(read('SHINY_LACK'),.67);assert.equal(read('SHINY_NET'),.33);
global.self=global;require('./core.js');
const D=Object.fromEntries(['species','wild','capture','breed','evo','boss'].map(k=>[k,require('./data/'+k+'.json')]));
const report=PCP.tradeReport72({trainer:{id:42,since:9},adv:{unlocked:1},mons:[],dex:{}},D,Date.UTC(2026,11,18));
assert.equal(report.wishRates.normal,read('WISH_RATE'));
assert.equal(report.wishRates.shiny,read('WISH_RATE')*read('BOARD_SHINY'));
const ids=Object.keys(D.species.market72.score).map(Number),tier=id=>D.species.market72.tiers[id];
for(let t=0;t<3;t++){
 const pool=ids.filter(id=>tier(id)===t);
 for(let n=0;n<=pool.length;n++){
   const stats=PCP.tradeStats210(pool,tier,new Set(pool.slice(0,n)));
   assert(Math.abs(stats[t].attempt-(rates[0]+(rates[1]-rates[0])*n/pool.length))<1e-12);
 }
}
const lists={};
for(const [,boss,tips] of text.matchAll(/\{mega:!0,zone:"[^"]+",id:(\d+),[^{}]*?tips:\[([0-9,]+)\]/g))
 lists[boss]=tips.split(',').map(Number);
assert.equal(Object.keys(lists).length,8);
assert.deepEqual(D.boss.officialTips026,lists);
console.log('PASS official 0.6.26',hash,'trade rates at',ids.length+3,'coverage values and 8 ordered lists of 12');
