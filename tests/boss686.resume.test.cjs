'use strict';
// Reuse the shipped resume loop with a fixed clock and scripted native save receipts.
// Optional: pass a previous game.js to time the same missed forecasts on both versions.
const fs=require('node:fs'),assert=require('node:assert/strict'),vm=require('node:vm');
function compile(path){
  const src=fs.readFileSync(path,'utf8');
  const i=src.indexOf('  function receipt685('),j=src.indexOf('    const saved=sessionStorage.getItem(carry685);',i);
  const k=src.lastIndexOf('\n  try{',j);
  assert(i>0&&j>k&&k>i);
  const manual=src.indexOf('  function manual692(');
  return new vm.Script((manual<0?'':src.slice(manual,src.indexOf('  async function settleStart686(',manual)))+
    src.slice(i,k)+'\n;dockReceipt686=()=>{};');
}
async function exercise(script,options={}){
  const tick=1800000000000;
  const job={id:150,shiny:false,at:tick+800,min:tick,until:tick+600000,previous:0,owner:1,mode:'5',round:1,rows:[],...options.job};
  const data={start:tick,target:150,balls:4,elapsed:null,...options.forecast};
  const original={owner:1,lastTick:tick,stats:{awayMs:200},team:[1],mons:[],legTries:{150:2}};
  let now=job.at,title=true,clicked=null,next=null,reads=0,delays=0,freed=0;
  const listeners=new Map();
  const ui={box:{isConnected:true,contains:()=>false,remove(){}},end:{hidden:true,remove(){}},history:{},status:{},hint:{},button:{},mask:{remove(){}}};
  const button={textContent:'继续',getClientRects:()=>[1],click(){assert(title);title=false;clicked=now}};
  const context={
    window:{},document:{body:{classList:{contains:()=>title}},querySelector:()=>null,
      querySelectorAll:()=>options.duplicate?[button,button]:[button]},
    getComputedStyle:()=>({visibility:'visible'}),
    Date:class extends Date{static now(){return now}},
    pane685:()=>ui,run685:job,autoTake:()=>1,autoFree:()=>freed++,legName:()=>'Fixture',
    onGlobal588(_,event,f){listeners.set(event,f);return ()=>listeners.delete(event)},
    check685(){},tabOwner:{tick:()=>true},known677:()=>true,
    control20:{valid:()=>!options.lost||!clicked},owner685:s=>s.owner,
    match685(j,s){if(s.team[0]!==1)throw Error('changed team')},
    async createPCPWorker(){return {postMessage(){this.onmessage({data})},terminate(){}}},
    rawTimer588(fn,ms){
      if(ms===12000)return 1; // synchronous worker above
      delays++;now+=ms;
      if(options.takeover&&!clicked){
        listeners.get('keydown')?.({isTrusted:true,type:'keydown',key:'Escape'});
        assert.equal(ui.end.hidden,false);ui.end.onclick({isTrusted:true});
      }
      if(options.conflict&&clicked)listeners.get('storage')?.({key:'gachamon-save-v1'});
      fn();return 2;
    },
    cancelRaw588(){},replayInput685:raw=>({raw}),replaySave677:raw=>raw,sameAway677:(a,b)=>a===b,
    rawSave(){
      reads++;
      if(!clicked||now-clicked<(options.ready??500))
        return JSON.stringify(options.edit&&now>job.at?{...original,owner:2}:original);
      const s={...original,lastTick:tick+(options.advance??3000)};
      if(options.swap)s.owner++;
      if(options.team)s.team=[2];
      if(options.away)s.stats={awayMs:200+options.away};
      if(options.caught)s.mons=[{id:150,uid:'new',caughtAt:now,tries:options.tries??6}];
      return JSON.stringify(s);
    },
    launch685(j,s){assert.equal(j.previous,tick);assert(s.lastTick>=tick+2500);next=now},
    dockReceipt686(){}
  };
  script.runInNewContext(context);
  await context.resume685(job);
  if(!next){assert.equal(listeners.size,0);assert.equal(freed,options.duplicate?0:1)}
  return {next:next?next-tick:null,clicked:clicked?clicked-tick:null,delay:next?next-clicked:null,reads,delays,note:ui.status.textContent};
}
(async()=>{
  const script=compile('chrome/game.js');
  const ready=[500,1500,2500,4000,7500,12000];
  const samples=async x=>Promise.all(ready.map(ms=>exercise(x,{ready:ms})));
  const current=await samples(script);
  for(const [i,r] of current.entries()){
    assert.equal(r.clicked,2800);assert.equal(r.delay,ready[i]);
  }
  const summarize=rows=>['next','reads','delays'].map(k=>rows.reduce((sum,r)=>sum+r[k],0));
  if(process.argv[2]){
    const baseline=await samples(compile(process.argv[2]));
    for(const [i,r] of baseline.entries()){
      assert.equal(r.clicked,current[i].clicked);assert(r.next>=current[i].next);
    }
    console.log('6 misses total [ms, raw reads, timer wakes]',summarize(baseline),'to',summarize(current));
  }
  for(const args of [{edit:true},{takeover:true},{duplicate:true},{forecast:{target:151}},{forecast:{elapsed:300001}},
    {job:{mode:'first'},forecast:{elapsed:42000,balls:2}}]){
    const r=await exercise(script,args);assert.equal(r.clicked,null);assert.equal(r.next,null);
  }
  for(const args of [{job:{once:true}},{job:{round:30}},{job:{until:1800000003000}},{advance:2499},{ready:Infinity},
    {swap:true},{team:true},{lost:true},{conflict:true}]){
    const r=await exercise(script,args);assert.equal(r.clicked,2800);assert.equal(r.next,null);
  }
  const hit={forecast:{elapsed:42000}};
  const unresolved=await exercise(script,hit);
  assert.equal(unresolved.next,null);assert.match(unresolved.note,/未确认离线结算/);
  const late=await exercise(script,{...hit,away:49000});
  assert.equal(late.clicked,50800);assert(late.delay>=5000); // 1 s checks start 800 ms into the title
  const actual=await exercise(script,{...hit,away:49000,caught:true});
  assert.equal(actual.next,null);assert.match(actual.note,/已核实入包.*离线第 4 球/);
  const wrong=await exercise(script,{...hit,away:49000,caught:true,tries:5});
  assert.match(wrong.note,/未核实离线球数/);
  const online=await exercise(script,{caught:true});
  assert.match(online.note,/已核实入包/);assert(!online.note.includes('离线第'));
  console.log('PASS BOSS686 6 native save timings, 15 stops, 5 receipt and grace-period cases');
})().catch(e=>{console.error(e);process.exitCode=1});
