'use strict';
// Offline only. The raid history may contain its own trainer, items and team.
const assert=require('node:assert/strict'),fs=require('node:fs');
global.self=global.window=global;require('../chrome/core.js');require('../chrome/calc.js');
const source=fs.readFileSync('chrome/game.js','utf8');
const part=(a,b)=>{const i=source.indexOf(a),j=source.indexOf(b,i);assert(i>=0&&j>i);return source.slice(i,j)};
const code=part('  function verifyRank680(','  function reopenRank698(')+
  part('  const shown503=', '  function waitCount649(')+part('  function candyRulesFast576(','  function read503(');
const owner={id:891,since:1},other={id:992,since:2};
const member={uid:2,id:384,shiny:true,level:100,xp:0,rank:3,where:'box'};
const item='rare-candy',m={u:2,i:384,s:1,r:3},target=PCP.ugOwner({seed:owner});
const view={member:m,owner:target,identity:'ok',card:{isConnected:true,querySelector:()=>null},
  action:{isConnected:true},candiesEl:{contains:()=>true}};
const button={isConnected:true,contains:()=>true},counter={textContent:'4'};
let raw;
const fixture=new Function('PCP','active','rawSave','calc','dataPack',`
  const paused=false,pureAFK=false,dead=()=>false,feedModal698=()=>true,target440=()=>active.identity;
  const reserve429={owner:active.owner},document={hidden:false},navigator={onLine:true},CANDY_MAP={'rare-candy':'rare'};
  ${code}
  return {rank:()=>verifyRank680(active),fast:fastReceipt576};
`)(PCP,view,()=>raw,PCC,{live:require('../chrome/data/live.json')});
const check=(name,pass)=>{if(!pass){console.error('FAIL',name);process.exitCode=1}else console.log('PASS',name)};
const basic=(who=owner)=>({trainer:who,team:[2],mons:[member],candyRare:true,items:{[item]:4}});
const rank=save=>{raw=JSON.stringify(save);return fixture.rank()};
check('ignore another trainer in a nested battle',rank({raid:{trainer:other},...basic()})?.l===100);
check('a cached trainer cannot authorize the new account',rank({raid:{trainer:owner},...basic(other)})==='owner');
check('a cached level cannot enable promotion',rank({raid:{mons:[member]},...basic(),mons:[{...member,level:90}]})?.l===90);
check('cold profiles honor native rare candy opt-out',PCP.slim({...basic(),candyRare:false},{}).candyRare===false);
const before={...basic(),mons:[{...member,level:99}],items:{[item]:5}};
const quick=(save,prior=before,index=0)=>{
  raw=JSON.stringify(save);
  const job={save:prior,raw:JSON.stringify(prior),mon:prior.mons?.[index],index};
  return fixture.fast(raw,view,job,{rare:4},{rare:button},{rare:counter},{l:100,x:0},{})===true;
};
check('genuine receipt',quick(basic()));
const region=(s,badges)=>({...s,adv:{unlocked:13,badges},travel:{to:['johto']}});
check('native repair of gym badges does not change the XP rules',
  quick(region(basic(),['Roche','Cascade']),region(before,[])));
check('a new level cap stops the next dose',
  !quick(region(basic(),['Maître']),region(before,[])));
check('changing the link side stops the next dose',
  !quick({...basic(),link:{side:'to'}}));
check('a frontier change stops the next dose',
  !quick({...basic(),adv:{unlocked:15}},region(before,[])));
check('nested trainer cannot confirm a dose',!quick({raid:{trainer:owner},...basic(other)}));
check('nested inventory cannot confirm a dose',!quick({raid:{items:{[item]:4}},...basic(),items:{[item]:5}}));
check('nested target cannot confirm a dose',!quick({raid:{mons:[member]},...before,items:{[item]:4}}));
check('changed game setting stops the next dose',!quick({...basic(),candyRare:false}));
check('moved target stops the next dose',!quick({...basic(),mons:[{...member,where:'pension'}]}));
check('another team cannot inherit an order',!quick({...basic(),team:[3]}));
check('held by the factory',!quick({...basic(),candy:{run:{mons:[{src:2}]}}}));
