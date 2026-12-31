'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),zlib=require('node:zlib'),cp=require('node:child_process'),crypto=require('node:crypto'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..');
const read=p=>fs.readFileSync(path.join(root,p),'utf8');
const json=p=>JSON.parse(read(p));
const write=(p,s)=>fs.writeFileSync(path.join(root,p),s);
const put=(p,d)=>write(p,JSON.stringify(d,null,2)+'\n');
const sha=f=>crypto.createHash('sha256').update(fs.readFileSync(path.join(root,f))).digest('hex');
const url='https://raw.githubusercontent.com/goupenguin/pokecatch-planner/main/';
const chrome=json('chrome/manifest.json'),firefox=json('manifests/firefox-classic.json'),version=chrome.version;
const script='pcplanner.user.js',zip='pcplanner-chrome.zip',xpi='pcplanner-firefox-android-nightly.xpi';
const panel=read('chrome/planner.html');
const list=fs.readdirSync(path.join(root,'chrome'),{recursive:true}).map(p=>p.replaceAll('\\','/')).sort();
// Both distribution formats use the same encoder. Keep the editable and
// hot-update JSON in its original representation.
function packedTables748(files){
  const ug='data/ug.json',boss='data/boss.json',source=files.get(ug);
  const table=JSON.parse(source),levels=table.Q.length;
  assert.ok(levels>0&&!Object.hasOwn(table,'grid748'),'unexpected underground format');
  const grids=new Map();
  for(const biome of Object.values(table.biomes))for(const raw of Object.values(biome.cand)){
    const grid=Buffer.from(raw,'base64'),width=biome.wild.length+biome.guards.length;
    assert.ok(width*levels===grid.length&&grid.toString('base64')===raw,'invalid underground grid');
    // A first value and then adjacent Q differences, grouped by opponent.
    const delta=Buffer.allocUnsafe(grid.length);
    for(let x=0;x<width;x++)for(let i=x,j=x*levels;i<grid.length;i+=width,j++)
      delta[j]=grid[i]-(i<width?0:grid[i-width]);
    grids.set(raw,delta.toString('base64'));
  }
  const encoded=source.replace(/"([A-Za-z0-9+/]{80,}={0,2})"/g,(_,raw)=>{
    assert.ok(grids.has(raw),'unexpected value outside underground grids');
    return '"'+grids.get(raw)+'"';
  });
  const packed=JSON.parse(encoded);
  for(const [area,biome] of Object.entries(table.biomes))for(const [id,raw] of Object.entries(biome.cand))
    assert.equal(packed.biomes[area].cand[id],grids.get(raw),'underground row not encoded');
  const extensions={[ug]:encoded.replace('{','{"grid748":1,'),[boss]:packBoss748(files.get(boss))};
  return {extensions,encoded,levels};
}
function packBoss748(raw){
  const table=JSON.parse(raw),ids=Object.keys(table.cand),width=table.bosses.length,n=ids.length*width;
  // Split the two values per match into six byte planes. Never round a new
  // data format into this one: fall back to the original JSON if necessary.
  if(!n||n>1<<20)return raw;
  const buf=Buffer.allocUnsafe(n*6);
  for(let i=0;i<ids.length;i++){
    const row=table.cand[ids[i]];
    if(row.length!==width||!Number.isSafeInteger(+ids[i])||+ids[i]<=0||String(+ids[i])!==ids[i])return raw;
    for(let j=0;j<width;j++)for(let f=0;f<2;f++){
      if(row[j].length!==2)return raw;
      const v=row[j][f],scale=f?100:1e6,u=Math.round(v*scale),k=i*width+j+f*n*3;
      if(!Number.isSafeInteger(u)||u<0||u>0xffffff||!Object.is(u/scale,v))return raw;
      buf[k]=u;buf[k+n]=u>>>8;buf[k+n*2]=u>>>16;
    }
  }
  return JSON.stringify({...table,cand:{planes748:1,ids,bytes:buf.toString('base64')}});
}
function userScript(files,packed=packedTables748(files)){
  const content=chrome.content_scripts[0].js;
  // Keep static execution and the existing scope. For panel/worker copies record
  // UTF-16 source ranges and the API qualifiers removed only in the page realm.
  const shared=new Map();
  let scope='(function(browser,chrome,fetch,Worker){\n';
  function append(f){
    const start=scope.length,qualifiers=[];
    scope+=files.get(f).replace(/(?:globalThis|window)\.(?=browser|chrome)/g,(prefix,offset)=>{
      qualifiers.push([offset,prefix]);
      return '';
    });
    shared.set(f,[start,scope.length,qualifiers]);
  }
  for(const [i,f] of content.entries()){
    if(i)scope+='\n;\n';
    append(f);
  }
  scope+='\n;(function(){\n';
  append('compute.js');
  scope+='\n;';
  append('bg.js');
  scope+='\n})();\n})(api,api,get,localWorker403);';
  // Bundle only local panel code and data. Private relay enrollment stays extension-only.
  const pack={};
  for(const f of list){
    if(!/\.(png|html|css|json|js|woff2)$/.test(f)||['bg.js','drive-auto.js','vault.js','drive.js','backup.html','sync.js','manifest.json','away309.html','away309.js','away310.js','recovery.js'].includes(f))continue;
    if(content.includes(f)&&!panel.includes('"'+f+'"')&&!['save-worker.js','farm-worker.js'].includes(f))continue;
    pack[f]=shared.get(f)??(f.endsWith('.png')?fs.readFileSync(path.join(root,'chrome',f)).toString('base64'):files.get(f));
  }
  // Preserve the original grid JSON text in served user-script assets.
  // Insert the same static decoder that the extension uses on first access.
  const {levels,extensions,encoded}=packed;
  pack['data/ug.json']=encoded;
  pack['data/boss.json']=extensions['data/boss.json'];
  const decoder=files.get('calc.js').match(/function decodeGrid748\([\s\S]*?\n\}/)?.[0];
  assert.ok(decoder,'missing grid decoder');
  const bundle=zlib.gzipSync(JSON.stringify(pack),{level:9}).toString('base64');
  const src=read('scripts/classic-user.template.js').replace('__VERSION__',version).replace('__BUNDLE__',()=>bundle).replace('__GRID_LEVELS__',String(levels)).replace('__GRID_DECODER__',()=>decoder).replace('__AWAY_CONTROLLER__',()=>files.get('away310.js')).replace('__LOCAL_CODE__',()=>scope);
  return ["// ==UserScript==","// @name         Poke'Catch 规划器","// @namespace    https://pokecatch-online.app/","// @version      "+version,
    "// @description  "+chrome.description,"// @match        https://pokecatch-online.app/*","// @updateURL    "+url+script,
    "// @downloadURL  "+url+script,"// @grant        none","// @run-at       document-idle","// @noframes","// ==/UserScript==","",src].join('\n');
}
// Pin downloads only to a commit that already contains all three verified files.
// The metadata commit comes afterwards, avoiding a self-referential package.
function pinned431(info,pin,check){
  const previous=fs.existsSync(path.join(root,'version.json'))?json('version.json'):{};
  const same=['version','sha256','firefoxSha256','userscriptSha256'].every(k=>previous[k]===info[k]);
  const git=(...args)=>cp.execFileSync('git',args,{cwd:root,maxBuffer:32*1024*1024});
  const revision=pin?git('rev-parse','HEAD').toString().trim():same?previous.revision:undefined;
  if(revision===undefined)return;
  assert.match(revision,/^[a-f0-9]{40}$/);
  if(pin||check&&cp.spawnSync('git',['cat-file','-e',revision+'^{commit}'],{cwd:root}).status===0){
    for(const f of [zip,xpi,script]){
      assert.ok(git('show',revision+':'+f).equals(fs.readFileSync(path.join(root,f))),'package differs from '+revision+':'+f);
    }
  }
  info.revision=revision;
  const fixed=url.replace('/main/','/'+revision+'/');
  Object.assign(info,{zip:fixed+zip,xpi:fixed+xpi,userscript:fixed+script});
}
function run(check,pin=false){
  if(!check)require('./combat-table432.cjs')();
  assert.match(version,/^\d+\.\d+\.\d+$/);assert.equal(firefox.version,version);
  assert.deepEqual(chrome.content_scripts,firefox.content_scripts);
  // Git normalizes these sources on checkout. Catch a byte mismatch
  // before producing a release that cannot be verified on a fresh branch.
  const files=new Map(),tables=new Map();
  for(const f of list){
    if(!/\.(?:js|css|html|json|woff2)$/.test(f))continue;
    const source=f==='planner.html'?panel:read('chrome/'+f);
    files.set(f,source);
    if(!f.endsWith('.woff2'))assert.ok(!source.includes('\r\n'),f+' must use LF before packaging');
    if(f.endsWith('.js'))new vm.Script(source,{filename:f});
    if(f.endsWith('.json'))tables.set(f,JSON.parse(source));
  }
  require('./data445.cjs')(tables,files);
  const latest=files.get('app.js').match(/const plannerNotes=\[\s*\['([^']+)'/)?.[1];
  assert.equal(latest,version,'home release notes must match the installed package');
  for(const m of panel.matchAll(/(?:src|href)="([\w./-]+)"/g))assert.ok(list.includes(m[1]),m[1]);
  const packed=packedTables748(files);
  const source=userScript(files,packed);new vm.Script(source,{filename:script});
  cp.execFileSync(process.env.PYTHON||(process.platform==='win32'?'python':'python3'),['scripts/classic-pack.py',...check?['--check']:[]],
    {cwd:root,stdio:'inherit',windowsHide:true,env:{...process.env,PCP_NODE:process.execPath}});
  if(!check)write(script,source);
  assert.equal(read(script)===source,true,'stale userscript');
  // 6.5.35 already reads only the first 112 characters of summary. A new
  // panel cannot tell that installed copy how to move to the other ID.
  const migration='安卓 6.5.37 及更早版本先导出配置、停用旧版。Nightly 设置 → 从文件安装扩展，选新 .xpi，刷新游戏再导入。找不到入口，到「关于 Firefox Nightly」连点徽标 7 次再返回设置。';
  const info={version,summary:migration+chrome.description,releaseNotes:chrome.description,sha256:sha(zip),firefoxSha256:sha(xpi),userscriptSha256:sha(script),zip:url+zip,xpi:url+xpi,userscript:url+script};
  pinned431(info,pin,check);
  if(process.argv.includes('--require-pin'))assert.ok(info.revision,'commit verified packages and run node scripts/classic-build.cjs --pin');
  if(pin)put('version.json',info);
  const updates=json('updates.json'),id=firefox.browser_specific_settings.gecko.id,records=updates.addons[id].updates;
  const entry={version,update_link:url+xpi,update_hash:'sha256:'+info.firefoxSha256};
  // Legacy copies require Firefox >=115. Keep their in-app download notice,
  // but don't offer Gecko a cross-ID package as an automatic update.
  const notice={...entry,applications:{gecko:{strict_max_version:'114.*'}}};
  if(!check){
    put('version.json',info);put('firefox-version.json',{version});
    updates.addons[id].updates=records.filter(x=>x.version!==version).concat(entry);
    for(const [aid,block] of Object.entries(updates.addons)){
      if(aid!==id&&block&&Array.isArray(block.updates))block.updates=[notice];
    }
    put('updates.json',updates);
  }
  assert.deepEqual(json('version.json'),info);
  assert.equal(json('firefox-version.json').version,version);
  const savedUpdates=json('updates.json');
  assert.deepEqual(savedUpdates.addons[id].updates.at(-1),entry);
  for(const [aid,block] of Object.entries(savedUpdates.addons)){
    if(aid!==id&&block&&Array.isArray(block.updates))assert.deepEqual(block.updates.at(-1),notice);
  }
  assert.ok(!/localStorage\s*\.\s*setItem\s*\(\s*['"]gachamon-save-v1['"]/.test(source));
  assert.ok(!/(?:pcp-qa-save|[A-Za-z]:\\\\Users\\\\|[a-z0-9._+-]@[\w.-]+\.[a-z]{2,})/i.test(source));
  const privacyFindings=require('./privacy-guard.cjs').checkRepo(root);
  assert.equal(privacyFindings.length,0,'privacy-guard failed: '+privacyFindings.slice(0,5).map(x=>x.rule+'@'+x.file+':'+x.line).join(', '));
  console.log('Classic release',version,'verified',info.sha256.slice(0,12),info.firefoxSha256.slice(0,12),info.userscriptSha256.slice(0,12));
}
module.exports=run;
module.exports.userScript=userScript;
module.exports.packedTables748=packedTables748;
if(require.main===module){
  if(process.argv.includes('--tables-only')){
    const files=new Map(['data/ug.json','data/boss.json'].map(f=>[f,read('chrome/'+f)]));
    process.stdout.write(JSON.stringify(packedTables748(files).extensions));
  }else run(process.argv.includes('--check')||process.argv.includes('--pin'),process.argv.includes('--pin'));
}
