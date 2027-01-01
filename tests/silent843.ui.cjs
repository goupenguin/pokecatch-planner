'use strict';
// Exercise the real host without opening the planner or invoking any job
// directly. Advance only the initial wait, skip the between-batch sleeps
// and keep the original workers, storage notifications and input listeners.
const assert=require('node:assert/strict'),page407=require('./page407.cjs');
const engine=process.env.ENGINE407||'chromium';
const prepare407=page=>page.evaluate(()=>{
  const day=new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/Paris'}).format(Date.now());
  const realNow=Date.now,offset=Date.parse(day+'T20:00Z')-realNow();
  Date.now=()=>realNow()+offset;
  const script=document.createElement('script');
  script.type='application/json';script.src='/bundle/app.b24eef4629.js';
  document.head.append(script);window.BUILD='8d943327fc';
  mock.lastTick=Date.now();mock.tower={top:84};mock.eventTeams={};
  Object.assign(mock.under,{n:102,best:250,extra:1,used:{7:1},sent:3,next:['dark','ancient']});
  // Simulate a player who has opted out of automatic wild targets. Active
  // reservations are covered by night723 and take precedence over this queue.
  const owner=JSON.stringify({since:mock.trainer.since,id:mock.trainer.id});
  setup407.pcpWildLockQueue={v:1,updatedAt:Date.now(),items:[],prefs:[{owner,off:true,skip:[]}]};
  localStorage.setItem('pcp-wild-lock-queue',JSON.stringify(setup407.pcpWildLockQueue));
  store161();
  const stats=window.silent843={starts:[],work:0,late:0,gameWrites:0,raw:localStorage.getItem('gachamon-save-v1')};
  const put=Storage.prototype.setItem;
  Storage.prototype.setItem=function(k,v){
    if(k==='gachamon-save-v1'){stats.gameWrites++;throw Error('unexpected save')}
    return put.call(this,k,v);
  };
  const post=Worker.prototype.postMessage;
  Worker.prototype.postMessage=function(m,...a){
    if(m?.night689||m?.experiment||m?.nightTower689||m?.jobs?.[0]?.job?.planAt689){
      stats.work++;if(stats.paused)stats.late++;
    }
    return post.call(this,m,...a);
  };
  Object.defineProperty(window,'PCPIdle416',{configurable:true,set(api){
    const create=api.create;
    api.nightPace689=()=>async()=>{};
    api.create=o=>{
      let t=Date.now();
      const waits=new Map();
      window.advance843=ms=>{
        t+=ms;
        for(const [id,row] of waits)if(row.at<=t){
          waits.delete(id);row.fn();
        }
        return {count:stats.starts.length,work:stats.work,next:waits.size,ready:o.allow(600000)};
      };
      const queue=create({...o,now:()=>t,
        schedule(fn,ms){
          if(ms<600000)return setTimeout(fn,Math.min(50,ms));
          const id={};waits.set(id,{fn,at:t+ms});return id;
        },
        clear(id){if(!waits.delete(id))clearTimeout(id)},
        notify(s,k,...rest){if(s==='start'&&stats.starts.at(-1)!==k)stats.starts.push(k);return o.notify(s,k,...rest)}
      });
      return queue;
    };
    Object.defineProperty(window,'PCPIdle416',{value:api,configurable:true,writable:true});
  }});
});
page407(async(page,errors)=>{
  await page.waitForFunction(()=>window.advance843&&window.__pcpDiagnostics20?.().precompute&&setup407.pcpSnap?.mons?.length);
  await page.waitForFunction(()=>advance843(0).ready);
  const before=await page.evaluate(()=>advance843(599999));
  assert.equal(before.count,0);assert.equal(before.work,0);
  await page.evaluate(()=>advance843(1));
  const describe=()=>page.evaluate(()=>({
    starts:silent843.starts,count:silent843.work,late:silent843.late,gameWrites:silent843.gameWrites,
    status:setup407.pcpIdleStatus575,queue:__pcpDiagnostics20().precompute,
    cards:Object.keys(setup407).filter(k=>k.startsWith('pcpNight689_')&&!k.includes('advice')).length,
    tower:setup407.pcpTower418?.next?.res?.samples,
    route:setup407.pcpMorningUg026?.entry?.res?.route?.length,
    unchanged:silent843.raw===localStorage.getItem('gachamon-save-v1')
  }));
  try{
    await page.waitForFunction(()=>setup407.pcpNightWork843?.trials689,null,{timeout:120000});
  }catch(err){console.error(await describe(),errors);throw err}
  const active=await describe();
  assert.deepEqual(active.starts,['next-bloc','next-tower','next-under','next-candy']);
  assert.equal(active.tower,11);assert.ok(active.route>0);assert.equal(active.cards,96);
  assert.equal(active.status.cards843.bloc.count,96);
  await page.touchscreen.tap(364,790);
  await page.waitForFunction(()=>setup407.pcpIdleStatus575?.status==='paused');
  await page.evaluate(()=>{silent843.paused=true});
  await page.waitForTimeout(240);
  const after=await describe();
  assert.equal(after.late,0);assert.equal(after.queue.running,'');assert.equal(after.gameWrites,0);
  assert.ok(after.unchanged);assert.equal(after.status.kind,'next-candy');
  assert.equal(after.status.cards843.bloc.count,96);
  assert.equal((await page.evaluate(()=>advance843(599999))).count,4);
  assert.deepEqual(errors,[]);
  console.log('PASS',engine,'unopened planner, 10 minutes, 4 modes, tower samples',active.tower,'route',active.route,'block cards',active.cards,'trusted touch, no late work or game writes');
},{mini:true,economy:false,prepare407}).catch(err=>{console.error(err);process.exitCode=1});
