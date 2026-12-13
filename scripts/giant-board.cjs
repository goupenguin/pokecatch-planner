// Offline only. Run node scripts/giant-board.cjs check to replay reference
// leaders. "run start stride" produces JSON lines for an offline shard.
// "assemble gameVersion" reads a complete set of runs from standard input.
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),crypto=require('node:crypto');
const dir=__dirname+'/../src/';
Object.assign(global,{self:global,window:global,onmessage:null,importScripts:file=>vm.runInThisContext(fs.readFileSync(dir+file,'utf8'),{filename:file,displayErrors:false})});
importScripts('giant-worker.js');
const ids=Object.keys(Game.DEX).map(Number);
const obtained=require(dir+'data/obtainable.json'),available=new Set([...obtained.ids,...obtained.megas]);
function evaluate(id){
 const base=prepare({mons:[{u:1,i:id,l:100,x:0,r:5,s:1,b:[]}],team:[1],seed:1,wildN:0,autoSwitch:false,buffs:{},items:{},roam:{caught:ids,at:{}},buddy:null,unlocked:100,badges:[],dexCaught:ids,dexShiny:ids});
 const mon=base.mons[0],row={id,name:giantNames[id]||Game.DEX[id].name,shiny:true,obtainable:available.has(id),index:0};
 Game.sandbox(base,()=>{
   const key=row.atkStat=Game.mainMove(mon).cat==='phys'?'atk':'spa';
   mon.taste={up:{[key]:CONFIG.TASTES.MAX,spe:CONFIG.TASTES.MAX}};
   row.power=+(100*strength(mon)/strength({id:73821,level:100,rank:5})).toFixed(2);
   if(Game.shinyStat(mon)!==.2)throw Error(id+' bonus '+Game.shinyStat(mon));
 });
 if(base.mons.length!==1||base.team.length!==1)throw Error("passengers"); simulate(base,row);delete row.index;return row;
}
function assemble(rows,gameVersion){
  assert(gameVersion);
  assert.deepEqual(rows.map(row=>row.id).sort((a,b)=>a-b),ids);
  const stats=require(dir+'data/bloc.json').sp;
  const value=id=>{
    const [hp,atk,def,spa,spd,spe]=stats[id][0];
    return (hp*Math.max(atk,spa)*Math.sqrt(def*spd)*spe)**.25;
  };
  const top=Math.max(...ids.map(value));
  for(const row of rows){
    assert(row.shiny&&row.wins<=trials&&row.clean<=row.wins&&row.down<=trials);
    assert(row.clean?row.seconds>0:row.seconds===null);
    row.base=+(100*value(row.id)/top).toFixed(1);
  }
  rows.sort((a,b)=>order(a,b)||a.id-b.id);
  const numericHash=crypto.createHash('sha256').update(JSON.stringify(rows.map(({name,...r})=>r))).digest('hex').slice(0,16);
  return {gameVersion,numericHash,trials,totalForms:rows.length,passengers:0,rows};
}
const [cmd,arg,stride]=process.argv.slice(2);
if(cmd==='run'){
  for(const [i,id] of ids.entries())if(i%(+stride||1)===(+arg||0))console.log(JSON.stringify(evaluate(id)));
}else if(cmd==='assemble'){
  const rows=fs.readFileSync(0,'utf8').trim().split(/\r?\n/).map(s=>JSON.parse(s));
  const board=assemble(rows,arg);
  board.rows=board.rows.map(r=>[r.id,r.base,+!!(r.atkStat==='atk'),+r.obtainable,r.power,r.wins,r.clean,r.down,r.seconds]);
  console.log(JSON.stringify(board));
}else{
  importScripts('giant.js');
  const board=PCGIANT_GLOBAL;
  assert.deepEqual(assemble(structuredClone(board.rows),board.gameVersion),board);
  const sample=new Set([1,132,474,493,643,716,64602,70061,73821,...board.rows.slice(0,3).map(x=>x.id)]);
  for(const id of sample){
    const {base,...row}=board.rows.find(x=>x.id===id);
    const {name,...result}=evaluate(id);
    assert.deepEqual(result,row);
  }
  console.log('PASS',ids.length,'forms and',sample.size*trials,'solo runs');
}
