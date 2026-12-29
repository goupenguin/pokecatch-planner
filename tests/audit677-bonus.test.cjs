'use strict';
const fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict');
const path=require('node:path'),client=process.env.PCP_CLIENT||'06353',file=path.join(process.env.PCP_DIST633||'dist','public-'+client+'-app.js');
assert.equal(require('./client673.cjs').client(file).id,client);
const {win:a,src}=require('../scripts/audit-official569.cjs').loadOfficialBundle(file);
const g=a.Game;g.load();g.S.mons=[];g.S.adv={};const ctx=vm.createContext({console,performance,setTimeout,clearTimeout});ctx.window=ctx.self=ctx;
for(const file of ['combat-core569','core','calc','boss-calc584']){
 let src=fs.readFileSync('chrome/'+file+'.js','utf8');
 if(file==='calc')src=src.replace('function compileAlly(m,sh,cfg){','C.debug677=(id,m,sh,opt)=>compileAlly(m,sh,bossModeCfg(id,C.bossIdx(id),[m],opt,sh));function compileAlly(m,sh,cfg){');
 vm.runInContext(src,ctx,{filename:file});
}
const C=ctx.PCC,BC=ctx.PCBossCalc584,D=Object.fromEntries(['species','boss','bloc','moves','taste','live','evo','xp','meta','mega','ug','guides','wx'].map(k=>[k,require('../chrome/data/'+k+'.json')]));
C.setData(D);const snap={seed:{id:1,since:1},dexShiny:[],dexCaught:[],elite:{},mons:[],story:{chapter:95,unlocked:101},team:[]};C.setTiers(snap);
const sh=C.shinyCtx(snap),mon=(i,r,l=100,s=0)=>({i,u:'m'+i,l,r,s,w:'box'});
let cases=0,errors=0;
for(const tier of [0,1,2,3,4,5]){
 assert(C.setBattleMode(383,tier,false));g.S.adv={zone:{elite:tier}};
 for(const i of [114,226,130,461])for(const rank of [0,1,2,3,4,5])for(const l of [67,85,100])for(const sb of [-1,0,10,20])for(const taste of [null,{h:'atk',up:{spa:25}},{h:'spe',up:{def:7,spd:1}}]){
 const m={...mon(i,rank,l,+(sb>=0)),sb,borrowed:true,statMult:1,taste};
 const official={id:i,uid:'f:1:1',level:l,rank,shiny:!!m.s,sb,taste};
 const st=g.statsOf(official),actual=C.debug677(383,m,sh).aStats;cases++;
 if(Object.keys(st).some(k=>st[k]!==actual[k])){errors++;if(errors<3)console.log({tier,i,rank,l,sb,taste,st,actual})}
 }
}
assert.equal(errors,0);console.log('PASS official and planner six stats',cases);
assert.deepEqual([...a.CONFIG.FRIENDS.BONUS],[1.03,1.06,1.1,1.15]);
assert.deepEqual([...a.CONFIG.FRIENDS.LEVELS],[1,15,40,80]);
assert.equal(a.CONFIG.ELITE.OVER,.1);assert.equal(a.CONFIG.LEGEND_ZONE.AURA,1);
const all=[0,...a.CONFIG.FRIENDS.BONUS.map(n=>Math.round((n-1)*100))];
const P=ctx.PCP;
const taste={h:'atk',up:{spa:25}};
const read=(id,mode,tier)=>BC.simulateTeam({bid:id,mode,slots:[9,134,131,272,160,114].map((i,j)=>({uid:'x'+i,species:i,level:100,rank:2,shiny:j===5,sb:20,tier,bonus:all[tier],borrowed:j===5,taste:j===5?taste:null})),C,D,snap,sh,samples:400});
const old=C.bossTrials661;
let last;
C.bossTrials661=(id,members,sh,n,opt)=>{last=members.at(-1);return old(id,members,sh,n,opt)};
for(const [id,mode] of [[383,'normal'],[383,'elite1'],[73831,'chroma'],[179,'daily']]){
 for(let t=0;t<=4;t++){
  const r=read(id,mode,t);assert(r.ok,r.err);
  const guest=last;
  const expected=mode==='daily'?1+all[t]/100:1;
  assert.equal(guest.statMult,expected,mode+' tier '+t);
  assert.equal(guest.sb,20);assert.equal(guest.taste.up.spa,25);
  g.S.adv=mode==='daily'?{}:{zone:{elite:mode==='normal'?0:mode==='chroma'?5:1}};
  if(mode!=='daily')assert(C.setBattleMode(id,g.S.adv.zone.elite,mode==='chroma'));
  const result=C.debug677(id,guest,sh,mode==='daily'?{daily472:true}:{}).aStats;
  const expectedStats=g.statsOf({uid:'f:f:x',id:114,level:100,rank:2,shiny:true,sb:20,statMult:expected,taste});
  assert.deepEqual({...result},{...expectedStats});
 }
}
C.bossTrials661=old;
console.log('PASS 20 mode/tier calculator and native stats');
const day='2026-12-29',seed={id:1,since:1};
const row={uid:'f:A:O',i:114,l:100,r:2,s:1,tier:4,sb:20,taste};
const settings={...snap,seed,story:{chapter:101,unlocked:101},eventTeams:{}};
for(const zone of ['zone:383','league:hoenn','raid:hoenn']){
 const list=P.lendOffers472(settings,zone,null,[row],[],D.species.sp,day);
 assert.equal(list.length,1);const m=list[0];
 assert.equal(m.statMult,zone.startsWith('raid:')?1.15:1);
 assert.equal(m.taste?.up.spa,25,'unselected loan taste '+zone);
 assert.equal(m.sb,20);assert(!JSON.stringify(list).includes('f:A:O'));
}
console.log('PASS anonymous offer details');
