const assert=require('node:assert/strict');
global.self=global;
require('./core.js');
require('./calc.js');
require('./compute.js');
const data={ugUlt:require('./data/ug-ult.json')};
for(const name of ['species','ug','boss','xp','taste','evo','live','obtainable'])data[name]=require('./data/'+name+'.json');
PCJ.setData(data);
const ids=Object.keys(data.species.sp).map(Number);
for(const mode of ['obtainable','all']){
  const allowed=PCJ.ultimateIds(mode,ids);
  assert.equal(allowed.includes(73841),mode==='all');
  const cached=PCJ.ugUltTheory(mode,allowed,false);
  assert.equal(cached.precomp,true);
  const fresh=PCJ.ugUltTheory(mode,allowed,true);
  assert.equal(fresh.precomp,false);
  assert.deepEqual(fresh.trips,cached.trips);
  assert.deepEqual(fresh.zone,cached.zone);
  assert.equal(Object.keys(fresh.zone).length,6);
  assert.equal(fresh.trips.length,10);
  const used=new Set();
  let last=Infinity;
  for(const trip of fresh.trips){
    assert.equal(trip.ids.length,3);
    assert(PCC.teamLegal(PCJ.theoMons(trip.ids),PCC.BOSSRULE.ug));
    for(const id of trip.ids){
      assert(allowed.includes(id));
      const species=data.species.sp[id],key=species.L?species.b||id:id;
      assert(!used.has(key));used.add(key);
    }
    const value=PCC.ugLootEV(trip.floor,1).value;
    assert(value>0&&value<=last);last=value;
  }
  assert.equal(used.size,30);
  console.log(mode,'PASS: six zones, ten legal teams, distinct members and matching cold calculations');
}
