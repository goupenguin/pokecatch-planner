'use strict';
// Paired goal changes on the actual view and event worker, synthetic inventory only.
// Compare 6.3.6 goal selection with current selection under identical battle rules.
// --bench alternates three times. PCP_CLIENT=06354 also exercises the legacy rules.
const assert=require('node:assert/strict'),fs=require('node:fs'),{execFileSync}=require('node:child_process');
const pw=require(process.env.PCP_PLAYWRIGHT||'playwright');
const engine=process.env.ENGINE407||'chromium',bench=process.argv.includes('--bench');
const modern=(process.env.PCP_CLIENT||'0640')==='0640';
const week='2026-12-28',clock=Date.parse(week+'T06:10:00Z');
const goals=[22,105,115,125,105,135,145,155,165,175,120,130,1000000];
const files=new Map();
function source(name,base){
  const key=base+'|'+name;
  if(!files.has(key)){
    // 317827da used Firefox's tie order on every host. Its goal ranking and
    // uncached group replay remain independent of the new route cache.
    const reference=base&&(name==='view140.js'||name==='training140.js');
    let body=reference?execFileSync('git',['show','317827da:chrome/'+name],{maxBuffer:12<<20,windowsHide:true}):fs.readFileSync('chrome/'+name);
    if(name==='tower.js'){
      body=body.toString()+'\n{const run=PCT.run;self.runs=0;PCT.run=(...p)=>{self.runs++;return run(...p)}}';
    }else if(name==='view140.js'){
      // Memory hits render without rewriting the last persisted goal.
      const show='function show(res,job){';
      assert.ok(body.includes(show));
      body=body.toString().replace(show,show+'window.shown640=res;');
    }else if(name==='evtworker.js'){
      body="const send640=postMessage.bind(self);self.postMessage=d=>send640(d.t==='done'?{...d,runs:self.runs}:d);\n"+body;
    }
    files.set(key,body);
  }
  return files.get(key);
}
async function run(browser,base,rollover){
  const page=await browser.newPage({viewport:{width:390,height:844},timezoneId:'Asia/Shanghai'});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  try{
    await page.route('**/*',r=>{
      const u=new URL(r.request().url()),name=u.pathname.slice(1);
      if(u.origin!=='http://localhost')return r.abort();
      if(!name)return r.fulfill({contentType:'text/html',body:'<!doctype html><meta charset="UTF-8"><main></main>'});
      if(!/^(?:data\/)?[\w.-]+$/.test(name)||!fs.existsSync('chrome/'+name))return r.abort();
      return r.fulfill({contentType:name.endsWith('.js')?'application/javascript':'application/json',body:source(name,base)});
    });
    await page.goto('http://localhost/');
    await page.evaluate(()=>{
      window.saves={};
      window.browser={runtime:{getManifest:()=>({version:'test'})},storage:{local:{get:async()=>({...saves}),set:async d=>Object.assign(saves,d)},onChanged:{addListener(){}}}};
    });
    for(const name of ['combat-core569','core','calc','bloc','cf','tower','view140'])await page.addScriptTag({url:'/'+name+'.js'});
    const measured=await page.evaluate(async({week,clock,goals,base,modern,rollover})=>{
      // The view takes the live week. Keep worker timeouts on the real clock.
      const now=Date.now;
      let offset=clock-now();
      Date.now=()=>now()+offset;
      const data={};
      await Promise.all(['species','evo','bloc','moves','xp'].map(async n=>{data[n]=await fetch('/data/'+n+'.json').then(r=>r.json())}));
      PCC.setData(data);
      const ids=[717,384,483,48701,250,382,644,150,6,9,3,149,248,376,445,635,706,94,144,145,146,248,381,380,254,384,150,445,260,94];
      const mons=ids.map((i,j)=>({u:'a'+j,i,l:j%4===0?100:55+j,r:j%4===0?5:2,s:j%3===0,w:'box'}));
      const snap={client640:modern,seed:{id:635,since:11},lastTick:clock,mons,tower:{bestWeek:week,bestFloor:12,top:219,paid:{[week]:12}},towerInput:{chapter:83,unlocked:101},autoSwitch:false,items:{'rare-candy':25,'exp-candy-big':45},under:{gems:{}}};
      let jobs=0,runs=0;const root=document.querySelector('main');
      const make=()=>{
        jobs++;const w=new Worker('/evtworker.js'),post=w.postMessage.bind(w);
        w.postMessage=m=>post({...m,deadline:m.deadline-offset});
        w.addEventListener('message',e=>{if(e.data.t==='done')runs+=e.data.runs});
        return w;
      };
      const c=PCInvestView.controller(make,location.origin+'/data/',String);
      function wait(n){
        return new Promise((ok,fail)=>{
          const t=setTimeout(()=>{watch.disconnect();fail(Error('timeout '+n+' '+root.innerText.slice(-120)))},20000);
          const check=()=>{
            if(root.querySelector('[data-pcp=training140]')?.textContent.includes('冲击 '+n+' 层')){
              clearTimeout(t);watch.disconnect();ok();
            }
          };
          const watch=new MutationObserver(check);
          watch.observe(root,{childList:true,subtree:true});check();
        });
      }
      function apply(n){
        const input=document.querySelector('[data-tower-goal635]');
        input.value=String(n);document.querySelector('[data-apply-goal635]').click();
      }
      function answer(n){
        const res=window.shown640;
        if(res?.next?.f!==n)throw Error('wrong goal shown '+n);
        const display=root.querySelector('[data-pcp=training140]').innerText.split('刷新与估算时间')[0];
        const {rows,path174,done174,next174,next,rotation,checked,total,record,paid,base:report}=res;
        return {display,result:structuredClone({rows,path174,done174,next174,next,rotation,checked,total,record,paid,report})};
      }
      const results=[],checks=[];
      for(const [i,n] of goals.entries()){
        let t=performance.now(),a=jobs,b=runs;
        if(!i)c.mount(root,'tower',snap);else apply(n);
        await wait(n);void root.offsetHeight;
        const ms=performance.now()-t;
        results.push({n,ms,jobs:jobs-a,runs:runs-b,...answer(n)});
      }
      if(!base){
        const before=jobs,priorRuns=runs;
        const refresh=[...root.querySelectorAll('button')].find(x=>x.textContent.endsWith('按当前阵容重算'));
        refresh.click();await wait(goals.at(-1));
        if(jobs!==before+1||runs<=priorRuns)throw Error('explicit refresh did not replay');
        checks.push(answer(goals.at(-1)));
        const player={...snap,seed:{...snap.seed,id:640}};
        c.mount(root,'tower',player);await wait(22);
        if(jobs!==before+2)throw Error('old owner reused');
        if(rollover){
          // The same old snapshot spans Paris midnight, then UTC Monday.
          // The chosen goal expires only at the latter boundary.
          apply(105);await wait(105);
          const monday=Date.parse(week)+7*86400000;
          for(const minutes of [-90,-30,30]){
            const j=jobs,r=runs,n=minutes<0?105:22;
            offset=monday+minutes*60000-now();
            c.mount(root,'tower',player);await wait(n);
            const res=window.shown640;
            if(jobs!==j+1||runs<=r)throw Error('stale sample reuse '+minutes);
            checks.push({day:PCP.ugDate(),week:res.samples635.week640,...answer(n)});
          }
        }
        apply(134);await new Promise(resolve=>setTimeout(resolve,8));c.stop();
        if(root.querySelector('[data-pcp=training140]'))throw Error('stop retained a running panel');
      }
      c.stop();return {results,checks};
    },{goals,base,week,clock,modern,rollover});
    assert.deepEqual(errors,[]);
    const {results,checks:[fresh,sunday,midnight,monday]}=measured;
    if(!base){
      const {display,result}=results.at(-1);
      assert.deepEqual(fresh,{display,result},'warm goal vs explicit cold replay');
      if(rollover){
        assert.notEqual(sunday.day,midnight.day);
        assert.equal(midnight.day,monday.day);
        assert.deepEqual([sunday.week,midnight.week,monday.week],[week,week,'2027-01-04']);
        assert.deepEqual(midnight.result,sunday.result,'same week after daily reset');
        assert.deepEqual([sunday.result.next.f,midnight.result.next.f,monday.result.next.f],[105,105,22]);
        assert.deepEqual([midnight.result.record,midnight.result.paid,monday.result.record,monday.result.paid],[12,12,0,0]);
        assert.notDeepEqual(monday.result.report.values,midnight.result.report.values,'new weekly opponents');
      }
    }
    return results;
  }finally{await page.close()}
}
async function main(){
  // Load both revisions before measuring, so git and disk reads stay outside the timer.
  for(const old of [true,false]){
    for(const m of ['combat-core569','core','calc','bloc','cf','tower','view140','evtworker','training140','tower-engine'])source(m+'.js',old);
    for(const m of ['species','evo','bloc','moves','xp'])source('data/'+m+'.json',old);
  }
  const browser=await pw[engine].launch({headless:true}),samples=[[],[]];
  try{
    for(let i=0;i<(bench?3:1);i++){
      for(const k of (i%2?[1,0]:[0,1]))samples[k].push(await run(browser,!k,i===0));
      const [a,b]=samples.map(x=>x[i]);
      for(const [j,y] of b.entries()){
        assert.equal(y.result.report.values.length,5);
        assert.equal(y.result.checked,12);
        assert.deepEqual(y.result.report,b[0].result.report,'goal changes preserve paired floors and pay');
        assert.deepEqual(y.result,a[j].result,'result '+y.n);
        assert.equal(y.display,a[j].display,'price and display '+y.n);
      }
      assert.ok(b[0].runs>0&&b[0].runs===a[0].runs,'same cold work');
      const changed=xs=>xs.slice(1).reduce((sum,x)=>sum+x.runs,0);
      assert.ok(changed(b)<=changed(a)*.8,'at least 20% fewer battles for the same goals');
      assert.deepEqual(b[4].result,b[1].result,'return to previous goal');
      assert.ok(b[2].runs<a[2].runs);
      assert.equal(b[4].jobs,0);
      for(const x of b.slice(5))assert.deepEqual([x.jobs,x.runs],[0,0],'complete replay '+x.n);
    }
    for(const [k,runs] of samples.entries()){
      const median=list=>list.slice().sort((a,b)=>a-b)[list.length>>1];
      const cost=(start,end)=>Math.round(median(runs.map(run=>run.slice(start,end).reduce((s,x)=>s+x.ms,0)))*10)/10;
      console.log(engine,modern?'0.6.40+':'legacy',k?'current':'6.3.6 goals','cold',cost(0,1),'changed',cost(1),'warm',cost(5),'ms; battles',runs[0].map(x=>x.runs).join(','));
    }
    console.log('PASS',engine,goals.length,'goals, training order, costs, rewards, older goal, refresh, day, week, owner and stop');
  }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1});
