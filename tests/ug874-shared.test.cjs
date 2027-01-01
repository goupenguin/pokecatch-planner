'use strict';
// Real engine, synthetic inventory. Compare each surface with the dispatcher's
// own daily slot rules and an independently reconstructed full-training party.
const assert=require('node:assert/strict');
global.self=global;
for(const f of ['combat-core569','core','calc','compute','bloc','cf','graduation403','endgame-view565'])require('../chrome/'+f);
const {PCP:P,PCC:C,PCJ:J,PCEndgameView565:V}=global;
const D=Object.fromEntries(['species','ug','boss','xp','taste','evo','bloc','moves','live','obtainable','whole403','endgame565','rewards','guides']
  .map(k=>[k,require('../chrome/data/'+k+'.json')]));
D.ugUlt=require('../chrome/data/ug-ult.json');
J.setData(D);
const client={client640:true,client641:true},eg=D.endgame565;
C.setTiers(client);
const ids=Object.keys(D.species.sp).map(Number);
function graduate([i,s]){
  const [plus,h]=eg.tastes[i];
  return {i,s,u:i+':'+s,l:100,r:5,w:'box',taste:{h,up:{[plus]:25}}};
}
const faces=ids.filter(P.isGod736).map(i=>graduate([i,1]));
const sh=C.shinyCtx({...client,dexShiny:ids,god736:{count:18,mastered:faces.map(m=>m.i),bonus:.2,faces}});
const day=P.ugDate();
for(const [scope,mode,tier] of [['open','obtainable',eg],['allMega','all',eg.allMega]]){
  const themes=Object.keys(tier.ug),mons=Object.values(tier.ug).flat().map(graduate);
  const snap={...client,mons,items:{},under:{day,extra:3,sent:0,used:{},slots:[],next:themes.slice(0,4),regionBlocked:[]}};
  const roster=P.ugRoster(snap);
  assert(roster.unique(mons.map(m=>m.u)),scope+' assigns the same daily departure twice');
  assert.equal(new Set(mons.map(m=>m.u)).size,36);
  for(const b of themes){
    const waves=tier.ugWaves[b].flatMap(w=>w.team).map(graduate);
    const r=P.ugRoster({...snap,mons:waves});
    assert(r.unique(waves.map(m=>m.u)),b+' repeats a daily slot in its reserve waves');
    for(const k of themes){
      const t=tier.ug[k].map(graduate);
      const runs=tier.ugSamples;
      assert(runs>=64&&C.canEngUg(b,t)&&C.teamLegal(t,C.BOSSRULE.ug));
      const sum=Math.round(C.ugDepth(b,t,sh,1,runs,7,[])*runs);
      assert.equal(tier.ugTrips[b][themes.indexOf(k)],sum,scope+' '+b+' x '+k);
    }
  }
  console.log('PASS',scope,'36 daily slots, 12 reserve waves and 144 current-engine replays');
}
