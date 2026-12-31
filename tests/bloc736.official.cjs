'use strict';
// Public client fixture. No player data, network, or writes to game storage.
const assert=require('node:assert/strict');
const file=process.argv[2]||process.env.PCP_PUBLIC_APP;
const {id,version}=require('./client673.cjs').client(file);
const A=require('../scripts/audit-official569.cjs').loadOfficialBundle(file).win;
const G=A.Game,modern=id==='0640';
global.self=global;
require('../chrome/combat-core569');require('../chrome/core');require('../chrome/bloc');require('../chrome/cf');
const X=require('../chrome/data/bloc.json'),MD=require('../chrome/data/moves.json');
PCB.set(X);PCB.setMoves(MD);PCF.set(X,MD,{},{});
const select=client640=>{PCB.useClient736({client640});PCF.useClient736({client640})};
select(!modern);select(modern);
const sh=m=>G.shinyStat({id:m.i,uid:m.u,shiny:!!m.s});
const day='2026-12-31';
const forms=[493,...Array.from({length:17},(_,i)=>49301+i)];
const mon=(id,i)=>({id,uid:'fixture-'+i,level:100,rank:5,shiny:i%2===0,ban:[],taste:{up:{atk:15,spa:10},h:'spe'}});
const slim=m=>({u:m.uid,i:m.id,l:m.level,r:m.rank,s:m.shiny,taste:m.taste,b:m.ban});
const teams=[[493,184,289,308,660,716,500,486,505,73061],[49307,6,168,181,208,229,248,254,257,74751],[49317,306,310,373,445,448,475,498,499,516]];
const keys=['step','pct','dmg','got','rb','allKo','dur','moves','hpMax'];
let runs=0,cards=0;
for(const [j,ids] of teams.entries()){
  const s=G.freshState(),team=ids.map(mon);
  const num=[1,8,18][j],others=forms.filter(id=>id!==ids[0]).slice(0,num-1).map((id,i)=>mon(id,i+10));
  s.mons=[...team,...others];
  for(let i=1;i<720;i+=3)s.dex[i]={caught:1,shiny:true};
  G.sandbox(s,()=>{
    const bonus=modern?(num===18?.20:num*.01):0;
    if(modern)assert.equal(G.godStat(team[0]),bonus);
    if(j===1)for(const m of team)m.ban=[G.bestMoveAgainst(m,['rock']).key];
    if(j===2)for(const [i,m] of team.entries())if(i)m.level=30+i*7;
    const mons=team.map(slim);mons[0].god736=bonus;
    for(const [i,m] of mons.entries()){
      const fast=PCF._ally(m,sh).st,a=G.cardStats(team[i]);
      for(const k of ['atk','def','spa','spd','spe'])assert.equal(fast[k],a[k],k+' fast '+m.i);
    }
    for(const boss of A.CONFIG.BLOC_BOSS.BOSSES){
      const prepared=PCB.templates403(boss,mons,sh);
      for(const [i,m] of mons.entries()){
        const u=prepared.get(m),a=G.cardStats(team[i]),h=G.bestMoveAgainst(team[i],X.bosses[boss].t);
        const label='team '+j+' boss '+boss+' id '+m.i;
        assert.equal(u?.mv.key,h.key,'move '+label);assert.equal(u.mv.power,h.power,'power '+label);
        assert.equal(u.hp,a.hp,'HP '+label);
        for(const key of ['atk','spa','def','spd','spe'])assert.equal(u.st[key],a[key],key+' '+label);
        cards++;
      }
      for(const taste of [...A.BlocBoss.TASTE_KEYS,A.BlocBoss.MULTI()]){
        const d={day,boss,taste},seed=1234+7919*runs;
        const wanted=A.BlocBoss.plan(team,d,seed),actual=PCB.plan(mons,d,sh,seed);
        for(const k of keys)assert.deepEqual(actual[k],structuredClone(wanted[k]),k+' '+j+' '+boss+' '+taste);
        assert.deepEqual(PCB.plan(mons,d,sh,seed,prepared),actual);
        runs++;
      }
    }
  });
}
console.log('PASS',version,runs,'bloc encounters and rewards,',cards,'card stats and moves');
