'use strict';
// One queue. qa-parallel owns child timeouts, signal handling and tree shutdown.
const fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const engines=['firefox','chromium'];
const widths=[390,820,1280];
const slow=[['owner441'],['line-switch441'],['hunt441-return'],['forecast441',390],['fold441']];
const usage='node scripts/qa-ui443.cjs [--jobs 1..6] [--timeout-ms MS] [--root checkout] [--shots directory]';
function matrix(){
  // 4.0.43 timings: start long jobs early, stagger identical multi-page cases,
  // and leave short width checks for slots that finish early.
  const task=(engine,[name,width])=>({engine,name,width,key:[engine,name,width].filter(Boolean).join('-')});
  return [
    ...slow.flatMap((entry,i)=>[task('firefox',entry),task('chromium',slow[(i+3)%slow.length])]),
    ...['hunt441','close441'].flatMap(name=>engines.map(engine=>task(engine,[name]))),
    ...engines.flatMap(engine=>widths.map(width=>task(engine,['candy429',width])))
  ];
}
function expected({name,width,engine}){
  if(name==='hunt441-return')return ['55:false:false','83:false:false','72:false:true','83:true:false'];
  if(name==='owner441')return [engine];
  return (width?[width]:widths).map(String);
}
function launch(argv){
  if(argv.length===1&&argv[0]==='--help'){console.log(usage);return}
  const opt={'--jobs':'3','--timeout-ms':'120000','--root':path.resolve(__dirname,'..'),'--shots':process.env.PCP_SHOTS||os.tmpdir()};
  for(let i=0;i<argv.length;i+=2){
    if(!Object.hasOwn(opt,argv[i])||!argv[i+1])throw Error(usage);
    opt[argv[i]]=argv[i+1];
  }
  if(!/^[1-6]$/.test(opt['--jobs'])||!/^[1-9]\d*$/.test(opt['--timeout-ms'])||+opt['--timeout-ms']>2147483647)throw Error(usage);
  const root=fs.realpathSync(opt['--root']),tasks=matrix();
  if(tasks.length!==20||new Set(tasks.map(t=>t.key)).size!==20)throw Error('Expected 20 unique tasks');
  for(const relative of ['chrome/manifest.json','pcplanner.user.js','scripts/classic-user.template.js',
    'tests/page407.cjs','tests/archive/test-frost-rotom312.cjs',...new Set(tasks.map(t=>'tests/'+t.name+'.ui.cjs'))]){
    if(!fs.statSync(path.join(root,relative)).isFile())throw Error('Missing '+relative);
  }
  const base=path.resolve(opt['--shots']);
  fs.mkdirSync(base,{recursive:true});
  const shots=fs.mkdtempSync(path.join(base,'qa-ui443-'));
  const temp=fs.mkdtempSync(path.join(os.tmpdir(),'qa-ui443-tmp-'));
  process.on('exit',()=>{
    try{fs.rmSync(temp,{recursive:true,force:true,maxRetries:4})}
    catch(e){console.error('Unable to clean task profiles',e.message);process.exitCode=1}
  });
  Object.assign(process.env,{QA443_ROOT:root,QA443_SHOTS:shots,QA443_TMP:temp});
  console.log('UI source',root,'screenshots',shots);
  process.argv=[process.execPath,require.resolve('./qa-parallel.cjs'),'--jobs',opt['--jobs'],'--timeout-ms',opt['--timeout-ms'],'--',
    ...tasks.map(t=>'tests/qa-ui443.test.cjs worker '+t.key)];
  require('./qa-parallel.cjs');
}
function worker(key){
  const task=matrix().find(t=>t.key===key);
  if(!task)throw Error('Unknown UI task');
  const {engine,name,width}=task,root=process.env.QA443_ROOT;
  const tmp=fs.mkdtempSync(path.join(process.env.QA443_TMP,key+'-'));
  const shots=path.join(process.env.QA443_SHOTS,engine,key);
  fs.mkdirSync(shots,{recursive:true});
  Object.assign(process.env,{TMP:tmp,TEMP:tmp,TMPDIR:tmp,ENGINE407:engine,PCP_SHOTS:shots,BEFORE441:'0'});
  const file=path.join(root,'tests',name+'.ui.cjs');
  process.argv=[process.execPath,file,...(width?[String(width)]:[])];
  process.chdir(root);
  if(name==='forecast441'){
    // This test uses a fixed relative dist/ path, including on failure.
    fs.cpSync(path.join(root,'chrome'),path.join(tmp,'chrome'),{recursive:true});
    process.chdir(tmp);
  }
  const pending=new Set(expected(task)),log=console.log,error=console.error;
  let failure;
  const checkTag=tag=>{if(/^(FAIL|SKIP)\b/.test(tag))failure||=String(tag)};
  console.error=(...args)=>{error(...args);checkTag(args[0])};
  console.log=(...args)=>{
    log(...args);
    const [tag,who,item]=args;
    checkTag(tag);
    if(name==='candy429'&&tag==='PASS live team'){
      if(!pending.delete(String(who)))failure||='unexpected or duplicate width '+who;
      return;
    }
    if(tag!=='PASS')return;
    const id=name==='hunt441-return'?[item?.from,item?.manual,item?.caught].join(':'):
      name==='owner441'?who:String(item);
    if(name==='candy429'||who!==engine)failure||='unexpected PASS from '+who;
    else if(!pending.delete(id))failure||='unexpected or duplicate result '+id;
  };
  process.on('exit',()=>{
    if(name==='forecast441'){
      const dir=path.join(tmp,'dist','forecast441');
      process.chdir(root);
      if(fs.existsSync(dir))fs.cpSync(dir,shots,{recursive:true});
    }
    if(failure||pending.size){
      error('Missing or invalid UI results',key,failure||'missing', [...pending]);process.exitCode=1;
    }
  });
  require(file);
}
module.exports={matrix,worker};
if(require.main===module)try{launch(process.argv.slice(2))}catch(e){console.error(e.message);process.exitCode=2}
