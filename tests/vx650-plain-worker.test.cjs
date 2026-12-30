'use strict';
// The game can persist an ordinary mons array as well as a compressed mz.m.
// Compare what the page actually receives, including when a delta isn't safe.
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
process.env.BASELINE639=process.env.BASELINE650||'26450585';
const {receiver,sources,live}=require('./vx639-worker.test.cjs');
const {make,sample,packet}=require('./worker547.bench.cjs');
function plain(count){
  const s=sample(count),p={};
  new Function('self','globalThis',sources[1][0])(p,p);
  return p.PCP.unpack(s);
}
function rows650(kind,n=32,count=1544){
  const s=plain(count);
  return Array.from({length:n},(_,i)=>{
    s.updatedAt++;s.money++;s.stats.battles++;
    if(kind==='party'||kind==='battle')for(const u of s.team)s.mons[u-1].xp++;
    if(kind==='battle')s.adv.battle=i%2?{kind:'wild',enemies:[{id:4,hp:22}]}:null;
    if(kind==='front')s.mons[1].xp++;
    if(kind==='tail')s.mons.at(-1).xp++;
    if(kind==='level')s.mons[55].level++;
    return live(packet(s,i+1));
  });
}
async function measure(kind){
  const rows=rows650(kind),metrics=[];
  for(let build=0;build<2;build++){
    const w=make(build,true),apply=receiver(build);
    const first=apply(structuredClone(await w.run(rows[0]))),before={...w.counts};
    let bytes=0,sent=0;
    for(const row of rows.slice(1)){
      const r=await w.run(row);
      assert.equal(r.type,'result',r.message);
      bytes+=Buffer.byteLength(JSON.stringify(r));
      sent+=r.delta?r.delta.changes.length:r.snapshot.mons.length;
      const after=apply(structuredClone(r));
      assert.equal(after.resync,0);
      assert.equal(after.calc===first.calc,kind!=='level');
    }
    metrics.push({full:w.counts.big-before.big,hashed:w.counts.hashed-before.hashed,sent,bytes:Math.round(bytes/31)});
  }
  console.log(kind,JSON.stringify(metrics));
  if(kind!=='wallet'){
    assert.ok(metrics[0].full>=30);
    assert.equal(metrics[1].full,0,'do not parse the full box on ordinary XP changes');
    assert.ok(metrics[1].hashed<=metrics[0].hashed*.1,'rehash only changed blocks');
    assert.equal(metrics[1].sent,metrics[0].sent);
    assert.equal(metrics[1].bytes,metrics[0].bytes);
  }
}
async function continuity(){
  const w=[make(0),make(1)],apply=[receiver(0),receiver()];
  let s=plain(401),id=0;
  async function step(extra={}){
    const row=live(packet(s,++id,extra));
    const [old,now]=await Promise.all(w.map(async worker=>structuredClone(await worker.run(row))));
    assert.equal(now.type,'result',now.message);
    const a=apply[0](old),b=apply[1](now);
    assert.deepEqual(b,a,'page state '+id);
    assert.deepEqual(now.delta,old.delta,'same patch '+id);
    assert.equal(b.resync,0);
    if(!extra.lockOnly){
      const cold=await make(1).run({...row,patch123:false});
      assert.deepEqual(b.snap,cold.snapshot,'cold snapshot '+id);
      assert.equal(b.sig,cold.signature,'cold display '+id);
      assert.equal(b.calc,cold.calcSignature,'cold calculation '+id);
    }
    return now;
  }
  await step();
  const m=s.mons;
  for(const i of [0,11,12,23,24,25,398,400,175,399,355]){
    m[i].xp+=.5;m[i].nick='小"]\\,]}' + i;m[i].ban=['bad]','two'];
    const r=await step();
    assert.deepEqual(r.delta?.changes.map(x=>x[0]),[i]);
    s.money++;await step();
  }
  m[55].fav=true;m[0].shiny=true;m[1].id=49301;await step();
  m[55].uid=9999;m[399].taste.up={spd:8};await step();
  s.candy.run.mons[0].src=9;m[7].level++;await step();
  s.pension.mons[0].candy++;m[77].rank++;await step();
  s.under.slots[0].mons[0].level--;m[398].xp++;await step();
  s.link={to:'johto',side:1};await step();s.link.to='sinnoh';m[2].xp++;await step();delete s.link;
  s.team.reverse();m.reverse();await step();
  [m[12],m[56]]=[m[56],m[12]];await step();
  const held=m[22];m[22]={};await step();m[34].xp++;await step();m[22]=held;await step();
  m.splice(5,1);await step();m.push({id:19,uid:9876,level:88});await step();
  s.trainer.id++;m[4].xp++;assert.ok(!(await step()).delta);
  s.trainer.since++;await step();await step({lockOnly:true});await step({lockOnly:true,lockAck:id});
  await step();await step({ack123:0});await step({quiet110:true});await step({active:false});await step({patch123:false});
  s=sample(401);await step();s.mz.m[4][3]++;await step();s=plain(401);await step();s.mons[4].xp++;await step();
  console.log('PASS',id,'page receipts and independent full snapshots');
}
function parserCases(){
  const ctx={self:{PCP:{validTime435:x=>x}}};
  vm.runInNewContext(fs.readFileSync('chrome/save-worker.js','utf8').replace('return self.onmessage;','return parseBlocks174;'),ctx);
  const parse=ctx.self.__pcpCreateSaveProcessor(ctx.self),s=plain(117);
  let n=0;
  const check=raw=>{
    n++;let ref;
    try{ref=JSON.parse(raw)}catch{assert.throws(()=>parse(raw),{name:'SyntaxError'});return}
    assert.deepEqual(structuredClone(parse(raw)),ref,'JSON '+n);
  };
  for(let i=0;i<75;i++){
    const j=i*41%s.mons.length;s.mons[j].xp+=i;
    if(i%5===0)s.mons.reverse();
    if(i%8===0)s.mons.at(-1).note=['[]}','"\\',JSON.stringify(s.mons[2])];
    check(JSON.stringify(s));
  }
  const raw=JSON.stringify(s),needle=JSON.stringify(s.mons[10]);
  for(const x of ['null','{','[1,2]','"\\u0041"','"@pc174mons"',needle+','+needle,'{}']){
    check(raw.replace(needle,x));check(raw);
  }
  for(const x of ['"other":{"mons":[]},"mons":','"mons":[],"mons":','"m\\u006fns":','"mons": '])check(raw.replace('"mons":',x));
  check(raw.replace('"mons":','"other":{"mons":').slice(0,-1)+'}}');
  check(raw.slice(0,-3));check(raw);check(raw+'!');
  console.log('PASS',n,'ordinary, nested, invalid, reordered and escaped JSON');
}
async function bench(){
  const median=a=>+a.slice().sort((a,b)=>a-b)[a.length>>1].toFixed(3);
  for(const kind of ['wallet','front','party','tail','battle']){
    const rows=rows650(kind),stats=[0,1].map(()=>({cold:[],next:[],rest:[],cpu:0}));
    for(let i=0;i<11;i++)for(const build of i%2?[1,0]:[0,1]){
      const w=make(build),apply=receiver(build),sample=stats[build];
      const receive=async row=>{
        const r=apply(structuredClone(await w.run(row)));
        assert.equal(r.saveApplied,row.id);
      };
      const start=performance.now();
      await receive(rows[0]);const first=performance.now();
      await receive(rows[1]);const second=performance.now(),cpu=process.cpuUsage();
      for(let j=2;j<rows.length;j++)await receive(rows[j]);
      const end=performance.now(),used=process.cpuUsage(cpu);
      if(i<2)continue;
      sample.cold.push(first-start);sample.next.push(second-first);
      sample.rest.push((end-second)/(rows.length-2));
      sample.cpu+=used.user+used.system;
    }
    console.log(kind,'median ms cold / first change / later change, total CPU ms for 270 later changes',
      ...stats.map(s=>[median(s.cold),median(s.next),median(s.rest),s.cpu/1000].join('/')));
  }
}
if(require.main===module)(async()=>{
  if(process.argv.includes('--bench'))return bench();
  for(const kind of ['front','party','tail','level','wallet','battle'])await measure(kind);
  await continuity();parserCases();
})().catch(e=>{console.error(e.stack.slice(0,1200));process.exitCode=1});
module.exports={rows650};
