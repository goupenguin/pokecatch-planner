'use strict';
// Real offline planner, synthetic cached trials to exercise win-rate boundaries.
// The same browser context stays mounted through each change of availability.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const pw=require(process.env.PCP_PLAYWRIGHT||'playwright');
const root=path.resolve(process.env.CHROME515||'chrome'),origin='https://planner.test';
const mark='window.PCP_APP={setSnap,';
const file=x=>path.join(root,x);
const source=fs.readFileSync(file('app.js'),'utf8');
assert.equal(source.split(mark).length,2);
function fixture674(){
  const ids=[248,473,461,464,471,131,409,142,376,149,9,130,229,3,429,65];
  const mk=()=>ids.map((i,j)=>({i,u:j+1,l:100,r:5,s:false,w:j===1?'candy':'box'}));
  const cards=new Map(),old=window.PCP_CACHE;
  const api=window.PCP_CACHE={...old,progressFor:()=>({running:false}),pendingArgs:null,rev:1,
    getTag:tag=>cards.get(tag)||null,prioritize:()=>{}};
  const own=[1,2,3,4,5,6],spare=[1,2,3,4,5,7];
  let current;
  function reset(mode='slot',owner=630){
    const mons=mk();
    if(mode==='under')mons[5].w='under0';
    if(mode==='pension')mons[5].w='pension';
    const slots=mode==='slot'||mode==='under'?[{mons:[6,11,12],end:Date.now()+3600000}]:[];
    current={...PCP.slim({trainer:{id:owner,since:19},adv:{chapter:91,unlocked:94,badges:{},gifts:{}},mons:[]}),
      mons,dexShiny:[],dexCaught:[],elite:{},team:spare,eventTeams:{},readAt:1800000000000,
      under:{day:PCP.ugDate(),extra:2,used:{},slots,next:['dark','crystal','flooded']},
      candy:{run:{type:'ice',mons:[2]}}};
    SNAP=current;SH=C.shinyCtx(SNAP);C.setTiers(SNAP);
    TAB='bosses';BOPEN='';
    BFILT.boss={cat:'传说首领',gen:'kanto',cant:false};
    localStorage.setItem('pcp-legex','1');D.legplaces=D.legplaces||{};
    cards.clear();api.rev++;
  }
  function result(team,wins=4000,steps=35,n=4000){
    return {team:team.slice(),win:wins/n,trial:{wins,n,meanWinSteps:steps},dealt:.8,ups:[]};
  }
  function put(id,res,stale=false,prefix='boss'){
    const tag=prefix+'|'+id+'|6';
    cards.set(tag,{tag,stale,res:{...res,bossStage:C.bossStage(tag,SNAP),bossNight:!!SNAP.bossNight,
      bossWeather:SNAP.bossWeather?.[id]||null,bossModel:C.BOSS_MODEL}});
    api.rev++;
  }
  const fill=()=>{
    put(144,result(spare,4000,54));
    put(145,{...result(own,4000,20),alt:result(spare,1000,38)});
    put(146,result(spare,4000,32));
    put(150,result(spare,3999,20));
  };
  const root=document.getElementById('main');
  root.dataset.page='bosses';
  function render674(filter=false){
    BFILT.boss.cant=filter;
    // This probe compares the expanded ranking, the current lineup and the region list.
    foldScope486=PCP.ugOwner(SNAP)+'|'+PCP.ugDate();
    root.innerHTML='<details data-fold="boss-order699" open></details><details data-fold="boss-grid699" open></details>';
    root.innerHTML=bosses('boss');
    const get=selector=>root.querySelector(selector)?.textContent.trim().replace(/\s+/g,' ')||'';
    const keys=selector=>Array.from(root.querySelectorAll(selector),n=>Number(n.dataset.lo||n.dataset.bo));
    return {hard:get('.bf86'),fast:keys('.best86 [data-bo]'),order:keys('.legord [data-lo]'),
      listed:keys('.bmini[data-bo]'),bird:get('.bmini[data-bo="145"]'),rare:get('.bmini[data-bo="150"]'),
      easy:get('.legord [data-lo="146"]'),row:get('.legord [data-lo="145"]'),all:get('.legord'),
      team:[...root.querySelectorAll('.legord [data-lo="145"] .lo-team .spr')].map(x=>x.outerHTML)};
  }
  function stats674(wins,n,stale=false){
    const cur=result(spare,wins,35,n);
    put(145,cur,stale);
    put(145,{ids:[248,473,461,464,471,131],win:1},false,'theo|boss');
    const box=document.createElement('div');
    box.innerHTML=trainingTheory('boss:145');
    const full=!!box.querySelector('.done441'),label=box.textContent;
    const text=lvWhyNone('boss:145',{win:cur.win,n:1,nLv:1,nRk:0,tried:1});
    box.innerHTML=winText(cur);
    return {full,label,text,detail:box.textContent};
  }
  function detail674(mode='slot',kind='normal'){
    reset(mode);
    const asStrings=v=>v.map(String);
    const first=result(asStrings(own),4000,28),other=result(asStrings(spare),1000,38);
    if(kind==='missingInfo')other.trial.turns=20;
    if(kind==='active')first.trial.turns=20;
    if(kind==='alternate'){
      put(145,first);put(145,other,false,'bossAlt');
    }else{
      if(kind==='stale')other.stale=true;
      if(kind==='quick')other.quick=true;
      if(kind==='partial')other.partial=true;
      if(kind==='missing')other.team[5]='absent';
      if(kind==='duplicate')other.team[5]='2';
      if(kind==='inconsistent')other.trial.wins=4000;
      put(145,{...first,alt:other});
    }
    BOPEN='145';
    const b=bossList().find(b=>b.bid===145);
    BOSS_LAST_REC=null;
    const el=document.createElement('div');
    el.innerHTML=bossDetailMode(b);
    const rec=BOSS_LAST_REC;
    const printable=bossFormatCopy(rec);
    const hero=el.querySelector('.hero-mini');
    const out={title:hero?.querySelector('.hm-t')?.textContent,card:hero?.textContent,
      buttons:el.querySelectorAll('#pcp-boss-setteam').length,copy:printable,uids:rec?.uids,
      hasActor:!!el.querySelector('#pcp-boss-copy'),action:rec?.teamKey,
      text:el.textContent.includes('undefined')||el.textContent.includes('NaN')};
    BOPEN='';
    return out;
  }
  function training674(){
    reset('slot');
    const was={GOAL,trainingView,TAB},orig=api.schedule;
    const out=[];
    api.schedule=(s,g,m,v,o)=>out.push(o.jobs.filter(j=>j.k==='bossAlt').map(j=>j.bid));
    try{
      TAB='lv';trainingView='plan';GOAL='boss:145';
      put(145,{ids:[248,473,461,464,471,131],win:1},false,'theo|boss');
      put(145,result(own));scheduleVisible(true);
      put(145,result(spare,1000),false,'bossAlt');scheduleVisible(true);
      const box=document.createElement('div');
      box.innerHTML=trainingTheory(GOAL);
      const message=box.textContent;
      put(145,result(spare));scheduleVisible(true);
      box.innerHTML=trainingTheory(GOAL);
      return {out,message,done:!!box.querySelector('.done441')};
    }finally{api.schedule=orig;GOAL=was.GOAL;trainingView=was.trainingView;TAB=was.TAB}
  }
  function recheck674(kind){
    reset('slot');
    const first=result(own,4000,19),draft=result(spare,1000,38),done=result(spare,3600,37);
    if(kind==='inconsistent')draft.trial.wins=4000;
    else if(kind!=='valid')draft[kind]=true;
    put(145,{...first,alt:draft});
    BOPEN='145';
    let jobs;
    const orig=api.schedule;
    api.schedule=(s,g,m,v,o)=>{jobs=o.jobs.filter(j=>j.k==='bossAlt').map(j=>j.bid)};
    try{
      scheduleVisible(true);
      const pending=jobs;
      put(145,done,false,'bossAlt');
      scheduleVisible(true);
      const use=bossList().find(b=>b.bid===145).plan.alt;
      return {pending,again:jobs,win:use.win,quick:use.quick,stale:use.stale};
    }finally{api.schedule=orig;BOPEN=''}
  }
  function bench674(){
    reset('slot');fill();
    const old=PCJ.busyOf,read=api.getTag,raw=current.mons;
    while(raw.length<1544)raw.push({...raw[0],u:raw.length+1});
    let scans=0,reads=0,pulls=0;
    current.mons=new Proxy(raw,{get(t,k){if(k===Symbol.iterator)scans++;return t[k]}});
    PCJ.busyOf=(...a)=>{pulls++;return old(...a)};
    api.getTag=(...a)=>{reads++;return read(...a)};
    try{
      bosses('boss');const cold={scans,reads,pulls};
      scans=reads=pulls=0;
      for(let i=0;i<12;i++)bosses('boss');
      const warm={scans,reads,pulls};
      return {cold,warm};
    }finally{PCJ.busyOf=old;api.getTag=read;current.mons=raw}
  }
  function native674(snap){
    reset();
    SNAP=snap;SH=C.shinyCtx(snap);C.setTiers(snap);
    const primary=own.map(n=>'m'+(n-1)),sub=spare.map(n=>'m'+(n-1));
    put(145,{...result(primary,4000,20),alt:result(sub,1000,38)});
    api.schedule=()=>{};
    BOPEN='145';
    const b=bossList().find(b=>b.bid===145);
    root.innerHTML=bossDetailMode(b);
    return {title:root.querySelector('.hero-mini .hm-t')?.textContent,uids:BOSS_LAST_REC?.uids,
      visible:root.querySelector('.hero-mini')?.textContent,copy:bossFormatCopy(BOSS_LAST_REC)};
  }
  window.probe674={reset,fill,native674,detail674,recheck674,training674,bench674,result,put,render674,stats674,own,spare,
    preview:()=>{localStorage.setItem('pcp-legex','0');return render674()},
    getPlan:()=>bossList().find(b=>b.bid===145)?.plan};
  reset();fill();
  return render674();
}
const body=source.replace(mark,()=> 'window.PCP_APP={fixture674:'+fixture674.toString()+',setSnap,');
async function test(browser){
 const name=browser.browserType().name(),errors=[];
 const p=await browser.newPage({viewport:{width:390,height:844},serviceWorkers:'block',hasTouch:true});
 p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(15000);
 try{
  await p.route('**/*',r=>{
    const u=new URL(r.request().url()),item=u.pathname.slice(1);
    if(r.request().resourceType()==='image')return r.fulfill({contentType:'image/svg+xml',body:'<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32"><circle cx="16" cy="16" r="15" fill="#e6b33a"/></svg>'});
    if(u.origin!==origin||!/^(?:data\/)?[\w.-]+\.(?:js|html|css|json)$/.test(item)||!fs.existsSync(file(item)))return r.abort();
    return item==='app.js'?r.fulfill({contentType:'text/javascript',body}):r.fulfill({path:file(item)});
  });
  await p.addInitScript(version=>{
   window.browser={runtime:{getURL:p=>location.origin+'/'+p,getManifest:()=>({version}),onMessage:{addListener(){}},sendMessage:async()=>({})},
    storage:{local:{get:async()=>({}),set:async()=>{},remove:async()=>{}},onChanged:{addListener(){}}}};
  },require(file('manifest.json')).version);
  await p.goto(origin+'/planner.html');
  await p.waitForFunction(()=>window.PCP_APP?.data()?.moves);
  const first=await p.evaluate(()=>PCP_APP.fixture674());
  assert.equal(first.team.length,6);
  if(process.env.BENCH674==='1'){
    const counts=await p.evaluate(()=>probe674.bench674());
    console.log(name,'1544 members, 1 + 12 renders',JSON.stringify(counts));
    return;
  }
  const hard=await p.evaluate(()=>probe674.render674(true));
  assert.deepEqual(hard.listed,[145]);assert.deepEqual(hard.order,[145]);
  assert.match(first.bird,/25(?:\.0+)?%/);assert.match(first.bird,/替补/);
  assert.doesNotMatch(first.bird,/100%|全胜/);
  assert.deepEqual(first.fast,[146,144,150]);
  assert.deepEqual(first.order,[146,144,150,145]);
  assert.match(first.rare,/3999\s*\/\s*4000|99\.98%/);
  assert.doesNotMatch(first.rare,/全胜|100%/);
  assert.match(first.easy,/全胜/);assert.match(first.easy,/35\.8\s*秒/);
  const wait=await p.evaluate(()=>probe674.preview());
  assert.match(wait.row,/归队|全员|回来/);
  assert.equal(wait.order[0],145);
  const conditions=await p.evaluate(()=>{
   const f=probe674,out={};
   for(const mode of ['under','slot','pension','candy']){
    f.reset(mode);f.fill();const v=f.render674();
    out[mode]={row:v.row,fast:v.fast,order:v.order,hard:f.render674(true).listed};
   }
   f.reset('under');f.fill();f.render674();
   f.put(145,{...f.result(f.own),alt:f.result([1,2,3,4,5,8],3400,35)});
   out.changed=f.render674();
   f.put(145,{...f.result(f.own),alt:f.result([1,2,3,4,5,8],4000,20)},true);
   out.stale=f.render674();
   f.put(145,{...f.result(f.own),alt:{...f.result(f.spare,4000,10),quick:true}});
   out.preview=f.render674();
   f.reset('under',299);f.fill();f.put(145,{...f.result(f.own),alt:f.result(f.spare,200,30)});
   out.owner=f.render674();
   return out;
  });
  for(const m of ['slot','under','pension'])assert.deepEqual(conditions[m].hard,[145],m);
  assert.doesNotMatch(conditions.pension.row,/挖矿|地下/);
  assert.deepEqual(conditions.candy.hard,[]);
  assert.equal(conditions.candy.fast[0],145);
  assert.equal(conditions.candy.order[0],145);
  assert.match(conditions.changed.row,/85(?:\.0+)?%/);
  assert.match(conditions.owner.row,/5(?:\.0+)?%/);
  assert(!conditions.stale.fast.includes(145));assert(!conditions.preview.fast.includes(145));
  assert.doesNotMatch(conditions.preview.row,/全胜|秒/);assert.doesNotMatch(conditions.stale.row,/全胜|秒/);
  const stats=await p.evaluate(()=>[probe674.stats674(3999,4000),probe674.stats674(1999,2000),
     probe674.stats674(1,4000),probe674.stats674(4000,4000),probe674.stats674(4000,4000,true)]);
  assert.deepEqual(stats.map(x=>x.full),[false,false,false,true,false]);
  for(const [v,n] of [[stats[0],4000],[stats[1],2000]]){
    assert.doesNotMatch(v.text,/100(?:\.0+)?%/);
    assert.match(v.label,new RegExp((n-1)+'\\s*/\\s*'+n));
    assert.doesNotMatch(v.label,/差 0(?:\.0+)? 个百分点/);
    assert.doesNotMatch(v.detail,/全胜|100(?:\.0+)?%/);
  }
  assert.doesNotMatch(stats[2].text,/ 0(?:\.0+)?%/);
  assert.match(stats[2].label,/1\s*\/\s*4000/);
  const compare=await p.evaluate(()=>{
    const f=probe674;
    const out={};
    for(const tag of ['normal','alternate','missingInfo','stale','quick','partial','missing','duplicate','inconsistent'])
     out[tag]=f.detail674('slot',tag);
    out.active=f.detail674('candy','active');
    out.perf=f.bench674();
    return out;
  });
  console.log(name,'cache reads',JSON.stringify(compare.perf));
  for(const tag of ['normal','alternate','missingInfo']){
    const r=compare[tag];
    assert.equal(r.buttons,1);assert.equal(r.hasActor,true);assert.equal(r.text,false);
    assert.match(r.title,/25(?:\.0+)?%/);
    assert.deepEqual(r.uids,['1','2','3','4','5','7']);
    assert.match(r.card,/战槌龙/);assert.match(r.copy,/战槌龙/);
    assert.doesNotMatch(r.copy,/拉普拉斯/);
    assert.match(r.action,/^zone:/);
  }
  assert.deepEqual(compare.active.uids,['1','2','3','4','5','6']);
  for(const tag of ['quick','partial','missing','duplicate','inconsistent','stale']){
    assert.equal(compare[tag].buttons,0,tag);
    assert(!compare[tag].hasActor);
    assert.doesNotMatch(compare[tag].title||'',/全胜|秒/);
  }
  assert.deepEqual(compare.perf.warm,{scans:0,reads:0,pulls:0});
  for(const kind of ['quick','first','partial','stale','inconsistent','valid']){
    const r=await p.evaluate(k=>probe674.recheck674(k),kind);
    assert.deepEqual(r.pending,kind==='valid'?[]:[145],kind+' must request just its missing review');
    assert.deepEqual(r.again,[],kind+' must stop once a good result exists');
    assert.equal(r.win,kind==='valid'?.25:.9);assert(!r.quick&&!r.stale);
  }
  const training=await p.evaluate(()=>probe674.training674());
  assert.deepEqual(training.out,[[145],[],[]],'training must schedule its missing reserve');
  assert.match(training.message,/当前替补.{0,3}25(?:\.0+)?%/);
  assert.doesNotMatch(training.message,/模拟全胜/);assert(training.done);
  const log=process.env.PCP_QA_674;
  for(const [width,height] of [[320,720],[390,844],[820,1180],[1280,800]]){
   await p.setViewportSize({width,height});
   await p.evaluate(()=>{probe674.reset();probe674.fill();probe674.render674()});
   // Responsive fit applies the new phone scale on the next animation frame.
   const settle=()=>p.evaluate(async()=>{
    await document.fonts.ready;
    await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
   });
   await settle();
   const layout=()=>p.evaluate(()=>{
     const nodes=Array.from(document.querySelectorAll('#main .legord,#main .legord li,#main .best86 button,#main .bmini .pill'));
     const bad=nodes.filter(n=>n.clientWidth&&n.scrollWidth>n.clientWidth+1);
     return {bad:bad.map(n=>[n.className,n.scrollWidth-n.clientWidth]),boxes:nodes.map(n=>[n.offsetTop,n.offsetHeight])};
   });
   const boxes=await layout();assert.deepEqual(boxes.bad,[],name+' '+width+' overflow '+JSON.stringify(boxes.bad));
   assert(boxes.boxes.length>=11);
   await p.evaluate(()=>probe674.render674());await settle();assert.deepEqual(await layout(),boxes);
   if(log){
    fs.mkdirSync(log,{recursive:true});
    for(const sel of ['.legord','.best86','.bgrid2']){
     const el=p.locator('#main '+sel).first();
     await el.screenshot({path:path.join(log,name+'-'+width+sel+'.png')});
    }
   }
  }
  assert.deepEqual(errors,[]);
  console.log('PASS',name,'boss list, alternate, priority, preview, percent, owner, refresh and four layouts');
 }finally{await p.close()}
}
module.exports={body};
if(require.main===module)(async()=>{for(const name of ['chromium','firefox']){
 const b=await pw[name].launch({headless:true});try{await test(b)}finally{await b.close()}
}})().catch(e=>{console.error(e);process.exitCode=1});
