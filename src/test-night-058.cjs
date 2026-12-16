const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
global.self=global;
require('./core.js');require('./reminders.js');require('./calc.js');require('./save-worker.js');
const game=fs.readFileSync(path.join(__dirname,'game.js'),'utf8');
const W=require('./data/wild.json'),species=require('./data/species.json');
const now=Date.UTC(2026,11,13,0,30);
const source=(left,right)=>game.slice(game.indexOf(left),game.indexOf(right,game.indexOf(left)));
function trips(){
  for(const from of [1,25,50,75,100,150]){
    for(let last=from-1;last<=1000;last++){
      const raw={under:{extra:2,slots:[{bay:1,from,end:now+60000,res:{floors:last},best:500,floor:4}]}};
      const snap=PCP.slim(raw),trip=snap.under.slots[0].trip;
      assert.equal(trip.passed,last-from+1);
      assert.equal(trip.reach,Math.min(last+1,1000));assert.equal(trip.complete,last===1000);
    }
  }
  const slots=[{bay:1,from:150,res:{floors:257},end:now+3420000},{bay:2,from:150,res:{floors:999},end:now+3300000}];
  const raw={under:{extra:2,slots}},before=JSON.stringify(raw),snap=PCP.slim(raw);
  assert.equal(before,JSON.stringify(raw));assert.equal(snap.under.slots[0].trip.passed,108);
  for(const rows of [PCR.hud(snap,null,now),PCR.todo(snap,null,now)]){
    assert(rows.some(r=>/2号队.*258层/.test(r.txt)));assert(rows.some(r=>/3号队.*到第1000层/.test(r.txt)));
  }
  for(const bad of [{recalled:now},{res:null},{res:{floors:1001}},{res:{floors:123.2}},{res:{floors:10}}]){
    assert.equal(PCP.slim({under:{slots:[{...slots[0],...bad}]}}).under.slots[0].trip,null);
  }
}
async function lock(){
  const ch=W.ch.find(ch=>ch.routes?.length),nm=ch.routes[0].nm;
  const raw={trainer:{since:123,id:'synthetic'},wildN:500,adv:{nodes:[{name:nm,type:'wild'}],chapter:ch.i,node:0},dex:{25:{shiny:true,regs:{kanto:1}}},mons:Array.from({length:500},(_,i)=>({id:1+i,uid:'m'+i,level:20}))};
  const queue={v:1,updatedAt:now,items:[{uid:'a',ci:ch.i,id:25,nm,at:555,createdAt:now},{uid:'b',ci:ch.i,id:4,nm,at:580,createdAt:now}]};
  let msg,fullCalls=0,fetches=0;
  const scope={PCC,PCP:{...PCP,slim(){fullCalls++;throw Error('unexpected full save')}},postMessage:m=>msg=m};
  global.fetch=()=>{fetches++;throw Error('unexpected data request')};
  const run=global.__pcpCreateSaveProcessor(scope);
  for(let i=0;i<720;i++){
    raw.wildN=500+i%120;
    raw.adv.battle=i%2?{wk:raw.wildN-1,kind:'wild',enemies:[{id:25,shiny:raw.wildN===556}]}:null;
    raw.mons[0].shiny=i%120>=56&&i>=120;raw.mons[0].wk=555;
    await run({data:{type:'save',lockOnly:true,id:i,raw:JSON.stringify(raw)}});
    assert.equal(msg.type,'result',msg.message);
    const full=PCP.slim(raw),mini=msg.snapshot;
    for(const k of ['dexCaught','dexHere','seed','rst','wildN','buffs','wildGifts','roam','linkSide'])assert.deepEqual(mini[k],full[k],k);
    const check=s=>PCP.wildLockQueueReconcile(queue,s,W,species,{now,allowUnlock:true});
    assert.deepEqual(check(mini),check(full));
    assert(!msg.pace&&!msg.lv&&!msg.wild&&!msg.signature);
  }
  const tick=id=>run({data:{type:'save',id,lockOnly:true,lockAck:id>801?801:null,raw:JSON.stringify(raw)}});
  raw.updatedAt=1;await tick(801);
  raw.updatedAt=2;await tick(802);assert.equal(msg.lockRef,801);assert.equal(msg.identical,true);
  raw.wildN++;await tick(803);assert(!msg.identical);assert.equal(msg.snapshot.wildN,raw.wildN);
  assert.equal(fullCalls,0);assert.equal(fetches,0);
}
function update(){
  let clicks=0,continues=0,modal=true,buttonText='重新加载',goText='新游戏',blocked=false;
  const storage=new Map(),visible={getClientRects:()=>[1]};
  const up={...visible,querySelectorAll:()=>[{...visible,textContent:buttonText,click:()=>clicks++}],querySelector:q=>({textContent:'有新版本！'})};
  const ctx={saving110:()=>true,tabOwner:{tick:()=>true},paused:false,pureAFK:true,dead:()=>false,rawSave:()=>1,panelActive:false,AUTO:{},getComputedStyle:()=>({visibility:'visible'}),
    sessionStorage:{getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v),removeItem:k=>storage.delete(k)},
    document:{querySelectorAll:()=>modal?[up]:[],querySelector:q=>q.includes('up-modal')?(modal?up:null):q.includes('ti-go')?{...visible,textContent:goText,click:()=>continues++}:blocked}};
  vm.runInNewContext(source('function morningWindow','const timers=new Map'),ctx);
  assert(ctx.morningWindow(now));assert(!ctx.morningWindow(now-1));assert(!ctx.morningWindow(now+1800000));
  buttonText='确定';ctx.checkGameUpdate(now);assert.equal(clicks,0);
  buttonText='重新加载';ctx.navigator={onLine:false};ctx.checkGameUpdate(now);assert.equal(clicks,0);
  ctx.navigator.onLine=true;ctx.wildFastTimer=1;ctx.checkGameUpdate(now);assert.equal(clicks,0);
  ctx.wildFastTimer=0;storage.set('pcp.reloadAt',String(now+3600000));
  ctx.checkGameUpdate(now);ctx.checkGameUpdate(now+5000);assert.equal(clicks,1);
  modal=false;ctx.checkGameUpdate(now+6000);assert.equal(continues,0);
  goText='继续';blocked=true;ctx.checkGameUpdate(now+7000);assert.equal(continues,0);
  blocked=false;ctx.checkGameUpdate(now+8000);ctx.checkGameUpdate(now+9000);assert.equal(continues,1);
}
(async()=>{trips();update();await lock();console.log('PASS trip boundaries, morning time, reload guards, 720 lock-only comparisons')})().catch(e=>{console.error(e);process.exitCode=1});
