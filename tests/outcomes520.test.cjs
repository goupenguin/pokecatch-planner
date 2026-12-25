'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const ctx=vm.createContext({console,Date,TextEncoder,URL,structuredClone,setTimeout,clearTimeout,
  fetch:async url=>({ok:true,json:async()=>JSON.parse(fs.readFileSync('chrome/'+url,'utf8'))})});
ctx.self=ctx;
for(const name of ['core','calc','pichu','outcomes','save-worker'])
  vm.runInContext(fs.readFileSync('chrome/'+name+'.js','utf8'),ctx,{filename:name+'.js'});
const P=ctx.PCP,O=P.outcomes520,key=require('../chrome/data/wild.json').key;
const clock=Date.now(),egg={k:9,id:25,uid:'h-private',laidAt:clock-1000,sp:2,bx:1};
const mon={uid:6,id:25,shiny:false,level:10};
const offer={mon,world:true,id:'order-private',at:clock-60000,want:7,ready:clock+20000,expires:clock+18000000,ask:1,roll:0};
const raw={trainer:{id:523,since:60},stats:{battles:1,hatched:0},mons:[mon],team:[6],
  adv:{chapter:2,unlocked:8},pension:{eggs:[egg],laid:10},worldOuts:[offer],wildN:8};
const owner=P.ugOwner(P.slim(raw)),name=O.storeKey(owner);
const store={},local={},write=async values=>{local.writes++;Object.assign(store,structuredClone(values))};
function track(){
  return O.createTracker({read:async keys=>{local.reads++;assert.deepEqual([...keys],[name]);return structuredClone(store)},write});
}
let output,id=0;
const proc=ctx.__pcpCreateSaveProcessor({PCP:P,PCC:ctx.PCC,postMessage:x=>output=structuredClone(x)});
async function save(s=raw,options={}){
  output=null;
  await proc({data:{id:++id,type:'save',raw:JSON.stringify(s),why:'test',active:true,...options}});
  assert.equal(output?.type,'result',output?.message);
  return output;
}
const receipt=(step,at,extra={})=>({step:'world-'+step,tid:offer.id,at,id:25,shiny:false,err:'sensitive',...extra});
const list=()=>O.rowsFor(store,owner),state=k=>list().find(r=>r.kind===k);
const frame=(extra={})=>({orders:[],trades:[],eggs:[],hatches:[],predict:()=>[],...extra});
const run=(rows,f)=>O.reduce(owner,{owner,v:1,rows},frame(f),clock).rows;
(async()=>{
  local.reads=local.writes=0;
  let watch=track();
  const inactive=await save(raw,{active:false});
  assert.equal(inactive.save.npc409[0].state,'unknown');
  const first=await save();
  const delayed=O.reduce(owner,null,O.sample(inactive.snapshot,inactive.save,key),clock);
  const resolved=O.reduce(owner,delayed,O.sample(first.snapshot,first.save,key),clock+50);
  assert.equal(resolved.rows.find(x=>x.kind==='npc').state,'match');
  assert.equal(first.save.npc409.length,1);
  const play=async (v,t=clock)=>watch(v.snapshot,v.save,key,t);
  await play(first);
  assert.equal(store[name].rows.length,2);
  assert.equal(state('egg').result,null);
  assert.equal(state('npc').result,null);
  assert.equal(store[name].rows.find(r=>r.kind==='npc').state,'match');
  assert.doesNotMatch(JSON.stringify(store),/private|sensitive|trainer|since|seed|uid|tid/);
  const expected=store[name].rows.find(r=>r.kind==='egg').expect;
  for(let i=0;i<240;i++){
    await play({...first,snapshot:{...first.snapshot,wildN:i,readAt:i}},clock+i);
  }
  assert.deepEqual(local,{reads:1,writes:1});
  await play(await save(raw,{lockOnly:true}));
  assert.equal(local.writes,1);
  watch=track();
  const next=structuredClone(raw);
  next.worldOuts=[];next.pension.eggs=[];next.tradeLog=[receipt('done',clock+22000)];
  next.stats.hatched=1;
  next.mons.push({uid:7,egg:true,ek:9,esp:2,ebx:1,shiny:expected,level:5,id:25});
  const result=await save(next);
  assert.doesNotMatch(JSON.stringify(result.save.orders520),/private|sensitive|tid/);
  await play(result,clock+23000);
  assert.equal(state('egg').result,true);
  assert.equal(state('npc').result,true);
  assert.match(state('npc').detail,/晚2 秒/);
  next.tradeLog.push(receipt('fail',clock+22000));
  await play(await save(next),clock+24000);
  assert.equal(state('npc').result,null);
  assert.match(state('npc').detail,/交付未完成/);
  assert.equal(local.writes,3);
  const bad={...next,trainer:{id:524,since:60}};
  assert.equal(O.rowsFor(store,P.ugOwner(P.slim(bad))).length,0);
  const linked=O.sample({...first.snapshot,linkSide:'to'},first.save,key);
  assert.equal(linked,null);
  const gone=await save({...raw,worldOuts:[],tradeOut:offer});
  assert.equal(gone.save.npc409[0].ref520,first.save.npc409[0].ref520);
  console.log('PASS worker to tracker, 240 unchanged saves, reload, late delivery failure, no secrets');
  const pending=O.reduce(owner,null,O.sample(first.snapshot,first.save,key),clock).rows;
  const a=pending.find(r=>r.kind==='egg'),b=pending.find(r=>r.kind==='npc');
  const hatch={id:25,k:9,parent:2,boost:true,value:!expected};
  assert.equal(run([a],{hatches:[hatch]})[0].value,!expected);
  const variants=[{server:true},{hatches:[hatch,hatch]},{hatches:[{...hatch,id:1}]},
    {eggs:[{...egg,known:true,parent:2,boost:true,value:expected}],hatches:[hatch]},
    {eggs:[{...egg,known:true,parent:2,boost:false,value:expected}]},
    {hatches:[{...hatch,parent:1}]},{hatches:[{...hatch,boost:false}]},{}];
  for(const v of variants){const [q]=run([a],v);assert(!q.end&&q.reason,JSON.stringify(v))}
  const altered=run([a],{eggs:[{...egg,known:true,parent:2,boost:false,value:expected}]});
  assert(!run(altered,{hatches:[hatch]})[0].end,'conditions changed before receipt');
  const [slot]=run([a],{eggs:[{id:a.id,k:a.k,parent:2,boost:true,value:!expected,known:true}]});
  assert.equal(slot.value,!expected);
  const asRows=rows=>O.rowsFor({[name]:{owner,v:1,rows}},owner);
  assert.equal(asRows([slot])[0].result,false);
  assert.equal(run([],{eggs:[{...egg,known:true}]}).length,0);
  const trade={ref:b.ref,id:25,shiny:false,at:clock+10,step:'done'};
  for(const [step,state] of [['done','match'],['cap','cap'],['none','target'],['back','none'],['withdraw',''],['fail','']]){
    const rec=run([{...b,state:state||'match'}],{trades:[{...trade,step}]});
    assert.equal(asRows(rec)[0].result,state?true:null);
  }
  for(const t of [{id:2},{ref:'diff'},{shiny:true},{at:clock-3}])
    assert.equal(asRows(run([b],{trades:[{...trade,...t}]}))[0].result,null);
  assert.equal(asRows(run([b],{trades:[{...trade,step:'back'}]}))[0].result,false);
  assert.equal(asRows(run([b],{orders:[{...b,state:'cap'}],trades:[trade]}))[0].result,null);
  assert.equal(run([],{orders:[b],trades:[trade]}).length,0);
  const long=Array.from({length:200},(_,i)=>({...b,at:i+1,end:clock-i}));
  assert.equal(run(long,{}).length,30);
  console.log('PASS egg, NPC, duplicates, changed conditions, excluded and conflicting outcomes');
  const sight={at:3,when:clock,id:25,report:{sighted:1,actualId:25,shakes:4}};
  const ug={end:clock,from:1,fixed:88,reach:88,done:true,geoDelta218:[0,0,0,0,0]};
  const hist=(wild=[],items=[])=>O.rowsFor({['pcpSnipeLog_'+owner]:wild,pcpUgAudit:{owner,items}},owner);
  for(const [status,want] of Object.entries({caught:true,landed:true,escaped:false,disabled:null,pending:null,converted:null,missed:null})){
    assert.equal(hist([{...sight,status}])[0].result,want,status);
  }
  assert.equal(hist([{...sight,status:'escaped',report:{...sight.report,shakes:2}}])[0].result,true);
  assert.equal(hist([{...sight,normal506:true}]).length,0);
  for(const report of [{off:true},{sighted:0},{actualId:4},{shakes:null}]){
    assert.equal(hist([{...sight,status:'caught',report:{...sight.report,...report}}])[0].result,null);
  }
  assert.equal(hist([],[ug])[0].result,true);
  const interval={...ug,fixed:null,range:[74,91],loanBonus520:15};
  for(const reach of [70,74,88,91,99]){
    const row=hist([],[{...interval,reach}])[0];
    assert.equal(row.band,reach>=74&&reach<=91);
    assert.equal(row.result,null);
    assert.match(row.label,/好友 \+15%/);
  }
  assert.equal(hist([],[{...interval,unverifiedOrder:true}])[0].band,undefined);
  assert.equal(hist([],[{...interval,range:[91,74]}])[0].band,undefined);
  for(const values of [{reach:99},{firstDiff:74},{geoDelta218:[1,-1,0,0,0]}])assert.equal(hist([],[{...ug,...values}])[0].result,false);
  for(const values of [{unverifiedOrder:true},{fixed:null},{done:false}])assert.equal(hist([],[{...ug,...values}])[0].result,null);
  assert.equal(O.rowsFor({pcpUgAudit:{owner:'other',items:[ug]}},owner).length,0);
  console.log('PASS wild and underground evidence, wrong species, rollback, missing and unverified receipts');
})().catch(e=>{console.error(e);process.exitCode=1});
