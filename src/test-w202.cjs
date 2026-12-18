'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
global.window=global;require('./core.js');
const w=require('./data/wild.json'),ch=w.ch[0],route=ch.routes[0];
function setup(file){
 const src=fs.readFileSync(file,'utf8');
 function part(a,b){const i=src.indexOf(a),j=src.indexOf(b,i);assert(i>=0&&j>i);return src.slice(i,j)}
 const s={seed:{since:111,id:27},story:{unlocked:101},money:599509,casino:{coins:15,sq:{}},wildN:100,rst:PCP.wildProgress({adv:{zone:{},chapter:38}})};
 const lock={uid:'slot',seed:'111:27',ci:ch.i,at:1435,nm:route.nm,part:1,id:16};
 const units=[1,5,10,50,100,250];let i=0,clicks=0;
 const mult={get textContent(){return '×'+units[i]},click(){i=(i+1)%6}};
 const bet={isConnected:true,getClientRects:()=>[1],querySelector:()=>({textContent:String(units[i]*2500)}),click(){clicks++}};
 const screen={dataset:{tab:'slots'},querySelector:k=>k.endsWith('.cs-start')?bet:k.endsWith('.cs-mult')?mult:null};
 const ctx={PCP,saveSnapshot:s,wildLock:lock,WL_MARGIN:12,wlFindCh:()=>ch,wlHandoffSig:'',saveApplied:1,saveSequence:1,
 saveObject:{bag166:{},prizes224:[]},saveRaw:'{}',wildNav:false,wildPending84:false,hunt:null,huntBusy:false,dead:()=>false,paused:false,pureAFK:false,
 conflict103:()=>false,stoneBusy106:()=>false,candyOwns166:()=>false,wildFresh:()=>true,travelling:false,panelActive:false,
 document:{hasFocus:()=>true,querySelector:k=>k==='#screen-casino.active'?screen:null},navigator:{onLine:true},tabOwner:{tick:()=>true},
 AUTO:{},budgetPct:100,preview105:false,hudInterval:()=>0,clearInterval(){},onWin(){},render(){},draw166(){},lastSig:''};
 ctx.window=ctx;
 vm.runInNewContext(part('function wildDomGuard207(', 'let reason169=')+part('window.__pcpWildHandoff=','window.__pcpWildLockStats=')+part('function slotsFree182()', 'casinoBatch164=s=>')+
 part('  let manual166=null','  function draw166(')+';this.plan=()=>manual166;this.message=()=>notice166;',ctx);
 const update=left=>{s.wildN=lock.at-left+1;ctx.wildLockRec=PCP.wildLockReconcile(lock,s,w,null,{margin:12})};
 update(1336);
 const start=()=>ctx.prepare169(screen,ctx.batch166(s,s.money),s);
 return {ctx,update,start,s,lock,clicks:()=>clicks};
}
function verify(file,old){
 const {ctx:c,start,s,update,clicks,lock}=setup(file);
 assert.equal(c.wildLockRec.status,'free');assert.equal(c.wildLockRec.left,1336);
 assert.equal(c.__pcpWildHandoff(s).yield,true);start();
 if(old){assert.match(c.message(),/闪光优先/);assert.equal(clicks(),0);return}
 assert.equal(clicks(),1,c.message());c.spin166();assert.equal(clicks(),1);
 const a=c.plan(),r=a.wait;
 s.casino.sq[r.key]=1;s.casino.coins+=PCP.slotWin164(s,r.m,0);s.money-=a.picks[0].mult*2500;
 c.spin166();assert.equal(a.turns,1);assert.equal(clicks(),2);
 const max=PCP.wildMaxEntry(ch.routes,route.nm,1);
 update(max+13);assert(c.manualSafe166());
 update(max+12);assert(!c.manualSafe166());c.spin166();assert(!c.plan());assert.equal(clicks(),2);
 for(const n of [1,2,3,10]){update(n);assert(!c.manualSafe166())}
 update(1336);
 for(const [obj,k,v] of [[c,'wildNav',true],[c,'wildPending84',true],[c,'saveSequence',2],[s,'wildN',1434],[s.seed,'id',99],[s.rst,'battleShiny',true],[lock,'seenBattleAt',123],[c.wildLockRec,'action','switch'],[c.wildLockRec,'status','drift_pause']]){
  const prev=obj[k];obj[k]=v;assert(!c.manualSafe166(),k);obj[k]=prev;
 }
 assert(c.manualSafe166());console.log('PASS 1336, two clicks, settlement, no duplicate, boundary and interruptions');
}
const file=__dirname+'/game.js';verify(file,false);
if(process.argv[2]){
 verify(process.argv[2],true);
 const cases=[setup(process.argv[2]),setup(file)],times=[[],[]];
 for(let n=0;n<10;n++)for(const j of [n%2,1-n%2]){
  const t=process.cpuUsage(),c=cases[j].ctx;let ok=0;
  for(let k=0;k<10000;k++)ok+=+c.slotsFree182();
  const d=process.cpuUsage(t);assert.equal(ok,10000*j);
  if(n>=2)times[j].push(d.user+d.system);
 }
 console.log('CPU us / 10000 (different outcome)',times.map(x=>x.sort((a,b)=>a-b)));
}
