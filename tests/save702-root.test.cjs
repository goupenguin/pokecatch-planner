'use strict';
// Root fields never pass through the packed roster or dex decoder. Compare
// the real page checks to 6.5.57, including rejected actions and valid runs.
const assert=require('node:assert/strict'),fs=require('node:fs'),cp=require('node:child_process');
const {sample}=require('./worker547.bench.cjs');
const previous='169f77c0';
global.self=global;
require('../chrome/tower.js');
function part(text,begin,end){
  const i=text.indexOf(begin),j=text.indexOf(end,i+1);
  assert.ok(i>=0&&j>i,begin);return text.slice(i,j);
}
function create(before){
  const source=n=>before?cp.execFileSync('git',['show',previous+':chrome/'+n+'.js'],{encoding:'utf8',maxBuffer:16<<20}):fs.readFileSync('chrome/'+n+'.js','utf8');
  const realm={},counts={rows:0},game=source('game');
  const core=source('core').replace('const decode=(a,j)=>{','const decode=(a,j)=>{counts.rows++;');
  new Function('self','globalThis','counts',core)(realm,realm,counts);
  const {PCP}=realm,owner=PCP.ugOwner({seed:{id:72,since:33000}});
  const tower=part(source('tower'),'function checkpoint184(S){','function compare184(');
  const towerCode=part(game,'let live=null,snap=null,error=\'save\';',"fr.contentWindow.postMessage({pcp:'tower-point184'");
  const checkpoint=new Function('PCP','owner','rawSave',
    tower+`const PCT={checkpoint184,weekKey:globalThis.PCT.weekKey},saveSnapshot={seed:{id:72,since:33000}},paused=false,
    document={hidden:false},conflict103=()=>false,e={data:{owner}};
    `+towerCode+'return {live,snap,error}').bind(null,PCP,owner);
  const allyCode=part(game,'function allies472(region,bid){','function normPri633(');
  const raid=new Function('PCP','rawSave',allyCode+'const SP={1:1,2:1,3:1,4:1};return allies472("r",17)').bind(null,PCP);
  if(!before)new Function("PCP",source("ug-batch"))(PCP);
  const ugCode=before?part(game,'let prev=before;\n          await wait8(job,()=>{',"},16000,'未收到出发回执")
    .split('await wait8(job,()=>{')[1]:'return PCP.ugBatch.receipt(job,r,JSON.parse(rawSave()));';
  const ug=new Function('PCP','owner','rawSave','borrow',
    (before?part(game,'const same8=','const bay8='):'')+`
    const job={owner,day:'day',sent:4,done:1},r={bay:2,team:[12,13,borrow?'f:a:b':14],start:3,guest:borrow?{u:'f:a:b',bonus:5,i:30}:null};
    let prev='';try{`+ugCode+'}catch(e){return e.message}').bind(null,PCP,owner);
  return {counts,PCP,checkpoint,raid,ug,borrowed:fn=>ug(fn,true)};
}
const pair=[create(true),create(false)];
const run={week:PCT.weekKey(),floor:12,mons:[{uid:2,src:2,id:2,level:55,hp:100}]};
const raw=sample(1544);
raw.raids={botsV:3,botsBoss:{r:17},bots:{r:Array.from({length:6},(_,i)=>({mons:[{bot:true,id:i+1,level:51+i,rank:i%3}]}))}};
raw.under={day:'day',sent:6,slots:[{bay:2,from:3,mons:[{uid:12},{uid:13},{uid:14}]}]};
const plain=pair[1].PCP.unpack(raw);
const trials=[];
for(const state of [raw,plain]){
  const packed=!!state.mz;
  function test(name,fn,mutate,valid,decode=false){
    const s=structuredClone(state);if(mutate)mutate(s);
    const text=JSON.stringify(s),read=()=>text;
    const inputs=pair.map(obj=>()=>obj[fn](read));
    const rows=[],results=inputs.map((apply,i)=>{
      const prev=pair[i].counts.rows,r=apply();
      rows.push(pair[i].counts.rows-prev);return r;
    });
    if(fn==='checkpoint'&&results[0]?.snap?.tower)results[0].snap.tower.runWeek=s.tower.run.week;
    assert.deepEqual(results[1],results[0],name+' page outcome');
    assert.ok(valid(results[1]),name+' expected action');
    if(packed){
      assert.equal(rows[0],1544);
      trials.push({name,inputs,rows,decode});
    }else assert.deepEqual(rows,[0,0]);
  }
  test('raid','raid',null,r=>r.length===4&&r[0].i===1&&r[3].l===54);
  test('different boss','raid',s=>s.raids.botsBoss.r++,r=>!r.length);
  test('wrong group','raid',s=>s.raids.bots.r.pop(),r=>!r.length);
  test('shiny bot','raid',s=>s.raids.bots.r[1].mons[0].shiny=true,r=>!r.length);
  test('dispatch','ug',null,r=>r===true);
  test('changed owner','ug',s=>s.trainer.since++,r=>r===false);
  test('new day','ug',s=>s.under.day='other',r=>r===false);
  test('different order','ug',s=>s.under.slots[0].mons.reverse(),r=>r===false);
  test('stale dispatch','ug',s=>s.under.sent--,r=>r===false);
  const guest=s=>Object.assign(s.under.slots[0],{fb:.05,mons:[{uid:12},{uid:13},{uid:'f:a:b',id:30,lent:{from:'a',u:'b'}}]});
  test('friend','borrowed',guest,r=>r===true);
  test('different bonus','borrowed',s=>guest(s).fb=.04,r=>typeof r==='string'&&r.includes('好友加成'));
  test('no tower','checkpoint',null,r=>r.error==='no-run');
  test('broken tower','checkpoint',s=>s.tower={run:{...run,floor:0}},r=>r.error==='checkpoint');
  const old=structuredClone(state);old.tower={run:{...run,week:new Date(Date.parse(run.week)-604800000).toISOString().slice(0,10)}};
  const stale=JSON.stringify(old),prev=pair[1].counts.rows;
  assert.deepEqual(pair[1].checkpoint(()=>stale),{live:null,snap:null,error:'no-run'});
  assert.equal(pair[1].counts.rows,prev,'old week must not decode the box');
  test('valid tower','checkpoint',s=>s.tower={run},r=>!r.error&&r.live.run.floor===12&&r.snap.mons.length>=1544,true);
  test('active tower','checkpoint',s=>{s.tower={run};s.adv.tower={};s.adv.nodes[0].tower=12},r=>r.live?.mode==='active',true);
  test('different tower owner','checkpoint',s=>{s.tower={run};s.trainer.id++},r=>r.error==='owner');
}
for(const name of ['raid','dispatch','no tower','valid tower']){
  const {inputs,rows}=trials.find(q=>q.name===name);
  const times=[[],[]];
  for(let i=0;i<17;i++)for(const k of i%2?[0,1]:[1,0]){
    const t=performance.now();inputs[k]();if(i>1)times[k].push(performance.now()-t);
  }
  console.log(name,'rows',rows.join(' -> '),'ms',times.map(x=>x.sort((a,b)=>a-b)[7].toFixed(3)).join(' -> '));
}
for(const {name,rows,decode} of trials)assert.equal(rows[1],decode?1544:0,name+' decoded rows');
console.log('PASS',trials.length*2,'root-only and active request checks (both storage formats)');
