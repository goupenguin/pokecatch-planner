const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const load=file=>vm.runInThisContext(fs.readFileSync(`${__dirname}/${file}`,'utf8'),{filename:file,displayErrors:false});
global.self=global.window=global;
global.importScripts=load;
global.onmessage=null;
load('core.js');
load('giant.js');
const snap=PCP.slim(JSON.parse(fs.readFileSync(process.argv[2],'utf8')),{});
const mons=snap.mons.filter(mon=>mon.w==='box'||mon.w==='candy');
assert.equal(mons.length,PCGIANT_RANK.total);
assert.equal(PCGIANT.fingerprint(snap,mons.length),PCGIANT_RANK.signature);
mons[0].x++;
const signature=PCGIANT.fingerprint(snap,mons.length);
assert.notEqual(signature,PCGIANT_RANK.signature);
const expected=PCGIANT_RANK.rows.concat(PCGIANT_RANK.adjusted);
let done=false;
global.postMessage=rank=>{
  assert.equal(rank.signature,signature);
  const all=rank.rows.concat(rank.adjusted);
  assert.equal(all.length,expected.length);
  for(const row of all){
    const reference=expected.find(other=>other.index===row.index);
    for(const [field,value] of Object.entries(row))assert.equal(value,reference[field],`${row.index}: ${field}`);
  }
  if(!rank.pending){
    assert.deepEqual(rank.rows,PCGIANT_RANK.rows);
    assert.deepEqual(rank.adjusted,PCGIANT_RANK.adjusted);
    done=true;
  }
};
load('giant-worker.js');
onmessage({data:{...snap,mons,signature,wildN:snap.rst.battleWk,unlocked:snap.story.unlocked,badges:snap.story.badges}});
assert.ok(done);
