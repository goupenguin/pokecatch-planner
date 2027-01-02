'use strict';
const assert=require('node:assert/strict');
global.window=global.self=global;
for(const f of ['combat-core569','core','calc','compute','legend-pace'])require('../chrome/'+f);
const D=Object.fromEntries('species boss ug rewards xp live taste evo bloc moves guides mega'.split(' ').map(k=>[k,require('../chrome/data/'+k+'.json')]));
const C=PCC,P=PCP,L=PCPad881;
PCJ.setData(D);

// Real deterministic seed whose uncached fixed 1% bossForecast736 at bossN=0
// hits at ball 81 (pad=80), so bossN=0..10 spans every real padding depth 80..70
// and bossN=81 transitions immediately to Period 2 (n=8, pad=7).
const SEED_80={id:'pad881-80',since:181};
const DAYTIME=Date.parse('2027-01-01T04:15:00Z'); // 12:15 Asia/Shanghai (daytime, same ugDate)
const IDS=[409,483,68,72571,534,589,646,149,212,637,609,64602,635,376,464,445];

function makeRaw({seed=SEED_80,bossN=0,elite={646:{r:{t:5}},151:{r:{t:5}}},include150=true,rank0=5,teamOrder=null,legTries={},buffs={}}={}){
  const ids=[...IDS,151];
  const mons=ids.map((id,i)=>({id,uid:'u-'+id,shiny:true,rank:i===0?rank0:5,level:100,xp:0}));
  const dex=Object.fromEntries(ids.map(id=>[id,{caught:1,shiny:true}]));
  if(include150){
    dex[150]={caught:1,shiny:true};
    mons.push({id:150,uid:'u-150',shiny:true,rank:5,level:100,xp:0});
    if(!elite[150])elite={...elite,150:{r:{t:5},cx:{caught:true}}};
  }
  const team=teamOrder||mons.slice(0,6).map(m=>m.uid);
  return {
    trainer:{...seed},
    bossN,
    mons,
    dex,
    team,
    adv:{unlocked:101,chapter:100,badges:['Forêt','Maître','Maître Kalos']},
    elite,
    stats:{},
    items:{},
    buffs,
    legTries
  };
}
const toSnap=(rawSave,extra={})=>({
  ...P.slim(rawSave,{client640:true,client641:true}),
  bossNight:false,
  ...extra
});

// Parse rendered <tr data-turn="k"> rows from PCPad881 body HTML.
function parseTableRows(html){
  const rows=[];
  const re=/<tr data-turn="(\d+)"><th scope="row">\d+<\/th><td>(\d+)<\/td><td>(\d+)<\/td><td>([^<]+)<\/td><td>([^<]+)<\/td><\/tr>/g;
  let m;
  while((m=re.exec(html))){
    rows.push({turn:+m[1],n:+m[2],pad:+m[3],msText:m[4],totalText:m[5]});
  }
  return rows;
}
function parseCallBanner(html){
  const m=/<div class="pad-call"><b>([^<]+)<\/b>(?:<span>([^<]*)<\/span>)?<\/div>/.exec(html);
  return m?{main:m[1],sub:m[2]||''}:null;
}

// Minimal deterministic host + worker + clock harness exercising real PCPad881.mount
// and real PCJ.padTrial881 without external browser dependencies.
function createHarness(initialNow=DAYTIME,{deferWorker=false}={}){
  let fakeNow=initialNow;
  const origDateNow=Date.now;
  const origSetTimeout=global.setTimeout;
  const origClearTimeout=global.clearTimeout;
  const origRaf=global.requestAnimationFrame;
  const origCaf=global.cancelAnimationFrame;
  const origDocument=global.document;

  let nextTimerId=1;
  const timers=new Map();
  let nextRafId=1;
  const rafs=new Map();

  Date.now=()=>fakeNow;
  global.document={hidden:false};
  global.setTimeout=(fn,ms)=>{
    const id=nextTimerId++;
    timers.set(id,{fn,ms,at:fakeNow});
    return id;
  };
  global.clearTimeout=id=>{timers.delete(id)};
  global.requestAnimationFrame=fn=>{
    const id=nextRafId++;
    rafs.set(id,fn);
    return id;
  };
  global.cancelAnimationFrame=id=>{rafs.delete(id)};

  const memoStore=new Map();
  const memo={
    key:(ns,h)=>ns+':'+h,
    get:k=>memoStore.has(k)?structuredClone(memoStore.get(k)):null,
    put:(k,v)=>{memoStore.set(k,structuredClone(v))}
  };

  let spawnCount=0;
  let workerMsgCount=0;
  const workerCalls=[];
  const trialMemo=new Map();
  const pendingReplies=[];

  function spawn(){
    spawnCount++;
    let snapInWorker=null;
    let terminated=false;
    const w={
      onmessage:null,
      onerror:null,
      onmessageerror:null,
      postMessage(msg){
        if(terminated)return;
        if(msg?.t==='pad881'){
          workerMsgCount++;
          workerCalls.push({key:msg.entry.key,bid:msg.entry.bid,shiny:msg.entry.shiny,mini:!!msg.lineup,hasSnap:!!msg.snap});
          if(msg.snap)snapInWorker=msg.snap;
          const ck=JSON.stringify([
            L.combatKey(snapInWorker,C,fakeNow),
            L.entryKey(snapInWorker,C,msg.entry),
            msg.entry.key,
            msg.lineup?.team||null
          ]);
          const deliver=()=>{
            if(terminated||typeof w.onmessage!=='function')return;
            let result,error;
            if(trialMemo.has(ck)){
              ({result,error}=trialMemo.get(ck));
            }else{
              try{result=PCJ.padTrial881(snapInWorker,msg.entry,msg.lineup)}
              catch(e){error=e.message||'复核未完成'}
              trialMemo.set(ck,{result,error});
            }
            w.onmessage({data:error?{t:'pad881',key:msg.entry.key,error}:{t:'pad881',key:msg.entry.key,result:structuredClone(result)}});
          };
          if(deferWorker)pendingReplies.push(deliver);
          else deliver();
        }
      },
      terminate(){terminated=true}
    };
    return w;
  }

  function createHost(){
    const boxes={top:{innerHTML:''},tabs:{innerHTML:''},body:{innerHTML:''},foot:{innerHTML:''}};
    const controls={
      '#pad881-speed':{id:'pad881-speed',value:'4'},
      '#pad881-delay':{id:'pad881-delay',value:'0'},
      '[data-pad=clock]':{textContent:'估时 4×',attrs:{}},
      '#pad881-adjust':{hidden:true}
    };
    const listeners={};
    const host={
      isConnected:true,
      _html:'',
      onclick:null,
      onchange:null,
      get innerHTML(){return this._html},
      set innerHTML(v){
        this._html=v;
        for(const k of Object.keys(boxes)){boxes[k].innerHTML='';delete boxes[k].last881}
        controls['#pad881-speed'].value='4';
        controls['#pad881-delay'].value='0';
        controls['[data-pad=clock]'].textContent='估时 4×';
        controls['#pad881-adjust'].hidden=true;
      },
      querySelector(sel){
        const m=/^\[data-box="([^"]+)"\]$/.exec(sel);
        if(m)return boxes[m[1]]||null;
        return controls[sel]||null;
      },
      addEventListener(type,fn){listeners[type]=fn},
      contains(){return true},
      boxes,
      controls,
      clickPad(id){
        if(!host.onclick)return;
        const target={
          dataset:{pad:id},
          attrs:{},
          setAttribute(k,v){this.attrs[k]=v},
          closest(s){return s==='[data-pad]'?this:null}
        };
        host.onclick({target});
      },
      setTiming(speed,delay){
        controls['#pad881-speed'].value=String(speed);
        controls['#pad881-delay'].value=String(delay);
        if(host.onchange)host.onchange({target:{id:'pad881-delay'}});
      }
    };
    return host;
  }

  function flushRaf(){
    let guard=0;
    while(rafs.size&&guard++<20){
      const batch=[...rafs.entries()];
      rafs.clear();
      for(const [,fn] of batch)fn();
    }
  }

  function flushWorkers(){
    let guard=0;
    while(pendingReplies.length&&guard++<20){
      const fn=pendingReplies.shift();
      fn();
      flushRaf();
    }
  }

  function mountSnap(host,snap){
    const owner=P.ugOwner(snap);
    L.mount(host,{
      snap,
      D,
      C,
      memo,
      name:id=>D.species.sp[id]?.n||('#'+id),
      icon:(id,s)=>'<i data-i="'+id+'" data-s="'+(s?1:0)+'"></i>',
      active:()=>P.ugOwner(snap)===owner,
      spawn,
      base:'data/',
      calc(){}
    });
    flushRaf();
  }

  function fireTransitionTimers(){
    const list=[...timers.entries()].filter(([,t])=>t.ms!==45000);
    for(const [id,t] of list){
      timers.delete(id);
      t.fn();
    }
    flushRaf();
  }

  return {
    createHost,
    mountSnap,
    flushRaf,
    flushWorkers,
    fireTransitionTimers,
    setNow(t){fakeNow=t},
    getNow:()=>fakeNow,
    setHidden(v){global.document.hidden=!!v},
    stats:()=>({spawnCount,workerMsgCount,workerCalls:workerCalls.slice(),timers:timers.size,pending:pendingReplies.length}),
    cleanup(){
      L.reset();
      Date.now=origDateNow;
      global.setTimeout=origSetTimeout;
      global.clearTimeout=origClearTimeout;
      global.requestAnimationFrame=origRaf;
      global.cancelAnimationFrame=origCaf;
      global.document=origDocument;
    }
  };
}

// ============================================================================
// 1. 真实 70～80 层垫层数据可显示 + 2. remainingBalls / remainingMs / ETA 一致
// ============================================================================
const h=createHarness(DAYTIME);
try{
  const raw0=makeRaw({seed:SEED_80,bossN:0});
  const snap0=toSnap(raw0);
  const host=h.createHost();

  // Confirm uncached real bossForecast736 produces real 80-layer padding at bossN=0
  const rawForecast0=P.bossForecast736(snap0,{mode:'fixed',limit:4096});
  assert.equal(rawForecast0.first,81,'real seed must hit on ball 81 (pad=80)');
  const rawForecastNext=P.bossForecast736({...snap0,bossN:81},{mode:'fixed',limit:4096});
  assert.equal(rawForecastNext.first,8,'period 2 after ball 81 must be 8 (pad=7)');

  // Mount cold and verify real 70~80 layer padding displays cleanly in DOM
  h.mountSnap(host,snap0);
  const coldStats=h.stats();
  assert.equal(coldStats.spawnCount,1,'cold mount should spawn one worker');
  assert.equal(coldStats.workerMsgCount,2,'cold mount should compute the 2 open shiny targets (646, 151)');
  assert.match(host.boxes.top.innerHTML,/已比较全部队伍 · 2 \/ 2/);
  assert.match(host.boxes.top.innerHTML,/模拟最快/);

  // Extract the fastest real trial result to verify exact remainingMs / ETA math
  const openRows=L.targets(snap0,D,C,DAYTIME).open;
  const fastestRow=openRows
    .map(r=>({...r,...PCJ.padTrial881(snap0,r)}))
    .sort((a,b)=>a.ms-b.ms||b.wins-a.wins||a.bid-b.bid)[0];
  assert.ok(fastestRow&&fastestRow.ms>0,'real PCJ.padTrial881 must produce positive ms');

  // Verify every real padding depth from 80 down to 70 (bossN = 0..10) renders accurately
  for(let thrown=0;thrown<=10;thrown++){
    const sStep=toSnap(makeRaw({seed:SEED_80,bossN:thrown}));
    h.mountSnap(host,sStep);
    const tl=L.timeline(sStep,[fastestRow],{at:DAYTIME});
    assert.equal(tl.length,20);
    const remainingBalls=tl[0].n;
    const remainingPad=tl[0].pad;
    const remainingMs=tl[0].ms;
    assert.equal(remainingBalls,81-thrown);
    assert.equal(remainingPad,80-thrown);
    assert.ok(remainingPad>=70&&remainingPad<=80,'padding depth in real 70~80 layer range');
    assert.ok(Math.abs(remainingMs-remainingPad*fastestRow.ms)<1e-6,'remainingMs === remainingPad * perBallMs');
    assert.equal(tl[0].total,remainingMs);

    const domRows=parseTableRows(host.boxes.body.innerHTML);
    assert.equal(domRows.length,20,'all 20 forecast periods must render');
    assert.equal(domRows[0].n,remainingBalls);
    assert.equal(domRows[0].pad,remainingPad);
    assert.equal(domRows[0].msText,L.clock(remainingMs));
    assert.equal(domRows[0].totalText,L.clock(tl[0].total));
    const banner=parseCallBanner(host.boxes.body.innerHTML);
    assert.ok(banner,'call banner must render');
    assert.equal(banner.main,`先垫 ${remainingPad} 球，第 ${remainingBalls} 球换目标。 约 ${L.clock(remainingMs)}`);

    // Check all 20 periods' cumulative remainingBalls/remainingMs/ETA consistency
    let cumBalls=0,cumMs=0;
    for(let i=0;i<20;i++){
      assert.equal(tl[i].pad,tl[i].n-1);
      cumBalls+=tl[i].n;
      cumMs+=tl[i].pad*fastestRow.ms;
      assert.equal(tl[i].balls,cumBalls);
      assert.ok(Math.abs(tl[i].ms-tl[i].pad*fastestRow.ms)<1e-6);
      assert.ok(Math.abs(tl[i].total-cumMs)<1e-6);
      assert.equal(domRows[i].n,tl[i].n);
      assert.equal(domRows[i].pad,tl[i].pad);
      assert.equal(domRows[i].msText,L.clock(tl[i].ms));
      assert.equal(domRows[i].totalText,L.clock(tl[i].total));
    }
  }
  assert.equal(h.stats().spawnCount,coldStats.spawnCount,'bossN stepping must not spawn extra worker');
  assert.equal(h.stats().workerMsgCount,coldStats.workerMsgCount,'bossN stepping must not enqueue extra worker jobs');

  // Also verify 80-period extended real timeline matches uncached bossForecast736
  const long80=L.timeline(snap0,[fastestRow],{at:DAYTIME,count:80});
  assert.equal(long80.length,80);
  let cursor=0,longMs=0;
  for(const item of long80){
    const uncached=P.bossForecast736({...snap0,bossN:cursor},{mode:'fixed',limit:4096});
    assert.equal(item.n,uncached.first);
    assert.equal(item.pad,uncached.first-1);
    cursor+=item.n;
    longMs+=item.pad*fastestRow.ms;
    assert.equal(item.balls,cursor);
    assert.ok(Math.abs(item.total-longMs)<1e-6);
  }

  // Verify direct mode vs reserve mode + 1x/delay ETA consistency in DOM & timeline
  const s75=toSnap(makeRaw({seed:SEED_80,bossN:5})); // pad=75, n=76
  h.mountSnap(host,s75);
  host.setTiming(1,3);
  const slowMs=L.estimate(fastestRow.ms,1,3);
  const reserveSlow=L.timeline(s75,[{...fastestRow,ms:slowMs}],{at:DAYTIME,direct:false});
  const directSlow=L.timeline(s75,[{...fastestRow,ms:slowMs}],{at:DAYTIME,direct:true});
  assert.equal(reserveSlow[0].n,76);
  assert.equal(reserveSlow[0].pad,75);
  assert.ok(Math.abs(reserveSlow[0].ms-75*slowMs)<1e-6);
  assert.ok(Math.abs(directSlow[0].ms-76*slowMs)<1e-6);
  assert.ok(Math.abs((directSlow[0].ms-reserveSlow[0].ms)-slowMs)<1e-6,'direct minus reserve equals 1 ball');
  assert.equal(parseTableRows(host.boxes.body.innerHTML)[0].msText,L.clock(reserveSlow[0].ms));
  assert.equal(parseCallBanner(host.boxes.body.innerHTML).main,`先垫 75 球，第 76 球换目标。 约 ${L.clock(reserveSlow[0].ms)}`);

  host.clickPad('direct');
  const directDomRows=parseTableRows(host.boxes.body.innerHTML);
  assert.equal(directDomRows[0].n,76);
  assert.equal(directDomRows[0].msText,L.clock(directSlow[0].ms));
  assert.match(parseCallBanner(host.boxes.body.innerHTML).main,new RegExp(`预计第 76 球捕获。 约 ${L.clock(directSlow[0].ms).replace(/[.*+?^${}()|[\]\\]/g,'\\$&')}`));

  // Reset back to reserve + 4x/0s
  host.clickPad('reserve');
  host.setTiming(4,0);
  assert.equal(h.stats().spawnCount,coldStats.spawnCount,'timing/mode UI toggles must not spawn worker');
  assert.equal(h.stats().workerMsgCount,coldStats.workerMsgCount,'timing/mode UI toggles must not post worker job');

  // Verify countdown to remainingPad=0 (remainingBalls=1, remainingMs=0, ETA immediate)
  const sReady=toSnap(makeRaw({seed:SEED_80,bossN:80}));
  h.mountSnap(host,sReady);
  const readyRows=parseTableRows(host.boxes.body.innerHTML);
  assert.deepEqual([readyRows[0].n,readyRows[0].pad,readyRows[0].msText,readyRows[0].totalText],[1,0,'0 秒','0 秒']);
  assert.equal(parseCallBanner(host.boxes.body.innerHTML).main,'现在就换目标，下一球命中。');

  // Verify berry wall-clock ETA boundary consistency (at + remainingMs vs buff.until)
  const normalRow={bid:150,shiny:false,ms:6000,wins:4000};
  const boostedSnap={...snap0,legTries:{150:620},buffs:{capture:{key:'golden-razz-berry',until:DAYTIME+1e7}}};
  const boostedHit=P.bossForecast736(boostedSnap,{mode:'legend',tries:620,mult:1.5,limit:4096});
  assert.ok(boostedHit.first>0&&boostedHit.first<80,'normal pity+berry must catch within 80-ball padding');
  const mixed=L.timeline(boostedSnap,[normalRow,fastestRow],{at:DAYTIME});
  assert.equal(mixed[0].n,81);
  assert.equal(mixed[0].pad,80);
  assert.equal(mixed[0].parts.reduce((a,p)=>a+p.balls,0),80,'sum(parts.balls) === remainingPad');
  const expectedMixedMs=boostedHit.first*normalRow.ms+(80-boostedHit.first)*fastestRow.ms;
  assert.ok(Math.abs(mixed[0].ms-expectedMixedMs)<1e-6,'remainingMs equals exact sum of part times');
  const exactEta=DAYTIME+boostedHit.first*normalRow.ms;
  assert.equal(L.timeline({...boostedSnap,buffs:{capture:{key:'golden-razz-berry',until:exactEta+1}}},[normalRow],{direct:true,at:DAYTIME})[0].n,boostedHit.first);
  assert.equal(L.timeline({...boostedSnap,buffs:{capture:{key:'golden-razz-berry',until:exactEta}}},[normalRow],{direct:true,at:DAYTIME})[0].n,boostedHit.base);

  // ==========================================================================
  // 3. 同输入重复 mount 和仅时间刷新不增加 pad881 worker
  // ==========================================================================
  h.mountSnap(host,s75);
  const stableBefore=h.stats();

  // 3a. Repeated mount with exact same snapshot object
  for(let i=0;i<5;i++)h.mountSnap(host,s75);
  assert.equal(h.stats().spawnCount,stableBefore.spawnCount,'repeated mount same ref must not spawn worker');
  assert.equal(h.stats().workerMsgCount,stableBefore.workerMsgCount,'repeated mount same ref must not post worker job');

  // 3b. Repeated mount with cloned snapshot + same _calcSig
  const withSig={...structuredClone(s75),_calcSig:'sig-pad881-v1'};
  h.mountSnap(host,withSig);
  for(let i=0;i<3;i++)h.mountSnap(host,{...structuredClone(withSig),readAt:h.getNow()+i*1000});
  assert.equal(h.stats().spawnCount,stableBefore.spawnCount,'repeated mount same _calcSig must not spawn worker');
  assert.equal(h.stats().workerMsgCount,stableBefore.workerMsgCount,'repeated mount same _calcSig must not post worker job');

  // 3c. Repeated mount with cloned snapshot without _calcSig + noisy fields (money/battles/xp/readAt)
  for(let i=1;i<=4;i++){
    const noisy=structuredClone(s75);
    noisy.readAt=h.getNow()+i*15000;
    noisy.money=(noisy.money||0)+i*1234;
    noisy.battles=(noisy.battles||0)+i;
    noisy.mons[0].x=(noisy.mons[0].x||0)+i*50;
    h.mountSnap(host,noisy);
  }
  assert.equal(h.stats().spawnCount,stableBefore.spawnCount,'noisy non-combat updates must not spawn worker');
  assert.equal(h.stats().workerMsgCount,stableBefore.workerMsgCount,'noisy non-combat updates must not post worker job');

  // 3d. Time-only refresh: advance clock by +5m, +45m, +2h within same game day & daytime window
  for(const deltaMs of [5*60000,45*60000,2*3600000]){
    h.setNow(DAYTIME+deltaMs);
    h.mountSnap(host,{...structuredClone(s75),readAt:h.getNow()});
    h.fireTransitionTimers(); // simulates hourly transition force=true remount
  }
  assert.equal(h.stats().spawnCount,stableBefore.spawnCount,'time-only refresh & hourly timer must not spawn worker');
  assert.equal(h.stats().workerMsgCount,stableBefore.workerMsgCount,'time-only refresh & hourly timer must not post worker job');

  // 3e. Visibility hide/show & tab switch away/back onto a fresh host node with memo cache intact
  h.setHidden(true);L.stop();
  h.setHidden(false);
  const host2=h.createHost();
  h.mountSnap(host2,s75);
  assert.equal(h.stats().spawnCount,stableBefore.spawnCount,'re-entering after visibility/tab switch must hit memo cache');
  assert.equal(h.stats().workerMsgCount,stableBefore.workerMsgCount,'re-entering after visibility/tab switch must not post worker job');
  assert.equal(parseTableRows(host2.boxes.body.innerHTML)[0].pad,75);

  // Restore clock for deterministic invalidation checks
  h.setNow(DAYTIME);
  h.mountSnap(host,s75);
  assert.equal(h.stats().workerMsgCount,stableBefore.workerMsgCount);

  // ==========================================================================
  // 4. 升阶 / 队伍 / 首领阶段 / 好友 / 种子 变化才失效
  // ==========================================================================
  // 4a. 升阶 (rank 4 -> rank 5 promotion invalidates combatKey and triggers recompute)
  const rank4=toSnap(makeRaw({seed:SEED_80,bossN:5,rank0:4}));
  const rank5Up=toSnap(makeRaw({seed:SEED_80,bossN:5,rank0:5}));
  assert.notEqual(L.combatKey(rank4,C,DAYTIME),L.combatKey(rank5Up,C,DAYTIME),'rank-up 4->5 must invalidate combatKey');
  const beforeRank4=h.stats().workerMsgCount;
  h.mountSnap(host,rank4);
  assert.equal(h.stats().workerMsgCount-beforeRank4,2,'rank-4 snapshot must compute its own scope');
  // Repeat rank-4 snapshot -> stays cached
  h.mountSnap(host,structuredClone(rank4));
  assert.equal(h.stats().workerMsgCount,beforeRank4+2,'repeated rank-4 mount must stay cached');
  // Upgrade to a fresh rank-3 -> rank-4-like uncached promotion (use rank0=3 then rank0=2 to test fresh invalidation without prior memo hit)
  const rank3=toSnap(makeRaw({seed:SEED_80,bossN:5,rank0:3}));
  const beforeRankUp=h.stats().workerMsgCount;
  h.mountSnap(host,rank3);
  assert.equal(h.stats().workerMsgCount-beforeRankUp,2,'rank change must invalidate scope and recompute');
  // Return to cached rank-5 scope hits memo
  h.mountSnap(host,rank5Up);
  assert.equal(h.stats().workerMsgCount,beforeRankUp+2,'returning to cached rank-5 scope hits memo');

  // 4b. 队伍变化 (default s.team change, saved zone preset change, underground dispatch, daycare box move)
  const row646=L.targets(s75,D,C,DAYTIME).open.find(r=>r.bid===646);
  const teamDefaultChanged=toSnap(makeRaw({seed:SEED_80,bossN:5,teamOrder:s75.team.slice().reverse()}));
  assert.notEqual(L.entryKey(s75,C,row646),L.entryKey(teamDefaultChanged,C,row646),'default team change must invalidate entryKey');
  const beforeDefaultTeam=h.stats().workerMsgCount;
  h.mountSnap(host,teamDefaultChanged);
  assert.equal(h.stats().workerMsgCount-beforeDefaultTeam,2,'default team change affects both open bosses without zone preset');
  h.mountSnap(host,s75);

  const rotatedTeam=[s75.mons[6].u,...s75.team.slice(1)];
  const teamZoneChanged={...structuredClone(s75),eventTeams:{'zone:646':rotatedTeam}};
  assert.equal(L.combatKey(s75,C,DAYTIME),L.combatKey(teamZoneChanged,C,DAYTIME),'zone preset change keeps shared combatKey');
  assert.notEqual(L.entryKey(s75,C,row646),L.entryKey(teamZoneChanged,C,row646),'zone preset change must invalidate entryKey');
  const beforeZoneTeam=h.stats().workerMsgCount;
  h.mountSnap(host,teamZoneChanged);
  assert.equal(h.stats().workerMsgCount-beforeZoneTeam,1,'zone preset change must recompute only the affected boss (646)');
  assert.equal(h.stats().workerCalls.at(-1).bid,646);
  h.mountSnap(host,structuredClone(teamZoneChanged));
  assert.equal(h.stats().workerMsgCount,beforeZoneTeam+1,'post-team-change repeat must stay cached');

  const dispatched={...structuredClone(s75),under:{...s75.under,slots:[{mons:[s75.team[0]]}]}};
  assert.notEqual(L.combatKey(s75,C,DAYTIME),L.combatKey(dispatched,C,DAYTIME),'underground dispatch must invalidate combatKey');
  const beforeDisp=h.stats().workerMsgCount;
  h.mountSnap(host,dispatched);
  assert.equal(h.stats().workerMsgCount-beforeDisp,2,'dispatch must invalidate scope and recompute');

  const inDaycare=structuredClone(s75);
  inDaycare.mons[0].w='pen';
  assert.notEqual(L.combatKey(s75,C,DAYTIME),L.combatKey(inDaycare,C,DAYTIME),'moving member out of box must invalidate combatKey');

  // 4c. 首领阶段变化 (normal 150/0 -> shiny 150/1; elite tier 4 -> 5 opening shiny capture)
  const stageNormal=toSnap(makeRaw({seed:SEED_80,bossN:5,include150:false,elite:{646:{r:{t:4}},151:{r:{t:5}}}}));
  const openNormal=L.targets(stageNormal,D,C,DAYTIME).open.map(r=>r.key).sort();
  assert.deepEqual(openNormal,['150/0','151/1']);
  const beforeStage1=h.stats().workerMsgCount;
  h.mountSnap(host,stageNormal);
  assert.equal(h.stats().workerMsgCount-beforeStage1,2,'stageNormal must compute 150/0 and 151/1');
  assert.ok(h.stats().workerCalls.slice(-2).some(c=>c.key==='150/0'&&!c.shiny));

  // Advance 646 from elite tier 4 -> tier 5 (opens shiny capture stage 646/1)
  const stageUnlock646={...structuredClone(stageNormal),elite:{646:{t:5},151:{t:5}}};
  const beforeStage2=h.stats().workerMsgCount;
  h.mountSnap(host,stageUnlock646);
  assert.equal(h.stats().workerMsgCount-beforeStage2,1,'elite 4->5 must open and compute newly unlocked 646/1');
  assert.equal(h.stats().workerCalls.at(-1).key,'646/1');

  // Advance 150 from normal stage (150/0) -> shiny capture stage (150/1)
  const stage150Shiny=toSnap(makeRaw({seed:SEED_80,bossN:5,include150:true,elite:{150:{r:{t:5}},646:{r:{t:5}},151:{r:{t:5}}}}));
  const openShiny150=L.targets(stage150Shiny,D,C,DAYTIME).open.map(r=>r.key).sort();
  assert.deepEqual(openShiny150,['150/1','151/1','646/1']);
  const entry150Normal=L.entryKey(stageNormal,C,{bid:150,shiny:false,key:'150/0'});
  const entry150Shiny=L.entryKey(stage150Shiny,C,{bid:150,shiny:true,key:'150/1'});
  assert.notEqual(entry150Normal,entry150Shiny,'normal->shiny boss stage change must change entryKey');
  const beforeStage3=h.stats().workerMsgCount;
  h.mountSnap(host,stage150Shiny);
  assert.ok(h.stats().workerMsgCount>beforeStage3,'150/0 -> 150/1 stage transition must recompute');
  assert.ok(h.stats().workerCalls.slice(beforeStage3).some(c=>c.key==='150/1'&&c.shiny));

  // 4d. 好友变化 (adding borrowed guest, changing affinity statMult, changing guest rank, expiring loan day)
  const guestUid='f:friend881:1';
  const guestHash=P.inputHash(guestUid);
  const friendSnap1={
    ...structuredClone(s75),
    eventTeams:{'zone:646':[...s75.team.slice(0,5),guestUid]},
    zoneCopies507:{day:P.ugDate(DAYTIME),copies:{[guestHash]:{i:130,l:100,r:4,s:1,statMult:1.1}}}
  };
  assert.notEqual(L.combatKey(s75,C,DAYTIME),L.combatKey(friendSnap1,C,DAYTIME),'adding friend loan must invalidate combatKey');
  assert.notEqual(L.entryKey(s75,C,row646),L.entryKey(friendSnap1,C,row646),'adding friend loan must invalidate entryKey');
  const beforeFriend1=h.stats().workerMsgCount;
  h.mountSnap(host,friendSnap1);
  assert.equal(h.stats().workerMsgCount-beforeFriend1,2,'adding friend loan must invalidate scope and recompute');

  const friendSnap2=structuredClone(friendSnap1);
  friendSnap2.zoneCopies507.copies[guestHash].statMult=1.25;
  friendSnap2.zoneCopies507.copies[guestHash].r=5;
  assert.notEqual(L.combatKey(friendSnap1,C,DAYTIME),L.combatKey(friendSnap2,C,DAYTIME),'friend affinity/rank change must invalidate combatKey');
  assert.notEqual(L.entryKey(friendSnap1,C,row646),L.entryKey(friendSnap2,C,row646),'friend affinity/rank change must invalidate entryKey');
  const beforeFriend2=h.stats().workerMsgCount;
  h.mountSnap(host,friendSnap2);
  assert.equal(h.stats().workerMsgCount-beforeFriend2,2,'friend affinity/rank change must invalidate and recompute');

  const friendExpired=structuredClone(friendSnap2);
  friendExpired.zoneCopies507.day='2001-01-01';
  assert.notEqual(L.combatKey(friendSnap2,C,DAYTIME),L.combatKey(friendExpired,C,DAYTIME),'expired friend loan must invalidate combatKey');
  assert.notEqual(L.entryKey(friendSnap2,C,row646),L.entryKey(friendExpired,C,row646),'expired friend loan must invalidate entryKey');
  assert.deepEqual(PCJ.padTeam881(friendExpired,row646,friendExpired.eventTeams['zone:646']),[]);
  const beforeFriend3=h.stats().workerMsgCount;
  h.mountSnap(host,friendExpired);
  assert.equal(h.stats().workerMsgCount-beforeFriend3,2,'expired friend loan must invalidate and recompute');

  // 4e. 种子变化 (seed.since change and seed.id change)
  const seedSinceSnap=toSnap(makeRaw({seed:{id:SEED_80.id,since:SEED_80.since+1},bossN:0}));
  assert.notEqual(P.ugOwner(s75),P.ugOwner(seedSinceSnap),'seed.since change must change owner');
  assert.notEqual(L.combatKey(s75,C,DAYTIME),L.combatKey(seedSinceSnap,C,DAYTIME),'seed.since change must invalidate combatKey');
  const beforeSeed1=h.stats().workerMsgCount;
  h.mountSnap(host,seedSinceSnap);
  assert.equal(h.stats().workerMsgCount-beforeSeed1,2,'seed.since change must invalidate and recompute');
  const expectedSince=P.bossForecast736(seedSinceSnap,{mode:'fixed',limit:4096}).first;
  assert.equal(parseTableRows(host.boxes.body.innerHTML)[0].n,expectedSince,'DOM must reflect new seed.since forecast');

  const seedIdSnap=toSnap(makeRaw({seed:{id:'pad881-other-seed',since:SEED_80.since},bossN:0}));
  assert.notEqual(P.ugOwner(s75),P.ugOwner(seedIdSnap),'seed.id change must change owner');
  assert.notEqual(L.combatKey(s75,C,DAYTIME),L.combatKey(seedIdSnap,C,DAYTIME),'seed.id change must invalidate combatKey');
  const beforeSeed2=h.stats().workerMsgCount;
  h.mountSnap(host,seedIdSnap);
  assert.equal(h.stats().workerMsgCount-beforeSeed2,2,'seed.id change must invalidate and recompute');
  const expectedId=P.bossForecast736(seedIdSnap,{mode:'fixed',limit:4096}).first;
  assert.equal(parseTableRows(host.boxes.body.innerHTML)[0].n,expectedId,'DOM must reflect new seed.id forecast');

  // ==========================================================================
  // 5. 实际捕获后读取新 bossN 不沿用旧预测
  // ==========================================================================
  // 5a. Reserve mode: warm at bossN=0 (n=81, pad=80) -> bossN=80 (n=1, pad=0) ->
  //     actual capture completes and game reports bossN=81 (even with unchanged _calcSig!)
  const preCapture0={...toSnap(makeRaw({seed:SEED_80,bossN:0})),_calcSig:'same-calc-sig'};
  h.mountSnap(host,preCapture0);
  assert.equal(parseTableRows(host.boxes.body.innerHTML)[0].n,81);
  assert.equal(parseTableRows(host.boxes.body.innerHTML)[0].pad,80);

  const preCapture80={...toSnap(makeRaw({seed:SEED_80,bossN:80})),_calcSig:'same-calc-sig'};
  h.mountSnap(host,preCapture80);
  assert.equal(parseCallBanner(host.boxes.body.innerHTML).main,'现在就换目标，下一球命中。');

  const jobsBeforeCap=h.stats().workerMsgCount;
  const postCapture81={...toSnap(makeRaw({seed:SEED_80,bossN:81})),_calcSig:'same-calc-sig'};
  h.mountSnap(host,postCapture81);
  assert.equal(h.stats().workerMsgCount,jobsBeforeCap,'bossN-only capture update must not spawn extra worker');
  const postRows81=parseTableRows(host.boxes.body.innerHTML);
  assert.equal(postRows81[0].n,8,'post-capture bossN=81 must advance to period 2 (n=8), never reuse stale n=81 or n=1');
  assert.equal(postRows81[0].pad,7);
  assert.equal(parseCallBanner(host.boxes.body.innerHTML).main,`先垫 7 球，第 8 球换目标。 约 ${L.clock(7*fastestRow.ms)}`);

  // Direct mode after actual capture also updates remainingBalls/remainingMs/ETA to new bossN
  host.clickPad('direct');
  const postDirect81=parseTableRows(host.boxes.body.innerHTML);
  assert.equal(postDirect81[0].n,8);
  assert.equal(postDirect81[0].msText,L.clock(8*fastestRow.ms));
  host.clickPad('reserve');

  // 5b. Actual shiny capture ALSO graduates 646 (cx.caught=true) and advances bossN=81
  const postGrad646=toSnap(makeRaw({seed:SEED_80,bossN:81,elite:{646:{r:{t:5},cx:{caught:true}},151:{r:{t:5}}}}));
  h.mountSnap(host,postGrad646);
  assert.equal(L.targets(postGrad646,D,C,DAYTIME).open.some(r=>r.bid===646),false);
  assert.match(host.boxes.foot.innerHTML,/已毕业/);
  assert.equal(parseTableRows(host.boxes.body.innerHTML)[0].n,8);
  assert.equal(parseTableRows(host.boxes.body.innerHTML)[0].pad,7);

  // 5c. External/skipped throws jump bossN past Period 2 and across 3 sequential captures:
  //     Every snapshot must match fresh uncached bossForecast736 (zero stale fixedMemo carry-over)
  const expectedPeriod3=P.bossForecast736({...postCapture81,bossN:89},{mode:'fixed',limit:4096}).first;
  for(const jumpBossN of [85,89,89+expectedPeriod3,125,317]){
    const jumped=toSnap(makeRaw({seed:SEED_80,bossN:jumpBossN}));
    h.mountSnap(host,jumped);
    const tlJumped=L.timeline(jumped,[fastestRow],{at:DAYTIME});
    const domJumped=parseTableRows(host.boxes.body.innerHTML);
    let bCursor=jumpBossN;
    for(let i=0;i<20;i++){
      const fresh=P.bossForecast736({...jumped,bossN:bCursor},{mode:'fixed',limit:4096});
      assert.equal(tlJumped[i].n,fresh.first,`bossN=${jumpBossN} period ${i+1} must match fresh bossForecast736`);
      assert.equal(domJumped[i].n,fresh.first,`DOM bossN=${jumpBossN} period ${i+1} must match fresh bossForecast736`);
      assert.equal(domJumped[i].pad,fresh.first-1);
      bCursor+=fresh.first;
    }
  }

  // 5d. Normal legendary early capture (pity + golden-razz-berry) removes normal candidate and advances bossN
  const preNormalCap=toSnap(makeRaw({
    seed:SEED_80,
    bossN:0,
    include150:false,
    elite:{646:{r:{t:5}},151:{r:{t:5}}},
    legTries:{150:620},
    buffs:{capture:{key:'golden-razz-berry',until:DAYTIME+1e7}}
  }));
  const normalHit=P.bossForecast736(preNormalCap,{mode:'legend',tries:620,mult:1.5,limit:4096});
  assert.ok(normalHit.first>0&&normalHit.first<80);
  h.mountSnap(host,preNormalCap);
  assert.equal(L.targets(preNormalCap,D,C,DAYTIME).open.some(r=>r.key==='150/0'),true);

  const postNormalCap=toSnap(makeRaw({
    seed:SEED_80,
    bossN:normalHit.first,
    include150:true,
    elite:{150:{r:{t:0}},646:{r:{t:5}},151:{r:{t:5}}},
    legTries:{150:0},
    buffs:{capture:{key:'golden-razz-berry',until:DAYTIME+1e7}}
  }));
  h.mountSnap(host,postNormalCap);
  assert.equal(L.targets(postNormalCap,D,C,DAYTIME).open.some(r=>r.key==='150/0'),false,'caught normal boss must leave open targets');
  const freshAfterNormal=P.bossForecast736(postNormalCap,{mode:'fixed',limit:4096}).first;
  assert.equal(freshAfterNormal,81-normalHit.first);
  const domAfterNormal=parseTableRows(host.boxes.body.innerHTML);
  assert.equal(domAfterNormal[0].n,freshAfterNormal);
  assert.equal(domAfterNormal[0].pad,freshAfterNormal-1);
  assert.doesNotMatch(host.boxes.body.innerHTML,/超梦|Mewtwo/,'caught normal 150 must not remain in post-capture forecast');
}finally{
  h.cleanup();
}

// ============================================================================
// 3f. Async in-flight guard: repeated mount & time-only refresh while worker
//     is still computing must NOT spawn a duplicate pad881 worker or duplicate job
// ============================================================================
const hAsync=createHarness(DAYTIME,{deferWorker:true});
try{
  const hostA=hAsync.createHost();
  const sA=toSnap(makeRaw({seed:SEED_80,bossN:5}));
  hAsync.mountSnap(hostA,sA);
  assert.equal(hAsync.stats().spawnCount,1,'async cold mount spawns 1 worker');
  assert.equal(hAsync.stats().workerMsgCount,1,'only 1 job in flight at a time');
  assert.equal(hAsync.stats().pending,1);

  // While job 1 is in flight, repeat mount with same ref, noisy clone, and +10min time refresh
  hAsync.mountSnap(hostA,sA);
  hAsync.mountSnap(hostA,{...structuredClone(sA),readAt:DAYTIME+10000,money:99999});
  hAsync.setNow(DAYTIME+10*60000);
  hAsync.mountSnap(hostA,{...structuredClone(sA),readAt:hAsync.getNow()});
  hAsync.fireTransitionTimers();
  assert.equal(hAsync.stats().spawnCount,1,'in-flight repeat mount & time refresh must not spawn duplicate worker');
  assert.equal(hAsync.stats().workerMsgCount,1,'in-flight repeat mount & time refresh must not duplicate job');

  // Flush both jobs to completion
  hAsync.flushWorkers();
  assert.equal(hAsync.stats().spawnCount,1,'single worker reused sequentially for both open targets');
  assert.equal(hAsync.stats().workerMsgCount,2,'exactly 2 total jobs completed');
  assert.equal(parseTableRows(hostA.boxes.body.innerHTML)[0].pad,75);
}finally{
  hAsync.cleanup();
}

console.log('PASS PAD881 regression: real 70-80 layers rendered, remainingBalls/remainingMs/ETA consistent, 0 extra worker on repeat mount/time refresh/in-flight, 5 invalidation triggers (rank/team/stage/friend/seed), post-capture new bossN');
