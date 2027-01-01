'use strict';
// Run with --packaged to audit release bytes, including shared UTF-16 ranges.
const assert=require('node:assert/strict'),crypto=require('node:crypto'),cp=require('node:child_process');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),zlib=require('node:zlib');
if(!process.execArgv.includes('--expose-internals')){
  cp.execFileSync(process.execPath,['--expose-internals',__filename,...process.argv.slice(2)],{windowsHide:true,stdio:'inherit'});
  return;
}
const {parse}=require('internal/deps/acorn/acorn/dist/acorn');
const {packedScripts,userScript}=require('../scripts/classic-build.cjs');
const root=path.resolve(__dirname,'..'),chrome=path.join(root,'chrome');
const read=f=>fs.readFileSync(path.join(root,f),'utf8');
const files=new Map(fs.readdirSync(chrome,{recursive:true}).map(n=>n.replaceAll('\\','/'))
  .filter(n=>/\.(js|json|html|css|woff2)$/.test(n)).map(n=>[n,read('chrome/'+n)]));
const hash=s=>crypto.createHash('sha256').update(s).digest('hex');
const sample=[
  '#!/usr/bin/env node','// project header','"use strict";',
  '// line to remove','const path="https://host.test//items"; // inline',
  'const code=REGEX;', 'const raw=TEMPLATE','// literal','TEMPLATE;',
  '/*','// inside block','*/','const count=2;',
  '// a notice starts here','// Copyright 2027 Example','// legal terms','void 1;',
  '// SPDX-License-Identifier: MIT','// second line','void 2;',
  '  // 版权所有','  // 说明继续','void 3;','// @preserve keep','void 4;',
  '//@@PCP-AR-HELPERS-BEGIN','void 5;','// END generated','void 6;',
  'function asi(){return','\t// line to remove','  9}','asi();',
  '//! keep','//# sourceURL=panel.js'
].map(x=>x.replace('REGEX','/https?:\\/\\//').replace('TEMPLATE',String.fromCharCode(96)));
for(const eol of ['\n','\r\n','\u2028','\u2029']){
  const input=sample.join(eol),expected=sample.map(s=>s.includes('line to remove')?'':s).join(eol);
  const output=packedScripts([['fixture.js',input]]).get('fixture.js');
  assert.equal(output,expected);
  assert.equal(vm.runInNewContext(output),undefined,'return line break');
}
assert.throws(()=>packedScripts([['bad.js','let = ;']]),SyntaxError);

function signature(src,comments){
  const tokens=crypto.createHash('sha256');
  const tree=parse(src,{ecmaVersion:2024,onComment:comments,onToken(t){
    tokens.update(JSON.stringify([t.type.label,src.slice(t.start,t.end)]));
  }});
  const ast=JSON.stringify(tree,(key,v)=>key==='start'||key==='end'?undefined:typeof v==='bigint'?String(v):v);
  return [tokens.digest('hex'),hash(ast)];
}
const copies=packedScripts(files),expectedJS=[...files.keys()].filter(n=>n.endsWith('.js')&&n!=='action-guard569.js');
assert.deepEqual([...copies.keys()].sort(),expectedJS.sort());
let removed=0,saved=0;
for(const [name,text] of copies){
  const raw=files.get(name),notes=[];
  const before=signature(raw,notes);
  assert.deepEqual(signature(text,[]),before,name+' tokens and syntax tree');
  new vm.Script(text,{filename:name});
  const standalone=new Set(notes.filter(n=>n.type==='Line').map(n=>n.start));
  const lines=raw.split(/(\r\n|[\n\r\u2028\u2029])/),after=text.split(/(\r\n|[\n\r\u2028\u2029])/);
  assert.equal(lines.length,after.length,name+' line count');
  let pos=0;
  for(const [i,line] of lines.entries()){
    if(line!==after[i]){
      assert.equal(after[i],'',name+' changed nonempty line');
      assert.match(line,/^[ \t]*\/\//);
      assert.ok(standalone.has(pos+line.indexOf('//')),name+' changed a non-comment');
      removed++;
    }
    pos+=line.length;
  }
  saved+=Buffer.byteLength(raw)-Buffer.byteLength(text);
}
assert.ok(saved>0);
console.log('PASS',copies.size,'scripts, identical token streams, ASTs and line endings,',removed,'comments,',saved,'bytes');
const packaged=process.argv.includes('--packaged');
if(packaged){
  const py=[
    'import json,sys,zipfile,hashlib',
    'with zipfile.ZipFile(sys.argv[1]) as z:',
    '    assert z.testzip() is None',
    '    names=[n for n in z.namelist() if n.endswith(".js")]',
    '    assert len(names)==len(set(names))',
    '    print(json.dumps({n:hashlib.sha256(z.read(n)).hexdigest() for n in names}))'
  ].join('\n');
  for(const archive of ['pcplanner-chrome.zip','pcplanner-firefox-android-nightly.xpi']){
    const hashes=JSON.parse(cp.execFileSync(process.env.PYTHON||(process.platform==='win32'?'python':'python3'),
      ['-c',py,path.join(root,archive)],{windowsHide:true}));
    assert.deepEqual(Object.keys(hashes).sort(),expectedJS,archive);
    for(const [name,text] of copies)assert.equal(hashes[name],hash(text),archive+' '+name);
  }
  console.log('PASS both archive JS inventories and SHA-256');
}
const us=packaged?read('pcplanner.user.js'):userScript(files);
new vm.Script(us,{filename:'pcplanner.user.js'});
const assets=JSON.parse(zlib.gunzipSync(Buffer.from(us.match(/const compressed='([^']+)'/)[1],'base64')));
const content=JSON.parse(files.get('manifest.json')).content_scripts[0].js;
assert.deepEqual(content,JSON.parse(read('manifests/firefox-classic.json')).content_scripts[0].js);
assert.equal(content.length,new Set(content).size);
const game=content.indexOf('game.js');
assert.ok(content.indexOf('team-switch630.js')>=0&&game>content.indexOf('team-switch630.js'));
if(copies.has('game-control.js'))assert.equal(content[game-1],'game-control.js');
const local=name=>copies.get(name).replaceAll('globalThis.browser','browser').replaceAll('window.browser','browser')
  .replaceAll('globalThis.chrome','chrome').replaceAll('window.chrome','chrome');
const scope=us.split('function localCode600(){\n')[1].split('\n}\nlocalCode600();')[0];
const wanted='(function(browser,chrome,fetch,Worker){\n'+content.map(local).join('\n;\n')+
  '\n;(function(){\n'+local('compute.js')+'\n;'+local('bg.js')+'\n})();\n})(api,api,get,localWorker403);';
assert.equal(hash(scope),hash(wanted),'all page scripts in manifest order');
const panel=files.get('planner.html');
const privateFiles=new Set(['bg.js','drive-auto.js','vault.js','drive.js','sync.js','recovery.js']);
const expectedAssets=expectedJS.filter(n=>!privateFiles.has(n)&&(!content.includes(n)||panel.includes('"'+n+'"')||['save-worker.js','farm-worker.js'].includes(n)));
assert.deepEqual(Object.keys(assets).filter(n=>n.endsWith('.js')).sort(),expectedAssets);
let shared=0,qualifiers=0;
for(const name of expectedAssets){
  let text=assets[name];
  const inScope=content.includes(name)||name==='compute.js';
  assert.equal(Array.isArray(text),inScope,name+' sharing');
  if(inScope){
    shared++;
    const [start,end,refs]=text;
    assert.ok(Number.isInteger(start)&&Number.isInteger(end)&&start>=0&&start<end&&end<=scope.length);
    text=scope.slice(start,end);
    assert.equal(hash(text),hash(local(name)),name+' page range');
    let last=-1;
    for(const [offset,prefix] of refs){
      assert.ok(Number.isInteger(offset)&&offset>last&&offset<text.length);
      assert.ok(prefix==='globalThis.'||prefix==='window.');
      assert.match(text.slice(offset),/^(?:browser|chrome)/);
      text=text.slice(0,offset)+prefix+text.slice(offset);
      last=offset;qualifiers++;
    }
  }
  assert.equal(hash(text),hash(copies.get(name)),name+' reconstructed content');
}
assert.ok(shared>0&&qualifiers>0);
console.log('PASS',content.length,'ordered content scripts,',expectedAssets.length,'assets,',shared,'shared,',qualifiers,'API prefixes restored');
