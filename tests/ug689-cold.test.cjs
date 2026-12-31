'use strict';
// Check the move choice on both sides of every guaranteed-KO boundary,
// including status cures, level gates and all six Flail/Reversal bands.
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
global.self=global.window=global;
for(const f of ['combat-core569','core'])require('../chrome/'+f+'.js');
const D=Object.fromEntries('species ug rewards live taste xp evo bloc moves'.split(' ').map(k=>[k,require('../chrome/data/'+k+'.json')]));
const src=fs.readFileSync(path.resolve(__dirname,'../chrome/calc.js'),'utf8');
const hook='function ugOpening(';
assert.equal(src.split(hook).length,2);
vm.runInThisContext(src.replace(hook,'C.probe689={livePair736,liveMove736,ugOptions};'+hook),{filename:'calc.js'});
PCC.setData(D);PCC.setTiers({client640:true});
const {livePair736,liveMove736,ugOptions}=PCC.probe689;
const a={atk:210,spa:240,def:101,spd:133},d={atk:190,spa:195,def:147,spd:158};
const found=new Set(),levels=[39,76,100],targets=[['normal'],['fire','rock'],['grass','psychic'],['water']];
let cases=0,choices=0,reused=0,maxDiscrete=0,maxContinuous=0;
function key(x){
  return x&&[x.info.key,x.info.level,x.info.pow,x.info.acc,x.k,x.base579,x.ko736,x.boost736].join('|');
}
const conditions=[[0,0],[1,0],[2,4],[5,2],[0,3],[0,5],[3,1],[0,0]];
for(const [id,[,ty]] of Object.entries(D.bloc.sp)){
  if(!D.moves.learn[id])continue;
  const opts=ugOptions(+id,100,null,ty,targets[choices%targets.length]);
  if(!opts.dynamic)continue;
  const keys=opts.options.filter(m=>m.dyn).map(m=>m.key);
  if(!keys.some(k=>!found.has(k))&&choices>=32)continue;
  for(const k of keys)found.add(k);
  choices++;
  for(const level of levels){
    const am=291,dm=310,gap=level===100?1:.81;
    const pair=livePair736(opts,level,a,d,am,dm,gap,true);
    if(!pair)continue;
    for(const scale of [1,.8])for(const [source,target] of conditions){
      const hpCases=[1,2,11,12,13,29,30,31,60,61,62,102,103,104,199,200,201,289,290,291];
      for(const hp of hpCases){
        for(const foe of [dm,dm-1,201,199,156,155,154,115,85,64,50,27,3,2,1]){
          const fresh=liveMove736({...pair,range:null,last:null},source,target,hp,foe,scale);
          const old=pair.range,prev=old?.spec;
          const got=liveMove736(pair,source,target,hp,foe,scale);
          if(prev&&got===prev)reused++;
          if(key(got)!==key(fresh))assert.fail(JSON.stringify({id,level,hp,foe,source,target,scale,want:key(fresh),got:key(got)}));
          cases++;
        }
        // A newly eligible higher-priority attack wins at exactly its limit.
        const {lower,upper}=pair.range;
        for(const foe of [lower,lower+1,upper,upper+1])if(foe>0&&foe<=dm){
          const want=liveMove736({...pair,range:null,last:null},source,target,hp,foe,scale);
          assert.equal(key(liveMove736(pair,source,target,hp,foe,scale)),key(want));cases++;
        }
        let count=0;
        for(let r=pair.range;r;r=r.next)assert(++count<=3,'bounded, acyclic move ranges');
        if(pair.depends&3)maxContinuous=Math.max(maxContinuous,count);
        else maxDiscrete=Math.max(maxDiscrete,count);
      }
    }
  }
}
assert.deepEqual([...found].sort(),['brine','crush-grip','eruption','facade','flail','hex','reversal','smelling-salts','venoshock','wake-up-slap','water-spout'].sort());
assert.ok(cases>100000&&reused>0);
assert.equal(maxDiscrete,3);
assert.equal(maxContinuous,1);
console.log('PASS UG689-S',choices,'move sets',cases,'status / HP / scale checks,',reused,'same choices');
