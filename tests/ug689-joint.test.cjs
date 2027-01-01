'use strict';
// Cross-bay availability, live card cache, regional dex and client mode.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{execFileSync}=require('node:child_process');
global.self=global;
for(const f of ['core','joint-loans','combat-core569','engine-data570','calc','compute'])require('../chrome/'+f);
const data=Object.fromEntries(['species','ug','rewards','xp','live','taste','evo','bloc','moves','story'].map(k=>[k,require('../chrome/data/'+k+'.json')]));
PCJ.setData(data);
const src=fs.readFileSync(path.join(__dirname,'../chrome/game.js'),'utf8');
const part=(s,a,b)=>{const i=s.indexOf(a),j=s.indexOf(b,i);assert(i>=0&&j>i,a);return s.slice(i,j)};
const mode=part(src,'function localUnder689(){','function undergroundSnap106(s)');
function local(file,build,server,solo){
 const source='https://pokecatch-online.app/bundle/app.'+file+'.js';
 return new Function('window','document','clientSource558',mode+';return localUnder689()')(
   {BUILD:build,Cloud:{eggServer:server},CONFIG:{SOLO:solo}},{querySelector:()=>({src:source})},()=>source);
}
assert(local('a1d85fb417','94ea9c5723',false,true));
assert(local('89f6c77a6f','4e68b45bee',false,true));
assert(local('89f6c77a6f'));
assert(local('279cf4dacc','4e68b45bee',false,true));
assert(local('95b6422fe0','facbf5cb7b',false,true));
assert(local('95b6422fe0'));
assert(!local('95b6422fe0','4e68b45bee',false,true));
assert(!local('279cf4dacc','facbf5cb7b',false,true));
assert(!local('95b6422fe0','facbf5cb7b',true,true));
assert(!local('95b6422fe0','facbf5cb7b',false,false));
assert(!local('unknown','facbf5cb7b',false,true));
assert(!local('279cf4dacc','94ea9c5723',false,true));
assert(!local('279cf4dacc','4e68b45bee',true,true));
assert(!local('279cf4dacc','4e68b45bee',false,false));
assert(!local('89f6c77a6f','94ea9c5723',false,true));
assert(!local('89f6c77a6f','4e68b45bee',true,true));
assert(!local('89f6c77a6f','4e68b45bee',false,false));
assert(!new Function('window','document','clientSource558',mode+';return localUnder689()')(
  {BUILD:'4e68b45bee'},{querySelector:()=>null},()=>'/bundle/app.89f6c77a6f.js'));
assert(local('a1d85fb417'));
for(const args of [['a1d85fb417','94ea9c5723',true,true],['a1d85fb417','94ea9c5723',false,false],
  ['a1d85fb417','new'],['unverified','94ea9c5723']])assert(!local(...args));
assert(local('c278bcb03f','legacy'));
const day=PCP.ugDate();
const snap={seed:{id:8,since:55},dexShiny:[],story:{unlocked:101,badges:['Forêt']},ugGoal:'depth',eventTeams:{},
  under:{day,used:{},sent:1,slots:[],next:['dark','crystal'],extra:1,regionBlocked:[],best:150,seq:3,seqKnown252:true},
  mons:[1,4,7,65,130,149,376,445].map((i,j)=>({i,u:'abcdefgh'[j],w:'box',l:j<3?10:100,r:j<3?0:5,s:0,b:[]}))};
const offer={u:'lend440-x',i:248,l:100,r:5,s:1,bonus:15,sb:20,borrowed:true};
const spin=(s,job={})=>PCJ.run({k:'ugPicker',bay:0,b:'dark',start:1,locked:['f','g','h'],fixed252:true,offset252:0,
  lend440:{auto472:true,joint535:true,rebalance689:['f','g','h'],base:['a','b','c'],slot:-1,offers:[offer]},...job},s,'support689');
const obs=spin(snap),fixed=spin({...snap,localUnder689:true});
// Neither a guest nor a max-level unit can gain XP in the fixed replay.
// A reply without this dependency list forces a full-box freshness check.
assert.equal(obs.actors82,undefined);
for(const result of [fixed,spin({...snap,localUnder689:true},{turns689:2})]){
  assert.deepEqual([...result.actors82].sort(),['a','b','c']);
}
assert(obs.owned689.length>0&&obs.owned689.some(r=>r.team.some(u=>'fgh'.includes(u))));
assert(!obs.borrow440.after.fixed252);
assert.equal(fixed.borrow440.after.fixed252.seq,3);
assert.equal(fixed.borrow440.dex689,0);
assert.equal(fixed.borrow440.after.estimate.range.length,2);
assert(!spin({...snap,localUnder689:true,eggServer:true}).borrow440.after.fixed252);
assert(!spin({...snap,localUnder689:true,under:{...snap.under,seqKnown252:false}}).borrow440.after.fixed252);
assert(!spin({...snap,eventTeams:{'under:1':['f','g','h']}}).owned689?.some(r=>r.team.some(u=>'fgh'.includes(u))));
const row=(team,gain=0,group='')=>({team:team.split(','),gain,group,floors:0,loot:0,seconds:5});
const A=row('a,b,c'),B=row('d,e,f'),X=row('a,b,f:L:1',8,'L'),Y=row('d,e,c',6),cycle=row('a,b,f',9);
const opts={bases689:[A.team,B.team],open689:1};
const forms={faces736:[{u:'a',i:493},{u:'d',i:49301},{u:'g',i:49301,s:1}]};
const second=row('g,e,f',4),bad=row('d,e,f',7);
assert.equal(PCP.jointLoans535([[A],[bad]],{},forms),null);
assert.deepEqual(PCP.jointLoans535([[A],[bad,second]],{},forms).picks,[A,second]);
assert.equal(PCP.jointLoans535([[row('a,g,f')]],{},forms),null);
assert.equal(PCP.jointLoans535([[A],[bad]],{}).gain,7);
const legal=PCP.jointLoans535([[A,X,cycle],[B,Y]],{},opts);
assert.equal(legal.gain,14);
assert.deepEqual(legal.order689,[0,1]);
assert.deepEqual(legal.picks,[X,Y]);
assert.equal(PCP.jointLoans535([[A,X,cycle],[B,Y]],{L:3},opts).gain,0);
assert.equal(PCP.jointLoans535([[cycle],[Y]],{},opts),null);
const own={team:Y.team,planned:{value:1,floor:20,loot:{value:2}},after:{value:7,floor:24,loot:{value:5},seconds:8}};
const pick=PCP.loanOptions535(B,{owned689:[own]},new Map(),[],'');
assert.equal(pick[1].gain,6);
assert.equal(pick[1].floors,4);
assert.equal(pick[1].loot,3);
assert.throws(()=>PCP.loanOptions535(B,{owned689:[{...own,team:X.team}]},new Map(),[],''));
const sig=new Function('PCP','priorityInput633',part(src,'  function offerSig689(','  previewUnified568=')+';return offerSig689')(PCP,()=>null);
const input={rows:[{team:A.team,bay:0,b:'dark',start:1}],day,owner:PCP.ugOwner(snap),goal:'depth',stamp:PCP.ugRoster(snap).stamp()};
const fingerprint=(m,s={})=>sig(input,{...snap,...s},{allCards:[{uid:'f:L:1',...offer,...m}]});
const fp=fingerprint({});
for(const changed of [{bonus:10},{sb:0},{taste:{h:'spe',up:{atk:25}}},{l:99}])assert.notEqual(fingerprint(changed),fp);
assert.notEqual(fingerprint({},{ugLend440:{day,counts:{L:1},used:{a:true}}}),fingerprint({},{ugLend440:{day,counts:{L:1},used:{b:true}}}));
assert.equal(fingerprint({},{money:11,battles:22}),fp);
console.log('PASS UG689 source guard, own upgrade, reserved members, released slots, cyclic and quota conflicts, dex, changes');
function compare(s,n=70,wanted=null,mutate=null){
  const list=Array.from({length:n},(_,i)=>({uid:'guest'+i,status:'accepted',since:i+1,pts:[0,1,15,40,79][i%5],
    fpIn:[1,i+1],lend:[248,376,445].map((id,j)=>({u:'p'+j,id,level:100,rank:5,shiny:true,sb:18}))}));
  const raw=JSON.stringify({mons:Array.from({length:1500},(_,i)=>({id:i%721+1,level:100,rank:5,uid:i})),fl:{fp:{guest0:[40,1]}}});
  if(mutate)mutate(list);
  let parses=0;
  const fn=new Function('PCP','globalThis','rawSave',
    part(s,'function cloudFriendTier555(','function friendRows472(')+part(s,'function cloudRead566(','verifyLoansMem566=')+';return cloudRead566;')(
      PCP,{window:{Cloud:{friends:{loaded:true,list}}}},()=>{parses++;return raw});
  const t=performance.now(),result=fn(list,snap,[0,1],day,wanted);
  return {ms:performance.now()-t,parses,cards:result?.allCards};
}
const current=compare(src);
assert.equal(current.parses,1);
assert.equal(current.cards.length,210);
assert.deepEqual([0,3,6,9,12].map(i=>current.cards[i].bonus),[10,3,6,10,15]);
const wanted=new Set(['f:guest0:p0','f:guest14:p1','f:guest36:p0','f:guest69:p2']);
for(const change of [null,list=>list[36].lend.pop(),list=>list[69].lend.pop(),
    list=>list[0].status='gone',list=>list[14].pts=0,
    list=>list[0].lend.push({...list[0].lend[0]})]){
  const full=compare(src,70,null,change),held=compare(src,70,wanted,change);
  assert.deepEqual(held.cards,full.cards?.filter(m=>wanted.has(m.uid)));
}
if(process.argv.includes('--perf848')){
  const base=execFileSync('git',['show','084f6479:chrome/game.js'],{encoding:'utf8',maxBuffer:4000000,windowsHide:true});
  for(const [kind,ids] of [['preview',null],['four',wanted],['one',new Set(['f:guest69:p2'])]]){
    const times=[[],[]],counts=[];
    for(let i=0;i<32;i++)for(const index of (i%2?[0,1]:[1,0])){
      const sample=compare([base,src][index],70,ids);
      const select=cards=>ids?cards.filter(m=>ids.has(m.uid)):cards;
      assert.deepEqual(select(sample.cards),select(current.cards));
      assert.equal(sample.parses,1);
      counts[index]=sample.cards.length;
      if(i>=4)times[index].push(sample.ms);
    }
    const median=times.map(a=>+a.sort((a,b)=>a-b)[a.length/2].toFixed(3));
    console.log('REL90',kind,'cards',counts,'median ms',median);
  }
}
if(process.argv.includes('--perf')){
 const base=execFileSync('git',['show','5109f858:chrome/game.js'],{encoding:'utf8',maxBuffer:4000000,windowsHide:true});
 const times=[[],[]];
 for(const index of [0,1,1,0,0,1,1,0]){
    const result=compare([base,src][index]);
    assert.deepEqual(result.cards,current.cards);
    assert.equal(result.parses,index?1:70);times[index].push(result.ms);
 }
 const median=a=>{a.sort((a,b)=>a-b);return (a[1]+a[2])/2};
 console.log('PERF 70 friends, 210 cards, 1500 box, raw reads 70 -> 1, median ms',times.map(median));
}
console.log('PASS single snapshot point lookup, 210 loans');
