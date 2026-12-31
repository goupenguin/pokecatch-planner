'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const os=require('node:os');
const path=require('node:path');
const vm=require('node:vm');
const {execFileSync}=require('node:child_process');

const root=path.resolve(__dirname,'..');
const loadJson=rel=>JSON.parse(fs.readFileSync(path.join(root,rel),'utf8'));

const ctx=vm.createContext({
  console,Date,Math,Intl,TextEncoder,URL,structuredClone,setTimeout,clearTimeout,performance,
  fetch:async u=>({ok:true,json:async()=>loadJson('chrome/'+String(u).replace(/^\/+/,'')),text:async()=>fs.readFileSync(path.join(root,'chrome',String(u).replace(/^\/+/,'')),'utf8')})
});
ctx.globalThis=ctx;ctx.window=ctx;ctx.self=ctx;
for(const f of ['core.js','calc.js','tower-engine.js','tower.js','pichu.js','outcomes.js','push425.js']){
  vm.runInContext(fs.readFileSync(path.join(root,'chrome',f),'utf8'),ctx,{filename:f});
}
const {PCP,PCC,PCT}=ctx;

const D={
  species:loadJson('chrome/data/species.json'),
  moves:loadJson('chrome/data/moves.json'),
  bloc:loadJson('chrome/data/bloc.json'),
  evo:loadJson('chrome/data/evo.json'),
  boss:loadJson('chrome/data/boss.json'),
  xp:loadJson('chrome/data/xp.json'),
  live:loadJson('chrome/data/live.json'),
  ug:loadJson('chrome/data/ug.json'),
  wild:loadJson('chrome/data/wild.json'),
  wx:loadJson('chrome/data/wx.json'),
  taste:loadJson('chrome/data/taste.json'),
  meta:loadJson('chrome/data/meta.json')
};
PCC.setData(D);

// 1. #55, #56: Client bundle audit, 8-table self-check, and safe drift fallback
{
  const c0633=PCP.auditClient558('https://pokecatch-online.app/bundle/app.109dfe8b29.js','2c808b8f01',true);
  assert.equal(c0633.known,true);
  assert.equal(c0633.version,'0.6.33');
  assert.equal(c0633.rewardsCurrent,true);
  assert.equal(c0633.oddsKnown,true);
  assert.equal(c0633.driftBlock,false);

  const c0632=PCP.auditClient558('https://pokecatch-online.app/bundle/app.84d26a2ecc.js','9e78ef7b17',true);
  assert.equal(c0632.known,true);
  assert.equal(c0632.version,'0.6.32');
  assert.equal(c0632.rewardsCurrent,true);
  assert.equal(c0632.oddsKnown,true);
  assert.equal(c0632.driftBlock,false);

  const c06313=PCP.auditClient558('/bundle/app.ed54d3cde5.js','',true);
  assert.equal(c06313.rewardsCurrent,true);
  assert.equal(c06313.oddsKnown,true);

  const solo=PCP.auditClient558('/bundle/app.4fd8e4e847.js','',true);
  assert.equal(solo.solo252,true);
  assert.equal(solo.rewardsAllowed,true);
  assert.equal(solo.rewardsCurrent,false);

  const unverifiedOkDom=PCP.auditClient558('/bundle/app.unverified.js','',true);
  assert.equal(unverifiedOkDom.known,false);
  assert.equal(unverifiedOkDom.rewardsAllowed,false);
  assert.equal(unverifiedOkDom.oddsKnown,false);
  assert.equal(unverifiedOkDom.driftBlock,false);

  const brokenNewBuild=PCP.auditClient558('/bundle/app.future9999.js','unknown',false);
  assert.equal(brokenNewBuild.known,false);
  assert.equal(brokenNewBuild.driftBlock,true);

  const scOk=PCP.selfCheck558(D,null,{compat558:c0632});
  assert.equal(scOk.ok,true);
  assert.equal(scOk.passed,8);
  assert.equal(scOk.yellowOk,true);
  assert.match(scOk.line,/自检 8\/8 表 ✓/);
  assert.match(scOk.line,/0\.6\.32 \(84d26a2ecc\)/);

  const scCorrupt=PCP.selfCheck558({...D,moves:{}},null,{compat558:c0632});
  assert.equal(scCorrupt.ok,false);
  assert.deepEqual([...scCorrupt.failed],['moves']);
  assert.match(scCorrupt.fallback,/安全回退/);

  const scDrift=PCP.selfCheck558(D,null,{compat558:brokenNewBuild});
  assert.equal(scDrift.ok,false);
  assert.match(scDrift.fallback,/回退只读建议并暂停自动点击/);
  console.log('PASS forecast558 client audit and 8-table self-check');
}

// 2. #62: Sequential underground plate deduction, team/start edits, and unknown-theme barriers
{
  let seedFound=null;
  for(let id=1;id<=80;id++){
    const cand={
      seed:{id,since:100},
      story:{unlocked:101,badges:['Maître Kalos']},
      travelTo:['johto','hoenn','sinnoh','unova','kalos'],
      dexCaught:[493],
      under:{seq:5,seqKnown252:true,plateOpen:true,plateRemaining252:1,plateAvailable441:['flame']}
    };
    const p0=PCP.ugPreview(cand,1,300,0,1);
    const p1Full=PCP.ugPreview(cand,1,300,1,1);
    const p1Zero=PCP.ugPreview(cand,1,300,1,0);
    if(p0?.plateRolls>=1&&p1Full?.plateRolls>=1&&p1Zero?.plateRolls===0){seedFound=cand;break}
  }
  assert.ok(seedFound,'found deterministic seed consuming remaining plate');

  const baseRows=[
    {bay:0,b:'flooded',start:1,team:['1','2','3'],fixed252:{seq:5,floor:300}},
    {bay:1,b:'ancient',start:1,team:['4','5','6'],fixed252:{seq:6,floor:300}},
    {bay:2,b:'crystal',start:1,team:['7','8','9'],fixed252:{seq:7,floor:300}}
  ];
  const chained=PCP.rechainUgRoute558(seedFound,baseRows);
  assert.equal(chained.length,3);
  assert.equal(chained[0].chained,true);
  assert.equal(chained[0].plateBefore,1);
  assert.equal(chained[0].plateAfter,0);
  assert.equal(chained[1].chained,true);
  assert.equal(chained[1].plateBefore,0);
  assert.equal(chained[1].plateRolls,0);
  assert.equal(chained[2].plateRolls,0);

  // When user edits Bay 0 to only reach floor 1 (0 plates consumed), Bay 1 now gets the remaining plate!
  const editedShort=PCP.rechainUgRoute558(seedFound,baseRows,{0:{team:['10','11','12'],start:1,edited:true,floor:1}});
  assert.equal(editedShort[0].plateRolls,0);
  assert.equal(editedShort[0].plateAfter,1);
  assert.equal(editedShort[1].plateBefore,1);
  assert.equal(editedShort[1].plateRolls>=1,true);
  assert.equal(editedShort[1].plateAfter,0);

  // While Bay 0's edited team floor is not yet computed, Bay 1 and Bay 2 stop chaining cleanly
  const editedPending=PCP.rechainUgRoute558(seedFound,baseRows,{0:{team:['10','11','12'],start:50,edited:true,floor:null}});
  assert.equal(editedPending[0].chained,false);
  assert.equal(editedPending[1].plateStopped,true);
  assert.equal(editedPending[1].loot,null);
  assert.match(editedPending[1].barrierReason,/改队或起始层/);

  // Unknown theme on Bay 1 stops chaining at Bay 1 while keeping Bay 0 intact
  const withUnknown=[
    baseRows[0],
    {bay:1,b:null,start:1,team:['4','5','6'],fixed252:null},
    baseRows[2]
  ];
  const unknownChain=PCP.rechainUgRoute558(seedFound,withUnknown);
  assert.equal(unknownChain[0].chained,true);
  assert.equal(unknownChain[1].chained,false);
  assert.equal(unknownChain[1].plateStopped,true);
  assert.equal(unknownChain[1].barrierReason,'洞穴主题待抽');
  assert.equal(unknownChain[2].chained,false);
  assert.equal(unknownChain[2].plateStopped,true);

  // Friend loan on Bay 0 stops fixed plate chaining for downstream bays
  const withLoan=[
    {...baseRows[0],team:['1','2','f:alice:99']},
    baseRows[1]
  ];
  const loanChain=PCP.rechainUgRoute558(seedFound,withLoan);
  assert.equal(loanChain[0].plateStopped,true);
  assert.equal(loanChain[1].plateStopped,true);
  assert.match(loanChain[1].barrierReason,/借宠/);
  console.log('PASS forecast558 ug sequential plate deduction and barriers');
}

// 3. #85: Cross-mode outcomes (wild, egg, ug, npc, candy, tower) and domain mismatch guards
{
  const now=Date.parse('2026-12-25T12:00:00Z');
  const s0=PCP.slim({
    trainer:{id:850,since:77},
    updatedAt:now,
    mons:[{uid:1,id:6,level:100,rank:5},{uid:2,id:9,level:100,rank:5}],
    team:[1,2],
    adv:{chapter:5,unlocked:101,badges:['Maître Kalos']},
    candy:{played:'2026-12-25',runs:0,last:{day:'2026-12-24',at:now-90000,type:'water',floor:80,team:['1','2']}},
    tower:{bestWeek:'2026-12-22',bestFloor:170}
  });
  const owner=PCP.ugOwner(s0);
  let log=PCP.audit7(s0,null,now);
  log.events.push(
    {id:'c1',kind:'candy',t:now,day:'2026-12-25',runs:0,base:now-90000,type:'fire',expected:92,team:JSON.stringify(['1','2'])},
    {id:'tw1',kind:'tower',t:now,week:'2026-12-22',base:170,expected:185,range:[175,195]}
  );
  const s1={
    ...s0,
    updatedAt:now+60000,
    candy:{played:'2026-12-25',runs:1,last:{day:'2026-12-25',at:now+50000,type:'fire',floor:89,team:['1','2']}},
    tower:{bestWeek:'2026-12-22',bestFloor:188}
  };
  log=PCP.audit7(s1,log,now+60000);
  const cEv=log.events.find(e=>e.id==='c1'),twEv=log.events.find(e=>e.id==='tw1');
  assert.equal(cEv.closed,'result');
  assert.equal(cEv.deltaFloor,-3);
  assert.equal(twEv.closed,'record');
  assert.equal(twEv.deltaFloor,3);
  assert.equal(twEv.inBand,true);

  // Team mismatch and cross-week mismatch are excluded cleanly without zero-padding
  log.events.push(
    {id:'c2',kind:'candy',t:now+60000,day:'2026-12-25',runs:1,base:now+50000,type:'fire',expected:95,team:JSON.stringify(['1','2'])},
    {id:'tw2',kind:'tower',t:now+60000,week:'2026-12-22',base:188,expected:195,range:[185,202]}
  );
  const s2={
    ...s1,
    candy:{played:'2026-12-25',runs:2,last:{day:'2026-12-25',at:now+120000,type:'fire',floor:90,team:['2','1']}},
    tower:{bestWeek:'2026-12-29',bestFloor:120}
  };
  log=PCP.audit7(s2,log,now+120000);
  assert.equal(log.events.find(e=>e.id==='c2').closed,'mismatch');
  assert.equal(log.events.find(e=>e.id==='tw2').closed,'mismatch');

  const rows=PCP.outcomes520.rowsFor({},owner,log);
  assert.equal(rows.filter(r=>r.kind==='candy').length,2);
  assert.equal(rows.filter(r=>r.kind==='tower').length,2);
  assert.match(rows.find(r=>r.kind==='candy'&&r.result===false).detail,/实得 89 层（比预报 -3 层）/);
  assert.equal(rows.find(r=>r.kind==='tower'&&r.band===true).band,true);
  assert.equal(rows.find(r=>r.kind==='candy'&&/未纳入对照/.test(r.detail)).result,null);

  // Per-domain stale/mismatch guard isolation
  const staleGuard=PCP.guardMismatch558(
    {...s1,updatedAt:now,under:{day:'2026-12-25',sent:2},candy:{played:'2026-12-25',runs:0}},
    {...s1,updatedAt:now+30000,under:{day:'2026-12-25',sent:4},candy:{played:'2026-12-25',runs:1}},
    {driftBlock:false}
  );
  assert.equal(staleGuard.staleSave,true);
  assert.ok(staleGuard.domains.ug);
  assert.ok(staleGuard.domains.candy);
  assert.equal(staleGuard.domains.bloc,null);
  console.log('PASS forecast558 cross-mode outcomes and mismatch guards');
}

// 4. #64, #80: 7-day forecast confirmed vs unconfirmed + all 0.6.32 egg forms
{
  const winterNow=Date.parse('2026-12-25T21:30:00Z'); // 1.5h before Paris midnight (23:00Z -> 07:00 BJ)
  const snap=PCP.slim({
    trainer:{id:640,since:11},
    updatedAt:winterNow,
    mons:[{uid:1,id:445,level:78,rank:3,shiny:true},{uid:2,id:6,level:100,rank:5}],
    team:[1,2],
    adv:{chapter:0,unlocked:101,badges:['Maître Hoenn','Maître Kalos']},
    tower:{bestWeek:'2026-12-22',bestFloor:180}
  });
  snap.program8={day:'2026-12-25',candy:'fire',bloc:{boss:248,taste:'atk'}};
  const weekMap=new Map([['2026-12-25',{type:'fire'}],['2026-12-26',{type:'water'}]]);
  const wf=PCP.weekForecast558(snap,D,weekMap,winterNow);
  assert.equal(wf.resetBj,'07:00');
  assert.equal(wf.days.length,7);
  assert.ok(wf.days[0].confirmed.some(t=>t.includes('火系（已同步）')));
  assert.ok(wf.days[1].confirmed.some(t=>t.includes('水系（已同步）')));
  assert.ok(wf.days[2].unknown.some(t=>t.includes('待官方当日公布')));
  assert.ok(wf.days.some(d=>d.wd===2&&d.confirmed.some(t=>t.includes('周二传说超级团体战'))));
  assert.ok(wf.days.some(d=>d.wd===1&&d.confirmed.some(t=>t.includes('对战塔换周重置'))));
  assert.match(wf.arceusNote,/阿尔宙斯.*(?:本期进度待同步|当期进度为准|第 \d+ 期)/);
  assert.match(wf.trainLine,/黄线 79 级/);
  assert.match(wf.giftLine,/每日最多可借 3 次/);
  assert.match(wf.giftLine,/仅剩约/);

  // Summer DST check (Paris midnight = 22:00Z -> 06:00 BJ)
  const summerWf=PCP.weekForecast558(snap,D,new Map(),Date.parse('2026-07-15T12:00:00Z'));
  assert.equal(summerWf.resetBj,'06:00');

  // Egg form boundary verification across all 0.6.32 form rules
  const formCases=[
    [351,/孵化时看天气/],[35101,/晴天/],[35102,/雨天/],[35103,/雪天/],
    [412,/草木蓑衣/],[41201,/砂土蓑衣/],[41202,/垃圾蓑衣/],
    [519,/高傲雉鸡.*雌雄/],[59201,/已定雌性/],[664,/进化.*花纹/],
    [667,/火炎狮.*雌雄/],[669,/红花/],[66901,/黄花/],[66904,/白花/],
    [676,/野生造型/],[677,/雄\/雌分支/],[710,/普通尺寸/],[71003,/特大尺寸/]
  ];
  for(const [id,re] of formCases){
    assert.match(PCP.pichu.form446({id,uid:'u1'},null),re,`egg form ${id}`);
  }
  console.log('PASS forecast558 7-day confirmed vs unknown and egg forms');
}

// 5. #18, #87, #71, #92: Clean temp-dir unpack recovery drill, 94-item ledger index, and solver latency bounds
{
  const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'pcp-recover558-'));
  try{
    const zipPath=path.join(root,'pcplanner-chrome.zip');
    assert.ok(fs.existsSync(zipPath),'pcplanner-chrome.zip exists');
    assert.ok(fs.existsSync(path.join(root,'docs/RESTART.md')),'docs/RESTART.md exists');
    execFileSync('python',['-c',`import zipfile,sys; zipfile.ZipFile(sys.argv[1]).extractall(sys.argv[2])`,zipPath,tmp]);
    const unpackedManifest=JSON.parse(fs.readFileSync(path.join(tmp,'manifest.json'),'utf8'));
    assert.ok(/^\d+\.\d+\.\d+$/.test(unpackedManifest.version));
    for(const f of ['species.json','moves.json','bloc.json','ug.json','wild.json','wx.json','taste.json','meta.json']){
      assert.ok(fs.statSync(path.join(tmp,'data',f)).size>100,`unpacked data/${f}`);
    }
  }finally{
    fs.rmSync(tmp,{recursive:true,force:true});
  }

  // Verify all 94 ledger IDs (01..94) exist in REQUESTS.md current table
  const reqMd=fs.readFileSync(path.join(root,'REQUESTS.md'),'utf8');
  const seenIds=new Set();
  for(const line of reqMd.split('\n')){
    const m=/^\|(\d{2})\|(离线通过|待实测|部分实现|复发)\|/.exec(line);
    if(m)seenIds.add(m[1]);
  }
  assert.equal(seenIds.size,94,'all 94 ledger IDs present in REQUESTS.md');
  for(let i=1;i<=94;i++){
    const id=String(i).padStart(2,'0');
    assert.ok(seenIds.has(id),`REQUESTS.md has #${id}`);
  }

  // #71: Low-power coin-pusher aim search stays well within frame budget (< 2ms/board average across 400 dense boards)
  if(typeof PCP.pushAim474==='function'){
    const boards=Array.from({length:400},(_,i)=>({
      board474:{
        t:1000+i*16,
        items:[
          {k:'stone',x:82+(i%11),y:188,r:10,lower:true},
          {k:'candy',x:184+(i%9),y:192,r:9,lower:true},
          {k:'gem',x:120+(i%35),y:95,r:9,lower:false}
        ]
      }
    }));
    const t0=performance.now();
    for(const b of boards)PCP.pushAim474(b,null,80,100);
    const avgMs=(performance.now()-t0)/boards.length;
    assert.ok(avgMs<2,`pushAim474 avg ${avgMs.toFixed(3)}ms < 2ms`);
  }

  // #92: Offline combat solver & tie-break latency check (< 15s budget, actual << 2s)
  const tStart=performance.now();
  const pool=Array.from({length:36},(_,i)=>({
    u:String(i+1),i:[6,9,3,130,149,248,373,376,445,635,658,700][i%12],
    l:100,r:5,s:i%3===0,w:'box',taste:{h:'atk',up:{spa:25}}
  }));
  const sh=PCC.shinyCtx({mons:pool,dexShiny:[6,130,445]});
  const bossRes=PCC.bossPlan(150,pool,sh,6,PCC.BOSSRULE.mega);
  assert.ok(bossRes?.team?.length===6);
  const ugDepth=PCC.ugDepth('flooded',pool.slice(0,3),sh,50,24,7);
  assert.ok(Number.isFinite(ugDepth)&&ugDepth>=50);
  const elapsedMs=performance.now()-tStart;
  assert.ok(elapsedMs<15000,`combat benchmark ${elapsedMs.toFixed(1)}ms < 15000ms`);
  console.log('PASS forecast558 clean recovery drill and all-mode <15s check');
}
