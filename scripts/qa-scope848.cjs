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
   units:['ug-batch848','ug689-joint','ug689-conflicts','ug689-order','ug689-plates','ug535-output','ug-global-gate','ug762-pairs',
     'ug689-first','ug689-reader','ug689-reserves','save702-root','save702-receipts'],
   browser:[
     ['ug-turbo566',{GROWTH82:'partialXp,otherXp,actorXp,withdraw,switch,wild'}],
     ['ug-turbo566',{DISPATCH848:'all'}],
     ['ug-turbo566',{FLIGHT762:'flight,flightLocal,flightWithdraw,flightSwitch,flightCancel,flightWild'}],
     ['ug-turbo566',{COLD709:'cold4,coldNone4,coldCancel4'}],
     ['ug689-dispatch',{},'quickDenied','cancelAfter','normal','quick4','stop','owner','partial','expiry'],
     ['ug-unify568',{}],['ug689-support',{}]
   ]},
  {name:'combat',files:/^chrome\/(?:calc|worker|compute|core|combat-core569|app|game|raid417|legend-pace|team-switch630|view140|grad-view403|graduation403|cf|bloc|evtworker|endgame-view565|elite-earnings|boss-calc584|candy-engine|candy-worker|giant(?:-engine|-worker)?|outcomes|tower(?:-engine)?|training140|turn-order)\.js$|^tests\/(?:league|combat|boss|elite876|pad881|opt640|team846|bloc905)|^scripts\/classic-build\.cjs$|^scripts\/(?:precompute-endgame|team-)/,
   units:['league848','league541','combat614','boss845','boss863-pair','boss863-render','opt640-view-cache','team846-bloc','bloc905','team846-candy','team846-live',
     'tower721-weeks','tower736','outcomes520','night689-candy','arc736-calculator','arc873','elite876','pad881'],
   browser:bothEngines('arc873','elite876','pad881')},
  {name:'control',files:/^chrome\/(?:game|app|core|bg|idle416|save-worker|push425|hud-health|grad-view403|render-mode|glue|reminders|wake-lock|diag569|hud-style|action-guard569)\.js$|^tests\/(?:away|hidden|resume|hold847|owner441|control855|receipts485|power492|idle707|vx584-overnight|vx600-soak)/,
   units:['away783','control855','receipts485','resume498','power492','idle707-rest','vx584-overnight-load',
     'wake492','wake693-clock','scheduler492','panel704-start','night723-events'],
   browser:bothEngines('owner441','away783','hold847'),
   serial:[['vx600-soak-cdp'],['vx600-soak-cdp','--stale-replacement']]},
  {name:'wild',files:/^chrome\/(?:game|app|core|worker|save-worker|render-mode|wild-panel|wild-options|mega-shiny-guide630)\.js$|^tests\/(?:wild|hunt|ordinary)/,
   units:['wild842','wild690','wild521','wild480','ordinary506'],browser:bothEngines('ordinary506','wild690','wild849','wild858','wild842','wild842-script','wild480','wild864','wild771','perf850','dex729','dex904')},
  {name:'feeding',files:/^chrome\/(?:game|calc|core|farm150|farm-worker|save-worker)\.js$|^tests\/(?:feed|candy|lines441|doses)/,
   units:['feed759','feedcost554'],
   browser:bothEngines('feed851')},
  {name:'park',files:/^chrome\/(?:game|app|core|save-worker|pension-view|pen-fun|render-mode|glue)\.js$|^tests\/pen-fun860/,
   units:['pen-fun860'],browser:bothEngines('pen-fun860','pen-fun860-native')},
  {name:'sync',files:/^chrome\/(?:sync(?:-targets)?|bg|core|game|app|save-worker|idle416|drive-auto|drive|vault|recovery)\.js$|^tests\/(?:sync|plan664|fix884-sync)/,
   units:['sync700-queue','plan664-sync','receipts485'],browser:[['plan664-sync',{}]]},
  {name:'overnight',files:/^chrome\/(?:idle416|game|core|glue|worker|evtworker|compute|calc|app|bloc|cf|candy-engine|candy-worker|planner-store569|cache)\.js$|^tests\/night689/,
   units:['night689','night689-read','night689-route','night689-transport','night689-candy','idle744']},
  {name:'trade',files:/^chrome\/(?:game|app|core|trade428|market221)\.js$|^tests\/(?:trade|npc)/,
   units:['trade688','npc482','npc718'],browser:bothEngines('npc718-native','npc759-app')},
  {name:'shop',files:/^chrome\/(?:game|core|save-worker|farm150)\.js$|^tests\/(?:shop|sellqa)/,
   units:['sellqa505'],browser:bothEngines('shop760-native')}
];
const shared=/^(?:chrome\/(?:data\/|manifest\.json|style\.css|game-control\.js$)|manifests\/firefox-classic\.json|scripts\/(?:classic-build|classic-user|qa-|build\.cjs)|tests\/(?:qa-scope|client673))/;
// The group list is an optimization. Unclassified runtime code must not
// look like a documentation change, including mixed changes and deletions.
const runtime=/^(?:chrome|manifests)\/.+\.(?:[cm]?js|css|html|json)$/i;
const direct=new Map();
for(const g of groups){
  for(const file of [...g.units.map(n=>n+'.test.cjs'),...(g.browser||[]).map(([n])=>n+'.ui.cjs'),
                      ...(g.serial||[]).map(([n])=>n+'.test.cjs')]){
    const key='tests/'+file;
    if(!direct.has(key))direct.set(key,new Set());
    direct.get(key).add(g);
  }
}
function select(files){
  const all=files===null||files.some(f=>shared.test(f)||runtime.test(f)&&!groups.some(g=>g.files.test(f)));
  const picked=groups.filter(g=>all||files.some(f=>g.files.test(f)||direct.get(f)?.has(g)));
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
    if(name.startsWith('ug')||name.startsWith('feed')||name.startsWith('npc')||name==='pen-fun860-native'||name==='shop760-native'||name==='dex904'){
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
