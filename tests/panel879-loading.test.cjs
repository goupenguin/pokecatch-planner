'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict'),vm=require('node:vm');
const html=fs.readFileSync('chrome/planner.html','utf8');
assert.ok(html.indexOf('src="panel-data.js"')>=0&&html.indexOf('src="panel-data.js"')<html.indexOf('href="style.css"'),
  'start loading planner tables before blocking CSS');
const source=fs.readFileSync('chrome/panel-data.js','utf8');
const facts=['meta','species','ug','boss','xp','mega','guides','dex','farm','taste','breed','evo','route','bloc','moves',
  'live','wild','capture','story','obtainable','legplaces','ugUlt','atlas','special','whole403','endgame565','eventRules569'];
async function check(remote,online,kind){
  const seen=[],timers=new Map();
  let serial=0;
  const env=vm.createContext({AbortController,console,
    setTimeout(f,ms){const token=++serial;timers.set(token,ms);if(ms===1200)queueMicrotask(()=>{timers.delete(token);f()});return token},
    clearTimeout(id){timers.delete(id)},
    PCP_REMOTE:remote,fetch:async url=>{
      seen.push(url);
      const name=url.split('/').at(-1).split('.')[0];
      if(remote&&seen.length===1){if(!online)throw Error('offline');return {ok:true}}
      if(name==='endgame565'&&(kind==='down'||kind==='flaky'&&seen.filter(x=>x===url).length===1))return {ok:false,status:503};
      if(name==='special')return {ok:false,status:404};
      if(name==='boss'&&(kind==='fail'||seen.filter(x=>x===url).length===1))throw Error('missing boss');
      return {ok:true,text:async()=>JSON.stringify({name}),json:async()=>({name})};
    }});
  env.window=env;
  vm.runInContext(source,env);
  await new Promise(r=>setImmediate(r));
  assert.ok(seen.length>=facts.length,'I/O starts independently of the panel renderer');
  const load=env.PCPPanelData.take();
  if(kind==='fail')await assert.rejects(load,/missing boss/);
  else{
    const {data,indexes}=await load;
    assert.deepEqual(Object.keys({...data,...indexes}).sort(),(remote&&online?[...facts,'wx']:facts).slice().sort());
    assert.equal(data.ugUlt.name,'ug-ult');assert.equal(data.eventRules569.name,'event-rules569');
    assert.equal(indexes.special,null);assert.equal(JSON.parse(indexes.atlas).name,'atlas');
    assert.equal(data.species.name,'species');
    if(kind==='down')assert.equal(data.endgame565,null);
    else assert.equal(data.endgame565.name,'endgame565');
  }
  const base=remote&&online?remote+'/':'data/';
  assert.equal(env.PCP_DATA_BASE,base);
  const requests=remote?seen.slice(1):seen;
  assert(requests.every(x=>x.startsWith(base)));
  assert.equal(requests.filter(x=>x.endsWith('/wx.json')).length,remote&&online?1:0);
  assert.equal(requests.filter(x=>x.endsWith('boss.json')).length,2);
  assert.equal(requests.filter(x=>x.endsWith('special.json')).length,1);
  assert.equal(requests.filter(x=>x.endsWith('endgame565.json')).length,kind==='flaky'||kind==='down'?2:1);
  assert.equal(timers.size,0);
  assert.throws(()=>env.PCPPanelData.take(),/consumed/);
}
(async()=>{
  await check('',true);
  await check('https://example.invalid/tables',true);
  await check('https://example.invalid/tables',false);
  await check('',false,'fail');
  await check('',true,'flaky');
  await check('',true,'down');
  console.log('PASS 27 local tables, optional remote weather, optional failure, local fallback, remote probe, retry, timers, permanent failure');
})().catch(e=>{console.error(e);process.exitCode=1});
