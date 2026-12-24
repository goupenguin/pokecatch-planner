'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const read=file=>fs.readFileSync(file,'utf8').replace(/\r\n/g,'\n');
const source=name=>read(path.join(__dirname,'../chrome',name));
let now=100000;
const db={},ctx={Date:class extends Date{static now(){return now}},get:async()=>db,B:{storage:{local:{set:async x=>Object.assign(db,x)}}},
  sessionStorage:{getItem(){},setItem(){}},names:{},saveObject:null};
ctx.self=ctx;
vm.runInNewContext(source('core.js'),ctx);
const src=source('game.js'),i=src.indexOf("  const auditKey='pcp.ug.pending");
new vm.Script(src);
vm.runInNewContext(src.slice(i,src.indexOf('  function stopPreview()',i))+
  ';this.wait=()=>auditQueue;this.show=a=>recent222=a;',ctx);
const {PCP}=ctx,ids=[1,2,3],mons=ids.map(u=>({u,i:100+u,l:100,r:5,s:1}));
const snap={seed:{id:7,since:3},mons,eventTeams:{'under:1':ids},under:{seq:3,slots:[]}};
const owner=PCP.ugOwner(snap),team=PCP.ugTeamKey(mons);
function draw(log=db.pcpUgAudit){
  const node={};ctx.show(log);ctx.stats222({querySelector:()=>node},owner);return node.textContent;
}
async function trip({geo=[1,2,3,4,5],real=[1,2,3,4,5],direct=15,step=1,rc=null,swap=false}={}){
  ctx.rememberTrip(snap,1,'ancient',1,team,{range:[1,6],d:4,fixed252:{seq:snap.under.seq,floor:4,loot:{geo}}});
  const start=++now;
  snap.under.slots=[{bay:1,theme:'ancient',from:1,start,end:++now,mons:swap?[2,1,3]:ids,
    loot:{geodes:real,direct},trip:{reach:5,passed:4},rc}];
  snap.under.seq+=step;
  ctx.checkTrips(snap);await ctx.wait();
  return draw();
}
(async()=>{
  const real=[1,2,3,4,5];
  assert.match(await trip({real}),/预报 1\/2\/3\/4\/5 · 实得 1\/2\/3\/4\/5 · 差 0\/0\/0\/0\/0/);
  real[0]=9;
  const first=db.pcpUgAudit.items[0];
  assert.equal(first.geoActual476[0],1);
  const old=draw({owner,items:[{...first,geoActual476:undefined},first]});
  assert.match(old,/旧记录缺少五档数据/);assert.doesNotMatch(old,/实得| · 差 /);
  assert.match(await trip({real:null}),/全部吻合 1\/1 · 本趟晶洞无法对照（缺少有效实得）/);
  assert.match(await trip({geo:null}),/缺少有效预报/);
  assert.match(await trip({real:Array(5),direct:0}),/缺少有效实得/);
  assert.match(await trip({direct:14}),/直掉总数无法核实/);
  assert.match(await trip({step:2}),/派遣顺序未核实/);
  assert.equal(db.pcpUgAudit.items[0].geoActual476,undefined);
  const n=db.pcpUgAudit.items.length;
  assert.match(await trip({rc:1}),/无法对照（提前召回）/);
  assert.match(draw({owner,items:[],excluded:db.pcpUgAudit.excluded}),/提前召回/);
  assert.match(await trip({swap:true}),/队员变更/);
  assert.equal(db.pcpUgAudit.items.length,n);
  assert.match(await trip({real:[0,3,3,4,5]}),/全部吻合 1\/2 .*实得 0\/3\/3\/4\/5 · 差 -1\/\+1\/0\/0\/0/);
  assert.doesNotMatch(draw({...db.pcpUgAudit,owner:'other'}),/实得|预报|提前召回/);
  console.log('PASS drops476 synthetic trip matching, storage, exclusion, legacy, owner and display');
})().catch(e=>{console.error(e);process.exitCode=1});
