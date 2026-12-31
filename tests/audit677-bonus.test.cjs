'use strict';
const fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict');
const path=require('node:path'),client=process.env.PCP_CLIENT||'06353',file=path.join(process.env.PCP_DIST633||'dist','public-'+client+'-app.js');
assert.equal(require('./client673.cjs').client(file).id,client);
const {win:a}=require('../scripts/audit-official569.cjs').loadOfficialBundle(file);
const g=a.Game;g.load();g.S.mons=[];g.S.adv={};const ctx=vm.createContext({console,performance,setTimeout,clearTimeout});ctx.window=ctx.self=ctx;
for(const file of ['combat-core569','core','calc','boss-calc584']){
 let src=fs.readFileSync('chrome/'+file+'.js','utf8');
 if(file==='calc')src=src.replace('function compileAlly(m,sh,cfg){','C.debug677=(id,m,sh,opt)=>compileAlly(m,sh,bossModeCfg(id,C.bossIdx(id),[m],opt,sh));function compileAlly(m,sh,cfg){');
 vm.runInContext(src,ctx,{filename:file});
}
const C=ctx.PCC,BC=ctx.PCBossCalc584,D=Object.fromEntries(['species','boss','bloc','moves','taste','live','evo','xp','meta','mega','ug','guides','wx'].map(k=>[k,require('../chrome/data/'+k+'.json')]));
C.setData(D);const snap={legacyBoss677:client!=='06354',seed:{id:1,since:1},dexShiny:[],dexCaught:[],elite:{},mons:[],story:{chapter:95,unlocked:101},team:[]};C.setTiers(snap);
const sh=C.shinyCtx(snap),mon=(i,r,l=100,s=0)=>({i,u:'m'+i,l,r,s,w:'box'});
let cases=0,errors=0;
for(const bid of [383,73831])for(const stage of [0,1,2,3,4,5,6]){
 const tier=bid===73831&&stage===0?1:Math.min(stage,5);
 assert(C.setBattleMode(bid,tier,stage===6));g.S.adv={zone:{elite:tier}};
 for(const i of [114,226,130,461])for(const rank of [0,1,2,3,4,5])for(const l of [67,85,100])for(const sb of [-1,0,10,20])for(const taste of [null,{h:'atk',up:{spa:25}},{h:'spe',up:{def:7,spd:1}}]){
 const m={...mon(i,rank,l,+(sb>=0)),sb,borrowed:true,statMult:1,taste};
 const official={id:i,uid:'f:1:1',level:l,rank,shiny:!!m.s,sb,taste};
 const st=g.statsOf(official),actual=C.debug677(bid,m,sh).aStats;cases++;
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
assert.deepEqual({...P.loanTaste677({...taste,private:'ignore'}).up},{spa:25});
for(const bad of [{h:'bad'},{h:'atk',up:{atk:1}},{h:'atk',up:{def:1,spd:1,spa:1}},{h:'spe',up:{spa:26}}]){
 assert.equal(P.loanTaste677(bad),null);
}
console.log('PASS anonymous offer details');

// Read the actual UI helpers using synthetic DOM rows. Exercise the direct page,
// the same-tab isolated bridge, a stale render and a changed account.
const game=fs.readFileSync('chrome/game.js','utf8');
const part=(a,b)=>{const x=game.indexOf(a),y=game.indexOf(b,x);assert(x>=0&&y>x);return game.slice(x,y)};
ctx.saveSnapshot=settings;ctx.navigator={onLine:true};ctx.ONLINE=1;
const offer={u:'O',id:114,level:100,rank:2,shiny:true,sb:17,taste:{...taste,private:123},secret:'not-for-worker'};
const friend={uid:'A',status:'accepted',name:'sample',pts:39,since:1,fpIn:[1,1],lend:[offer]};
ctx.Game={S:{trainer:{...seed},fl:{fp:{A:[40,1]}}}};
ctx.Cloud={user:true,friends:{loaded:true,list:[friend]}};
const owner=P.ugOwner(settings);
const bridge=P.friendPage662(owner,'local',ctx);
assert.equal(bridge.list[0].tier570,4);
assert(!JSON.stringify(bridge).includes('private'));assert(!JSON.stringify(bridge).includes('secret'));
vm.runInContext([part('const busyCell620=','async function refreshFriendBridge570'),
 part('function cloudLiveList566(', '// A missing badge is not a zero.'),
 part('function cloudRead566','verifyLoansMem566='),
 part('function lendRows440','function solveLend440'),
 'globalThis.read677={friendRows472,lendRows440,cloudRead566,sameFriend472,install:b=>bridgeFriends570=b}'].join('\n'),ctx);
const header={matches:()=>true,querySelector:q=>({textContent:q==='em'?'+15%':'4'})};
const grid={previousElementSibling:header,querySelectorAll:()=>[cell]};
const cell={dataset:{uid:'f:A:O'},matches:()=>false,closest:q=>q==='.evt-lend-grid'?grid:null,getAttribute:()=>null,
 querySelector:q=>q==='.lvl'?{textContent:'Lv.100',querySelector:()=>({})}:q.includes('img')?{dataset:{id:114}}:q==='.rk-n'?{textContent:'II'}:null};
const picker={querySelector:()=>null,querySelectorAll:q=>q.includes('team')?[]:q.includes('pc-cell')?[cell]:[grid]};
const helpers=ctx.read677;
for(const source of ['direct','bridge']){
 if(source==='bridge'){
   delete ctx.Cloud;delete ctx.Game;
   // FR709 stamps a bridge reply on the receiving side. An untagged
   // reply, a prior game day or an expired render must not supply stats.
   const today=P.ugDate(),now=Date.now();
   for(const stale of [{at:now},{at:now,day:'2000-01-01'},{at:now-5000,day:today}]){
     helpers.install({...bridge,...stale});
     const card=helpers.friendRows472(picker)[0];
     assert.equal(card.sb,undefined);assert.equal(card.taste,undefined);
   }
   helpers.install({...bridge,at:now,day:today});
 }
 const mem=helpers.cloudRead566(source==='bridge'?bridge.list:[friend],settings,[],day);
 for(const rows of [helpers.friendRows472(picker),helpers.lendRows440(picker,[]),mem.rowsFor([])]){
   assert.equal(rows.length,1,source);const card=rows[0];
   assert.equal(card.sb,17);assert.equal(card.tier,4);assert.equal(card.taste?.up.spa,25);
   assert(!JSON.stringify(card).includes('private'));assert(!JSON.stringify(card).includes('secret'));
   assert(!helpers.sameFriend472(card,{...card,sb:20}));
   assert(!helpers.sameFriend472(card,{...card,taste:{h:'atk',up:{spa:1}}}));
   assert(helpers.sameFriend472(card,{...card,taste:{h:'atk',up:{spe:0,spa:25}}}));
 }
 assert.equal(helpers.lendRows440(picker,[])[0].bonus,15);
 if(source==='direct'){
   offer.rank++;assert.equal(helpers.friendRows472(picker)[0].sb,undefined);offer.rank--;
 }
 ctx.saveSnapshot={seed:{...seed,id:4}};
 assert.equal(helpers.friendRows472(picker)[0].taste,undefined);
 ctx.saveSnapshot=settings;
}
console.log('PASS direct/isolated roster, underground, stale offer and owner change');
