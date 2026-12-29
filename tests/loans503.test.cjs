'use strict';
const assert=require('node:assert/strict'),test=require('node:test'),path=require('node:path');
const root=path.resolve(process.argv[2]||'.','chrome');
global.self=global;
for(const f of ['core','calc','compute','raid417'])require(path.join(root,f+'.js'));
const data=Object.fromEntries(['species','boss','xp','taste','evo','live','bloc','moves','ug','rewards'].map(k=>[k,require(path.join(root,'data',k+'.json'))]));
PCJ.setData(data);
const C=PCC,day=PCP.ugDate(),mon=(i,u='m'+i)=>({i,u,l:100,r:4,s:0,w:'box'});
const own=[1,4,7,10,13,16,19,25,27,29].map(i=>mon(i));
const snap={seed:{id:34,since:1},mons:own,story:{unlocked:101},eventTeams:{'under:0':[]},under:{day,used:{},slots:[]},dexShiny:[]};
const rows=Array.from({length:111},(_,j)=>({uid:'f:g'+j+':x',i:149,l:j%100+1,r:2,s:1,tier:3,bonus:10}));
const grid=()=>PCP.lendOffers472(snap,'raid:kanto',null,rows,[],data.species.sp,day);
test('late visible cards and borrowed shiny rules',()=>{
 const ra=grid(),ug=PCP.ugLendOffers440(snap,0,null,rows,[],data.species.sp);
 for(const list of [ra,ug]){
   assert.equal(list.length,111);assert(list.every(m=>m.borrowed));assert.equal(C.shinyCtx(snap).bonus(list[110]),.1);
   assert(!JSON.stringify(list).includes('f:g'));
 }
 assert.equal(ra.at(-1).statMult,1.1);
 const filtered=PCP.lendOffers472(snap,'raid:kanto',null,[...rows,{...rows[0],uid:'f:z:y',locked:true}],[],data.species.sp,day);
 assert.deepEqual(filtered,ra);
});
const guest=(i,j)=>({...mon(i,'g'+j),borrowed:true,group:'o'+j,quota:3});
const offers=[9,130,134,184,186,248,149,65,83,85,211,212,215,222,223,230,231,232,233,234,235,236,237,238,239,240,241,242].map(guest);
const battle=(cb,fn)=>{const orig=C.bossWin;try{C.bossWin=cb;return fn()}finally{C.bossWin=orig}};
test('all distinct legal challengers enter trial even when own baseline wins every match',()=>{
 const seen=new Set(),base=own.slice(0,6).map(m=>m.u);
 C.setTiers(snap);
 const r=battle((id,t,sh,n)=>{for(const m of t)if(m.borrowed)seen.add(m.u);return {win:1,dealt:1}},()=>C.friends472(145,own,offers,C.shinyCtx(snap),C.BOSSRULE.legend,base));
 assert.equal(seen.size,offers.length);assert.deepEqual(r.team,base);assert.equal(r.borrowed,null);
});
test('a late counter wins after a full replay, equal combat copies share screening',()=>{
 const base=own.slice(0,6).map(m=>m.u),seen=new Set(),weak={...guest(11,111),l:1,r:0},all=offers.concat(weak);
 const r=battle((id,t,sh,n)=>{for(const m of t)if(m.borrowed)seen.add(m.u);return {win:t.some(m=>m.i===11)?1:.2,dealt:1}},()=>C.friends472(145,own,all.concat({...weak,u:'copy'}),C.shinyCtx(snap),C.BOSSRULE.legend,base));
 assert.equal(r.borrowed,weak.u);assert.equal(r.n,512);assert.equal(seen.size,all.length);assert.equal(r.eligible,all.length+1);
});
test('large lists keep selected copy, bonus tiers, status specialist and raw power',()=>{
 const base=own.slice(0,6).map(m=>m.u),sh=C.shinyCtx(snap);
 C.setBattleMode(150,0,false);
 const many=Array.from({length:73},(_,j)=>({...guest(94,j),l:100-j%20,r:5-Math.floor(j/20)}));
 const tiers=[1.03,1.06,1.10,1.15].map((statMult,j)=>({...guest(11,80+j),l:5,r:0,statMult}));
 const copy={...guest(14,90),l:1,r:0};
 const all=many.concat(tiers,copy,{...copy,u:'selected',selected:true},
   {...guest(45,91),l:40,r:1},{...guest(376,92),r:5});
 const check=deadline=>{
   const seen=new Set();
   const result=battle((id,t)=>{
     const m=t.find(x=>x.borrowed);
     if(m)seen.add(m.u);
     return {win:m?.selected?1:0,dealt:0};
   },()=>C.friends472(150,own,all,sh,C.BOSSRULE.legend,base,deadline));
   assert.equal(result.eligible,all.length);
   assert.equal(result.borrowed,'selected');
   assert(!seen.has(copy.u));
   assert(result.screened<=50);
   return seen;
 };
 const seen=check(0);
 for(const m of tiers)assert(seen.has(m.u),'bonus '+m.statMult);
 assert(seen.has('g91'),'status despite low level');
 assert(seen.has('g92'),'raw stats despite resisted moves');
 check(Date.now());
});
test('daily reselects a legal pair for a conflicting loan and tests late rows',()=>{
 const seen=new Set(),conflict={...guest(1,301),l:1},all=offers.concat(conflict);
 const r=battle((id,t,sh,n)=>{for(const m of t)if(m.borrowed)seen.add(m.u);return {win:t.some(m=>m.u===conflict.u)?.98:.15,dealt:1,trial:{meanTurns:1},samples:n}},()=>PCMega417.friends472(snap,6,own.slice(0,2),all,{roster:own,npcs:[mon(27),mon(13),mon(25),mon(19)]}));
 assert.equal(seen.size,all.length);assert(r.team.includes(conflict.u));assert(!r.own.includes('m1'));
 // Two complete finalists tie. raid417 rechecks close results on equal 1024-trial streams.
 assert.equal(r.samples,1024);
});
