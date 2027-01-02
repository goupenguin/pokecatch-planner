'use strict';
// Run the same resolver as the phone worker. A six-cave table still looks
// plausible but silently sends two complete searches to the first frame.
const assert=require('node:assert/strict');
global.self=global;
for(const k of ['combat-core569','core','calc','compute'])require('../chrome/'+k);
const data={ugUlt:require('../chrome/data/ug-ult.json')};
for(const k of ['species','ug','boss','xp','taste','evo','live','obtainable','bloc','moves'])data[k]=require('../chrome/data/'+k+'.json');
PCJ.setData(data);
const ids=Object.keys(data.species.sp).map(Number),can=PCC.canEngUg;
const zones=PCC.ugBiomes().slice().sort();
assert.equal(zones.length,12);
for(const [modern,engine] of [[false,false],[false,true],[true,true]]){
  PCC.setTiers({client640:modern});
  PCC.compat=!engine;
  PCC.canEngUg=engine?can:()=>false;
  for(const mode of ['obtainable','all']){
    const pool=PCJ.ultimateIds(mode,ids,modern);
    const row=data.ugUlt[mode+(modern?'640':'')+(engine?'_eng':'')];
    assert.equal(PCJ.ugUltSig(mode,pool,modern),row.sig);
    const plan=PCJ.ugUltTheory(mode,pool,false,modern);
    assert.equal(plan.precomp,true);
    assert.deepEqual(Object.keys(plan.zone).sort(),zones);
    assert.equal(plan.trips.length,10);
    const seen=new Set();
    for(const t of plan.trips){
      assert(zones.includes(t.b)&&Number.isFinite(t.floor)&&t.floor>0);
      assert.equal(t.ids.length,3);
      assert(PCC.teamLegal(PCJ.theoMons(t.ids),PCC.BOSSRULE.ug));
      for(const id of t.ids){
        const sp=data.species.sp[id],family=sp.L?sp.b||id:id;
        assert(pool.includes(id)&&!seen.has(family));
        seen.add(family);
      }
    }
  }
}
console.log('PASS 6 public references, 12 caves, 10 unique legal teams per plan');
