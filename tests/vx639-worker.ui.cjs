'use strict';
// Real Web Workers, synthetic players, offline. Time includes reply cloning and
// the actual decoder used by the game page. No rewriting of game storage.
const pw=require(process.env.PCP_PLAYWRIGHT||'playwright'),assert=require('node:assert/strict');
const plain=process.argv.includes('--plain');
if(plain)process.env.BASELINE639=process.env.BASELINE650||'26450585';
const {receiver,sources,games,data,now,series,live}=require('./vx639-worker.test.cjs');
const inputs=plain?require('./vx650-plain-worker.test.cjs').rows650:kind=>series(kind,32,1544).map(live);
function script(src){
  return [`self.importScripts=()=>{};Date.now=()=>${now};
    const fixtures=${JSON.stringify(data)};self.fetch=async url=>({json:async()=>fixtures[url]});`,
    ...src,`const handler=self.onmessage,post=self.postMessage.bind(self);
    let start;
    self.postMessage=m=>post([performance.now()-start,m]);
    self.onmessage=e=>{start=performance.now();return handler(e)};`].join('\n;\n');
}
async function run(engine){
  const browser=await pw[engine].launch();
  try{
    const page=await browser.newPage({offline:true});
    await page.evaluate(({workers,reader,games,cores})=>{
      const makeReader=new Function('return ('+reader+')')();
      window.run639=workers.map((code,build)=>{
        const url=URL.createObjectURL(new Blob([code],{type:'text/javascript'}));
        const w=new Worker(url);URL.revokeObjectURL(url);
        const apply=makeReader(build,games[build],cores[build]);
        return row=>new Promise((resolve,reject)=>{
          w.onerror=e=>reject(Error(e.message));
          w.onmessage=e=>{
            const [cost,m]=e.data;
            if(m.type!=='result')return reject(Error(m.message));
            try{const result=apply(m);resolve([cost,result])}catch(e){reject(e)}
          };
          w.postMessage(row);
        });
      });
    },{workers:sources.map(script),reader:receiver.toString(),games,cores:sources.map(parts=>parts[0])});
    for(const kind of plain?['wallet','front','party','tail','level','battle']:['still','stamp','wallet','front','mixed','tail']){
      const r=await page.evaluate(async rows=>{
        const runs=[[],[]],inside=[[],[]];
        for(let i=0;i<7;i++){
          const reference=[];
          for(const build of i%2?[1,0]:[0,1]){
            // New, unacknowledged base at the beginning of every round.
            const fn=run639[build];
            await fn(rows[0]);let t=0;
            const results=[];
            const start=performance.now();
            for(let j=1;j<rows.length;j++){
              const [cost,r]=await fn(rows[j]);
              t+=cost;results.push(r);
            }
            const elapsed=performance.now()-start;
            if(i>1){runs[build].push(elapsed);inside[build].push(t)}
            if(i===0){
              for(const [index,r] of results.entries()){
                const {snap,saveObject,saveWild,saveLv,resync,saveLvObservation}=r;
                if(resync)throw Error('unexpected resync');
                const normalized=Object.fromEntries(Object.keys(snap).sort().map(k=>[k,snap[k]]));
                const actual=JSON.stringify([normalized,saveObject,saveWild,saveLv,saveLvObservation]);
                if(!build)reference.push(actual);
                else if(actual!==reference[index])throw Error('different receiver values at '+index);
              }
            }
          }
        }
        const med=x=>+x.slice().sort((a,b)=>a-b)[2].toFixed(2);
        return [runs.map(med),inside.map(med)];
      },inputs(kind));
      assert.ok(r[0].every(x=>x>0));
      console.log(engine,kind,'31 replies ms, round trip',r[0].join(' -> '),'worker',r[1].join(' -> '));
    }
  }finally{await browser.close()}
}
(async()=>{for(const engine of ['chromium','firefox'])await run(engine)})()
.catch(e=>{console.error(e.stack.slice(0,710));process.exitCode=1});
