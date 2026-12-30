'use strict';
// Node 22.13+. No game login. Two unpacked Chrome directories, baseline then candidate.
// Native init belongs to boot. Only leave, enter and render repeat on a page change.
const assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs');
const {DatabaseSync}=require('node:sqlite');
const {chromium}=require(process.env.PCP_PLAYWRIGHT||'playwright');
const setup=require('./heat515.ui.cjs');
const [base,next]=process.argv.slice(2);
const box=Number(process.env.BOX515=process.env.BOX515||1544);
const cycles=Number(process.env.CYCLES720||10);
const delay=Number(process.env.DELAY720||450);
const run=Date.now();
assert.ok(base&&next&&Number.isSafeInteger(cycles)&&cycles>=2&&delay>=100);
assert.equal(require('./client673.cjs').selected?.id,'06354');
async function hooks(page){
  await page.addInitScript(()=>{
    localStorage.setItem('pokecatch-perf',JSON.stringify({atk:true,capture:true,evo:true,intro:true,
      reward:true,weather:false,glint:false,alive:true,banner:false,bg:false,glass:false,sleep:300000}));
    // Store numeric handles only. Holding a callback here would distort GC.
    const active=new Map(),interval=window.setInterval,timeout=window.setTimeout;
    const clearI=window.clearInterval,clearT=window.clearTimeout;
    window.setInterval=function(fn,ms,...args){
      const id=interval.call(window,fn,ms,...args);
      active.set(id,'i'+(Number(ms)||0));return id;
    };
    window.setTimeout=function(fn,ms,...args){
      if(typeof fn!=='function')return timeout.call(window,fn,ms,...args);
      const id=timeout.call(window,function(...a){active.delete(id);return fn.apply(this,a)},ms,...args);
      active.set(id,'t'+(Number(ms)||0));return id;
    };
    window.clearInterval=id=>{active.delete(Number(id));clearI.call(window,id)};
    window.clearTimeout=id=>{active.delete(Number(id));clearT.call(window,id)};
    window.timers720=()=>{
      const counts={};
      for(const key of active.values())counts[key]=(counts[key]||0)+1;
      return counts;
    };
  });
}
async function main(){
  fs.mkdirSync('dist',{recursive:true});
  const db=new DatabaseSync('dist/life720.sqlite');
  db.exec('PRAGMA busy_timeout=5000; CREATE TABLE IF NOT EXISTS samples(run INTEGER, arm TEXT, version TEXT, cycle INTEGER, metrics TEXT, PRIMARY KEY(run,arm,cycle))');
  const log=db.prepare('INSERT INTO samples VALUES(?,?,?,?,?)');
  const browser=await chromium.launch({headless:true});
  let fixture;
  async function prepare(p){
    const result=await p.evaluate(shared=>{
      const a=real440,s=a.Game.S;
      if(shared){s.mons=shared.mons;s.team=shared.team}
      s.stats.battles=1000;a.Game.save();a.Screens.team.render();
      a.Screens.casino.init?.();
      const probes=new Set();
      const origin=new WeakMap();
      window.detached720=()=>{
        let retained=0,released=0,connected=0;
        const groups={};
        for(const ref of probes){
          const el=ref.deref();
          if(!el)released++;
          else if(el.isConnected)connected++;
          else{
            retained++;
            const k=origin.get(el);
            groups[k]=(groups[k]||0)+1;
          }
        }
        return {retained,released,connected,groups};
      };
      const seen=new WeakSet();
      const bars=new Map();
      window.reused720=()=>bars.size;
      window.show720=id=>{
        const active=document.querySelector('.screen.active');
        const nav=active.querySelector('[data-pcp=routes169]');
        if(nav){
          if(!bars.has(current515))bars.set(current515,new WeakRef(nav));
          if(bars.get(current515).deref()!==nav)throw Error('route bar replaced '+current515);
        }
        for(const el of active.querySelectorAll('[data-pcp],button,img')){
          if(!seen.has(el)){
            probes.add(new WeakRef(el));seen.add(el);
            origin.set(el,[current515,el.tagName,el.closest('[data-pcp]')?.dataset.pcp||el.classList[0]||el.parentElement?.classList[0]].join('/'));
          }
        }
        a.Screens[current515].leave?.();
        window.current515=id;
        a.App.refresh=()=>a.Screens[id].render();
        document.querySelectorAll('.screen').forEach(el=>el.classList.toggle('active',el.id==='screen-'+id));
        a.Screens[id].enter?.();a.Screens[id].render();
        if(id==='casino')document.querySelector('[data-cs-tab=slots]').click();
        return document.querySelector('.screen.active')?.id;
      };
      return {mons:s.mons,team:s.team};
    },fixture);
    if(!fixture)fixture=result;
    else assert.equal(JSON.stringify(result)===JSON.stringify(fixture),true,'input collection changed');
  }
  async function arm(name,dir){
    process.env.CHROME515=path.resolve(dir);process.env.REF515=name==='off'?'off':'working';
    const version=name==='off'?name:JSON.parse(fs.readFileSync(path.join(dir,'manifest.json'),'utf8')).version;
    const rows=[];
    await setup(browser,390,async p=>{
      if(name==='off')await prepare(p);
      const cdp=await p.context().newCDPSession(p);
      await cdp.send('Performance.enable');
      const sample=async n=>{
        await p.waitForTimeout(1050);
        await cdp.send('HeapProfiler.collectGarbage');
        const metrics=Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map(m=>[m.name,m.value]));
        const info=await p.evaluate(()=>({screen:current515,box:real440.Game.S.mons.length,...detached720(),
          live:document.getElementsByTagName('*').length,visible:!document.hidden,timers:timers720()}));
        assert.equal(info.screen,'team');assert.equal(info.box,box);assert.ok(info.visible);
        const row={...info,workers:p.workers().length};
        for(const k of ['TaskDuration','ScriptDuration','JSHeapUsedSize','Nodes','Documents','JSEventListeners']){
          assert.ok(Number.isFinite(metrics[k]),k);row[k]=metrics[k];
        }
        for(const k of ['i','t'])row[k]=Object.entries(info.timers).reduce((v,[tag,num])=>v+(tag[0]===k?num:0),0);
        log.run(run,name,version,n,JSON.stringify(row));rows.push(row);
        console.log(name,n,'listeners',row.JSEventListeners,'timers',row.i,row.t,'workers',row.workers,
          'nodes',row.Nodes,'live',row.live,'heap',row.JSHeapUsedSize,'detached',row.retained,'released',row.released);
      };
      await sample(0);
      for(let i=1;i<=cycles;i++){
        for(const id of ['underground','casino','team']){
          assert.equal(await p.evaluate(target=>show720(target),id),'screen-'+id);
          await p.waitForTimeout(delay);
        }
        if(i<=2||i%5===0||i===cycles)await sample(i);
      }
      // Let the game's 8-second callbacks expire. A separate post-idle entry
      // makes the GC measurement distinguishable from another page change.
      await p.waitForTimeout(9000);
      await sample(-1);
      const warm=rows[2],end=rows.at(-1);
      console.log(name,'after idle',JSON.stringify(end.groups));
      if(name!=='off'){
        assert.ok(await p.evaluate(()=>reused720())>=2,'native planner shortcuts were not exercised');
        assert.ok(Object.keys(end.groups).every(tag=>tag.endsWith('/routes169')),'detached controls outside the reusable nav bars');
      }
      assert.ok(end.released>0,'screen controls never released');
      assert.ok(end.i<=warm.i,'repeating timers grew');
      assert.ok(end.JSEventListeners<=warm.JSEventListeners,'event listeners grew');
      assert.ok(end.workers<=warm.workers,'worker count grew');
    },prepare,hooks);
    return rows;
  }
  try{
    console.log('LIFE720',run,browser.version(),box,cycles,delay);
    for(const [name,dir] of [['off',base],['base',base],['candidate',next]])await arm(name,dir);
  }finally{await browser.close();db.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1});
