'use strict';
// A real content script, original browser workers, compressed storage and
// actual panel controllers. Advance the game clock only after both writes.
const page407=require('./page407.cjs'),assert=require('node:assert/strict');
const engine=process.env.ENGINE407||'chromium';
async function instrument(page){
  await page.evaluate(()=>{
    window.prep689={workers:0,trials:0};
    Object.defineProperty(window,'PCPIdle416',{configurable:true,set(api){
      const create=api.create;
      api.create=opts=>{prep689.queue=opts;return create(opts)};
      Object.defineProperty(window,'PCPIdle416',{value:api,configurable:true,writable:true});
    }});
    window.Worker=class extends Worker{
      postMessage(m,...rest){
        if(m.graduate403||m.experiment)prep689.workers++;
        if(m.experiment)prep689.trials+=m.experiment.paired403;
        super.postMessage(m,...rest);
      }
    };
  });
}
page407(async(page,errors)=>{
  await page.waitForFunction(()=>setup407.pcpSnap?.mons?.length&&prep689.queue);
  const start=await page.evaluate(async()=>{
    const V=PCGraduateView,q=prep689.queue;
    const snap=q.snapshot(16*60000).snap;
    const jobs=['next-bloc','next-candy'].map(kind=>q.jobs.find(j=>j.kind===kind));
    if(!jobs.every(Boolean))return {error:'night job absent'};
    const store=browser.storage.local,original=store.set,abort=new AbortController();
    const [item,factory]=jobs.map(j=>j.prepare({snap,nightReady:true}));
    const all=V.nightCases689(item,(await (await fetch('/data/bloc.json')).json()).bosses);
    const b=all[0],c=V.nightCases689(factory)[0];
    prep689.day=item.day;
    prep689.file={v:1,day:item.day,candy:{day:item.day,type:c.arg},bloc:{day:item.day,boss:b.arg,taste:b.taste}};
    prep689.reset=item.reset;
    prep689.raw=localStorage.getItem('gachamon-save-v1');
    const pace=PCPIdle416.nightPace689;
    PCPIdle416.nightPace689=()=>async()=>{};
    let written=0;
    store.set=async patch=>{
      await original(patch);
      if(Object.keys(patch).some(k=>k.startsWith('pcpNight689_'))&&++written===all.length+1)abort.abort();
    };
    try{
      await jobs[0].run(item,abort.signal,()=>!abort.signal.aborted);
      await jobs[1].run(factory,abort.signal,()=>!abort.signal.aborted);
    }
    catch(err){if(!abort.signal.aborted)throw err}
    finally{store.set=original;PCPIdle416.nightPace689=pace}
    return {written,workers:prep689.workers,trials:prep689.trials,proof:!!(setup407.pcpChecked403_candy||setup407.pcpChecked403_bloc)};
  });
  console.log('night',engine,start);
  assert.equal(start.written,97);assert.ok(start.trials>=12);assert.equal(start.proof,false);
  const reboot=await page.evaluate(async()=>{
    const t=Date.now,shift=prep689.reset+3000-t();
    Date.now=()=>t()+shift;
    localStorage.setItem('pokecatch.dayfile',JSON.stringify(prep689.file));
    window.dispatchEvent(new CustomEvent('pcp-save-ready'));
    return PCP.ugDate()===prep689.day;
  });
  assert.equal(reboot,true);
  await page.waitForFunction(()=>setup407.pcpChecked403_candy&&setup407.pcpChecked403_bloc,null,{timeout:5000}).catch(async err=>{
    console.error(await page.evaluate(()=>[Object.keys(setup407).filter(k=>/689|403/.test(k)),PCP.ugDate(),prep689.queue.snapshot(0)?.program]));
    throw err;
  });
  const result=await page.evaluate(async()=>{
    const snap=prep689.queue.snapshot(0).snap,s={...snap,program8:PCP.day8(prep689.file)};
    let rejected=0,cold=0;
    const tags=[];
    for(const kind of ['candy','bloc']){
      const job=PCInvestView.request(kind,s);
      const proof=setup407['pcpChecked403_'+kind];
      if(!PCP.checkedTeam403(s,kind,job.arg,job.taste,proof))rejected++;
      const host=document.createElement('section');document.body.appendChild(host);
      const view=PCGraduateView.controller(()=>{cold++;throw Error('unexpected worker')},'/data/',String,()=>{});
      view.mount(host,job,null,{},true);
      await new Promise(resolve=>setTimeout(resolve,250));
      tags.push([host.dataset.cache476,host.dataset.stage440,host.dataset.samples405]);
      view.stop();host.remove();
    }
    for(let i=0;i<20;i++)dispatchEvent(new CustomEvent('pcp-save-ready'));
    const summary=setup407.pcpGraduate403_bloc.summary689;
    return {workers:prep689.workers,rejected,cold,tags,rows:summary?.rows.length,team:summary?.team.length,
      unchanged:localStorage.getItem('gachamon-save-v1')===prep689.raw};
  });
  console.log('morning',engine,result);
  assert.equal(result.workers,start.workers);assert.equal(result.cold,0);assert.equal(result.rejected,0);
  assert.equal(result.rows,6);assert.equal(result.team,10);assert.equal(result.unchanged,true);
  assert.ok(result.tags.every(([k,s])=>k==='1'&&s==='done'));
  assert.deepEqual(errors,[]);
  console.log('PASS NIGHT689',engine,'actual clock rollover, cached cards, no cold work or game save writes');
},{economy:false,prepare407:instrument}).catch(err=>{console.error(err);process.exitCode=1});
