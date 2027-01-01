'use strict';
// Add regressions based on source changes. Keep the historical core intact.
// PCP_QA_BASE may pin the last published commit, also for detached release jobs.
const {execFileSync,spawnSync}=require('node:child_process');
const path=require('node:path'),fs=require('node:fs');
const root=path.resolve(__dirname,'..');
const git=(...args)=>execFileSync('git',args,{cwd:root,encoding:'utf8',windowsHide:true,
  stdio:['ignore','pipe','pipe'],maxBuffer:16<<20});
function changes(base=process.env.PCP_QA_BASE){
  try{
    const rev=git('rev-parse','--verify','--end-of-options',(base||'origin/main')+'^{commit}').trim();
    const tracked=git('diff','--no-ext-diff','--no-renames','--name-only','-z',rev,'--');
    const added=git('ls-files','--others','--exclude-standard','-z','--','chrome','manifests','tests','scripts');
    const files=[...new Set((tracked+added).split('\0').filter(Boolean))];
    // A clean published checkout must also exercise the previous regressions.
    if(!base&&!files.length)return null;
    return files;
  }catch(error){
    if(base)throw Error('Cannot resolve requested PCP_QA_BASE or read its diff: '+error.message);
    return null; // archive/offline checkout: run all known suites
  }
}
const bothEngines=(...names)=>names.flatMap(name=>['chromium','firefox'].map(ENGINE407=>[name,{ENGINE407}]));
const groups=[
  {name:'underground',files:/^chrome\/(?:ug-batch|joint-loans|compute|calc|worker|combat-core569|team-switch630|game|app|core|save-worker)\.js$|^tests\/(?:ug|save702)/,
   units:['ug-batch848','ug689-joint','ug689-conflicts','ug689-order','ug689-plates','ug535-output','ug-global-gate','ug762-pairs'],
   browser:[
     ['ug-turbo566',{GROWTH82:'partialXp,otherXp,actorXp,withdraw,switch,wild'}],
     ['ug-turbo566',{DISPATCH848:'all'}],
     ['ug-turbo566',{FLIGHT762:'flight,flightLocal,flightWithdraw,flightSwitch,flightCancel,flightWild'}],
     ['ug-turbo566',{COLD709:'cold4,coldNone4,coldCancel4'}],
     ['ug689-dispatch',{},'quickDenied','cancelAfter','normal','quick4','stop','owner','partial','expiry'],
     ['ug-unify568',{}],['ug689-support',{}]
   ]},
  {name:'combat',files:/^chrome\/(?:calc|worker|compute|core|combat-core569|app|game|raid417|team-switch630|view140|grad-view403|graduation403|cf|bloc|evtworker|endgame-view565)\.js$|^tests\/(?:league|combat|boss|opt640|team846)|^scripts\/(?:precompute-endgame|team-)/,
   units:['league848','league541','combat614','boss845','opt640-view-cache','team846-bloc','team846-candy','team846-live']},
  {name:'control',files:/^chrome\/(?:game|app|core|bg|idle416|save-worker|push425|hud-health|grad-view403|render-mode)\.js$|^tests\/(?:away|hidden|resume|hold847|owner441|control855|receipts485|power492|idle707|vx584-overnight|vx600-soak)/,
   units:['away783','control855','receipts485','resume498','power492','idle707-rest','vx584-overnight-load'],browser:bothEngines('owner441','away783','hold847'),
   serial:[['vx600-soak-cdp'],['vx600-soak-cdp','--stale-replacement']]},
  {name:'wild',files:/^chrome\/(?:game|app|core|worker|save-worker)\.js$|^tests\/(?:wild|hunt)/,
   units:['wild842','wild690'],browser:bothEngines('wild690','wild849')},
  {name:'feeding',files:/^chrome\/(?:game|calc|core|farm150|save-worker)\.js$|^tests\/(?:feed|candy|lines441|doses)/,
   units:['feed759','feedcost554'],
   browser:bothEngines('feed851')},
  {name:'sync',files:/^chrome\/(?:sync|bg|core|game|app|save-worker|idle416|drive-auto)\.js$|^tests\/(?:sync|plan664)/,
   units:['sync700-queue','plan664-sync'],browser:[['plan664-sync',{}]]}
];
const shared=/^(?:chrome\/(?:data\/|manifest\.json|style\.css|game-control\.js$)|manifests\/firefox-classic\.json|scripts\/(?:classic-build|classic-user|qa-|build\.cjs)|tests\/(?:qa-scope|client673))/;
function select(files){
  const all=files===null||files.some(f=>shared.test(f));
  const picked=groups.filter(g=>all||files.some(f=>g.files.test(f)));
  const units=[...new Set(['qa-scope848',...picked.flatMap(g=>g.units)])];
  const browser=picked.flatMap(g=>g.browser||[]);
  // Timing and listener samples must not race the parallel unit pool.
  const serial=picked.flatMap(g=>g.serial||[]);
  return {groups:picked.map(g=>g.name),units,browser,serial};
}
function browser(plan){
  for(const [name,opts,...args] of plan.browser){
    const env={...process.env};
    for(const k of ['ENGINE407','ENGINES','GROWTH82','FLIGHT762','COLD709','BRIDGE848','DISPATCH848','RECOVER612','EXT517'])
      delete env[k];
    Object.assign(env,opts);
    if(name==='owner441'){delete env.BEFORE441;env.NETWORK723='1'}
    if(name.startsWith('ug')||name.startsWith('feed')){
      env.PCP_CLIENT??='0640';
      if(!fs.existsSync(path.join(env.PCP_DIST633||path.join(root,'dist'),'public-'+env.PCP_CLIENT+'-app.js')))
        throw Error('Missing pinned public client for '+name+'. Set PCP_DIST633 and PCP_CLIENT.');
    }
    const file='tests/'+name+'.ui.cjs';
    console.log('RUN',file,...args,JSON.stringify(opts));
    const p=spawnSync(process.execPath,[file,...args],{cwd:root,stdio:'inherit',env,windowsHide:true});
    if(p.error)throw p.error;
    if(p.status!==0)throw Error(file+' failed: '+(p.signal||p.status));
  }
  console.log('PASS affected browser suites',plan.browser.length);
  for(const [name,...args] of plan.serial){
    const file='tests/'+name+'.test.cjs';
    console.log('RUN',file,...args);
    const p=spawnSync(process.execPath,[file,...args],{cwd:root,stdio:'inherit',windowsHide:true});
    if(p.error)throw p.error;
    if(p.status!==0)throw Error(file+' failed: '+(p.signal||p.status));
  }
}
module.exports={changes,select,browser};
if(require.main===module){
  const args=process.argv.slice(2);
  if(args.length>1||args.length&&!['--list','--browser'].includes(args[0]))throw Error('Use --list or --browser');
  const plan=select(changes());
  if(args[0]==='--browser')browser(plan);
  else console.log(JSON.stringify(plan,null,2));
}
