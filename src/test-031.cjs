const assert=require('node:assert/strict'),fs=require('fs'),vm=require('vm');
global.self=global;require('./core.js');require('./pichu.js');require('./calc.js');
const D={xp:require('./data/xp.json'),evo:require('./data/evo.json'),species:require('./data/species.json')};
const mon={w:'pension',i:25,l:40,u:'a',s:true,r:5};
function estimate(l,others=[]){
 const snap={mons:[{...mon,l},...others],items:{}};
 return PCP.pensionEstimates(snap,D,PCC.candyPlan(snap,D).lines)[0];
}
const early=estimate(40);
assert(early.feedMs>0&&early.feedMs<early.ms);
assert.equal(estimate(early.line).feedMs,0);
assert(estimate(early.line).ms>0);
assert.equal(estimate(100).status,'已满级');
assert(estimate(40,[{...mon,w:'box',u:'b'}]).ms>early.ms);
const src=fs.readFileSync(__dirname+'/game.js','utf8');
const next=vm.runInNewContext(src.slice(src.indexOf('  function nextEventMove'),src.indexOf('  async function doSetEventTeam'))+';nextEventMove');
const wanted=['a','b','c','d','shiny','f'],members=new Map([...wanted,'normal','g'].map((u,i)=>[u,{i:u==='normal'?4:i}]));
function run(current){
 for(let i=0;i<14;i++){
  const move=next(current,wanted,members);
  if(!move)break;
  const {uid,to}=move,from=current.indexOf(uid);
  if(from>=0){current.splice(from,1);current.splice(to,0,uid)}
  else current[to]=uid;
 }
 assert.deepEqual(current,wanted);
}
run(['a','b','c','d','normal','g']);
run(['normal','b','c','d','a','']);
run(Array(6).fill(''));
function perms(prefix,left){if(!left.length)return run(prefix);for(const u of left)perms([...prefix,u],left.filter(x=>x!==u))}
perms([],wanted);
console.log('Pension targets and 723 event team scenarios passed');
