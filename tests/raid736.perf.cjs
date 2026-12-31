'use strict';
// Same dataset and public 0.6.354 input in both engines. Count row rebuilds
// across resets, intervening manual overrides and a changed boss matrix.
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const {execFileSync}=require('node:child_process');
const root=path.join(__dirname,'..');
const old=execFileSync('git',['show','ed1c6c3d:chrome/calc.js'],{cwd:root,encoding:'utf8',windowsHide:true,maxBuffer:16<<20});
const current=fs.readFileSync(path.join(root,'chrome/calc.js'),'utf8');
const boss=require('../chrome/data/boss.json'),ids=boss.bosses;
const snap={elite:{150:{t:3},144:{t:5},71501:{t:4}},dexCaught:[150,144,145,146,716],mons:[]};
function run(src,modern=false){
  const ctx={performance,count:0};
  const marker='for(const [id,v] of Object.entries(LZT)){';
  assert(src.includes(marker));
  const tiers='for(const [id,v,bi] of baseModes736.tiers){';
  vm.runInNewContext(src.replaceAll(marker,marker+'globalThis.count++;')
    .replace(tiers,tiers+'globalThis.count++;'),ctx);
  const C=ctx.PCC;
  C.setData({boss});
  const s={...snap,client640:modern};
  const rows=()=>JSON.stringify([C.tierKey(),...[150,144,71501].map(i=>C.zoneInfo(i))]);
  C.setTiers(s);
  const first=rows(),cold=ctx.count;
  for(let k=0;k<100;k++){
    C.setBattleMode(150,5,true);
    C.setTiers(s);
    assert.equal(rows(),first);
  }
  const repeat=ctx.count-cold;
  C.setData({boss:{...boss,bosses:[...ids].reverse()}});
  C.setTiers(s);
  assert.equal(C.zoneInfo(150).tier,4);
  assert.equal(C.zoneInfo(144).chroma,true);
  assert.equal(C.zoneInfo(71501).tier,5);
  assert(ctx.count>cold+repeat,'new index must rebuild');
  return {first,cold,repeat};
}
const a=run(old),b=run(current),c=run(current,true);
assert.equal(a.first,b.first);
assert.notEqual(b.first,c.first);
assert(a.repeat>0&&b.repeat>0&&c.repeat>0&&Math.max(b.repeat,c.repeat)<=.8*a.repeat);
console.log('PASS RAID736 profile + tier row visits, cold + 100 restored modes',a.cold,a.repeat,b.cold,b.repeat,c.cold,c.repeat);
