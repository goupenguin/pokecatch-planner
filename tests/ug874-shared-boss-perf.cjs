'use strict';
// Reproducible before/after benchmark and full result comparison for boss
// shared 1,000-battle training & top-10 candidate reuse. Runs each revision
// in clean child processes against the real combat engine and synthetic saves.
const assert=require('node:assert/strict'),fs=require('node:fs'),cp=require('node:child_process');
const cwd=require('node:path').resolve(__dirname,'..');

if(process.argv[2]!=='--child'){
  const base=process.argv[2]||'679e5508';
  const summary={};
  for(const rev of [base,'working']){
    const runs=[];
    for(let i=0;i<3;i++){
      runs.push(JSON.parse(cp.execFileSync(process.execPath,[__filename,'--child',rev],{cwd,windowsHide:true,encoding:'utf8',timeout:120000})));
    }
    const mid=k=>[...runs].sort((a,b)=>a.metrics[k]-b.metrics[k])[1].metrics[k];
    const metrics=Object.fromEntries(Object.keys(runs[0].metrics).map(k=>[k,mid(k)]));
    summary[rev]={metrics,cases:runs[0].cases};
  }
  console.log(JSON.stringify(summary,null,2));
  const b=summary[base].metrics,w=summary.working.metrics;
  assert(w.same600Calls===0,'working must make zero 600-battle calls for shared same teams');
  assert(b.same600Calls>0,'baseline must reflect the old duplicate 600-battle calls');
  assert(w.totalBattles<b.totalBattles,'working must simulate fewer total battles');
  for(const c of summary.working.cases){
    if(c.checkConsistent){
      assert.equal(c.adviceMatch,true,c.name+' advice and candidate row must match');
      assert.equal(c.same1000Calls,1,c.name+' same-team 1000-battle call count must be 1');
      assert.equal(c.same600Calls,0,c.name+' same-team 600-battle call count must be 0');
    }
  }
  return;
}

const rev=process.argv[3];
function read(file){
  if(rev==='working')return fs.readFileSync('chrome/'+file,'utf8');
  return cp.execFileSync('git',['show',rev+':chrome/'+file],{cwd,encoding:'utf8',maxBuffer:16<<20,windowsHide:true});
}

global.self=global.window=global;
for(const name of ['combat-core569','engine-data570','turn-order','core','calc','graduation403'])
  new Function(read(name+'.js'))();
const {PCP,PCC:C}=global;
const D=Object.fromEntries('species ug boss xp taste evo bloc moves live obtainable whole403 endgame565 rewards guides mega meta'
  .split(' ').map(k=>[k,JSON.parse(read('data/'+k+'.json'))]));
C.setData(D);

// Extract the exact boss-theory slice from app.js so baseline and working execute
// their actual production implementations with minimal DOM shims.
const appSrc=read('app.js');
const startIdx=appSrc.indexOf('function theoryCache874()');
const endIdx=appSrc.indexOf('// 地下：各区一起排');
assert(startIdx>0&&endIdx>startIdx,'failed to slice boss theory block from app.js');
const sliceSrc=appSrc.slice(startIdx,endIdx);

const sections=new Map(),memoRows=new Map();
let SNAP=null,SH=null,LASTCSIG='',JCTX='',cacheTagImpl=()=>null;
const esc=s=>String(s??'').replace(/[&<>"']/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]));
const nm=id=>D.species.sp[id]?.zh||D.species.sp[id]?.n||String(id);
const sprImg=()=>'';
const jumpOf=()=>'';
const ruleTxt=()=>'规则';
const theoCards=()=>'';
const stepLi=x=>`<li>${esc(x.txt)}</li>`;
const pcW=w=>Number.isFinite(w)?PCP.simPct575(w):'待复核';
const pct=w=>!Number.isFinite(w)?'待复核':w>0&&w<.00005||w<1&&w>=.99995?PCP.simPct575(w):(Math.round(w*10000)/100).toFixed(2)+'%';
const ownBest=i=>{
  let pick=null,score=-1;
  for(const m of SNAP.mons){
    if(m.i!==+i||!PCP.trainingOwn874(m))continue;
    const v=C.statMult(m,SH);
    if(v>score){score=v;pick=m}
  }
  return pick;
};
const trainingOpen874=i=>global.PCGraduate.open408({i:+i,s:1},D.whole403,false,{client640:true});
const targetMember874=ownBest;
const cacheGet=tag=>cacheTagImpl(tag);
const theoBossPlan=b=>{
  const tag='theo|boss|'+b.bid+'|'+b.size+(b.isLeg&&b.tier&&b.tier.elite?'|e':'');
  const hit=cacheGet(tag);
  return hit?.res?.ids?{...hit.res,done:1,tag}:null;
};
const theoStepOpts=(ids)=>ids.map(i=>ownBest(i)).filter(m=>m&&m.r<5).map(m=>({
  kind:'rank',i:m.i,own:1,icon:'💎',txt:'升5阶',
  mk:()=>({...m,_o:{...(m._o||{}),rank:5,level:100}})
}));
const section600=(name,inputs,build)=>{
  const key=[LASTCSIG,PCP.ugOwner(SNAP),PCP.ugDate(),D,D.species,...inputs];
  const prev=sections.get(name);
  if(prev&&key.length===prev.key.length&&key.every((x,i)=>x===prev.key[i]))return prev.value;
  const value=build();sections.set(name,{key,value});return value;
};
const memo94={
  key:(kind,args)=>kind+PCP.inputHash(JSON.stringify([D.meta?.game?.bundle,PCP.ugOwner(SNAP),args])),
  get:k=>memoRows.get(k),
  put(k,r){if(r&&!r.err&&!r.invalid&&!r.partial)memoRows.set(k,r)},
  clear(){memoRows.clear()}
};
const pcpAppBus588={on(){}};
const document={};
const report588=()=>{};
const ctx=new Function(
  'PCP','C','D','esc','nm','sprImg','jumpOf','ruleTxt','theoCards','stepLi','pcW','pct',
  'ownBest','trainingOpen874','targetMember874','theoBossPlan','theoStepOpts','section600',
  'memo94','pcpAppBus588','document','report588','getSnap','getSH','setJctx',
  `let SNAP,SH,JCTX;
   function sync(){SNAP=getSnap();SH=getSH()}
   ${sliceSrc}
   return {
     sync,
     runSection(b){sync();return theoBossSection(b)},
     fill(d){sync();return fillAlternatives874(d)}
   };`
)(PCP,C,D,esc,nm,sprImg,jumpOf,ruleTxt,theoCards,stepLi,pcW,pct,
  ownBest,trainingOpen874,targetMember874,theoBossPlan,theoStepOpts,section600,
  memo94,pcpAppBus588,document,report588,()=>SNAP,()=>SH,v=>{JCTX=v});

function parseCells(html){
  const cells=[];
  const re=/data-team874="([^"]+)"/g;
  let m;
  while((m=re.exec(html)))cells.push({dataset:{team874:m[1]},textContent:''});
  const advice=(html.match(/<h4>要到这一步，先练什么<\/h4><p class="sub">([^<]+)<\/p>/)||[])[1]||'';
  return {cells,advice};
}

const list=[248,473,461,464,471,131,409],ids=list.slice(0,6),second=list.slice(1);
const sameSorted=ids.slice().sort((a,b)=>a-b).join(',');
const realBossWin=C.bossWin;
let total1000=0,total600=0,same1000=0,same600=0,other600=0,totalBattles=0;
let cur1000=0,curSame1000=0,curSame600=0,curOther600=0;
let activeRank=0,activeIds=ids,activeMissingData=false;
C.bossWin=function(bid,team,sh,n,...rest){
  const targetSorted=activeIds.slice().sort((a,b)=>a-b).join(',');
  const k=team.map(m=>m.i).slice().sort((a,b)=>a-b).join(',');
  const isBase=team.length===activeIds.length&&k===targetSorted&&team.every(m=>!m._o&&m.r===activeRank&&m.l===100&&m.s);
  totalBattles+=n;
  if(n===1000){total1000++;cur1000++;if(isBase){same1000++;curSame1000++}}
  if(n===600){total600++;if(isBase){same600++;curSame600++}else{other600++;curOther600++}}
  if(activeMissingData)return {invalid:true,reason:'missing-combat-data'};
  return realBossWin.call(this,bid,team,sh,n,...rest);
};

const scenarios=[
  {name:'249-r0-same',bid:249,rank:0,alternate:false,permute:false,away:false,owner:1,checkConsistent:true},
  {name:'144-r0-alt-ok',bid:144,rank:0,alternate:true,permute:false,away:false,owner:1,checkConsistent:true},
  {name:'382-r4-alt-ok',bid:382,rank:4,alternate:true,permute:false,away:false,owner:1,checkConsistent:true},
  {name:'249-r5-fullwin',bid:249,rank:5,alternate:false,permute:false,away:false,owner:1,checkConsistent:true},
  {name:'249-r0-permuted',bid:249,rank:0,alternate:false,permute:true,away:false,owner:2,checkConsistent:true},
  {name:'249-r0-godAway',bid:249,rank:0,alternate:true,permute:false,away:true,owner:3,checkConsistent:true},
  {name:'249-r5-illegal',bid:249,rank:5,alternate:false,permute:false,away:false,illegal:true,owner:4,checkConsistent:true},
  {name:'249-r0-missing-data',bid:249,rank:0,alternate:false,permute:false,away:false,missingData:true,owner:5,checkConsistent:true}
];

const cases=[];
let sectionMs=0,expandMs=0;
const t0=performance.now(),cpu0=process.cpuUsage();
for(const sc of scenarios){
  cur1000=curSame1000=curSame600=curOther600=0;
  activeRank=sc.rank;
  activeIds=sc.illegal?[ids[0],ids[0],...ids.slice(2)]:ids;
  activeMissingData=!!sc.missingData;
  SNAP={
    client640:true,client641:true,seed:{id:sc.owner,since:12},
    mons:list.map((i,j)=>({i,u:'m'+sc.owner+'-'+i,s:true,l:100,r:sc.rank,w:'box',godAway736:sc.away&&j===0})),
    dexCaught:[],dexShiny:[],elite:{},bossWeather:{},
    _calcSig:sc.name
  };
  LASTCSIG=sc.name;
  C.setTiers(SNAP);
  SH=C.shinyCtx(SNAP);
  sections.clear();
  memo94.clear();
  const first={ids:activeIds,win:1,dealt:1},okTeam=sc.permute?{ids:activeIds.slice().reverse(),win:1,dealt:1}:first,other={ids:second,win:.8,dealt:.95};
  const tag='theo|boss|'+sc.bid+'|6';
  cacheTagImpl=t=>t===tag?{res:{...(sc.alternate?other:first),ok:okTeam,alts:[first,other]}}:null;
  const s0=performance.now();
  const html=ctx.runSection({bid:sc.bid,size:6,rule:C.BOSSRULE.plain});
  sectionMs+=performance.now()-s0;
  const parsed=parseCells(html);
  const closed600=curSame600+curOther600;
  const details={open:true,dataset:{alt874:'boss',match874:String(sc.bid)},querySelectorAll:()=>parsed.cells};
  const e0=performance.now();
  ctx.fill(details);
  expandMs+=performance.now()-e0;
  // Reopen must do zero additional calls.
  const beforeReopen=curSame1000+curSame600+curOther600;
  ctx.fill(details);
  const reopenDelta=(curSame1000+curSame600+curOther600)-beforeReopen;
  const sameCell=parsed.cells.find(c=>c.dataset.team874===activeIds.join(','))?.textContent||'';
  const otherCell=parsed.cells.find(c=>c.dataset.team874===second.join(','))?.textContent||'';
  cases.push({
    name:sc.name,
    closed600,
    reopenDelta,
    same1000Calls:curSame1000,
    same600Calls:curSame600,
    other600Calls:curOther600,
    sameCell,
    otherCell,
    advice:parsed.advice,
    adviceMatch:Boolean(sameCell&&parsed.advice.includes(sameCell)),
    checkConsistent:sc.checkConsistent
  });
}
const wallMs=+(performance.now()-t0).toFixed(2);
const cpu=process.cpuUsage(cpu0);
const cpuMs=+((cpu.user+cpu.system)/1000).toFixed(2);
console.log(JSON.stringify({
  metrics:{wallMs,sectionMs:+sectionMs.toFixed(2),expandMs:+expandMs.toFixed(2),cpuMs,total1000Calls:total1000,total600Calls:total600,same1000Calls:same1000,same600Calls:same600,other600Calls:other600,totalBattles},
  cases
}));
