const fs=require('node:fs');
const assert=require('node:assert/strict');
global.self=global;
require('../core.js');require('../calc.js');require('../compute.js');require('../cf.js');
const data=Object.fromEntries(['bloc','moves','species','evo','obtainable'].map(key=>[key,require('../data/'+key+'.json')]));
PCJ.setData(data);
PCF.set(data.bloc,data.moves,data.species,data.evo);
const bonus=PCJ.theoSH().bonus;
const result={};
const pools=['obtainable','all'].map(mode=>{
  const ids=PCJ.ultimateIds(mode);
  const mons=ids.map(id=>{
    const physical=data.bloc.sp[id][0][1]>=data.bloc.sp[id][0][3];
    return {i:id,u:'T'+id,l:100,r:5,s:true,taste:{h:physical?'spa':'atk',up:{[physical?'atk':'spa']:25}}};
  });
  return {mode,mons};
});
for(const maxDex of [721,649,493,386]){
  const rows=result[maxDex]={};
  for(const type of PCF.TYPES){
    const row=rows[type]={};
    for(const {mode,mons} of pools){
      const best=PCF.best(mons,type,bonus,{maxDex,seedIds:row.obtainable?.ids});
      const team=best.ids.map(id=>mons.find(mon=>mon.i===id));
      assert.equal(team.length,6);assert(PCF.legal(team));
      assert.deepEqual(PCF.evalTeam(team,type,bonus,{maxDex}).floors,best.floors);
      row[mode]={ids:best.ids,floors:best.floors};
    }
    console.log(maxDex,type,row.obtainable.ids.join(','),row.all.ids.join(','));
  }
}
fs.writeFileSync(__dirname+'/../data/candy-best.json',JSON.stringify(result)+'\n');
