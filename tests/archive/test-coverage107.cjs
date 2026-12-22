// P0 coverage. Run with node src/test-coverage107.cjs chrome or node src/test-coverage107.cjs src.
'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
global.self=global;
const dir=path.resolve(process.argv[2]||__dirname),read=f=>fs.readFileSync(path.join(dir,f+'.js'),'utf8');
for(const name of ['core','calc','compute','pichu'])require(path.join(dir,name+'.js'));
const D={};for(const key of ['species','bloc','boss','xp','evo','live','moves','taste','ug','farm','story','mega','wild','guides'])D[key]=require(path.join(dir,'data',key+'.json'));
PCC.setData(D);PCJ.setData(D);
const app=read('app'),game=read('game'),pichu=read('pichu');
function part(src,start,end){const a=src.indexOf(start),b=src.indexOf(end,a);assert(a>=0&&b>a,start);return src.slice(a,b)}
const errors=[];function run(name,fn){try{fn();console.log('PASS',name)}catch(e){errors.push(name);console.error('FAIL',name,e.message)}}
const C=PCC,day='2026-12-15',normal=6,X=70061,Y=70062,kx='charizardite-x',ky='charizardite-y';
const raw=(mons=[],extra={})=>({trainer:{id:42,since:1234},adv:{chapter:52,unlocked:101},elite:{},mons,mega:{g:{[kx]:[1,0],[ky]:[1,0]},s:{[kx]:[0,1]}},...extra});
const snap=(mons=[],extra={})=>PCP.slim(raw(mons,extra),{});
const mon=(id,uid,rank,level,shiny=false)=>({id,uid,rank,level,shiny});
const base=mon(6,1,2,52),x=mon(X,2,4,89,true),y=mon(Y,3,1,45);
const bossKey=(s,v='1.0')=>PCJ.keyOf({k:'boss',bid:73821,size:6},s,C.shinyCtx(s),PCJ.verOf({},v));
run('P0.1 form, colour, level, rank, held and consumed stone matrices',()=>{
 for(let i=0;i<8;i++){
  const all=[base,x,y],s=snap(all.filter((m,j)=>i&(1<<j)));
  for(const [j,m] of all.entries()){
   assert.equal(PCP.form103(s,m.id,!m.shiny),null);
   const got=PCP.form103(s,m.id,m.shiny);if(!(i&(1<<j)))assert.equal(got,null);
   else assert.deepEqual([got.u,got.l,got.r],[m.uid,m.level,m.rank]);
  }
  assert.equal(PCP.ownCnt(s.mega,kx,true),1);assert.equal(PCP.stone103(s,{k:kx},true),0);
  assert.equal(PCP.stone103(s,{k:ky},false),1);
  assert.deepEqual(PCJ.combatPool(s).mons.map(m=>m.i),s.mons.map(m=>m.i));
 }
 const s=snap([base,x,y],{pension:{mons:[{mon:mon(X,5,5,100,true)}]}});
 assert.equal(PCP.form103(s,X,true).u,2);
 assert.equal(s.mons.find(m=>m.u===5).w,'pension');
 const root=eval('('+part(pichu,'function penFamRoot','function pensionEstimates')+')');
 assert.equal(root(X,D),root(6,D));assert.equal(root(Y,D),root(6,D));
});
run('P0.1 cache invalidates across form, rank, colour, level and release',()=>{
 const keys=[base,{...base,id:X},{...base,id:Y},{...base,rank:3},{...base,shiny:true},{...base,level:60}].map(m=>bossKey(snap([m])));
 keys.push(bossKey(snap([base]),'0.8.22'));assert.equal(new Set(keys).size,keys.length);
});
run('P0.1 X and Y must not both promise the same original individual',()=>{
 const SNAP=snap([base]),SH=C.shinyCtx(SNAP),MEGA_RAID_L=[],nm=String;
 const options=eval('(()=>{'+part(app,'let ownedLookup;','function formPanel103')+';const ownBest=ownBest0;'+part(app,'function theoStepOpts','// 首领')+';return theoStepOpts([70061,70062],false)})()');
 assert.equal(options.length,2);
 const ids=options.filter(x=>x.own).map(x=>x.mk().u);
 assert.equal(ids.length,new Set(ids).size,'both branches offer the same UID as immediately available');
});
run('P0.2 independent dry counters, forced, legacy fallback and fixed rates against c278bcb03f',()=>{
 const k='slowbronite';
 for(const n of [0,29,30,31,40,100,251])for(const count of [0,4,5,6,8,9,10,40])for(const flags of [0,1,2,3])for(const forced of [false,true])for(const fixed of [false,true]){
  const start=n+count,R=PCP.mkRoll(D.wild.key,987,123),M={g:{[k]:flags&1},s:{[k]:flags&2},dry:{[k]:{n,s:count}}};
  const got=PCP.predictRaid(R,k,start,fixed?.07:.03,.1,M,forced,fixed);
  let normal=!!(flags&1),shiny=!!(flags&2),dryN=n,dryS=count,firstN=null,firstS=null;
  for(let step=1;step<=50000&&(!(normal||forced)||!shiny);step++){
   const seq=start+step-1,sh=normal||forced||R('mraid:'+k,seq,0)<.1;
   if(sh?shiny:normal)continue;
   const p=fixed?.07:Math.min(1,.03+Math.max(0,(sh?dryS:dryN)+1-(sh?10:30)+1)*(sh?.01:.005));
   if(R('mraid:'+k,seq,1)<p){if(sh){shiny=true;firstS=step}else{normal=true;firstN=step}}
   else if(sh)dryS++;else dryN++;
  }
  assert.equal(got.nextN?.left??null,firstN);assert.equal(got.nextS?.left??null,firstS);
 }
 const R=PCP.mkRoll(D.wild.key,11,22);
 assert.deepEqual(PCP.predictRaid(R,k,50,.03,.1,{},false),PCP.predictRaid(R,k,50,.03,.1,{dry:{[k]:{n:50,s:5}}},false));
});
run('P0.2 display prior and next same-colour victories; forecast ETA',()=>{
 const esc=String,raidPlaceOf=String,itemUrl=String,fmtDur=n=>n+'s',window={PCP_RAID_RATES:{x:{ms:3200}}};
 const bars=eval('(()=>{'+part(app,'function raidEta(','function megaFarmLine(')+';return megaRaidBars})()');
 for(const [n,prev,next] of [[28,3,3],[29,3,3.5],[30,3.5,4],[31,4,4.5],[40,8.5,9]]){
  const html=bars({k:'x'},{},(_,i,j)=>j===1?0:.9,{r:{x:n},dry:{x:{n,s:9}}},{});
  assert(html.includes('上次 '+prev+'% · 下次同色胜利 '+next+'%'));
  assert(html.includes('下次同色胜利 4%'));assert(html.includes('3.2s'));
 }
});
run('P0.3 raw save reload, offline, ordinary and shiny balls, elite I–V and rollover',()=>{
 const check=(record,title)=>{
  const object=raw([],{elite:{73821:record}}),json=JSON.stringify(object);
  for(let i=0;i<3;i++){
   const s=PCP.slim(JSON.parse(json),{});s.program8={day,mega:73821};
   const before=JSON.stringify(s);assert.equal(PCP.raidStage103(s,day,73821),title);
   assert.equal(PCP.raidPriority105(s,day,73821).active,title!=='异色已捕获');
   assert.equal(JSON.stringify(s),before);assert.match(PCP.raidStage103(s,'2026-12-16',73821),/未开放/);
   assert.match(PCP.raidStage103(s,'2026-12-22',73821),/等待/);
  }
 };
 check({mc:{tries:3}},'普通捕获');check({got:{1:'capture'}},'精英 I');
 for(let t=0;t<5;t++)check({mc:{caught:17},r:{t}},'精英 '+['I','II','III','IV','V'][t]);
 check({mc:{caught:1},r:{t:5},cx:{won:1,tries:4}},'异色捕获');
 check({mc:{caught:1},r:{t:5},cx:{caught:1}},'异色已捕获');
 assert.match(PCP.raidStage103({program8:{day,mega:73821}},day,73821),/等待/);
});
run('P0.4 background/offline alone never implies conflict; real conflict blocks new actors',()=>{
 let open=false,saves=false;
 const document={hidden:true,getElementById:id=>id==='modal-root'?{classList:{contains:k=>open&&k==='open'},querySelector:q=>saves&&q==='.cl-modal .cl-saves'}:null};
 const tabOwner={tick:()=>true},navigator={onLine:false};
 const conflict103=eval('('+part(game,'function conflict103()','const conflictMsg103')+')');
 assert(!conflict103());open=true;assert(!conflict103());document.hidden=false;navigator.onLine=true;
 const lock=eval('(()=>{'+part(game,'const AUTO={who:',"let tickClockAFK")+';return {autoTake,autoFree}})()');
 saves=true;assert(conflict103());
 for(const actor of ['wild','travel','hunt','ug-dispatch','set-team','reset','manualRaid90'])assert(!lock.autoTake(actor,1000),actor+' granted during conflict');
 open=false;assert(!conflict103());assert(lock.autoTake('travel',1000));
});
if(errors.length){console.error(errors);process.exitCode=1}
