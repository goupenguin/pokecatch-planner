'use strict';
// Time the planner's calculation inside real, isolated browser workers. Browser
// startup, message delivery and the game's rendering are outside each interval.
const assert=require('node:assert/strict'),play=require(process.env.PCP_PLAYWRIGHT||'playwright');
const {series,sources,data,now}=require('./worker547.bench.cjs');
const engine=process.argv[2]||'chromium',count=+(process.argv[3]||800);
const rounds=7;
const cases=['still','stamp','wallet','front','tail','mixed'];
function code(scripts){
  return [
    'self.importScripts=()=>{};Date.now=()=>'+now+';',
    'const files547='+JSON.stringify(data)+';self.fetch=async u=>({json:async()=>files547[u]});',
    ...scripts,
    `
    const original547=self.onmessage;
    const rawPost547=self.postMessage.bind(self);
    let receipt547;
    self.postMessage=msg=>{receipt547=msg};
    self.onmessage=async e=>{
      const result=[];
      try{
        for(const row of e.data){
          receipt547=null;
          const t=performance.now();
          await original547({data:row});
          const dt=performance.now()-t;
          if(receipt547?.type!=='result')throw Error(receipt547?.message||'no receipt');
          result.push([dt,receipt547]);
        }
        rawPost547(result);
      }catch(ex){rawPost547({error:ex.message})}
    };`
  ].join('\n;\n');
}
(async()=>{
  const b=await play[engine].launch();
  try{
    const page=await b.newPage({offline:true});
    await page.evaluate(src=>{
      self.fns547=src.map(text=>{
        const url=URL.createObjectURL(new Blob([text],{type:'text/javascript'}));
        const worker=new Worker(url);URL.revokeObjectURL(url);
        return rows=>new Promise((resolve,reject)=>{
          worker.onerror=e=>reject(Error(e.message));
          worker.onmessage=e=>e.data.error?reject(Error(e.data.error)):resolve(e.data);
          worker.postMessage(rows);
        });
      });
    },sources.map(code));
    const totals=[0,0];
    for(const kind of cases){
      const result=await page.evaluate(async ({rows,rounds})=>{
        const sums=[[],[]];
        for(let k=0;k<rounds+2;k++){
          let reference;
          for(const i of k%2?[1,0]:[0,1]){
            const replies=await self.fns547[i](rows);
            const check=JSON.stringify(replies.map(r=>r[1]));
            if(reference&&reference!==check)throw Error('different worker output');
            reference=check;
            if(k>=2)sums[i].push(replies.reduce((a,r)=>a+r[0],0));
          }
        }
        return sums.map(xs=>xs.sort((a,b)=>a-b)[Math.floor(rounds/2)]);
      },{rows:series(kind,24,count),rounds});
      for(const i of [0,1])totals[i]+=result[i];
      console.log('PASS save worker',engine,kind,count,...result.map(t=>t.toFixed(2)));
    }
    console.log('PASS worker547',engine,'paired receipts',cases.length*24*(rounds+2),...totals.map(t=>t.toFixed(2)));
  }finally{await b.close()}
})().catch(e=>{console.error(e.stack.slice(0,640));process.exitCode=1});

