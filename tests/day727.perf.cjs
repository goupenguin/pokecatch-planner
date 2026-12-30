'use strict';
// Measure dialog construction and the first layout, including the existing
// app event dispatcher. Avoid network assets. Do not charge frame waits as CPU.
const assert=require('node:assert/strict'),path=require('node:path');
const play=require(process.env.PCP_PLAYWRIGHT||'playwright');
const {prepare699}=require('./slim699.ui.cjs');
const engine=process.env.ENGINE407||'chromium';
const roots=[path.resolve(process.env.DAY727_OLD||'dist/6.5.75-chrome'),path.resolve(process.env.PCP_PANEL699||'chrome')];
async function open(browser,root){
  const {page:p,load,fixture,errors,version}=await prepare699(browser,390,844,root,false,true);
  await load();await fixture('large');
  await p.waitForSelector('.home105');
  await p.evaluate(()=>{
    const s=sample699;
    const day=PCP.ugDate(),count=PCP.ownCnt;
    window.calls727=0;
    PCP.ownCnt=(...args)=>{calls727++;return count(...args)};
    window.switch727=(busy,n=0)=>{
      const snap={...s,seed:{since:42,id:'offline'},money:100+n,story:{...s.story,unlocked:101},
        eggs:[],dexShiny:s.dexShiny.filter(i=>+i!==1),program8:{day,bosses:{}},raidDaily:null,candy:{ignoreLock:true},bloc:{played:day,runs:2},
        mons:s.mons.map((m,i)=>({...m,w:i<busy?'pension':'box'})),
        under:{day,sent:0,used:{},slots:[],regionBlocked:[],extra:3,next:['dark','flooded','volcanic','crystal']}};
      PCP_APP.setSnap(snap,'manual');
    };
    window.measure727=()=>{
      calls727=0;
      const t=performance.now();
      document.querySelector('header [data-today2112]').click();
      const list=document.querySelector('dialog[open] [data-today-list]');
      const height=list.offsetHeight;
      const elapsed=performance.now()-t;
      const result={height,calls:calls727,elapsed,text:list.innerText};
      document.querySelector('dialog[open] [data-dismiss2112]').click();
      return result;
    };
  });
  return {p,version,errors};
}
function summarize(rows){
  const times=rows.map(r=>r.elapsed).sort((a,b)=>a-b);
  const pick=n=>+times[Math.ceil(times.length*n)-1].toFixed(3);
  return {n:rows.length,reads:rows.reduce((n,r)=>n+r.calls,0),median:pick(.5),p95:pick(.95)};
}
(async()=>{
  const browser=await play[engine].launch({headless:true});
  try{
    const pages=await Promise.all(roots.map(r=>open(browser,r)));
    for(const busy of [0,1542,1541]){
      const cold=[[],[]],warm=[[],[]],changed=[[],[]];
      for(let i=0;i<11;i++){
        const last=[];
        for(const k of i%2?[1,0]:[0,1]){
          const {p}=pages[k];
          const [a,b]=await p.evaluate(async ([busy,i])=>{
            switch727(busy,i);
            const a=measure727();
            await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
            const b=Array.from({length:10},()=>measure727());
            return [a,b];
          },[busy,i]);
          if(i===0)cold[k].push(a);
          if(i>=2){changed[k].push(a);warm[k].push(...b)}
          last.push([a.text,...b.map(r=>r.text)]);
        }
        assert.deepEqual(last[0],last[1],'same visible actions');
      }
      console.log(JSON.stringify({engine,busy,versions:pages.map(p=>p.version),
        first:cold.map(summarize),changed:changed.map(summarize),repeat:warm.map(summarize)}));
      assert(summarize(warm[0]).reads>0);
      assert.equal(summarize(warm[1]).reads,0);
      assert(warm.every(rows=>summarize(rows).p95>0));
    }
    for(const {p,errors} of pages){assert.deepEqual(errors,[]);assert.equal(await p.evaluate(()=>saveWrites),0)}
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
