'use strict';
// Production worker → real content-script receiver, synthetic saves only.
const assert=require('node:assert/strict'),fs=require('node:fs'),cp=require('node:child_process');
const {make,sample,series,packet,sources,now,data}=require('./worker547.bench.cjs');
const previous=process.env.BASELINE639||'317827da';
sources[0]=['core','calc','save-worker'].map(name=>cp.execFileSync('git',['show',previous+':chrome/'+name+'.js'],{encoding:'utf8',maxBuffer:16<<20}));
const games=[cp.execFileSync('git',['show',previous+':chrome/game.js'],{encoding:'utf8',maxBuffer:16<<20}),fs.readFileSync('chrome/game.js','utf8')];
assert.ok(games[1].includes('blocks639:true'));
// Each wire format is paired with its own receiver. Old workers could send
// a level reference across a player switch, which the new page rejects.
function receiver(build=1,game=games[build],core=sources[build][0]){
  const body=game.slice(game.indexOf('function saveResult(m){'),game.indexOf('function useSaveFallback()'));
  const realm={};
  new Function('self','globalThis','window',core)(realm,realm,realm);
  return new Function('CustomEvent','PCP',String.raw`
    let saveTimer97,saveBusy=true,savePending,saveCurrent,saveApplied=0,saveSequence=0,saveFallback=false,
      saveFailures20=0,saveError20='',failedRaw200,failCount200,paused=false,pureAFK=false,nightStats={},
      saveObject,saveSnapshot,saveReason,saveSig,saveCalcSig,saveWild,saveLv,saveLvObservation,quietTeam34,
      boxRevision522=0,lockBase=null,saveRaw,events=0,resync=0,feedBusy576=false,deferredSaveReady680=false;
    const globalThis={browser:{storage:{local:{set(){}}}}};
    const window={dispatchEvent:e=>{events++}},eggSource422=s=>s,undergroundSnap106=s=>({...s});
    const offerSave=(why,force)=>{if(why!=='resync'||!force)throw Error(why);resync++};
    ${body}
    return (m,late=0)=>{
      saveSequence=m.id+late;saveCurrent={id:m.id};saveBusy=true;
      if(m.delta)Object.freeze(m.delta);
      Object.freeze(m.snapshot);
      saveResult(Object.freeze(m));
      return {snap:saveSnapshot,saveObject,events,resync,boxRevision522,saveApplied,saveWild,saveLv,saveLvObservation,sig:saveSig,calc:saveCalcSig};
    };
  `)(class{},realm.PCP);
}
const live=msg=>({...msg,ref566:true,blocks639:true});
async function compare(){
  const w=make(1),old=make(0),apply=receiver(),compat=receiver(0);
  let state=sample(401),id=0,prevA=null,prevB=null,refs=0;
  async function step(extra={}){
    const msg=live(packet(state,++id,extra));
    const x=structuredClone(await old.run(msg));
    const y=structuredClone(await w.run(msg));
    assert.equal(y.type,'result',id+' '+y.message);
    if(y.delta?.dex639)refs++;
    assert.deepEqual(y.delta?.changes,x.delta?.changes,'changed rows #'+id);
    const {sig:a,calc:c,...before}=compat(x),{sig:b,calc:d,...after}=apply(y);
    assert.deepEqual(after,before,'full receipt #'+id);
    assert.equal(after.resync,0);
    assert.equal(b===prevB?.b,a===prevA?.a,'display identity #'+id);
    assert.equal(d===prevB?.d,c===prevA?.c,'calculation identity #'+id);
    prevA={a,c};prevB={b,d};
    if(!extra.lockOnly){
      const cold=await make(1).run({...msg,patch123:false});
      assert.ok(cold.signature===b&&cold.calcSignature===d,'cold vs incremental keys #'+id);
      assert.deepEqual(after.snap,cold.snapshot,'cold vs incremental snapshot #'+id);
    }
    return y;
  }
  await step();
  const m=state.mz.m;
  for(const k of [1,12,47,48,310,399,400,0,129]){
    m[k][3]+=.5;const y=await step();assert.equal(y.delta.changes.length,1);
    state.money++;state.stats.battles++;await step();
  }
  m[0][7].shiny=!m[0][7].shiny;m[1][1]=49301;m[55][7].fav=true;await step();
  m[55][0]=777;m[399][7].taste.up={atk:5};await step();
  m[7][7].ban=['a','b'];m[16][2]++;m[45][7].rank++;await step();
  state.under.slots[0].mons[0].level--;m[2][3]++;await step();
  state.candy.run.mons[0].src=8;m[17][3]++;await step();
  state.pension.mons[0].candy++;m[42][3]++;await step();
  state.team=[4,3,2,1,25,401];m[400][3]++;await step();
  state.link={to:'johto',side:1};await step();state.link.to='sinnoh';m[2][3]++;await step();delete state.link;
  state.mz.r.reverse();await step();state.mz.w.reverse();await step();
  m.reverse();await step();[m[2],m[3]]=[m[3],m[2]];await step();
  const saved=m[115];m[115]=[];await step();m[125][3]++;await step();m[115]=saved;await step();
  m.splice(35,1);await step();m.push([9001,23,66,5,0,0]);await step();
  state.dex[5][3]=100;assert.ok(!(await step()).delta?.dex639);
  state.dex[7][0]++;await step();
  state.trainer.id++;assert.ok(!(await step()).delta);
  state.trainer.since++;assert.ok(!(await step()).delta);
  await step({pageHour221:23});await step({device:'fixture2'});
  await step({lockOnly:true});await step({lockOnly:true,lockAck:id});await step();
  await step({ack123:0});await step({quiet110:true});await step({active:false});await step({patch123:false});
  state.mons=m.map(a=>({uid:a[0],id:a[1],level:a[2],xp:a[3]}));delete state.mz;delete state.fmt;
  await step();state.mons[20].xp++;await step();
  for(let j=0;j<40;j++){
    if(!j)state=sample(201);
    const k=j*37%state.mz.m.length;
    state.mz.m[k][3]+=j;
    if(j%6===0)state.mz.m[k][7].taste={up:{spd:j},h:'spa',n:j};
    if(j%9===0)state.mz.m.reverse();
    if(j%11===0)state.trainer.id++;
    await step();
  }
  assert.ok(refs>25);
  console.log('PASS',id,'full receipts, exact cold vs patched keys, 6.3.6 key change parity. Dex references',refs);
}
async function invalid(){
  const w=make(1),rows=series('mixed',2,1544);
  const a=structuredClone(await w.run(live(rows[0]))),b=structuredClone(await w.run(live(rows[1])));
  assert.ok(b.delta.dex639);
  for(const edit of [x=>x.delta.ref=777,x=>x.snapshot.seed.id++,x=>x.signature=[-1,5,'',''],x=>x.calcSignature=undefined]){
    const apply=receiver();apply(structuredClone(a));
    const bad=structuredClone(b);edit(bad);
    const result=apply(bad);
    assert.equal(result.resync,1);assert.equal(result.saveApplied,1);
    assert.deepEqual(result.snap.mons,a.snapshot.mons);
  }
  const apply=receiver();apply(a);assert.equal(apply(b,1).saveApplied,1);
  console.log('PASS frozen replies, late message, mismatched player, lost base and bad key → full resync');
}
const median=a=>a.slice().sort((a,b)=>a-b)[a.length>>1];
async function bench(){
  console.log('baseline',previous,'vs current. 31 updates after initial load. ms per update incl. structuredClone and receiver.');
  for(const count of [480,1544])for(const kind of ['still','stamp','wallet','front','mixed','tail','level']){
    const rows=series(kind==='level'?'wallet':kind,32,count).map((msg,i)=>{
      if(kind==='level'){const s=JSON.parse(msg.raw);s.mz.m[1][2]+=i;msg.raw=JSON.stringify(s)}
      return live(msg);
    });
    const stats=[];
    for(let n=0;n<2;n++){
      const w=make(n,true);let last=await w.run(rows[0]);const first={...w.counts};let size=0;
      for(const msg of rows.slice(1)){
        last=await w.run(msg);size+=Buffer.byteLength(JSON.stringify(last));
        assert.equal(last.type,'result',last.message);
      }
      const hashed=w.counts.hashed-first.hashed;
      if(n&&['mixed','front','level'].includes(kind))assert.ok(hashed>0&&hashed<=stats[0].hashed*.1);
      stats.push({hashed,bytes:Math.round(size/31),times:[],cold:[]});
    }
    for(let i=0;i<9;i++)for(const n of i%2?[0,1]:[1,0]){
      const w=make(n),apply=receiver(n),start=performance.now();
      apply(structuredClone(await w.run(rows[0])));
      const hot=performance.now();
      for(const msg of rows.slice(1))apply(structuredClone(await w.run(msg)));
      const t=performance.now();
      if(i>=2){stats[n].cold.push(hot-start);stats[n].times.push((t-hot)/31)}
    }
    const values=stats.map(q=>[q.hashed,q.bytes,+median(q.cold).toFixed(3),+median(q.times).toFixed(3)]);
    console.log(count,kind,'rows/bytes/cold/hot',values[0].join('/'),'->',values[1].join('/'));
  }
}
if(require.main===module)(async()=>{
  if(process.argv.includes('--bench'))return bench();
  await compare();await invalid();
})().catch(e=>{console.error(e.stack.slice(0,1250));process.exitCode=1});
module.exports={receiver,sources,games,data,now,series,live};
