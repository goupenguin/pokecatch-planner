'use strict';
// Local release checks only. No Git writes, uploads, installs into a user profile or live game requests.
const fs=require('node:fs'),os=require('node:os'),path=require('node:path'),assert=require('node:assert/strict');
const {spawnSync}=require('node:child_process');
const root=path.resolve(__dirname,'..'),read=file=>fs.readFileSync(path.resolve(root,file),'utf8');
function run(file,args=[],env=process.env,collect=false){
  const p=spawnSync(process.execPath,[file,...args],{cwd:root,env,windowsHide:true,encoding:'utf8',
    stdio:collect?['ignore','pipe','inherit']:'inherit',maxBuffer:16<<20});
  if(collect)process.stdout.write(p.stdout||'');
  if(p.error)throw p.error;
  if(p.status!==0)throw Error(file+' failed');
  return p.stdout;
}
function syncVersion(version,summary){
  const chrome='chrome/manifest.json',ff='manifests/firefox-classic.json',app='chrome/app.js';
  const current=JSON.parse(read(chrome));
  const parts=current.version.split('.').map(Number);
  const nextPatch=[parts[0],parts[1],parts[2]+1].join('.');
  const nextMinor=[parts[0],parts[1]+1,0].join('.');
  const nextMajor=[parts[0]+1,0,0].join('.');
  assert(version===nextPatch||version===nextMinor||version===nextMajor,`Only next patch (${nextPatch}), minor (${nextMinor}), or major (${nextMajor}) version is accepted`);
  assert.equal(JSON.parse(read('version.json')).version,current.version);
  assert(typeof summary==='string'&&summary.trim()===summary&&summary.length>0&&summary.length<=120&&!/[\r\n]/.test(summary));
  const changes=[chrome,ff].map(f=>{
    const text=read(f),m=JSON.parse(text);
    assert.equal(m.version,current.version);assert.equal(m.description,current.description);
    const next=text.replace('"version": '+JSON.stringify(m.version),()=>'"version": '+JSON.stringify(version))
                   .replace('"description": '+JSON.stringify(m.description),()=>'"description": '+JSON.stringify(summary));
    assert.deepEqual(JSON.parse(next),{...m,version,description:summary});
    return [f,next];
  });
  const text=read(app),marker="const plannerNotes=[\n";
  assert(text.includes(marker+"  ['"+current.version+"',"));
  const literal=JSON.stringify(summary).slice(1,-1).replaceAll("'","\\'");
  changes.push([app,text.replace(marker,()=>marker+"  ['"+version+"','"+literal+"'],\n")]);
  for(const [f,next] of changes)fs.writeFileSync(path.join(root,f),next);
}
function matrix(){
  return [390,820,1280].flatMap(width=>['firefox','chromium'].flatMap(engine=>
    ['extension','script'].map(form=>({engine,form,width}))));
}
function checkNative(log){
  const expected=new Set(matrix().flatMap(({engine,form,width})=>['bloc','candy','native'].map(k=>[form,engine,width,k].join('/'))));
  const jobs=new Map();
  for(const line of log.split(/\r?\n/)){
    const start=line.match(/^\[START\] #(\d+) tests\/picker441\.ui\.cjs packed (extension|script) (firefox|chromium) (390|820|1280)$/);
    if(start){assert(!jobs.has(start[1]));jobs.set(start[1],start.slice(2));continue}
    if(!line.startsWith('[#'))continue;
    assert(!/\] (?:SKIP|FAIL)\b/.test(line));
    const m=line.match(/^\[#(\d+)\] PASS (firefox|chromium) (390|820|1280) (bloc|candy|native) /);
    if(!m)continue;
    const [form,engine,width]=jobs.get(m[1])||[];
    assert.equal(engine,m[2]);assert.equal(width,m[3]);
    assert(expected.delete([form,engine,width,m[4]].join('/')),'duplicate native result');
  }
  assert.equal(jobs.size,12);assert.equal(expected.size,0,'missing native cases');
}
function native(jobs,regressions){
  if(!process.env.PCPSAVE||!process.env.PCP_OFFICIAL||!fs.statSync(process.env.PCPSAVE,{throwIfNoEntry:false})?.isFile()||
      !fs.statSync(process.env.PCP_OFFICIAL,{throwIfNoEntry:false})?.isDirectory())throw Error('Need a local PCPSAVE and PCP_OFFICIAL for offline tests');
  const temp=fs.mkdtempSync(path.join(os.tmpdir(),'pcp-native443-'));
  try{
    const unzip=spawnSync(process.env.PYTHON||'python',['-m','zipfile','-e','pcplanner-chrome.zip',temp],
      {cwd:root,windowsHide:true,stdio:'inherit'});
    assert.equal(unzip.status,0,'Chrome extraction');
    const tasks=matrix().map(t=>'tests/picker441.ui.cjs packed '+[t.form,t.engine,t.width].join(' '));
    const stdout=run('scripts/qa-parallel.cjs',['--jobs',String(jobs),'--',...tasks],{...process.env,EXT418:temp},true);
    checkNative(stdout);
    if(regressions)require('./qa-regressions519.cjs').runRegression(run,jobs,temp);
    console.log('PASS 36/36 native views, both browsers and packages');
  }finally{
    assert.equal(path.dirname(temp),path.resolve(os.tmpdir()));
    assert(path.basename(temp).startsWith('pcp-native443-'));
    fs.rmSync(temp,{recursive:true,force:true,maxRetries:3});
  }
}
function main(args){
  const mode=args.shift()||'--all';
  if(mode==='--next'){
    assert.equal(args.length,2);syncVersion(...args);run('scripts/build.cjs');run('scripts/verify-release.cjs');return;
  }
  if(!['--all','--native','--core'].includes(mode)||args.length>1||args.length&&!/^[1-6]$/.test(args[0]))
    throw Error('usage: --next VERSION SUMMARY | --core | --native [1..6] | --all [1..6]');
  const start=performance.now();
  const info=read('version.json');
  run('scripts/verify-release.cjs');
  if(mode!=='--native'){
    for(let round=1;round<=2;round++){
      run('scripts/qa-core441.cjs');
      run('scripts/qa-parallel.cjs',['--jobs','4',...['hidden441','panel442','summary442','riders443','panel443','ups443'].map(k=>'tests/'+k+'.test.cjs')]);
    }
    run('tests/candy442.compare.cjs');
    run('tests/qa-parallel.test.cjs');
    run('tests/qa-ui443.test.cjs');
    run('tests/qa-release443.test.cjs');
    run('tests/qa-regressions519.test.cjs');
    run('scripts/qa-scope848.cjs',['--browser']);
    run('scripts/qa-ui443.cjs',['--jobs',args[0]||'4']);
  }
  if(mode!=='--core')native(Number(args[0]||4),mode==='--all');
  assert.equal(read('version.json'),info,'version changed during testing');
  run('scripts/verify-release.cjs');
  console.log('PASS',mode,JSON.parse(info).version,Math.round(performance.now()-start)+' ms');
}
module.exports={matrix,checkNative};
if(require.main===module)try{main(process.argv.slice(2))}catch(e){console.error(e.message);process.exitCode=1}
