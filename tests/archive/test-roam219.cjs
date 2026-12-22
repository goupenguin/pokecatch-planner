const assert=require('node:assert/strict'),fs=require('fs'),vm=require('vm');
global.self=global;require('./core.js');require('./pichu.js');require('./calc.js');
PCC.setData(Object.fromEntries(['bloc','moves','species','evo','mega'].map(k=>[k,require('./data/'+k+'.json')])));
const src=fs.readFileSync(__dirname+'/game.js','utf8');
async function test(){
 let calls=[],tick=0;
 const open=vm.runInNewContext(src.slice(src.indexOf('  async function openEventPicker'),src.indexOf('  async function openEventPicker')+src.slice(src.indexOf('  async function openEventPicker')).indexOf('\n  }')+4)+';openEventPicker',{
 document:{querySelector:q=>q==='#evt-pick.open'?null:{}},waitSel:async qs=>qs.some(q=>q.includes('data-lz-team'))?button:qs.includes('#evt-pick.open')?{querySelector:()=>null}:root,
 sleep:async()=>{tick++},mapActions:{wait:async f=>{for(let i=0;i<10;i++){tick++;if(f())return true}return false}}});
 function el(name){return {dataset:{rg:'hoenn'},closest:()=>false,matches:()=>false,click:()=>calls.push(name)}}
 const button=el('team'),root={querySelectorAll:()=>[el('region')],querySelector:q=>q.includes('Z377')&&tick>=4?el('zone'):q.includes('data-lz-team')&&calls.includes('zone')?button:null};
 await open('zone:377',6,{ctx:{bid:377,cat:'传说首领',region:'hoenn'},check(){}});
 assert.deepEqual(calls,['region','zone','team']);
 const pool=[1,3,6,9,25,65,94,143,149,150,150].map((i,u)=>({i,u:String(u+1),l:100,r:1,w:'box'}));
 const keys=new Set();
 for(const id of [243,244,245,380,381,481,641,642]){
 const a=PCC.roamTeam219(pool,id,null);assert.equal(a.length,6);assert(PCC.teamLegal(a,PCC.BOSSRULE.plain));keys.add(a.map(m=>m.i).join());
 }
 assert(keys.size>1);console.log('PASS delayed Regirock and eight roaming targets');
}
test().catch(e=>{console.error(e);process.exitCode=1});
