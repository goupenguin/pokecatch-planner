'use strict';
// Exact keys, page-vs-panel parity and preference boundaries. No browser or player data.
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const prefs=new Map([['pcp-shiny-goal679','fam1']]),writes=[];
const scope={console,structuredClone,localStorage:{getItem:k=>prefs.get(k)??null,setItem:(k,v)=>prefs.set(k,v)},
  browser:{storage:{local:{set:v=>writes.push(v)}}}};
scope.window=scope;scope.self=scope;vm.createContext(scope);
for(const file of ['combat-core569','core','calc','vx570-ui'])
  vm.runInContext(fs.readFileSync('chrome/'+file+'.js','utf8'),scope,{filename:file+'.js'});
const {PCP:P,PCP_UI570:ui}=scope;
const D=Object.fromEntries(['species','evo','mega','moves','taste'].map(k=>[k,JSON.parse(fs.readFileSync('chrome/data/'+k+'.json'))]));
const original=Object.freeze([{u:1,i:1,s:1,r:0,l:28,x:77,b:['a'],taste:{up:{spa:4},h:'atk',n:1}},{u:'2',i:2,s:0,l:56,x:0}]);
const key=P.quickBox693(original);
const step=(base,idx,values)=>{
  const copy=base.slice();
  copy[idx]=Object.freeze({...structuredClone(base[idx]),...values});
  P.resetBox672(copy,base,[[idx,copy[idx]]]);
  return copy;
};
const xp=step(original,0,{x:78});
assert.equal(P.quickBox693(xp),key);
assert.equal(P.quickBox693(step(xp,1,{x:1})),key);
assert.notEqual(P.quickBox693(structuredClone(xp)),key,'full reload always rechecks');
for(const change of [{u:'1'},{i:2},{s:0},{l:29},{r:1},{b:['b']},{fav:1},{w:'under'},{w:'pension'},{td:2},
  {taste:{up:{atk:4},h:'atk',n:1}},{taste:{up:{spa:5},h:'atk',n:1}},{taste:null},{iv:0.1},{lent:true},{borrowed:true}]){
  assert.notEqual(P.quickBox693(step(xp,0,change)),key,JSON.stringify(change));
}
const swapped=[original[1],original[0]];
P.resetBox672(swapped,original,[[0,swapped[0]],[1,swapped[1]]]);assert.notEqual(P.quickBox693(swapped),key);
const mons=Array.from({length:80},(_,k)=>({u:'m'+k,i:[1,1,2,25,26,129,3,4,25,129][k%10],s:k%7!==0,r:k%11===0?2:0,l:100-k,
  fav:k%13===0,iv:k/100,taste:k%17===0?{up:{spa:5}}:null,w:'box'}));
const first={seed:{id:10,since:11},story:{unlocked:101,badges:[]},team:['m2'],under:{slots:[{mons:[{u:'m5'}]}]},pension:{mons:[{mon:{u:'m4'}}]},
  mons,dexShiny:[1,2,25],dexCaught:[1,2,25],travelTo:['johto','unova','kalos']};
const second={...first,seed:{id:10,since:12}};
let compared=0;
for(const goalMode of ['live1','live2','fam1']){
  for(const s of [first,{...first,team:[],travelTo:[],story:{badges:[],unlocked:0}},{...second,mons:mons.slice().reverse()},
    {...second,mons:mons.map((m,i)=>({...m,fav:i%2===0,w:i%3?'box':'candy'}))}]){
    const opts={goalMode,now:Date.UTC(2026,11,30)};
    const panel=P.surplusShinyTrade679(s,D,opts);
    const filter=P.surplusShinyTrade679(s,D,{...opts,surplusOnly:true});
    assert.deepEqual(filter.surplusMons,panel.surplusMons);
    assert.ok(panel.living&&Object.hasOwn(panel,'ledger')&&!Object.hasOwn(filter,'ledger'));
    for(const x of filter.surplusMons){
      const m=s.mons.find(m=>m.u===x.uid);
      assert.ok(!m.fav&&!m.r&&!m.taste&&m.w==='box');
      assert.ok(![...s.team,'m4','m5'].includes(x.uid));
      compared++;
    }
  }
}
assert.ok(compared>150);
assert.equal(ui.readShinyGoal679(first).goalMode,'live1');
ui.writeShinyGoal679(first,{goalMode:'live2'});
ui.writeShinyGoal679(first,{selectedUid:'m22',targetReg:'kalos',targetQuery:'abc',showBand2:true});
assert.equal(writes.length,1,'changing the selected creature must not resend the retention setting');
const exported=ui.exportPrefs(first);
assert.ok(!exported.includes(P.ugOwner(first))&&!exported.includes('m22'));
assert.equal(JSON.parse(exported).prefs['pcp-shiny-goal679'],'live2');
const fresh=ui.readShinyGoal679(second);
assert.equal(fresh.goalMode,'live1');assert.equal(fresh.selectedUid,'');assert.equal(fresh.targetReg,'all');assert.equal(fresh.showBand2,false);
ui.writeShinyGoal679(second,{goalMode:'fam1'});
assert.equal(ui.readShinyGoal679(first).goalMode,'live2');
assert.equal(ui.readShinyGoal679(second).goalMode,'fam1');
assert.equal(ui.importPrefs(exported,second),1);
assert.equal(ui.readShinyGoal679(second).goalMode,'live2');
assert.deepEqual(Object.keys(writes.at(-1)),['pcp-shiny-goal679-'+P.ugOwner(second)]);
console.log('PASS PLAN693 XP-only reuse, exact invalidation, 12 roster comparisons,',compared,'eligible matches, account and portable preferences');