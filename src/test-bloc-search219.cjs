const fs=require('fs'),assert=require('assert/strict'),path=require('path');
global.self=global;
function load(dir){
 const root=path.resolve(dir);
 require(root+'/bloc.js');
 PCB.set(require(root+'/data/bloc.json'));PCB.setMoves(require(root+'/data/moves.json'));
 return PCB;
}
const base=load(process.argv[2]||'old'),next=load('chrome');
const mons=Array.from({length:721},(_,i)=>({u:i+1,i:i+1,l:100,r:5,s:true,w:i%23?'box':'ug'}));
const calls=[0,0],cpu=[0,0];
function run(index,id,taste,attempt){
 const b=[base,next][index],t=process.cpuUsage();
 const r=b.best(id,taste,b.pool(mons),()=>{calls[index]++;return .1},{today:'2026-12-19',attempt,cand:14});
 const dt=process.cpuUsage(t);cpu[index]+=dt.user+dt.system;
 assert.equal(r.team.length,10);assert(b.legal(r.team));return r
}
let n=0;
for(const id of Object.keys(require('../chrome/data/bloc.json').bosses)){
 for(const taste of ['atk','def','spa','spd','spe','all'])for(const a of [1,2]){
 const i=n++%2;assert.deepEqual(run(i,id,taste,a),run(1-i,id,taste,a))
 }
}
console.log({n,calls,cpu});
