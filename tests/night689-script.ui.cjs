'use strict';
const assert=require('node:assert/strict'),path=require('node:path');
const pw=require(process.env.PCP_PLAYWRIGHT||'playwright');
const engine=process.env.ENGINE407||'chromium';
async function main(){
  const b=await pw[engine].launch({headless:true});
  try{
    const p=await b.newPage({viewport:{width:390,height:844},hasTouch:true,serviceWorkers:'block',timezoneId:'Asia/Shanghai'});
    const errors=[];
    p.on('pageerror',err=>errors.push(err.message));p.setDefaultTimeout(12000);
    const host='https://pokecatch-online.app/';
    await p.route('**/*',r=>r.request().url()===host?r.fulfill({contentType:'text/html',body:'<!doctype html><div id="app"></div>'}):r.abort());
    await p.addInitScript(()=>{
      const write=Storage.prototype.setItem;
      Storage.prototype.setItem=function(k,v){
        if(k==='gachamon-save-v1')throw Error('unexpected game save');
        return write.call(this,k,v);
      };
    });
    async function launch(){
      await p.goto(host);
      await p.addScriptTag({path:path.resolve('pcplanner.user.js')});
      await p.locator('[data-pcp=btn]').evaluate(el=>el.click());
      const f=await(await p.waitForSelector('iframe[data-pcp=panel][data-health=ok]')).contentFrame();
      await f.waitForFunction(()=>window.PCP_APP?.data()?.endgame565&&PCP_APP.data().moves);
      return f;
    }
    const f=await launch();
    const result=await f.evaluate(async()=>{
      const ids=[483,716,64601,486,74601,382,647,639,500,250,260,384,405,244,646,3,6,383,609,249,487,484,493,59,145,445,150,376,448,381];
      const s=PCP.slim({trainer:{id:22,since:11},mons:ids.map((id,i)=>({id,uid:123+i,level:98,rank:3,shiny:i===0,where:'box'}))});
      Object.assign(s,{lastTick:Date.now(),team:s.mons.slice(0,6).map(m=>m.u),eventTeams:{},story:{unlocked:101,badges:['Maître Hoenn','Maître Kalos']},bloc:{},candy:{}});
      const api=window.browser||window.chrome,store=api.storage.local;
      const V=PCGraduateView,night=V.nightItem689(s),bosses=PCP_APP.data().bloc.bosses;
      const jobs=V.nightCases689(night,bosses),bloc=jobs[0],c=jobs.find(j=>j.kind==='candy');
      const abort=new AbortController();let count=0;
      try{
        await V.warmNight689(night,{signal:abort.signal,resume:{},bosses,valid:()=>true,rest:async()=>{},url:api.runtime.getURL('data/'),
          makeWorker:file=>new Worker(file),store:{get:k=>store.get(k),set:async data=>{await store.set(data);if(++count===jobs.indexOf(c)+1)abort.abort()}}});
      }catch(err){if(!abort.signal.aborted)throw err}
      return {s,count,reset:night.reset,p:{day:night.day,candy:c.arg,bloc:{boss:bloc.arg,taste:bloc.taste}}};
    });
    assert.equal(result.count,97);
    const next=await launch();
    const hits=await next.evaluate(async({s,p,reset})=>{
      Date.now=()=>reset+10000;s.program8=p;s.lastTick=Date.now();
      const store=(window.browser||window.chrome).storage.local,checks=[];
      for(const kind of ['bloc','candy']){
        const job=PCInvestView.request(kind,s);
        const hit=await PCGraduateView.adoptNight689(job,store,()=>true);
        const key='pcpChecked403_'+kind,proof=(await store.get(key))[key];
        checks.push(!!hit&&!!PCP.checkedTeam403(s,kind,job.arg,job.taste,proof));
      }
      return checks;
    },result);
    assert.deepEqual(hits,[true,true]);assert.deepEqual(errors,[]);
    console.log('PASS NIGHT689',engine,'single-file worker, IndexedDB, restart and both proofs');
  }finally{await b.close()}
}
main().catch(err=>{console.error(err);process.exitCode=1});
