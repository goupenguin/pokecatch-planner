'use strict';
// Run in Node with synthetic saves only. No browser, account or IPC timing.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),cp=require('node:child_process');
const rev='e55029c',read=(file,old)=>old?cp.execFileSync('git',['show',rev+':chrome/'+file+'.js'],{encoding:'utf8',maxBuffer:8e6}):fs.readFileSync('chrome/'+file+'.js','utf8');
const data=Object.fromEntries(['live','species','wx','xp','wild'].map(n=>['data/'+n+'.json',require('../chrome/data/'+n+'.json')]));
const now=1798190000000;
const sources=[true,false].map(before=>['core','calc','save-worker'].map(f=>read(f,before)));
function sample(count=800){
  return {fmt:2,trainer:{id:72,since:33000},stats:{battles:7},team:[2,3,18,20,count-1,count],
    updatedAt:now,money:200,adv:{chapter:0,unlocked:101,gifts:{},badges:[],nodes:[{name:'Route 1',type:'wild'}],node:0},
    mz:{r:['kanto','johto'],w:['box','team'],dx:1,m:Array.from({length:count},(_,i)=>[i+1,i%640+1,55,98,i%2,0,null,{rank:i%5,shiny:i%9===0,fav:i%73===0,taste:{n:1,h:'atk'},ivs:{hp:27,atk:25}}])},
    dex:Object.fromEntries(Array.from({length:640},(_,i)=>[i+1,[1,0,1,i%9===0]])),
    candy:{run:{mons:[{src:4}]}},pension:{mons:[{mon:{id:81,uid:count+1},candy:3}]},
    under:{slots:[{mons:[{uid:count+2,id:19,level:100}]}]}};
}
function make(which,instrument=false){
  let reply;
  const counts={big:0,decoded:0,hashed:0};
  const scope={Math,JSON,Array,Object,Number,String,Map,Set,postMessage:m=>{reply=m},__PCP_BASE:''};
  const get=async url=>({json:async()=>data[url]});
  for(let [i,src] of sources[which].entries()){
    if(instrument){
      if(i===0)src=src.replace('const p={shiny:false}', 'count.decoded++;const p={shiny:false}');
      if(i===2)src=src.replace('const m=mons[i],cached=hashRows123[i];','count.hashed++;const m=mons[i],cached=hashRows123[i];');
      if(i===2)src=src.replace('const {Math,JSON,Array,','const JSON={stringify:globalThis.JSON.stringify,parse(s){if(s.length>=32768)count.big++;return globalThis.JSON.parse(s)}};const {Math,Array,');
    }
    new Function('self','globalThis','fetch','Date','count',src)(scope,scope,get,class extends Date{static now(){return now}},counts);
  }
  const handler=scope.__pcpCreateSaveProcessor(scope);
  return {counts,async run(data){
    reply=null;await handler({data});assert.ok(reply);return reply;
  }};
}
// Compare both workers on the same policy, including when the owner changes.
const owner547={};new Function('self','globalThis',sources[1][0])(owner547,owner547);
const packet=(s,id,more={})=>({type:'save',candy429:{owner:owner547.PCP.ugOwner({seed:s.trainer}),mode:'yellow',n:0},active:true,patch123:true,delta174:true,ack123:id-1,id,device:'fixture',pageHour221:12,raw:JSON.stringify(s),...more});
function series(kind,n,count){
  const s=sample(count);
  return Array.from({length:n},(_,i)=>{
    if(kind!=='still')s.updatedAt+=100;
    if(!['still','stamp'].includes(kind)){s.money++;s.stats.battles++}
    if(kind==='front')s.mz.m[1][3]++;
    if(kind==='tail')s.mz.m[count-1][3]++;
    if(kind==='mixed')for(const uid of s.team)s.mz.m[uid-1][3]++;
    return packet(s,i+1);
  });
}
async function compare(rows){
  const [a,b]=[0,1].map(i=>make(i,true));
  for(const row of rows){
    const x=await a.run(row),y=await b.run(row);
    assert.equal(x.type,'result',x.message);
    assert.deepStrictEqual(y,x,'reply '+row.id);
  }
  return [a.counts,b.counts];
}
async function bench(which,rows){
  const w=make(which);
  let sum=0;
  for(const row of rows.slice(0,3))await w.run(row);
  const start=performance.now();
  for(const row of rows){
    const m=await w.run(row);sum+=m.signature.length;
  }
  return [performance.now()-start,sum];
}
async function main(){
  const n=+(process.argv[2]||24),count=+(process.argv[3]||800),repeat=+(process.argv[4]||7);
  const all=[];
  for(const kind of ['still','stamp','wallet','front','tail','mixed']){
    const rows=series(kind,n,count),counts=await compare(rows);
    const ms=[[],[]];let value;
    for(let i=0;i<=repeat;i++)for(const j of i%2?[0,1]:[1,0]){
      const [dt,checksum]=await bench(j,rows);value??=checksum;assert.equal(checksum,value);
      if(i)ms[j].push(dt);
    }
    const median=ms.map(m=>+m.sort((a,b)=>a-b)[m.length>>1].toFixed(3));
    console.log(kind,n,count,JSON.stringify(counts),JSON.stringify(median));all.push(median);
  }
  console.log('PASS paired worker replies',n*all.length,'totals',all.reduce((p,m)=>[p[0]+m[0],p[1]+m[1]],[0,0]));
}
module.exports={sample,make,packet,series,compare,sources,data,now};
if(require.main===module)main().catch(e=>{console.error(e.stack.slice(0,1300));process.exitCode=1});

