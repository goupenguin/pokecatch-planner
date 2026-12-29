'use strict';
// Real browser pointer events, isolated synthetic rosters, no storage access.
const fs=require('node:fs'),assert=require('node:assert/strict');
const play=require(process.env.PCP_PLAYWRIGHT||'playwright');
const game=fs.readFileSync('chrome/game.js','utf8'),core=fs.readFileSync('chrome/core.js','utf8');
function section(a,b,src=game){
  const start=src.indexOf(a),end=src.indexOf(b,start+1);
  assert(start>=0&&end>start,a);
  return src.slice(start,end);
}
const api=[
  section('function owner179(','function eligible179('),
  section('function syncedEventSlots560(','function ugLendOffers440(',core),
  section('function friendTab472(','function clearPickerFilters560('),
  section('const busyCell620=', 'function friendCard472('),
  section('function friendSlots472(','function cloudFriendTier555('),
  section('function slotUid620(','let fullSaveRaw566='),
  section('async function setTeamDrag(','async function runSetTeam('),
  section('async function doSetEventTeam(','async function doSetTeam(')
].join('\n');

async function exercise(){
  const $=s=>document.querySelector(s),eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
  const expect=(value,msg)=>{if(!value)throw Error(msg)};
  const engine=PCTeamSwitch630;
  document.body.innerHTML='<style>.slot,.pc-cell,.mini{display:inline-block;width:12px;height:28px}#evt-pc,#evt-lend{height:100px;overflow:auto}#team-mini{position:fixed;bottom:10px}#team-mini:not(.show){display:none}</style>'+
    '<div id="evt-pick" class="open"><div class="evt-pick"><div id="evt-team"></div><input id="evt-search">'+
    '<div id="evt-seg"><button data-tab="pc"></button><button data-tab="lend"></button></div>'+
    '<div id="evt-pc"></div><div id="evt-lend"></div><div id="evt-foot"></div><button data-evt-close></button></div></div>'+
    '<div id="screen-team" class="active"><div id="team-slots"></div><div id="team-mini"></div><div id="pc-grid"></div></div>';
  const picker=$('#evt-pick'),pc=$('#evt-pc'),lend=$('#evt-lend'),input=$('#evt-search');
  const own='abcdefghij'.split(''),friends=['f:1','f:2','f:3','f:4'];
  const local=new Map(friends.map((u,i)=>[u,{u,i:20+i,borrowed:true,bonus:3,group:i}]));
  const source={mons:[...own,'old','away'].map((uid,i)=>({uid,id:i+1})),eventTeams:{}};
  const noop=()=>{};
  Object.assign(window,{
    conflict103:()=>false,observe588:(Type,fn)=>new Type(fn),readFullSaveForTeam:()=>source,
    offerSave:noop,swallow588:(_,e)=>{throw e},rawSave:()=>null,undergroundSnap106:s=>s,
    saveSnapshot:{mons:own.map(u=>({u,w:'box'}))},openEventPicker:async()=>picker,
    friendCard472:t=>t&&{u:t.dataset.uid,tier:1},sameFriend472:(a,b)=>a.u===b?.u,
    PCP:{ugOwner:window.PCP.ugOwner,syncedEventSlots560,slim:s=>s,ugRoster:()=>({canPick:()=>true,reason:()=>false,valid:()=>true}),
      ugResolveSlots:()=>({active:new Set()}),inputHash:u=>u,ugLendSave440:()=>({copies:Object.fromEntries(local)})},
    PCC:{isZoneBoss671:window.PCC.isZoneBoss671,bossRegion670:window.PCC.bossRegion670,BOSSRULE:{},teamLegal:ms=>new Set(ms.map(m=>m.u)).size===ms.length}
  });
  for(const btn of document.querySelectorAll('[data-tab]'))btn.onclick=()=>{
    for(const b of document.querySelectorAll('[data-tab]'))b.classList.toggle('on',b===btn);
    pc.hidden=btn.dataset.tab!=='pc';lend.hidden=!pc.hidden;
  };
  $('[data-evt-close]').onclick=()=>picker.classList.remove('open');
  let team=[],size=0,away=false,daily=false,legacy=false,main=false,active,key,saves=0,taps=0,drags=0;
  const isLoan=u=>u.startsWith('f:');
  const tile=u=>'<span class="pc-cell" data-uid="'+u+'"></span>';
  const render=()=>{
    $(main?'#team-slots':'#evt-team').innerHTML=Array.from({length:size},(_,i)=>team[i]?
      '<span class="slot filled" data-uid="'+team[i]+'"></span>':
      '<span class="slot empty '+(away&&i===team.length?'evt-gone':'')+'"></span>').join('');
    pc.innerHTML=own.map(tile).join('')+'<span class="pc-cell ug-out" data-uid="away"></span><span class="pc-cell evt-lock" data-uid="locked"></span>';
    lend.innerHTML=friends.filter(u=>!team.includes(u)).map(tile).join('');
  };
  const hit=(el,e)=>{const r=el.getBoundingClientRect();return e.clientX>=r.left&&e.clientX<r.right&&e.clientY>=r.top&&e.clientY<r.bottom};
  // EventTeam.de / Ua / ua. Short release and pointercancel both take the tap path.
  document.addEventListener('pointerdown',e=>{
    if(e.button||e.pointerType!=='mouse'||!e.target.matches('.pc-cell,.filled')||e.target.matches('.evt-lock,.ug-out'))return;
    active={id:e.pointerId,uid:e.target.dataset.uid,x:e.clientX,y:e.clientY,moved:false};
  });
  const distance=e=>Math.hypot(e.clientX-active.x,e.clientY-active.y);
  document.addEventListener('pointermove',e=>{
    if(!active||active.id!==e.pointerId||!active.moved&&distance(e)<6)return;
    active.moved=true;
    const row=main?$('#team-mini.show')||$('#team-slots'):$('#evt-team');
    active.slot=[...row.children].findIndex(el=>hit(el,e));
    active.zone=active.slot>=0?'team':hit(pc,e)?'pc':null;
  });
  function finish(e){
    if(!active||active.id!==e.pointerId)return;
    const {uid,zone,slot,moved}=active,tap=!moved||distance(e)<16;
    active=null;
    const at=team.indexOf(uid);
    // ue / pe select a replacement on the same side of a split raid.
    const add=to=>{
      const side=team.filter(u=>isLoan(u)===isLoan(uid));
      const full=daily?side.length>=(isLoan(uid)?4:2):isLoan(uid)&&side.length>=1;
      if(full)team[team.indexOf(side[0])]=uid;
      else if(to!=null&&team[to]&&(!daily||isLoan(team[to])===isLoan(uid)))team[to]=uid;
      else if(team.length<size)team.push(uid);
      if(daily)team.sort((a,b)=>Number(isLoan(a))-Number(isLoan(b)));
    };
    if(tap){
      if(legacy)return;
      taps++;
      if(at>=0)team.splice(at,1);else add(null);
    }else if(zone==='team'){
      drags++;
      if(main&&at>=0)[team[at],team[slot]]=[team[slot],team[at]];
      else if(at>=0){team.splice(at,1);team.splice(slot,0,uid)}else add(slot);
    }else if(zone==='pc'&&at>=0)team.splice(at,1);
    else return;
    saves++;source.eventTeams[key]=team.slice();render();
  }
  for(const type of ['pointerup','pointercancel'])document.addEventListener(type,finish);
  async function run(k,n,start,target,opts={}){
    key=k;size=n;team=start.slice();daily=!!opts.daily;away=!!opts.away;legacy=!!opts.legacy;
    source.eventTeams[k]=away?['away',...team]:team.slice();
    picker.classList.add('open');render();$('[data-tab="lend"]').click();input.value='old';
    const friend472=opts.loan?{daily,ug:k.startsWith('under:'),local,tab:'lend'}:null;
    const result=await doSetEventTeam(k,n,target,target.map(u=>local.get(u)?.i||own.indexOf(u)+1),[],noop,
      {picker:opts.auto?null:picker,friend472,check:opts.check||noop,closing566:opts.turbo});
    expect(result.ok&&eq(team,target)&&eq(source.eventTeams[k],target),k+' receipt '+JSON.stringify(team));
    expect(input.value==='old'&&(opts.auto?!picker.classList.contains('open'):!lend.hidden),'restore '+k);
  }
  await run('under:0',3,['old','a'],['a','b','c'],{loan:true});
  expect(taps===1&&drags===2&&saves===3,'append, replace the departing card and insert without clearing the team');
  await run('under:1',3,[],['f:1','a','b'],{loan:true,turbo:true});
  await run('zone:150',6,['a','b'],own.slice(0,6),{loan:true,away:true});
  // A loan may arrive after a trainer change, trip or new linked region.
  // Do not even remove the occupied first slot on a stale second read.
  for(const [update,why] of [
    [{trainer:{id:33,since:101}},/存档已切换/],
    [{under:{slots:[{mons:[{uid:'e'}]}]}},/已被占用/],
    [{pension:{mons:[{mon:{uid:'e'}}]}},/已被占用/],
    [{link:{to:'kalos'}},/地区变了/],
    [{mons:source.mons.filter(m=>m.uid!=='e')},/已被占用/],
    [{mons:source.mons.map(m=>m.uid==='e'?{...m,shiny:true}:m)},/队员变了/]
  ]){
    const prev=saves;
    let reads=0,err='';
    window.readFullSaveForTeam=()=>++reads===1?source:{...source,...update};
    try{await run('zone:150',6,['old','a'],[...own.slice(0,5),'f:1'],{loan:true})}catch(e){err=e.message}
    expect(reads>=2&&why.test(err),'stale preflight '+err);
    expect(saves===prev&&eq(team,['old','a'])&&eq(source.eventTeams['zone:150'],team),'kept original lineup');
  }
  window.readFullSaveForTeam=()=>source;
  await run('league:kanto',6,['b'],own.slice(0,6),{loan:true,away:true});
  await run('raid',6,['b','a','f:2','f:1'],['a','b',...friends],{loan:true,daily:true});
  await run('raid',6,['a','b',...friends],['a','b','f:1'],{loan:true,daily:true});
  await run('bloc',10,['e','d'],own);
  await run('candy',6,['b','c'],own.slice(0,6));
  await run('wb',6,['old'],own.slice(0,6),{legacy:true,auto:true});
  legacy=false;picker.classList.add('open');
  for(const auto of [false,true]){
    let stopped=false;
    try{await run('wb',6,['a'],own.slice(0,6),{auto,check:()=>{throw Error('换队被取消')}})}
    catch(e){stopped=e.message==='换队被取消'}
    expect(stopped&&picker.classList.contains('open')!==auto&&input.value==='old','close only auto-opened picker');
  }
  picker.classList.add('open');$('[data-tab="pc"]').click();
  const before=saves;
  for(const fn of [engine.tapEl,engine.dragEl]){
    for(const src of [$('.slot.filled'),$('.pc-cell[data-uid="j"]')]){
      let calls=0,stopped=false;
      const check=()=>{if(++calls===2)throw Error('换队被取消')};
      try{await (fn===engine.tapEl?fn(src,check):fn(src,$('.slot'),{check}))}catch(e){stopped=e.message==='换队被取消'}
      expect(stopped&&!active&&saves===before,'cancel must not tap or drop');
    }
  }
  for(const uid of ['away','locked']){
    let blocked=false;
    try{await setTeamFindCell(uid,1,'',input,noop)}catch(e){blocked=e.message.includes('占用')}
    expect(blocked&&saves===before,'busy '+uid);
  }
  const comparable=new Set(['a','b','c']);
  expect(!engine.synced(['a','b'],['b'],comparable,picker,{},syncedEventSlots560),'reject missing active UID');
  expect(!engine.synced(['a','b'],['b','a'],comparable,picker,{},syncedEventSlots560),'reject reordered saved team');
  for(const state of [{under:{slots:[{mons:[{uid:'a'}]}]}},{pension:{mons:[{mon:{uid:'a'}}]}},{tradeOut:{uid:'a'}}])
    expect(engine.synced(['a','b'],['b'],comparable,picker,state,syncedEventSlots560),'known away');
  pc.innerHTML='<div style="height:1600px"></div>';pc.scrollTop=1200;
  const chip=document.createElement('div');chip.id='evt-active';chip.innerHTML='<button data-clear="all"></button>';picker.append(chip);
  chip.firstChild.onclick=()=>chip.remove();
  pc.onscroll=()=>requestAnimationFrame(()=>{
    if(!chip.isConnected&&pc.scrollTop>=480&&pc.scrollTop<=560&&input.value==='25')pc.innerHTML=tile('virtual')+'<div style="height:1600px"></div>';
  });
  expect((await engine.findCell({host:picker,grid:pc,input,uid:'virtual',id:1025,base:()=>25,check:noop}))?.dataset.uid==='virtual','scrolled VGrid');
  main=true;team=own.slice(0,6);render();
  $('#team-mini').innerHTML='<span class="mini"></span>'.repeat(6);
  $('#team-mini').classList.toggle('show',innerWidth<500);
  const wanted=['b','a','f','d','e','c'],slots=()=>[...$('#team-slots').children];
  const setTeamReadSlots=()=>slots().map(el=>el.dataset.uid);
  const result=await engine.runMainParty({wanted,by:new Map(own.map(u=>[u,{u}])),PCC,ids:[],names:[],sayProg:noop,
    check:noop,slots,signature:()=>JSON.stringify(setTeamReadSlots()),same:list=>eq(list,wanted),setTeamReadSlots,
    readFullSaveForTeam:()=>({team:source.eventTeams[key]}),offerSave:noop,sleep:noop,setTeamDrag,onChange:noop});
  expect(result.ok&&eq(team,wanted),'main receipt');
  const stale=await engine.runMainParty({wanted,check:noop,setTeamReadSlots,same:list=>eq(list,wanted),
    signature:()=>JSON.stringify(setTeamReadSlots()),readFullSaveForTeam:()=>({team:[]}),offerSave:noop,sleep:noop});
  expect(!stale.ok&&stale.msg.includes('存档尚未确认'),'refuse a stale save');
  return {taps,drags,saves};
}
(async()=>{
  for(const name of ['chromium','firefox']){
    const browser=await play[name].launch();
    try{
      for(const viewport of [{width:390,height:844},{width:1280,height:800}]){
        const page=await browser.newPage({viewport}),errors=[];
        page.on('pageerror',e=>errors.push(String(e)));
        for(const file of ['core','calc','team-switch630'])await page.addScriptTag({path:'chrome/'+file+'.js'});
        await page.addScriptTag({content:api});
        const result=await page.evaluate(exercise);
        assert.deepEqual(errors,[]);
        console.log('PASS VX630',name,viewport.width+'x'+viewport.height,JSON.stringify(result));
        await page.close();
      }
    }finally{await browser.close()}
  }
})().catch(e=>{console.error(e);process.exitCode=1});
