'use strict';
// Match the public client's own Array.sort and RNG inside each browser engine.
const fs=require('node:fs'),assert=require('node:assert/strict'),pw=require(process.env.PCP_PLAYWRIGHT||'playwright');
const {original,queries}=require('./cf654-battle.official.cjs');
const file=process.argv[2]||'dist/public-06351-app.js';
const src=fs.readFileSync(file,'utf8'),marker=/,([A-Za-z_$][\w$]*)\.Sfx=new Proxy/.exec(src);
assert(marker);
const client=src.slice(0,marker.index)+';globalThis.__OFF='+marker[1]+'})();';
async function run(engine){
  const browser=await pw[engine].launch({headless:true});
  try{
    const page=await browser.newPage({timezoneId:'Asia/Shanghai',serviceWorkers:'block'});
    await page.context().route('**/*',r=>{
      const u=new URL(r.request().url()),file='chrome'+u.pathname;
      if(u.origin==='http://localhost'&&u.pathname==='/')return r.fulfill({contentType:'text/html',body:'<!doctype html><html lang="fr"><body></body></html>'});
      if(u.origin==='http://localhost'&&/^\/[\w.-]+\.js$/.test(u.pathname)&&fs.existsSync(file))return r.fulfill({path:file});
      return r.abort();
    });
    await page.goto('http://localhost/');
    await page.evaluate(()=>{window.LANG_PICK={pref:'fr',lang:'fr',LANGS:['fr']};window.ONLINE=false});
    await page.addScriptTag({content:client});
    const rows=await page.evaluate(async ({fn,inputs})=>{
      const A=window.__OFF;
      const ctx={prepare:q=>{
        const mons=q.mons.map(m=>({uid:m.u,id:m.i,level:m.l,rank:m.r,shiny:!!m.s,taste:m.taste,ban:m.b,xp:0}));
        return {mons,trainer:q.seed,team:q.team,road:q.team,autoSwitch:true,roam:q.roam,dex:{},buddy:{ko:0},
          adv:{gifts:{},nodes:[{}],node:0,battle:null,pending:null,capture:{},speed:4,paused:false,loops:[83],runs:0,kept:{},layout:6,badges:q.badges}};
      }};
      const game=new Function('ctx','A','return ('+fn+')')(ctx,A);
      const worker=new Worker('/candy-worker.js'),rows=[];
      for(const q of inputs){
        const r=await new Promise((resolve,reject)=>{
          worker.onmessage=e=>{if(!e.data.partial)resolve(e.data)};
          worker.onerror=e=>reject(Error(e.message));worker.postMessage({experiment:q});
        });
        const expected=Array.from({length:12},(_,j)=>game(q,j+1));
        rows.push({expected,actual:r});
      }
      worker.terminate();return rows;
    },{fn:original.toString(),inputs:queries});
    for(const {actual,expected} of rows){
      assert.deepEqual(actual.floors,expected.map(r=>r.floor));
      assert.deepEqual(actual.receipts,expected.map(r=>r.got));
      assert.equal(actual.doubles,expected.reduce((n,r)=>n+r.doubles,0));
    }
    // Start a fresh worker with a different first matchup. A warm sort must
    // not consume a different number of random draws for a tied double turn.
    const repeats=await page.evaluate(async inputs=>{
      const results=[];
      for(let i=0;i<6;i++){
        const w=new Worker('/candy-worker.js');
        try{
          for(const input of inputs.slice().reverse())results.push(await new Promise((resolve,reject)=>{
            w.onerror=e=>reject(Error(e.message));
            w.onmessage=e=>{if(!e.data.partial)resolve(e.data.floors)};
            w.postMessage({experiment:input});
          }));
        }finally{w.terminate()}
      }
      return results;
    },queries);
    for(const [i,fs] of repeats.entries())assert.deepEqual(fs,rows[rows.length-1-i%rows.length].actual.floors);
    console.log('PASS',engine,rows.length*12,'battles matching public client: floors + rewards + doubles;',repeats.length*12,'repeat battles in reverse order');
  }finally{await browser.close()}
}
(async()=>{for(const engine of ['chromium','firefox'])await run(engine)})().catch(e=>{console.error(e);process.exitCode=1});
