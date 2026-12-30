'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const {execFileSync}=require('node:child_process');
global.self=global;
const root=path.resolve(process.env.PCP_EXT728||'chrome');
for(const f of ['combat-core569','core'])require(path.join(root,f+'.js'));
const previous=process.env.PEN728_OLD;
const src=old=>old&&!previous?execFileSync('git',['show','4d4fe196:chrome/game.js'],{maxBuffer:10e6,encoding:'utf8',windowsHide:true}):
  fs.readFileSync(path.join(old?previous:root,'game.js'),'utf8');
const mk=i=>({uid:'r'+i,id:i%120+1,level:89,rank:2,shiny:!!(i%2)});
const raw={trainer:{id:1,since:908},mons:Array.from({length:1542},(_,i)=>mk(i)),pension:{mons:[{mon:mk(1542)}]},
  under:{slots:[{mons:[mk(1543)],end:12345}]}};
const rows=PCP.slim(raw).mons,team=['r98','r208','r13','r1542','r1543','r107'];
assert.equal(rows.length,1544);
const approval=[{u:'r1542',i:mk(1542).id,s:0}];
function bench(old){
  const s=src(old).replaceAll('\r\n','\n');
  const cut=(a,b)=>{const i=s.indexOf(a),j=s.indexOf(b,i);assert(i>0&&j>i);return s.slice(i,j)};
  let reads=0,parses=0,encoded=JSON.stringify(raw);
  const snap=()=>({mons:new Proxy(rows,{get(t,k){if(typeof k==='string'&&/^\d+$/.test(k))reads++;return t[k]}}),under:raw.under});
  const ctx=vm.createContext({PCP,SNAP:snap(),localStorage:{getItem:()=>encoded},JSON:{parse:x=>{parses++;return JSON.parse(x)}}});
  const fn=vm.runInContext(cut('const pickerRows448=', '  function occupied448(')+
    cut('function busyNow(', '  function whyMiss(')+
    (old?cut('function readLiveSnap678(', '  async function waitFor678('):cut('function withdrawalReader728(', '  function withdrawalConfirm728('))+
    ';({busyNow,reader:'+(old?'()=>readLiveSnap678':'withdrawalReader728')+'})',ctx);
  const targets=fn.reader(approval);
  const extract=()=>team.map(id=>fn.busyNow(team).get(id)?.where);
  const first=fn.busyNow(team),cold=reads;
  assert.equal(first.get('r1542').where,'pension');assert.equal(first.get('r1543').back,12345);
  reads=0;for(let i=0;i<90;i++)fn.busyNow(team);
  const repeat=reads;reads=0;
  ctx.SNAP=snap();ctx.SNAP.mons=rows.map(m=>m.u==='r1542'?{...m,w:'box'}:m);
  assert.deepEqual(extract(),[undefined,undefined,undefined,undefined,'under',undefined]);
  ctx.SNAP={...ctx.SNAP,under:{slots:[{end:64321}]}};
  assert.equal(fn.busyNow(team).get('r1543').back,64321);
  const status=x=>old?x.mons.find(m=>m.u==='r1542').w:x.rows.get('r1542').w;
  const input=encoded,next=JSON.parse(input);
  next.mons.push(next.pension.mons.pop().mon);
  const ack=JSON.stringify(next),samples=[];
  let parsed;
  for(let j=0;j<13;j++){
    const read=fn.reader(approval);
    parses=0;
    const start=performance.now();
    for(let i=0;i<16;i++){
      encoded=i===15?ack:input;
      assert.equal(status(read()),i===15?'box':'pension');
    }
    samples.push(performance.now()-start);parsed=parses;
  }
  if(!old){
    encoded=input;assert.equal(status(targets()),'pension');encoded='';assert.equal(targets(),null);
    encoded='{';assert.equal(targets(),null);encoded=ack;assert.equal(status(targets()),'box');
    encoded=JSON.stringify({...next,trainer:{id:2}});assert.notEqual(targets().owner,PCP.ugOwner(PCP.slim(raw)));
  }
  return {cold,repeat,parsed,medianMs:+samples.sort((a,b)=>a-b)[6].toFixed(2)};
}
const before=bench(true),after=bench(false);
assert.equal(before.repeat,1544*90);assert.equal(after.repeat,0);assert.equal(before.parsed,16);assert.equal(after.parsed,2);
console.log('PEN728 same 1544 members, 90 repeats, one 16-read withdrawal',JSON.stringify({before,after}));
