'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),cp=require('node:child_process'),crypto=require('node:crypto'),assert=require('node:assert/strict');
const {gzipOptimal}=require('./deflate765.cjs');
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
function encodeAscii91_765(bytes){
  let out='';
  for(let i=0;i<bytes.length;i++){
    const v=bytes[i];
    if(v<88)out+=String.fromCharCode(35+v+(v>=57?1:0));
    else{
      const r=v-88,hi=88+((r/91)|0),lo=r%91;
      out+=String.fromCharCode(35+hi+(hi>=57?1:0),35+lo+(lo>=57?1:0));
    }
  }
  return out;
}
function packBoss765(raw){
  const table=JSON.parse(raw),ids=Object.keys(table.cand),width=table.bosses.length,n=ids.length*width;
  if(!n||n>1<<20)return raw;
  const sums=new Map();
  for(const id of ids){
    const row=table.cand[id];
    if(row.length!==width||!Number.isSafeInteger(+id)||+id<=0||String(+id)!==id)return raw;
    let s=0;
    for(let j=0;j<width;j++){
      if(row[j].length!==2)return raw;
      s+=row[j][0];
    }
    sums.set(id,s);
  }
  const sortedIds=[...ids].sort((a,b)=>sums.get(a)-sums.get(b)||(+a-+b));
  const B=91,B2=8281,B3=753571,SENT=8280;
  const planes=Array.from({length:5},()=>new Uint8Array(n)),extra=[];
  for(let i=0;i<sortedIds.length;i++){
    const row=table.cand[sortedIds[i]];
    for(let j=0;j<width;j++){
      const k=i*width+j,v0=row[j][0],u0=Math.round(v0*1e6),v1=row[j][1],u1=Math.round(v1*100);
      if(!Number.isSafeInteger(u0)||u0<0||u0>=B3||!Object.is(u0/1e6,v0))return raw;
      if(!Number.isSafeInteger(u1)||u1<0||u1>0xffffff||!Object.is(u1/100,v1))return raw;
      planes[0][k]=u0%B;planes[1][k]=((u0/B)|0)%B;planes[2][k]=(u0/B2)|0;
      let e1=u1;
      if(u1>=SENT){e1=SENT;extra.push(u1)}
      planes[3][k]=e1%B;planes[4][k]=(e1/B)|0;
    }
  }
  const chunks=planes.map(arr=>{
    let s='';
    for(let i=0;i<arr.length;i++){const v=arr[i];s+=String.fromCharCode(35+v+(v>=57?1:0))}
    return s;
  });
  return JSON.stringify({...table,cand:{planes765:1,ids:sortedIds,d:chunks.join(''),ex:extra}});
}
// In each form, many target types use exactly the same level/move pairs.
// Refer only to a complete earlier entry in that row. Keep future formats raw.
function packBloc(raw){
  const table=JSON.parse(raw),{best,tk,sp,moves}=table;
  if(!best||!Array.isArray(tk)||!tk.length||!sp||!Array.isArray(moves)||'bestRefs879' in table)return raw;
  if(Object.keys(best).length!==Object.keys(sp).length)return raw;
  const compact={};
  for(const [id,row] of Object.entries(best)){
    if(!Object.hasOwn(sp,id)||!Array.isArray(row)||row.length!==tk.length||!Number.isSafeInteger(+id)||String(+id)!==id)return raw;
    const seen=new Map(),next=[];
    for(const pairs of row){
      if(!Array.isArray(pairs)||!pairs.length||pairs.length%2)return raw;
      for(let i=0;i<pairs.length;i+=2){
        if(!Number.isSafeInteger(pairs[i])||pairs[i]<0||i&&pairs[i]<=pairs[i-2]||
           !Number.isSafeInteger(pairs[i+1])||!moves[pairs[i+1]])return raw;
      }
      const key=JSON.stringify(pairs);
      if(!seen.has(key)){seen.set(key,next.length);next.push(pairs)}
      else next.push(seen.get(key));
    }
    compact[id]=next;
  }
  const packed=JSON.stringify({...table,best:compact,bestRefs879:1});
  return packed.length<raw.length?packed:raw;
}
function packedTables765(files){
  const ug='data/ug.json',boss='data/boss.json',source=files.get(ug);
  const table=JSON.parse(source),levels=table.Q.length;
  assert.ok(levels>0&&!Object.hasOwn(table,'grid748')&&!Object.hasOwn(table,'grid765'),'unexpected underground format');
  let lo=255,hi=0;
  const rows=[];
  for(const biome of Object.values(table.biomes)){
    const width=biome.wild.length+biome.guards.length;
    for(const raw of Object.values(biome.cand)){
      const grid=Buffer.from(raw,'base64');
      assert.ok(width*levels===grid.length&&grid.toString('base64')===raw,'invalid underground grid');
      for(let i=0;i<grid.length;i++){if(grid[i]<lo)lo=grid[i];if(grid[i]>hi)hi=grid[i]}
      rows.push({raw,grid,width});
    }
  }
  const steps=new Array(levels).fill(0);
  for(let q=1;q<levels;q++){
    const counts=new Int32Array(511);
    for(const {grid,width} of rows)for(let x=0;x<width;x++){
      const a=grid[(q-1)*width+x],b=grid[q*width+x];
      if(a>lo&&a<hi&&b>lo&&b<hi)counts[b-a+255]++;
    }
    let bestD=0,bestC=-1;
    for(let d=0;d<511;d++)if(counts[d]>bestC){bestC=counts[d];bestD=d-255}
    steps[q]=bestD;
  }
  const cfg=[lo,hi,...steps],grids=new Map();
  for(const {raw,grid,width} of rows){
    const zz=new Uint8Array(grid.length);
    for(let x=0;x<width;x++){
      let prev=hi;
      for(let q=0;q<levels;q++){
        const v=grid[q*width+x];
        let pred;
        if(q===0)pred=hi;
        else if(prev===hi||prev===lo)pred=prev;
        else{pred=prev+steps[q];if(pred<lo)pred=lo;else if(pred>hi)pred=hi}
        const d=(v-pred)&255;
        zz[x*levels+q]=d<128?(d<<1):(((256-d)<<1)-1);
        prev=v;
      }
    }
    const enc='!'+encodeAscii91_765(zz);
    assert.ok(enc.length>=81&&/^![\x23-\x5b\x5d-\x7e]+$/.test(enc),'invalid encoded underground grid');
    grids.set(raw,enc);
  }
  const encoded=source.replace(/"([A-Za-z0-9+/]{80,}={0,2})"/g,(_,raw)=>{
    assert.ok(grids.has(raw),'unexpected value outside underground grids');
    return '"'+grids.get(raw)+'"';
  });
  const packed=JSON.parse(encoded);
  for(const [area,biome] of Object.entries(table.biomes))for(const [id,raw] of Object.entries(biome.cand))
    assert.equal(packed.biomes[area].cand[id],grids.get(raw),'underground row not encoded');
  // Ensure the userscript regex matches only the encoded grid values.
  let matched=0;
  const encodedValues=new Set(grids.values());
  for(const m of encoded.matchAll(/"(![\x23-\x5b\x5d-\x7e]{80,})"/g)){
    assert.ok(encodedValues.has(m[1]),'unexpected long string in underground table');
    matched++;
  }
  assert.equal(matched,rows.length,'underground regex match count mismatch');
  const extensions={[ug]:encoded.replace('{','{"grid765":'+JSON.stringify(cfg)+','),[boss]:packBoss765(files.get(boss))};
  if(files.has('data/bloc.json'))extensions['data/bloc.json']=packBloc(files.get('data/bloc.json'));
  return {extensions,encoded,levels,cfg765:cfg};
}
function serializePack765(pack){
  const keys=Object.keys(pack).sort((a,b)=>{
    const ea=a.split('.').pop(),eb=b.split('.').pop();
    return ea!==eb?(ea<eb?-1:1):(a<b?-1:a>b?1:0);
  });
  const parts=['{'],splits=[];
  let bytePos=1;
  for(let i=0;i<keys.length;i++){
    const k=keys[i],chunk=(i?',':'')+JSON.stringify(k)+':'+JSON.stringify(pack[k]);
    const blen=Buffer.byteLength(chunk,'utf8');
    if(blen>=24576){
      if(bytePos>1)splits.push(bytePos);
      splits.push(bytePos+blen);
    }
    parts.push(chunk);
    bytePos+=blen;
  }
  parts.push('}');
  return {buf:Buffer.from(parts.join(''),'utf8'),splits};
}
// Work only in gaps between parser tokens. A multiline template, regexp,
// string or legal notice must keep every byte. Preserve all line breaks
// including those after return/throw and before ++/-- (automatic semicolons).
function scriptCopy(source,parse){
  const notes=[],spans=[];
  const ast=parse(source,{ecmaVersion:2024,sourceType:'script',
    onToken(t){spans.push(t)},
    onComment(block,value,start,end){
      const c={block,value,start,end,comment:true};notes.push(c);spans.push(c);
    }});
  const first=ast.body[0]?.start??source.length;
  const keep=/^\s*[@!#=]|copyright|licen[cs]e|spdx|©|版权|授权|许可|著作权|all rights reserved|@preserve|\b(?:BEGIN|END)\b/i;
  for(let i=0,j;i<notes.length;i=j){
    // A legal notice or directive can cover adjacent lines.
    for(j=i+1;j<notes.length&&/^\s*$/.test(source.slice(notes[j-1].end,notes[j].start));j++);
    if(notes[i].start<first||notes.slice(i,j).some(c=>keep.test(c.value)))continue;
    for(let k=i;k<j;k++)if(!notes[k].block&&source.startsWith('//',notes[k].start))notes[k].omit=true;
  }
  const out=[];
  let from=0,previous;
  for(const span of spans){
    const {start,end}=span;
    assert.ok(start>=from,'overlapping script tokens');
    let gap=source.slice(from,start);
    if(start>=first&&!previous?.comment&&!span.comment){
      // Only punctuation which cannot merge with another lexical token.
      if(/[\r\n\u2028\u2029]/.test(gap))gap=gap.replace(/[ \t]+/g,'');
      else if(gap&&(/[(){}[\],;:]/.test(source[from-1])||/[(){}[\],;:]/.test(source[start])))gap='';
    }
    if(span.omit)gap=gap.replace(/[ \t]+$/,'');
    out.push(gap);
    if(!span.omit)out.push(source.slice(start,end));
    from=end;previous=span;
  }
  return out.join('')+source.slice(from);
}
function packedScripts(files){
  const scripts=[...files].filter(([f])=>f.endsWith('.js')&&f!=='action-guard569.js');
  // Use the parser shipped with Node in a build-only process. No npm install,
  // network request or parser in the distributed files.
  if(!process.execArgv.includes('--expose-internals')){
    const data=cp.execFileSync(process.execPath,['--expose-internals',__filename,'--script-copies'],
      {input:JSON.stringify(scripts),windowsHide:true,maxBuffer:64<<20});
    return new Map(JSON.parse(data));
  }
  const {parse}=require('internal/deps/acorn/acorn/dist/acorn');
  return new Map(scripts.map(([name,source])=>[name,scriptCopy(source,parse)]));
}
function userScript(files,packed=packedTables765(files)){
  // Calculate all shared offsets after filtering, in the same UTF-16 text.
  const originalCalc=files.get('calc.js');
  files=new Map([...files,...packedScripts(files)]);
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
    if(!/\.(png|html|css|json|js|woff2)$/.test(f)||['action-guard569.js','bg.js','drive-auto.js','vault.js','drive.js','backup.html','sync.js','manifest.json','recovery.js'].includes(f))continue;
    if(content.includes(f)&&!panel.includes('"'+f+'"')&&!['save-worker.js','farm-worker.js'].includes(f))continue;
    pack[f]=shared.get(f)??(f.endsWith('.png')?fs.readFileSync(path.join(root,'chrome',f)).toString('base64'):files.get(f));
  }
  // Preserve the original grid JSON text in served user-script assets.
  // Insert the same static decoder that the extension uses on first access.
  const {extensions,encoded,cfg765}=packed;
  pack['data/ug.json']=encoded;
  pack['data/boss.json']=extensions['data/boss.json'];
  pack['data/bloc.json']=extensions['data/bloc.json']??files.get('data/bloc.json');
  const decoder=originalCalc.match(/function decodeGrid765\([\s\S]*?\n\}/)?.[0];
  assert.ok(decoder,'missing grid765 decoder');
  const gridRestore=decoder+'\nconst gridCfg765='+JSON.stringify(cfg765)+';\n'+
    "files['data/ug.json']=files['data/ug.json'].replace(/\"(![\\x23-\\x5b\\x5d-\\x7e]{80,})\"/g,(_,raw)=>{\n"+
    "  const grid=decodeGrid765(raw,gridCfg765);\n"+
    "  return '\"'+(grid.toBase64?grid.toBase64():btoa(String.fromCharCode(...grid)))+'\"';\n"+
    '});';
  const {buf:packBuf,splits}=serializePack765(pack);
  const bundle=gzipOptimal(packBuf,{splitPoints:splits}).toString('base64');
  const src=read('scripts/classic-user.template.js').replace('__VERSION__',version).replace('__BUNDLE__',()=>bundle).replace('__GRID_RESTORE__',()=>gridRestore).replace('__LOCAL_CODE__',()=>scope);
  return ["// ==UserScript==","// @name         Poke'Catch 规划器","// @namespace    https://pokecatch-online.app/","// @version      "+version,
    "// @description  "+chrome.description,"// @match        https://pokecatch-online.app/*","// @updateURL    "+url+script,
    "// @downloadURL  "+url+script,"// @grant        none","// @run-at       document-idle","// @noframes","// ==/UserScript==","",src].join('\n');
}
// Pin downloads only to a commit that already contains all three verified files.
// The metadata commit comes afterwards, avoiding a self-referential package.
function pinned431(info,pin,check){
  const previous=fs.existsSync(path.join(root,'version.json'))?json('version.json'):{};
  const same=['version','sha256','firefoxSha256','userscriptSha256'].every(k=>previous[k]===info[k]);
  const git=(...args)=>cp.execFileSync('git',args,{cwd:root,windowsHide:true,maxBuffer:32*1024*1024});
  const revision=pin?git('rev-parse','HEAD').toString().trim():same?previous.revision:undefined;
  if(revision===undefined)return;
  assert.match(revision,/^[a-f0-9]{40}$/);
  // Pinning is part of a release, even in checkouts without a pre-push hook.
  // Ordinary offline builds may still compare older or unversioned drafts.
  if(pin||process.argv.includes('--require-pin')){
    cp.execFileSync(process.env.PYTHON||(process.platform==='win32'?'python':'python3'),
      ['scripts/release-window.py','--check-packages',revision],{cwd:root,stdio:'inherit',windowsHide:true});
  }
  if(pin||check&&cp.spawnSync('git',['cat-file','-e',revision+'^{commit}'],{cwd:root,windowsHide:true}).status===0){
    for(const f of [zip,xpi,script]){
      assert.ok(git('show',revision+':'+f).equals(fs.readFileSync(path.join(root,f))),'package differs from '+revision+':'+f);
    }
  }
  info.revision=revision;
  const fixed=url.replace('/main/','/'+revision+'/');
  Object.assign(info,{zip:fixed+zip,xpi:fixed+xpi,userscript:fixed+script});
}
function releaseRow(version,summary){
  const literal=JSON.stringify(summary).slice(1,-1).replaceAll("'","\\'");
  return "  ['"+version+"','"+literal+"'],\n";
}
function checkReleaseText(app,chrome,firefox){
  assert.equal(chrome.description,firefox.description,'Chrome and Firefox release notes differ');
  const marker='const plannerNotes=[\n',start=app.indexOf(marker);
  assert.ok(start>=0&&app.startsWith(releaseRow(chrome.version,chrome.description),start+marker.length),
    'home release notes must match the installed version and description');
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
  checkReleaseText(files.get('app.js'),chrome,firefox);
  for(const m of panel.matchAll(/(?:src|href)="([\w./-]+)"/g))assert.ok(list.includes(m[1]),m[1]);
  const packed=packedTables765(files);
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
module.exports.releaseRow=releaseRow;
module.exports.checkReleaseText=checkReleaseText;
module.exports.userScript=userScript;
module.exports.packedScripts=packedScripts;
module.exports.packedTables765=packedTables765;
if(require.main===module){
  if(process.argv.includes('--script-copies')){
    process.stdout.write(JSON.stringify([...packedScripts(JSON.parse(fs.readFileSync(0,'utf8')))]));
  }else if(process.argv.includes('--assets-only')||process.argv.includes('--tables-only')){
    const files=new Map(['data/ug.json','data/boss.json','data/bloc.json'].map(f=>[f,read('chrome/'+f)]));
    const assets=packedTables765(files).extensions;
    if(process.argv.includes('--assets-only')){
      const scripts=list.filter(f=>f.endsWith('.js')).map(f=>[f,read('chrome/'+f)]);
      Object.assign(assets,Object.fromEntries(packedScripts(scripts)));
    }
    process.stdout.write(JSON.stringify(assets));
  }else run(process.argv.includes('--check')||process.argv.includes('--pin'),process.argv.includes('--pin'));
}
