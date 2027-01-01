'use strict';
// Run before building with no arguments. Add --packaged to check the three
// actual release files against both unencoded tables and the engine sources.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const vm=require('node:vm'),crypto=require('node:crypto'),cp=require('node:child_process'),zlib=require('node:zlib');
const packedTables748=require('./size748-fixture.cjs');
const {packedTables765,userScript,packedScripts}=require('../scripts/classic-build.cjs');
const root=path.resolve(__dirname,'..'),chrome=path.join(root,'chrome');
const read=f=>fs.readFileSync(path.join(chrome,f),'utf8');
const sha=s=>crypto.createHash('sha256').update(s).digest('hex');
const files=new Map(fs.readdirSync(chrome,{recursive:true}).map(f=>f.replaceAll('\\','/'))
  .filter(f=>/\.(js|css|html|json|woff2)$/.test(f)).map(f=>[f,read(f)]));
const ug='data/ug.json',boss='data/boss.json',src=JSON.parse(read(ug)),bossJSON=JSON.parse(read(boss));
const packed=packedTables748(files),tables=packed.extensions;
const libraries=['core','combat-core569','engine-data570','calc','compute'].map(k=>k+'.js');
for(const [name,code] of [...files,['firefox.json',fs.readFileSync(path.join(root,'manifests/firefox-classic.json'),'utf8')]])
  if(name!=='action-guard569.js'&&/\.(js|html|json)$/.test(name))assert.ok(!code.includes('action-guard569.js'),name+' now needs this file');
const data=['moves','bloc','species'].map(k=>'data/'+k+'.json');
assert.equal(JSON.parse(tables[ug]).grid748,1);
assert.equal(JSON.parse(tables[boss]).cand.planes748,1);
const future=JSON.parse(read(boss));
future.cand[1][0][0]=1/3;
const newFiles=new Map(files).set(boss,JSON.stringify(future));
assert.equal(packedTables748(newFiles).extensions[boss],newFiles.get(boss),'never round future data');
function engine(assets){
  const env=vm.createContext({atob,btoa,performance,console,TextEncoder,TextDecoder});
  env.self=env;
  for(const f of libraries){
    let code=assets[f]??read(f);
    if(f==='calc.js')code=code.replace('G.PCC=C;','C.grid748=grid;C.decode748=decodeGrid748;C.decode765=decodeGrid765;G.PCC=C;');
    vm.runInContext(code,env,{filename:f});
  }
  return env;
}
function check(assets,label){
  const {PCC:C,PCJ:J}=engine(assets);
  const raw=JSON.parse(assets[ug]),d={ug:raw,boss:JSON.parse(assets[boss])};
  for(const f of data)d[path.basename(f,'.json')]=JSON.parse(assets[f]??read(f));
  C.validateCombat(d);
  const first=d.boss.cand;
  J.setData(d);C.setData(d);
  assert.equal(d.boss.cand,first,'no second decode');
  assert.equal(sha(JSON.stringify(d.boss)),sha(JSON.stringify(bossJSON)),'boss values, order and metadata');
  assert.equal(C.bossIdx(bossJSON.bosses[0]),0);
  assert.deepEqual(Array.from(C.theoBossIds(bossJSON.bosses[0],[1,2,3])),[1,2,3]);
  const restored=structuredClone(raw);
  delete restored.grid748;delete restored.grid765;
  let rows=0,bytes=0;
  for(const [area,biome] of Object.entries(src.biomes))for(const [id,base64] of Object.entries(biome.cand)){
    const expected=Buffer.from(base64,'base64'),grid=C.grid748(area,+id);
    if(raw.grid748||raw.grid765){
      const row=raw.grid765?C.decode765(raw.biomes[area].cand[id],raw.grid765):C.decode748(raw.biomes[area].cand[id],raw.Q.length);
      restored.biomes[area].cand[id]=Buffer.from(row).toString('base64');
    }
    assert.equal(C.grid748(area,+id),grid,'hot grid');
    const reference=Float32Array.from(expected,b=>(b-190)/20);
    assert.deepEqual(Buffer.from(grid.buffer),Buffer.from(reference.buffer),area+' #'+id);
    rows++;bytes+=grid.length;
  }
  assert.deepEqual(restored,src);
  const cold=C.grid748('dark',15);
  C.setTiers({client640:true});
  const modern=C.grid748('dark',15,1);
  assert.equal(modern.filled689,1,'0.6.40 synthesizes only needed strength rows');
  assert.equal(C.grid748('dark',15,2),modern);
  assert.equal(modern.filled689,3);
  assert.notEqual(cold,modern);
  C.setTiers({});
  assert.deepEqual(C.grid748('dark',15),cold,'back to previous client');
  const hot={...d,ug:src,boss:bossJSON};
  C.validateCombat(hot);J.setData(hot);
  assert.equal(hot.boss.cand,bossJSON.cand,'hot-update JSON stays unmodified');
  assert.deepEqual(C.grid748('dark',15),cold,'unencoded grid still works');
  console.log(label,rows,'rows',bytes,'underground bytes',Object.keys(first).length*bossJSON.bosses.length*2,'boss numbers');
}
check(tables,'extension');
const env=engine({}),C=env.PCC;
vm.runInContext('Uint8Array.fromBase64=undefined',env);
const fresh=JSON.parse(tables[boss]);
C.setData({boss:fresh});
assert.equal(sha(JSON.stringify(fresh)),sha(JSON.stringify(bossJSON)),'direct worker entry');
env.decodeBase64=text=>new Uint8Array(Buffer.from(text,'base64'));
vm.runInContext('Uint8Array.fromBase64=decodeBase64',env);
const typed=JSON.parse(tables[boss]);
C.setData({boss:typed});
assert.equal(sha(JSON.stringify(typed)),sha(JSON.stringify(bossJSON)),'typed base64 fast path');
for(const patch of [{planes748:2},{bytes:'AA=='},{ids:['__proto__'],bytes:'A'.repeat(8*bossJSON.bosses.length)},
  {ids:['1','1'],bytes:'A'.repeat(16*bossJSON.bosses.length)}]){
  const cand={...JSON.parse(tables[boss]).cand,...patch},bad={boss:{bosses:bossJSON.bosses,cand}};
  assert.throws(()=>C.setData(bad),/首领数据损坏/);
  assert.equal(bad.boss.cand,cand,'no partial decode on error');
}
assert.throws(()=>C.setData({ug:{grid748:2}}),/地下数据格式/);
assert.throws(()=>C.decode748('AQ==',10),/地下数据损坏/);
const active=packedTables765(files),activeTables=active.extensions,script=userScript(files,active);
const packaged=process.argv.includes('--packaged');
if(packaged){
  const scripts=packedScripts(files);
  const info=JSON.parse(fs.readFileSync(path.join(root,'version.json')));
  for(const [name,hash] of [['pcplanner-chrome.zip',info.sha256],['pcplanner-firefox-android-nightly.xpi',info.firefoxSha256]]){
    const file=path.join(root,name);
    assert.equal(sha(fs.readFileSync(file)),hash);
    const py='import sys,json,zipfile; z=zipfile.ZipFile(sys.argv[1]);assert "action-guard569.js" not in z.namelist();print(json.dumps({f:z.read(f).decode("utf8") for f in sys.argv[2:]}))';
    const assets=JSON.parse(cp.execFileSync(process.env.PYTHON||(process.platform==='win32'?'python':'python3'),
      ['-c',py,file,ug,boss,...data,...libraries],{windowsHide:true,maxBuffer:32<<20}));
    for(const f of [...data,...libraries])assert.equal(sha(assets[f]),sha(activeTables[f]??scripts.get(f)??read(f)),name+' '+f);
    for(const f of [ug,boss])assert.equal(sha(assets[f]),sha(activeTables[f]),name+' '+f);
    check(assets,name);
  }
  assert.equal(sha(fs.readFileSync(path.join(root,'pcplanner.user.js'))),info.userscriptSha256);
  assert.equal(sha(script),info.userscriptSha256);
}
const bundle=JSON.parse(zlib.gunzipSync(Buffer.from(script.match(/const compressed='([^']+)'/)[1],'base64')));
const start=script.indexOf('function decodeGrid765('),end=script.indexOf('const types={html:',start);
assert.ok(start>=0&&end>start);
vm.runInNewContext(script.slice(start,end),{files:bundle,btoa,atob});
assert.equal(sha(bundle[ug]),sha(read(ug)),'user-script restores exact source text');
assert.equal(sha(bundle[boss]),sha(activeTables[boss]));
check({[ug]:bundle[ug],[boss]:bundle[boss]},'userscript');
console.log('PASS SIZE748 raw, packed, cache, hot updates, 0.6.40, malformed or inexact data');
