'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const {sample,packet,series,compare,make}=require('./worker547.bench.cjs');
function parser(){
  const ctx={self:{PCP:{validTime435:n=>n}}};
  const src=fs.readFileSync('chrome/save-worker.js','utf8');
  vm.runInNewContext(src.replace('return self.onmessage;','return parseBlocks174;'),ctx);
  return ctx.self.__pcpCreateSaveProcessor(ctx.self);
}
function parserCases(){
  const parse=parser();let n=0;
  const run=raw=>{
    n++;
    let want;try{want=JSON.parse(raw)}catch{assert.throws(()=>parse(raw),{name:'SyntaxError'});return}
    assert.deepEqual(structuredClone(parse(raw)),want,'parsed save '+n);
  };
  const s=sample(401);const rows=s.mz.m;
  for(const dictFirst of [false,true]){
    s.mz=dictFirst?{r:['kanto','johto'],w:['box'],dx:1,m:rows}:{m:rows,r:['kanto','johto'],w:['box'],dx:1};
    run(JSON.stringify(s));
    for(const i of [1,11,12,23,24,48,47,49,287,399,400,0]){
      rows[i][3]++;rows[i][7].nick=i%2?'a"b,c\\]},{"袖':'[23,35],":[3]';
      run(JSON.stringify(s));
    }
    const raw=JSON.stringify(s),needle=JSON.stringify(rows[48]);
    for(const value of ['[]','[1, [2,3]]','["a],[]}"]','0',needle+','+needle,needle+',','{','["\\u3043"]','["\\\\u0031"]','["@pc174dex"]']){
      run(raw.replace(needle,value));run(raw);
    }
    run(raw.replace('"mz":','"other":{"mz":').slice(0,-1)+'}}');
    run(raw.replace('"mz":','"mz":{"m":[]},"mz":'));
    run(raw.replace('"mz":','"m\\u007a":'));
    run(raw.replace('"mz":','"mz": '));
    run(raw.replace(needle,needle.slice(1)));
    run(raw.replace(needle,'null').replace(/.$/,'!'));
    run(raw.replace(needle,'[],[]').replace('"stats":','"other":"@pc174mz","stats":'));
    run(raw.replace('"mz":','"fake":{"mz":{}},"mz":'));
    run(raw);
    for(let j=0;j<120;j++){
      rows[(j*41)%rows.length][3]+=j;
      if(j%5===0)rows[rows.length-1][2]=99-j%12;
      if(j%9===0)rows[rows.length-6][7].nick=JSON.stringify(rows[35]);
      if(j%13===0)rows.reverse();
      if(j%19===0)s.mz.r.reverse();
      run(JSON.stringify(s));
    }
  }
  // A nested copy before the actual root list makes a textual anchor ambiguous.
  const twin=sample(122);
  twin.mz={nested:{m:structuredClone(twin.mz.m)},...twin.mz};
  for(let i=0;i<15;i++)run(JSON.stringify(twin));
  twin.mz.nested.m[119][3]++;
  run(JSON.stringify(twin));twin.mz.m[118][7].fav=true;run(JSON.stringify(twin));
  console.log('PASS ordinary, nested, escaped, reordered and malformed JSON',n);
}
async function continuity(){
  const s=sample(801),[a,b]=[0,1].map(i=>make(i));
  let id=0;
  async function run(extra={}){
    const data=packet(s,++id,extra);
    const x=structuredClone(await a.run(data)),y=structuredClone(await b.run(data));
    assert.deepEqual(y,x,'worker snapshot, signatures and acknowledgements '+id);
    assert.equal(y.type,'result',y.message);
    return y;
  }
  const m=s.mz.m;
  await run();m[799][3]++;const xp=await run();assert.equal(xp.delta.changes.length,1);
  assert.equal(xp.delta.changes[0][1].x,99);
  m[799][7].fav=true;await run();m[799][7].shiny=true;await run();
  m[640][1]=49301;await run();m[600][7].ban=['one','two'];await run();
  m[0][3]++;m[12][3]++;m[24][3]++;m[48][2]++;m[239][3]++;m[800][7].rank++;await run();
  s.candy.run.mons[0].src=790;await run();s.link={to:'johto',side:1};await run();
  s.money++;await run();s.link.to='sinnoh';await run();s.money++;await run();
  s.under.plates={ice:1};await run();s.pension.mons[0].mon.id=49302;await run();
  s.under.slots[0].mons[0].id=49305;await run();delete s.link;await run();
  for(const k of [0,63,64,127,128,192,768,800,320,798,799,643,436,796]){
    m[k][3]+=.5;await run();s.money++;await run();
  }
  s.pension.mons[0].candy++;await run();s.under.slots[0].mons[0].shiny=true;await run();
  s.mz.r.reverse();await run();m.reverse();await run();m.splice(30,1);await run();
  s.dex[2][2]=2;await run();s.trainer.id++;assert.ok((await run()).snapshot.mons);
  await run({lockOnly:true});await run({lockOnly:true,lockAck:id});await run();
  await run({quiet110:true});await run({ack123:0});
  console.log('PASS worker continuity',id);
}
(async()=>{
  parserCases();await continuity();
  // An XP-only update may reuse the form index. Colour, form, storage and
  // client changes must produce exactly the same pool as a fresh decode.
  const s=sample(801),w=make(1),row=s.mz.m[641];
  row[1]=49317;
  let id=0;
  for(const [client640,shiny] of [[true,true],[true,false],[true,false],[false,true],[true,true],[true,false]]){
    row[7].shiny=shiny;row[3]++;
    const data=packet(s,++id,{client640,blocks639:true});
    const warm=await w.run(data),cold=await make(1).run({...data,ack123:0});
    assert.deepEqual(warm.snapshot.under,cold.snapshot.under);
    assert.equal(warm.snapshot.under.plateAvailable441.includes('fairy'),client640&&shiny);
  }
  s.link={to:'johto',side:1};
  for(const [uid,region] of [[642,1],[642,0],[642,1],[1642,1]]){
    row[0]=uid;row[4]=region;
    const data=packet(s,++id,{client640:true,blocks639:true});
    const warm=await w.run(data),cold=await make(1).run({...data,ack123:0});
    assert.deepEqual(warm.snapshot.under.regionBlocked,cold.snapshot.under.regionBlocked);
    assert.equal(warm.snapshot.under.regionBlocked.includes(uid),region===1);
  }
  console.log('PASS plate ownership and regional availability across XP, colour, owner and version changes');
  for(const kind of ['front','tail','mixed']){
    const [old,now]=await compare(series(kind,16,800));
    if(kind!=='front'){
      assert(old.big>=16);
      assert.equal(now.big,1,'only the first load should parse the whole box');
      assert(now.decoded<old.decoded*.2);
      if(kind==='tail')assert(now.hashed>0&&now.hashed<old.hashed*.2);
    }else assert(now.decoded<=old.decoded);
  }
  console.log('PASS paired XP updates, changed rows and fallback');
})().catch(e=>{console.error(e.stack.slice(0,1100));process.exitCode=1});

