'use strict';
// Standalone verification for SIZE765 lossless table encoding and deterministic optimal DEFLATE.
// Run with no arguments for unit/in-memory checks; add --packaged to verify all three release artifacts.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const vm=require('node:vm'),crypto=require('node:crypto'),cp=require('node:child_process'),zlib=require('node:zlib');
const packedTables748=require('./size748-fixture.cjs');
const {packedTables765,userScript,packedScripts}=require('../scripts/classic-build.cjs');
const {deflateRawOptimal,gzipOptimal,crc32}=require('../scripts/deflate765.cjs');

const root=path.resolve(__dirname,'..'),chrome=path.join(root,'chrome');
const read=f=>fs.readFileSync(path.join(chrome,f),'utf8');
const sha=s=>crypto.createHash('sha256').update(s).digest('hex');
const pyExe=process.env.PYTHON||(process.platform==='win32'?'python':'python3');

// 1. Unit tests for deflate765.cjs: edge cases, determinism, losslessness, <= zlib-9
{
  const samples=[
    ['empty',Buffer.alloc(0)],
    ['tiny',Buffer.from('hello world')],
    ['rle',Buffer.alloc(200000,0x41)],
    ['random',crypto.createHash('sha512').update('seed765').digest()],
    ['json-like',Buffer.from(JSON.stringify(Array.from({length:4000},(_,i)=>({id:i,t:['fire','water'][i&1],v:(i*37)%251}))))],
    ['large-multi-chunk',Buffer.concat([
      fs.readFileSync(path.join(chrome,'data','bloc.json')),
      fs.readFileSync(path.join(chrome,'data','wild.json'))
    ])]
  ];
  for(const [label,buf] of samples){
    const a=deflateRawOptimal(buf);
    const b=deflateRawOptimal(buf);
    const z9=zlib.deflateRawSync(buf,{level:9});
    assert.ok(a.equals(b),label+' must be deterministic');
    assert.ok(a.length<=z9.length,label+' optimal must not exceed zlib-9');
    assert.ok(zlib.inflateRawSync(a).equals(buf),label+' inflate mismatch');
    const g1=gzipOptimal(buf),g2=gzipOptimal(buf);
    assert.ok(g1.equals(g2),label+' gzip must be deterministic');
    assert.ok(zlib.gunzipSync(g1).equals(buf),label+' gunzip mismatch');
    if(typeof zlib.crc32==='function')assert.equal(crc32(buf),zlib.crc32(buf)>>>0,label+' crc32');
  }
  console.log('PASS 1/5 deflate765 deterministic, lossless and <= zlib-9 across edge & multi-chunk inputs');
}

const files=new Map(fs.readdirSync(chrome,{recursive:true}).map(f=>f.replaceAll('\\','/'))
  .filter(f=>/\.(js|css|html|json|woff2)$/.test(f)).map(f=>[f,read(f)]));
const ug='data/ug.json',boss='data/boss.json',src=JSON.parse(read(ug)),bossJSON=JSON.parse(read(boss));
const packed748=packedTables748(files),packed765=packedTables765(files),tables=packed765.extensions;
const libraries=['core','combat-core569','engine-data570','calc','compute'].map(k=>k+'.js');
const data=['moves','bloc','species'].map(k=>'data/'+k+'.json');

// 2. Verify SIZE765 table format, fallback safety, and exact lossless round-trip
assert.ok(Array.isArray(JSON.parse(tables[ug]).grid765));
assert.equal(JSON.parse(tables[ug]).grid765.length,src.Q.length+2);
assert.equal(JSON.parse(tables[boss]).cand.planes765,1);

// Never round inexact future boss data; fall back safely
const inexact=JSON.parse(read(boss));
inexact.cand[1][0][0]=1/3;
const inexactFiles=new Map(files).set(boss,JSON.stringify(inexact));
assert.equal(packedTables765(inexactFiles).extensions[boss],inexactFiles.get(boss),'never round inexact future boss data');

// Out-of-base91-range but exact 24-bit value must use original lossless JSON
const huge=JSON.parse(read(boss));
huge.cand[1][0][0]=1.0; // 1_000_000 >= 91^3 (753,571), still < 2^24
const hugeFiles=new Map(files).set(boss,JSON.stringify(huge));
assert.equal(packedTables765(hugeFiles).extensions[boss],hugeFiles.get(boss),'preserve exact values outside 91^3');

function engine(assets){
  const env=vm.createContext({atob,btoa,performance,console,TextEncoder,TextDecoder});
  env.self=env;
  for(const f of libraries){
    let code=assets[f]??read(f);
    if(f==='calc.js')code=code.replace('G.PCC=C;','C.grid748=grid;C.decode765=decodeGrid765;G.PCC=C;');
    vm.runInContext(code,env,{filename:f});
  }
  return env;
}

function checkTables(assets,label){
  const {PCC:C,PCJ:J}=engine(assets);
  const raw=JSON.parse(assets[ug]),d={ug:raw,boss:JSON.parse(assets[boss])};
  for(const f of data)d[path.basename(f,'.json')]=JSON.parse(assets[f]??read(f));
  C.validateCombat(d);
  const first=d.boss.cand;
  J.setData(d);C.setData(d);
  assert.equal(d.boss.cand,first,'no second decode');
  assert.equal(sha(JSON.stringify(d.boss)),sha(JSON.stringify(bossJSON)),'boss values, key order and metadata');
  const restored=structuredClone(raw);
  delete restored.grid765;
  let rows=0,bytes=0;
  for(const [area,biome] of Object.entries(src.biomes))for(const [id,base64] of Object.entries(biome.cand)){
    const expected=Buffer.from(base64,'base64'),grid=C.grid748(area,+id);
    if(raw.grid765){
      const row=C.decode765(raw.biomes[area].cand[id],raw.grid765);
      restored.biomes[area].cand[id]=Buffer.from(row).toString('base64');
    }
    const reference=Float32Array.from(expected,b=>(b-190)/20);
    assert.deepEqual(Buffer.from(grid.buffer),Buffer.from(reference.buffer),area+' #'+id);
    rows++;bytes+=grid.length;
  }
  assert.deepEqual(restored,src);
  // 0.6.40 synthesis & unencoded hot-update JSON both still work
  const cold=C.grid748('dark',15);
  C.setTiers({client640:true});
  const modern=C.grid748('dark',15,1);
  assert.equal(modern.filled689,1);
  assert.notEqual(cold,modern);
  C.setTiers({});
  assert.deepEqual(C.grid748('dark',15),cold);
  const hot={...d,ug:src,boss:bossJSON};
  C.validateCombat(hot);J.setData(hot);
  assert.equal(hot.boss.cand,bossJSON.cand);
  console.log('PASS 2/5',label,rows,'rows',bytes,'ug bytes',Object.keys(first).length*bossJSON.bosses.length*2,'boss values exact');
}
checkTables(tables,'in-memory SIZE765');

// 3. Strict malformed-input rejection for grid765 & planes765
{
  const C=engine({}).PCC;
  const goodBoss=JSON.parse(tables[boss]);
  for(const patch of [
    {planes765:2},
    {d:'#'},
    {d:goodBoss.cand.d.slice(0,-1)+'\\'},
    {ids:['__proto__'],d:'#'.repeat(5*bossJSON.bosses.length),ex:[]},
    {ids:['1','1'],d:'#'.repeat(10*bossJSON.bosses.length),ex:[]},
    {ex:[...goodBoss.cand.ex,999900]},
    {ex:goodBoss.cand.ex.slice(0,-1)},
    {ex:[0,...goodBoss.cand.ex.slice(1)]},
    {ex:[0x1000000,...goodBoss.cand.ex.slice(1)]},
    {planes748:1}
  ]){
    const cand={...goodBoss.cand,...patch},bad={boss:{bosses:bossJSON.bosses,cand}};
    assert.throws(()=>C.setData(bad),/首领数据损坏/);
    assert.equal(bad.boss.cand,cand,'no partial boss decode on error');
  }
  for(const badUg of [
    {Q:[1,2],grid765:[6,255,0]},
    {Q:[1,2],grid765:[255,6,0,0]},
    {Q:[1,2],grid765:[6,255,0,1.5]},
    {Q:[1,2],grid765:'bad'},
    {Q:[1,2],grid765:[6,255,0,0],grid748:1},
    {Q:[1,2],grid765:[6,255,0,256]}
  ])assert.throws(()=>C.setData({ug:badUg}),/地下数据格式/);
  for(const badStr of ['no-bang','!\\','!~','!~~','!#'])
    assert.throws(()=>C.decode765(badStr,[6,255,0,-20]),/地下数据损坏/);
  console.log('PASS 3/5 malformed grid765 and planes765 inputs rejected cleanly without partial state');
}

// 4. Userscript determinism, lossless restoration, and compressed-size gain over SIZE748
{
  const s1=userScript(files,packed765),s2=userScript(files,packed765);
  assert.equal(s1,s2,'userScript must be deterministic');
  const b64=s1.match(/const compressed='([^']+)'/)[1];
  const bundle=JSON.parse(zlib.gunzipSync(Buffer.from(b64,'base64')));
  const start=s1.indexOf('function decodeGrid765('),end=s1.indexOf('const types={html:',start);
  assert.ok(start>=0&&end>start,'embedded decodeGrid765 block');
  vm.runInNewContext(s1.slice(start,end),{files:bundle,btoa,atob});
  assert.equal(sha(bundle[ug]),sha(read(ug)),'userscript restores exact ug.json text');
  assert.equal(sha(bundle[boss]),sha(tables[boss]));
  assert.equal(sha(bundle['data/bloc.json']),sha(tables['data/bloc.json']));
  checkTables({[ug]:bundle[ug],[boss]:bundle[boss]},'userscript SIZE765');

  const oldGzUg=zlib.deflateRawSync(Buffer.from(packed748.extensions[ug]),{level:9}).length;
  const newOptUg=deflateRawOptimal(Buffer.from(tables[ug])).length;
  const oldGzBoss=zlib.deflateRawSync(Buffer.from(packed748.extensions[boss]),{level:9}).length;
  const newOptBoss=deflateRawOptimal(Buffer.from(tables[boss])).length;
  assert.ok(newOptUg<oldGzUg,'underground table must shrink');
  assert.ok(newOptBoss<oldGzBoss,'boss table must shrink');
  console.log(`PASS 4/5 table gains over SIZE748: ug ${oldGzUg}->${newOptUg} (${newOptUg-oldGzUg}), boss ${oldGzBoss}->${newOptBoss} (${newOptBoss-oldGzBoss})`);
}

// 5. Optional --packaged verification of all three built release files
if(process.argv.includes('--packaged')){
  const scripts=packedScripts(files);
  const info=JSON.parse(fs.readFileSync(path.join(root,'version.json'),'utf8'));
  const expectedFiles=fs.readdirSync(chrome,{recursive:true}).map(f=>f.replaceAll('\\','/'))
    .filter(f=>/\.(json|css|js|html|png|woff2)$/.test(f)&&f!=='action-guard569.js').sort();
  for(const [name,hash,manifestPath] of [
    ['pcplanner-chrome.zip',info.sha256,path.join(chrome,'manifest.json')],
    ['pcplanner-firefox-android-nightly.xpi',info.firefoxSha256,path.join(root,'manifests','firefox-classic.json')]
  ]){
    const file=path.join(root,name);
    const buf=fs.readFileSync(file);
    assert.equal(sha(buf),hash,name+' sha256');
    const py=[
      'import sys,json,zipfile,hashlib',
      'z=zipfile.ZipFile(sys.argv[1],"r")',
      'assert z.testzip() is None',
      'out={n:hashlib.sha256(z.read(n)).hexdigest() for n in sorted(z.namelist())}',
      'print(json.dumps({"names":sorted(z.namelist()),"hashes":out,"ug":z.read("data/ug.json").decode("utf8"),"boss":z.read("data/boss.json").decode("utf8")}))'
    ].join(';');
    const res=JSON.parse(cp.execFileSync(pyExe,['-c',py,file],{windowsHide:true,maxBuffer:64<<20}));
    assert.deepEqual(res.names,expectedFiles,name+' file list');
    for(const rel of expectedFiles){
      const expectedBuf=rel==='manifest.json'?fs.readFileSync(manifestPath)
        :Object.hasOwn(tables,rel)?Buffer.from(tables[rel],'utf8')
        :rel.endsWith('.js')?Buffer.from(scripts.get(rel),'utf8')
        :fs.readFileSync(path.join(chrome,rel));
      assert.equal(res.hashes[rel],sha(expectedBuf),name+' content mismatch: '+rel);
    }
    checkTables({[ug]:res.ug,[boss]:res.boss},name);
  }
  const usBuf=fs.readFileSync(path.join(root,'pcplanner.user.js'));
  assert.equal(sha(usBuf),info.userscriptSha256,'userscript sha256');
  console.log('PASS 5/5 --packaged verified all 3 artifacts ('+expectedFiles.length+' entries per extension, content-equivalent + exact hashes)');
}else{
  console.log('PASS 5/5 (skipped --packaged; pass --packaged after build to verify release artifacts)');
}
