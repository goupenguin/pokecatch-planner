const assert=require('node:assert/strict'),fs=require('fs'),src=fs.readFileSync(__dirname+'/app.js','utf8');
const D={species:require('./data/species.json'),ugUlt:require('./data/ug-ult.json')},PCP_NAMES={biome:{dark:'幽暗'}},BIOME=PCP_NAMES.biome,esc=String,nm=i=>D.species.sp[i].n;
let SNAP={mons:[]};
eval(src.slice(src.indexOf('const ugPoolMemo='),src.indexOf('function goalsCard()'))+`
for(const key of ['obtainable_eng','obtainable']){
const source=D.ugUlt[key];D.ugUlt.obtainable_eng=source;
const pool=ugPool301(source);
assert.equal(pool.trips.length,10);assert.equal(pool.main.size,30);
assert.deepEqual([...pool.reserve],[[72481,'dark']]);
assert.equal(pool,ugPool301(source));
SNAP={mons:[]};assert.match(ugList301(),/0\\/30/);
assert.match(ugList301(),/幽暗 · 超级班基拉斯/);
assert.deepEqual(collection(SNAP).goals.map(x=>x.id),[...pool.main,72481]);
SNAP={mons:[...pool.main].map(i=>({i,s:true}))};assert.match(ugList301(),/30\\/30/);
SNAP={mons:[{i:248,s:true},{i:483,s:false}]};assert.doesNotMatch(ugList301(),/超级班基拉斯 ✓/);
assert.equal(ugPool301({trips:[source.trips[0],source.trips[0]]}),null);
console.log(key,'OK')
}
D.ugUlt=null;assert.equal(ugList301(),'');
`);

assert.equal(src.match(/h\+=ugList301\(\)|status86\+ugList301\(\)/g).length,2);
let calls=0,body={},listener;
const document={addEventListener:(name,fn)=>listener=fn},theoUgSection=()=>{calls++;return 'comparison'},cacheGet=()=>null;
const end=src.indexOf('function theoUgSection(dayRes)');
eval(src.slice(src.lastIndexOf('document.addEventListener',end),end));
for(const open of [false,true])listener({target:{open,dataset:{fold:'ug-pool301'}}});
assert.equal(calls,0);
listener({target:{open:true,dataset:{fold:'theory84'},querySelector:()=>body}});
assert.equal(calls,1);assert.equal(body.innerHTML,'comparison');
