'use strict';
// Node 22.13+, Playwright Chromium. Use heat515's offline synthetic client.
// node tests/soak696-real.ui.cjs <unpacked baseline> <unpacked candidate> [hours=8]
// Real clock. Counts document timer callbacks, not OS wakeups or worker CPU.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {DatabaseSync}=require('node:sqlite');
const {setTimeout:wait}=require('node:timers/promises');
const {chromium}=require(process.env.PCP_PLAYWRIGHT||'playwright');
const setup=require('./heat515.ui.cjs');
const [base,next,hours='8']=process.argv.slice(2);
const part=Number(process.env.WINDOW696||300000);
const duration=Number(hours)*3600000;
const box=process.env.BOX515=process.env.BOX515||'1544';
assert.ok(base&&next&&Number(box)>=6&&part>=2500&&Number.isSafeInteger(part/2500));
assert.ok(duration>0&&Number.isSafeInteger(duration/part),'use a whole number of sampling windows');
const version=dir=>JSON.parse(fs.readFileSync(path.join(dir,'manifest.json'),'utf8')).version;
const keys=['TaskDuration','ScriptDuration','LayoutDuration','RecalcStyleDuration','ThreadTime','JSHeapUsedSize','Nodes','JSEventListeners','Documents'];
async function hooks(p){
  await p.addInitScript(()=>{
    localStorage.setItem('pokecatch-perf',JSON.stringify({atk:true,capture:true,evo:true,intro:true,reward:true,
      weather:false,glint:false,alive:true,banner:false,bg:false,glass:false,sleep:300000}));
    const c=window.count696={interval:0,timeout:0,frame:0,long:0,msLong:0,deepChanges:0};
    const wrap=(name,key)=>{
      const fn=window[name];
      window[name]=function(f,...args){
        if(typeof f!=='function')return fn.call(this,f,...args);
        return fn.call(this,function(...params){c[key]++;return f.apply(this,params)},...args);
      };
    };
    wrap('setTimeout','timeout');wrap('setInterval','interval');wrap('requestAnimationFrame','frame');
    window.addEventListener('pcp-deep-idle583',()=>c.deepChanges++);
    new PerformanceObserver(list=>{
      for(const e of list.getEntries()){c.long++;c.msLong+=e.duration}
    }).observe({type:'longtask'});
  });
}
async function run(){
  const id=Date.now(),ctx=[],jobs=[];
  fs.mkdirSync('dist',{recursive:true});
  const db=new DatabaseSync('dist/soak696.sqlite');
  db.exec('PRAGMA busy_timeout=5000; CREATE TABLE IF NOT EXISTS samples(run INTEGER, arm TEXT, version TEXT, step INTEGER, wall INTEGER, mode TEXT, metrics TEXT, PRIMARY KEY(run,arm,step))');
  const write=db.prepare('INSERT INTO samples VALUES(?,?,?,?,?,?,?)');
  const browser=await chromium.launch({headless:true});
  let release,shared,failed;
  const end=new Promise(ok=>{release=ok});
  const configs=[['off',base],['base',base],['candidate',next]];
  console.log(JSON.stringify({id,box,part,duration,builds:configs.map(([name,dir])=>[name,version(dir)]),browser:browser.version()}));
  // Give all three isolated contexts the same generated collection, never log it.
  async function prepare(p){
    const result=await p.evaluate(other=>{
      const a=real440,E=a.Game,s=E.S;
      if(other){s.mons=other.mons;s.team=other.team}
      s.stats.battles=1000;
      E.save();a.Screens.team.render();
      return {mons:s.mons,team:s.team};
    },shared);
    if(!shared)shared=result;
    else assert.ok(JSON.stringify(result)===JSON.stringify(shared),'fixture differs');
  }
  async function start([label,dir]){
    process.env.CHROME515=dir;process.env.REF515=label==='off'?'off':'working';
    let begin,abort;
    const ready=new Promise((ok,no)=>{begin=ok;abort=no});
    const job=setup(browser,390,async p=>{
      if(label==='off')await prepare(p);
      const cdp=await p.context().newCDPSession(p);
      await cdp.send('Performance.enable');
      p.on('crash',()=>{failed=Error(label+' crashed')});
      p.on('pageerror',e=>{failed=e});
      ctx.push({label,v:version(dir),p,cdp});begin();await end;
    },prepare,hooks);
    job.catch(e=>{failed=e;abort(e)});jobs.push(job);
    await ready;
  }
  let saves=0,late=0;
  async function sample(step,mode,collect){
    if(failed)throw failed;
    await Promise.all(ctx.map(async({label,v,p,cdp})=>{
      if(collect)await cdp.send('HeapProfiler.collectGarbage');
      const r=await p.evaluate(()=>{
        const s=real440.Game.S;
        return {...count696,saves:s.stats.battles-1000,screen:current515,visible:!document.hidden,box:s.mons.length,
          writes:writes515,deep:document.documentElement.hasAttribute('data-pcp-deep-idle583')};
      });
      const stats=await cdp.send('Performance.getMetrics');
      const byName=Object.fromEntries(stats.metrics.map(m=>[m.name,m.value]));
      for(const key of keys){assert.ok(Number.isFinite(byName[key]),key);r[key]=byName[key]}
      assert.equal(r.saves,saves);assert.equal(r.box,+box);assert.equal(r.screen,'team');assert.ok(r.visible);
      Object.assign(r,{workers:p.workers().length,collect,late});
      write.run(id,label,v,step,Date.now(),mode,JSON.stringify(r));
      if(collect||step%3===0)console.log(label,step,mode,'saves',saves,'listeners',r.JSEventListeners,'workers',r.workers,'heapMB',Math.round(r.JSHeapUsedSize/1048576),'late',late);
    }));
  }
  try{
    for(const config of configs)await start(config);
    shared=null;
    await wait(12000);
    await sample(0,'start',true);
    const startTime=performance.now();
    const until=async ms=>{const delta=startTime+ms-performance.now();if(delta>0)await wait(delta)};
    for(let i=0;i<duration/part;i++){
      const mode=i%12<6?'idle':'xp';
      if(mode==='xp')for(let j=0;j<part;j+=2500){
        const due=i*part+j;
        await until(due);
        // Do not send a burst on wake from a system suspend.
        if(performance.now()-startTime-due>1500){late++;continue}
        if(failed)throw failed;
        await Promise.all(ctx.map(({p})=>p.evaluate(()=>{
          const E=real440.Game,s=E.S;
          s.money++;s.stats.battles++;
          for(let k=0;k<6;k++)s.mons[k].xp=(s.mons[k].xp||0)+1;
          E.save();
        })));
        saves++;
      }
      await until((i+1)*part);
      await sample(i+1,mode,(i+1)%12===0||i+1===duration/part);
    }
    release();await Promise.all(jobs);
    assert.equal(late,0,'missed host pulses; compare only valid windows');
    console.log('PASS SOAK696',id,'elapsedMs',Math.round(performance.now()-startTime),'saves',saves);
  }finally{
    release();await browser.close();db.close();
  }
}
run().catch(e=>{console.error(e);process.exitCode=1});
