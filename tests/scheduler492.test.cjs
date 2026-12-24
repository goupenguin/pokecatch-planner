'use strict';
// node tests/scheduler492.test.cjs [4.0.68 checkout]
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const script=root=>{
 const src=fs.readFileSync(path.join(root,'chrome/game.js'),'utf8');
 const between=(a,b)=>{const i=src.indexOf(a),j=src.indexOf(b,i);assert(i>0&&j>i);return src.slice(i,j)};
 return new vm.Script(between('const timers=new Map(), observers=', 'function setPaused(')+
   between('const schedule=(hud,f,t,','const setTimeout=(f,t,')+
   'Object.assign(this,{startScheduler,stopScheduler,hudInterval,setInterval,clearInterval})');
};
const current=script('.');
function env(app=current){
 let mono=0,wall=1000000,seq=0,wakes=0,frame=0;
 const armed=new Map(),schedule=(fn,dt,repeat)=>{
   assert(Number.isSafeInteger(dt)&&dt>=1&&dt<2147483647,'invalid delay '+dt);
   armed.set(++seq,{fn,at:mono+dt,repeat:repeat?dt:0});return seq;
 };
 const clear=k=>armed.delete(k);
 const ctx={window:{setInterval:(f,d)=>schedule(f,d,true),setTimeout:(f,d)=>schedule(f,d),clearInterval:clear,clearTimeout:clear},
   Date:{now:()=>wall+mono},performance:{now:()=>mono+frame},dead:()=>false,
   document:{hidden:false},panelActive:false,paused:false,pureAFK:false,PERF:{until:0},console,
   perfTrip:()=>{ctx.PERF.until=ctx.Date.now()+4000}};
 app.runInNewContext(ctx);
 return Object.assign(ctx,{wakes:()=>wakes,count:()=>armed.size,now:()=>mono,
   delay:()=>Math.min(...[...armed.values()].map(t=>t.at))-mono,jump:ms=>wall+=ms,cost:ms=>frame+=ms,
   advance(ms){
     const end=mono+ms;
     while(armed.size){
       const [id,job]=[...armed].sort((a,b)=>a[1].at-b[1].at)[0];
       if(job.at>end)break;
       assert(++wakes<10000,'timer storm');mono=job.at;
       if(job.repeat)job.at+=job.repeat;else armed.delete(id);
       job.fn();
     }
     mono=end;
   }});
}
function run(app){
 const t=env(app),calls=[];
 const job=(k,dt)=>t.hudInterval(()=>calls.push([t.now(),k]),dt);
 for(const [k,dt] of [5000,30000,15000,5000,60000,15000,15000].entries())job(k,dt);
 t.setInterval(()=>assert.fail('closed panel'),1000);
 const start=performance.now();
 t.advance(600000);
 assert.equal(t.count(),1);
 return {ms:performance.now()-start,calls,wakes:t.wakes()};
}
const after=run(current);
assert.equal(after.wakes,120);assert.equal(after.calls.length,390);
if(process.argv[2]){
 const prev=script(process.argv[2]),before=run(prev);
 assert.deepEqual(after.calls,before.calls);assert.equal(before.wakes,600);
 const measures=[[],[]];
 for(let i=0;i<9;i++)for(const j of i%2?[1,0]:[0,1]){
   const r=run(j?current:prev);assert.deepEqual(r.calls,before.calls);
   measures[j].push(r.ms);
 }
 console.log('10 min, all',after.calls.length,'callbacks equal. Wakes',before.wakes,after.wakes,'median virtual ms',measures.map(t=>t.sort((a,b)=>a-b)[4].toFixed(3)));
}
{
 const t=env(),log=[];
 const idle=t.hudInterval(()=>log.push('idle'),20000);
 t.advance(20);
 const short=t.hudInterval(()=>log.push('short'),800);
 assert.equal(t.delay(),1000);t.clearInterval(short);assert.equal(t.delay(),19980);
 t.advance(19980);assert.deepEqual(log,['idle']);t.clearInterval(idle);assert.equal(t.count(),0);
 const panel=t.setInterval(()=>log.push('panel'),5000);
 assert.equal(t.count(),0);t.panelActive=true;t.startScheduler();assert.equal(t.count(),1);
 t.advance(5000);t.clearInterval(panel);assert.deepEqual(log,['idle','panel']);assert.equal(t.count(),0);
}
{
 const t=env(),s=[];
 const a=t.hudInterval((v)=>{s.push(v);t.clearInterval(a);t.clearInterval(b);t.cost(10);t.hudInterval(()=>s.push(4),2000)},1000,1);
 const b=t.hudInterval(()=>assert.fail('removed'),1000);
 const c=t.hudInterval(()=>{s.push(3);t.clearInterval(c)},1000);
 t.advance(1000);assert.deepEqual(s,[1]);assert.equal(t.delay(),32);
 t.advance(32);assert.deepEqual(s,[1,3]);t.advance(1968);assert.deepEqual(s,[1,3,4]);
 t.dead=()=>true;t.advance(2000);assert.equal(t.count(),0);
}
{
 const t=env();let n=0;
 t.hudInterval(()=>{n++;if(n===1)t.cost(102)},5000);
 t.hudInterval(()=>n++,5000);
 t.advance(5000);assert.equal(n,1);assert.equal(t.delay(),4000);
 t.advance(4000);assert.equal(n,2);
 t.jump(-300000);t.advance(1000);assert.equal(t.delay(),5000);
 t.advance(5000);assert.equal(n,4);
 t.jump(3600000);t.advance(5000);assert.equal(n,6);
 t.document.hidden=true;t.advance(600000);assert.equal(n,6);assert.equal(t.count(),0);
 t.document.hidden=false;t.startScheduler();t.advance(1);assert.equal(n,8);
}
console.log('PASS wall-clock jumps, panel, cancellation, mutation, 8ms budget, 4s slowdown, no catch-up burst');
