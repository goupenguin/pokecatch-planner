'use strict';
// Give the first argument the previous version's unpacked chrome/ folder.
// Separate processes keep the data, caches and lazy tables independent.
const assert=require('node:assert/strict'),path=require('node:path');
const {spawnSync}=require('node:child_process');
const before=process.argv[2],side=process.argv[3];
if(!before)throw Error('Usage: node tests/ordinary871.perf.cjs <previous-chrome-folder>');
if(!side){
  const timings={before:[],after:[]};
  for(const order of [['before','after'],['after','before'],['before','after']]){
    const results={};
    for(const key of order){
      const p=spawnSync(process.execPath,[__filename,before,key],{windowsHide:true,encoding:'utf8',maxBuffer:12<<20});
      if(p.error)throw p.error;
      assert.equal(p.status,0,p.stderr);
      const {runs,ms,checked,checkMs}=JSON.parse(p.stdout);
      results[key]=runs;timings[key].push(ms);
      const rows=runs.reduce((n,r)=>n+r.rows.length,0);
      console.log(key,{queries:runs.length,rows,scanned:runs.reduce((n,r)=>n+r.scanned,0),ms,checked,checkMs});
      if(key==='after')assert.equal(rows,checked);
    }
    assert.deepEqual(results.after,results.before);
  }
  const median=a=>a.sort((x,y)=>x-y)[1],old=median(timings.before),fresh=median(timings.after);
  console.log('PASS same rows, times, odds and horizons. Median batch (ms)',old,fresh,'ratio',fresh/old);
}else{
  global.self=global;
  const root=path.resolve(side==='before'?before:'chrome');
  require(path.join(root,'core.js'));
  const wx=null,[W,S,cap]=['wild','species','capture'].map(k=>require(path.join(root,'data',k+'.json')));
  const runs=[],checks=[];
  let ms=0,checked=0;
  for(const id of [62,88,99,125,1031])for(const [month,hour] of [[0,1],[3,6],[6,12],[9,18]])for(const flags of [0,1,2]){
    const now=Date.UTC(2027,month,2,hour,59,55),n=5000+id*3;
    const s=PCP.slim({trainer:{id,since:5},wildN:n,team:[1],
      mons:[{uid:1,id:150,level:94,reg:'kanto'},{uid:2,id:80,level:73,shiny:true}],
      dex:{1:{caught:1},7:{caught:1},10:{caught:1},16:{caught:1},19:{caught:1},25:{caught:1},80:{caught:1,shiny:1}},
      adv:{chapter:0,unlocked:flags===2?46:101,badges:{},capture:{on:true,shiny:true,target:'new'},gifts:{},nodes:[{type:'wild',name:'Route 1'}]}});
    if(flags===1){
      s.wildPace={owner:PCP.ugOwner(s),at:now,ms:1200,n};
      s.buffs={capture:{key:'razz-berry',until:now+16000},shiny:{key:'starf-berry',until:now+35000}};
    }
    if(flags===2){
      s.wildPace={owner:PCP.ugOwner(s),at:now-1200,ms:2800,n};
      s.roam={at:{243:{ch:1,until:now+8000}}};
    }
    let queue={items:[]};
    for(const [mode,query] of [['new',''],['add',''],['new','未知图腾'],['add','25'],['new','322']]){
      const options={now,mode,query,limit:query?1000:160},t0=performance.now();
      const {rows,scanned,timed}=PCP.ordinaryPlan506(s,W,S,wx,cap,queue,options);
      ms+=performance.now()-t0;
      runs.push({rows,scanned,timed});
      for(const row of rows)checks.push({s,queue,now,mode,row});
      if(flags===2&&mode==='new'&&!query&&rows.length)queue=PCP.wildLockQueueAdd(queue,rows[0],W,s,{now}).queue;
    }
  }
  const t1=performance.now();
  if(side==='after')for(const {s,queue,now,mode,row} of checks){
    const one=PCP.ordinaryPlan506(s,W,S,wx,cap,queue,{now,mode,only:row});
    assert.deepEqual(one.rows,[row]);assert.equal(one.scanned,1);checked++;
  }
  process.stdout.write(JSON.stringify({runs,ms,checked,checkMs:performance.now()-t1}));
}
