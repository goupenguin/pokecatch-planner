'use strict';
// Synthetic fixtures only. Official modules execute in a VM with no game save or network.
process.env.TZ='Asia/Shanghai';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const {execFileSync}=require('node:child_process');
const play=require(process.env.PCP_PLAYWRIGHT||'playwright');
const root=path.resolve(__dirname,'..'),chrome=f=>path.join(root,'chrome',f);
const read=f=>fs.readFileSync(chrome(f+'.js'),'utf8');
const section=(s,a,b)=>{
  const i=s.indexOf(a),j=s.indexOf(b,i+a.length);
  assert(i>=0&&j>i,a);return s.slice(i,j);
};
global.self=global;
for(const f of ['core','calc','compute','raid417','joint-loans'])require(chrome(f+'.js'));
const data=Object.fromEntries(['species','boss','xp','taste','evo','live','bloc','moves','ug','rewards']
  .map(k=>[k,require(chrome('data/'+k+'.json'))]));
PCJ.setData(data);
const mon=(i,u='m'+i)=>({i,u,l:80,r:3,s:0,w:'box'});
const own=[1,4,7,10,13,16].map(i=>mon(i)),ids=own.slice(0,3).map(x=>x.u),day=PCP.ugDate();
const snap={seed:{id:2,since:3},mons:own,story:{unlocked:101,badges:[]},dexCaught:[479],dexShiny:[],
  ugGoal:'money',eventTeams:{'under:0':ids},under:{day,used:{},sent:1,slots:[],next:['flooded'],extra:1,regionBlocked:[],best:150}};
const groups=['A','B'].map(PCP.inputHash),prefer={mode:'prefer',groups},only={mode:'only',groups};
function officialWeather(current=false){
  const common=execFileSync('git',['rev-parse','--path-format=absolute','--git-common-dir'],{cwd:root,encoding:'utf8'}).trim();
  const file=current?process.env.PCP_PUBLIC_APP:process.env.PCP_WEATHER633||[root,path.dirname(common)].map(d=>path.join(d,'dist/public-0635b-app.js')).find(f=>fs.existsSync(f));
  assert(file,'official 0.6.35 bundle is required');
  const src=fs.readFileSync(file,'utf8');
  const sha=require('node:crypto').createHash('sha256').update(src).digest('hex');
  if(!current)assert.equal(sha,'443c0fff1a1908f1772dc05aaa6326f829a222e74a880a937e21078b7fc48682');
  const literal=(a,b)=>vm.runInNewContext('('+section(src,a,b)+')');
  const chapters=Array.from({length:102},()=>({steps:[]}));
  for(const [ch,name] of [[37,'Badge Plume'],[55,'Badge Glaçon']]){
    const start=src.indexOf('{name:"'+name+'",reg:');
    chapters[ch]=vm.runInNewContext('('+src.slice(start,src.indexOf(']},{name:',start)+2)+')');
  }
  chapters[100]={league:true,steps:[{kind:'gym',champion:true,badge:'Maître Kalos'}]};
  const config=literal('{SLOT_MS:36e5,CHANCE:',',CONDITIONAL_WILD:');
  const mega=literal('{GEM:.03,SHINY:',',STALL_ROUNDS:');
  let now=0;
  const night=d=>d.getHours()>=20||d.getHours()<8?2:1;
  const t={STORY:{CHAPTERS:chapters,chaptersOf:()=>[100,101],REGIONS:[{key:'kalos'}],regionOf:ch=>({key:chapters[ch]?.reg})},
    CONFIG:{WEATHER:config,MEGA_CHAPTER:mega},Game:{now:()=>now,S:{adv:snap.story}},
    DAYTIME:{indexAt:night,index:()=>night(new Date(now)),indoorNode:()=>false}};
  // Retain the archived Es extraction. Pin adapters for subsequent public builds.
  const builds={
    a1d85fb417e219a91033558c1585adf8fa86c87c79a43aa329e50549142d033f:
      ['Rs','Lt=()=>{const Ge=t.STORY?.REGIONS','const jn=o=>{const z=Math.max(...o)',',mo=o=>jn','Un','l'],
    cd5ebdd3b78b6384e06f3e8f38a896509d54ea5cdfa9539d42524a17f7c6ebba:
      ['Rs','It=()=>{const Le=t.STORY?.REGIONS','const Ns=h=>{const he=Math.max(...h)',',Yn=h=>Ns','dr','l'],
    a01ad7ce1a7f443b350689f72798802ebdee72b76c618d8e12c45731b1923ee4:
      ['Os','qt=()=>{const Ge=t.STORY?.REGIONS','const ao=u=>{const oe=Math.max(...u)',',yo=u=>ao','uo','i']
  };
  if(current)assert(builds[sha],'Unrecognized weather fixture');
  const [ns,openStart,begin,end,done,save]=builds[sha]||
    ['Es','Nt=()=>{const Ne=t.STORY?.REGIONS','const Ds=h=>{const me=Math.max(...h)',',Yn=h=>Ds','dr','l'];
  const ctx=vm.createContext({t,[ns]:t,[save]:t.Game.S,$r:()=>null,br:()=>null,fr:()=>null});
  t.Mega={open:vm.runInContext('('+section(src,openStart,';return{isNew:').slice(3)+')',ctx)};
  t.Game.regionDone=vm.runInContext('(()=>{'+section(src,begin,end)+';return '+done+'})()',ctx);
  for(const name of ['WEATHER','MegaChapters']){
    const body=section(src,ns+'.'+name+'=function(){','}(),'+ns+'.');
    vm.runInContext(body+'}()',ctx);
  }
  const raid=t.MegaChapters.RAIDS.find(x=>x.key==='abomasite');
  assert.deepEqual([...raid.at],['Route 216','Route 217']);assert.equal(raid.when,'blizzard');assert(!raid.shiny);
  assert(t.MegaChapters.open());
  const start=Date.parse('2026-12-30T22:00:00+08:00'),hour=3600000,rule=PCP.rotomRoutes.find(r=>r.id===47903);
  let calm=0,forced=0,storm=0;
  for(const [ch,name] of [[55,'Route 217'],[37,'Route 120']]){
    const node={...chapters[ch].steps.find(x=>x.kind==='route'&&x.name===name),ch};
    for(let i=0;i<336;i++){
      now=start+i*hour;
      const natural=t.WEATHER.roll(node,t.WEATHER.slot()),expected=t.WEATHER.current(node)||'clear';
      assert.equal(PCP.rotomWeather(ch,name,now,null,snap),expected,name+' hour '+i);
      if(ch===37){if(natural==='storm'&&expected==='rain')storm++;continue}
      const open=expected==='blizzard'&&night(new Date(now))===2;
      assert.equal(PCP.eventOpen104(rule,snap,now),open);
      assert.equal(!!PCP.rotomSchedule(rule,now,null,snap).current,open);
      if(i===0)assert(open,'2026-12-30 22:00 UTC+8');
      if(open&&natural!=='blizzard')forced++;
      if(natural==='blizzard'&&expected==='snow'&&night(new Date(now))===2){
        calm++;
        const a={chapter:55,unlocked:101,nodes:[{type:'wild',name}],node:0};
        assert.equal(PCP.firstEventPlan(rule,a,snap,now).act,'wait');
        assert.equal(PCP.rotomWeather(ch,name,now,null),'blizzard');
        const before={...snap,story:{unlocked:100,badges:[]}};
        assert(PCP.rotomSchedule(rule,now,null,before).current);
        assert(!PCP.rotomSchedule(rule,now,null,{...before,story:{unlocked:100,badges:['Maître Kalos']}}).current);
      }
    }
  }
  assert(calm&&forced&&storm);
  console.log('PASS official '+ns+' WEATHER.current × 672 hours, Frost calm/wait',calm,'forced nights',forced,'Route 120 calm',storm);
}
function helpers(){
  const raw={groups:[' ','z','z',null,0,' a ',...Array.from({length:15},(_,i)=>String(i))],labels:{z:'x'.repeat(50),a:1,out:'ignored'}};
  const clean=PCP.normalizePriorityFriends633(raw);
  assert.equal(clean.mode,'prefer');assert.equal(clean.groups.length,12);assert.deepEqual(clean.labels,{z:'x'.repeat(24)});
  assert.deepEqual(PCP.priorityGroups633(raw),clean.groups.slice().sort());
  assert.deepEqual(PCP.normalizePriorityFriends633(null),{mode:'prefer',groups:[],labels:{}});
  assert.deepEqual(PCP.priorityGroups633({groups:['f:sample:123','a','b#111','<x>']}),['a']);
  assert(PCP.kalosMegaOpen633({lockOnly:true,story:{unlocked:100},roam:{megaThrough:100}}));
  const rows=[{uid:'f:A:sample',i:149,l:100,r:5,s:1,bonus:15,tier:4}];
  for(const target of ['under:0','zone:4','league:kanto','raid:kanto']){
    const list=PCP.lendOffers472(snap,target,null,rows,target==='under:0'?ids:[],data.species.sp,day);
    assert.equal(list[0].group,groups[0]);assert(!JSON.stringify(list).includes(rows[0].uid));
  }
  assert.equal(PCP.ugLendOffers440(snap,0,null,rows,ids,data.species.sp)[0].group,groups[0]);
  assert.doesNotMatch(read('sync'),/pcpPriorityFriends633|readFriendDirectory633/);
  for(const f of ['core','compute','raid417','joint-loans','app','vx570-ui','bg','worker'])
    assert.doesNotMatch(read(f),/\bcatch\s*(?:\([^)]*\))?\s*\{\s*\}/);
  console.log('PASS normalized local settings, hashed offers in all modes and no empty catches');
}
function daily(){
  const save=PCC.bossWin,npcs=[29,32,35,37].map(i=>mon(i));
  const offers=[9,12,15,18,20,22,24,26,28].map((i,k)=>({...mon(i,'guest'+k),borrowed:true,quota:k<8?3:1,group:k<4?'other':groups[+(k===8)]}));
  let win=.92,normal=1,dealt=100;
  PCC.bossWin=(_id,t,sh,n)=>{
    const locked=t.filter(m=>groups.includes(m.group)).length;
    return {win:locked?win:normal,dealt:locked?dealt:100,samples:n,trial:{meanTurns:3,meanWinSteps:3}};
  };
  const solve=(priorityFriends,list=offers)=>PCMega417.friends472(snap,6,own.slice(0,2),list,{npcs,priorityFriends});
  try{
    assert.deepEqual(solve({mode:'only',groups:[]}),solve());
    const pick=solve(prefer);
    assert.equal(pick.priorityCount633,4);assert(pick.team.includes('guest8'));
    assert.equal(solve(only,offers.slice(0,4)).npcCount,4);
    assert.equal(solve(only).priorityCount633,4);
    win=.3;assert.equal(solve(prefer).priorityCount633,0);
    normal=.34;assert.equal(solve(prefer).priorityCount633,4);
    normal=win=0;dealt=89;assert.equal(solve(prefer).priorityCount633,0);
    dealt=90;assert.equal(solve(prefer).priorityCount633,4);
  }finally{PCC.bossWin=save}
  console.log('PASS daily 4 slots, quota, bots, legacy, win and zero-win damage guards');
}
helpers();officialWeather();if(process.env.PCP_PUBLIC_APP)officialWeather(true);daily();

function underground(){
  const cacheKey=priorityFriends=>PCJ.keyOf({k:'ugPicker',b:'flooded',bay:0,lend440:{priorityFriends}},snap,PCC.shinyCtx(snap),'633');
  assert.equal(cacheKey(),cacheKey({groups:[]}));
  assert.equal(cacheKey(prefer),cacheKey({...prefer,groups:groups.slice().reverse(),labels:{x:'private'}}));
  assert.notEqual(cacheKey(only),cacheKey(prefer));
  assert.notEqual(cacheKey(only),cacheKey());
  const offers=Array.from({length:30},(_,k)=>({...mon(149,'lend440-'+k),l:100-k,borrowed:true,bonus:0,
    group:k===29?groups[0]:'other'}));
  const save={ugDepth:PCC.ugDepth,ugDepthFast:PCC.ugDepthFast,ugLootEV:PCC.ugLootEV};
  let floor=80,money=85,replayed=0;
  function depth(b,team,sh,start,n,seed,samples){
    const m=team.find(x=>x.borrowed),locked=m?.group===groups[0];
    if(n===96&&locked)replayed++;
    const f=locked?floor:m?120:100;
    for(let i=0;i<n;i++)samples.push(f);
    return f;
  }
  PCC.ugDepth=PCC.ugDepthFast=depth;
  PCC.ugLootEV=f=>({money:f===floor?money:f,value:f,fossil:0});
  const solve=(priorityFriends,auto472=true,list=offers)=>PCJ.run({k:'ugPicker',bay:0,b:'flooded',start:1,locked:[],
    lend440:{base:ids,slot:-1,offers:list,auto472,joint535:true,priorityFriends}},snap,'test633');
  try{
    for(const auto of [false,true]){
      assert.deepEqual(solve({mode:'only',groups:[]},auto),solve(undefined,auto));
      assert.equal(solve(only,auto,offers.slice(0,-1)).none,1);
      floor=80;money=85;replayed=0;
      const pick=solve(prefer,auto);
      assert(replayed>0);assert(pick.borrow440.priorityFriend633&&pick.borrow440.better);
      assert.equal(pick.borrow440.offer,offers.at(-1).u);
      if(auto)assert(pick.alternatives535.some(r=>r.priorityFriend633));
      money=84;assert.notEqual(solve(prefer,auto).borrow440.offer,offers.at(-1).u);
      money=70;floor=79;assert(solve(only,auto).borrow440.priorityFriend633);
      money=69;assert(!solve(only,auto).borrow440?.better);
      floor=80;assert(solve(only,auto).borrow440.priorityFriend633);
      floor=88;assert(solve(prefer,auto).borrow440.priorityFriend633);
    }
  }finally{Object.assign(PCC,save)}
  const row=(bay,group,gain,id)=>({team:[bay+'a',bay+'b','f:'+group+':'+id],group,gain,floors:1,loot:1});
  const pools=[0,1,2].map(i=>[row(i,'other',100,i),row(i,groups[0],-1,i),row(i,groups[1],-2,'same')]);
  const used={[groups[0]]:2};
  assert.deepEqual(PCP.jointLoans535(pools,used,{priorityGroups:[]}),PCP.jointLoans535(pools,used));
  const result=PCP.jointLoans535(pools,used,{priorityGroups:groups});
  assert.equal(result.priorityCount,2);assert.equal(result.gain,97);
  assert.equal(new Set(result.picks.flatMap(x=>x.team)).size,9);
  console.log('PASS underground manual + auto, 30 offers, 85%/70%, 12/20 floors, alternatives, joint quotas and conflicts');
}
underground();
async function worker(){
  const locked={...mon(18,'loan1'),group:groups[0],borrowed:true},other={...mon(20,'loan2'),group:'other',borrowed:true};
  let reply,win=.95,normal=1,calls=[],daily;
  const score=team=>team.some(m=>m.u===locked.u)?win:team.some(m=>m.u===other.u)?normal:.2;
  const solve=list=>{
    calls.push(list.map(x=>x.u));
    const guest=list.find(x=>x===other)||list[0],team=guest?[...own.slice(0,5),guest]:own;
    return {team:team.map(m=>m.u),win:score(team),borrowed:guest?.u};
  };
  const c=vm.createContext({PCC:{isZoneBoss671:PCC.isZoneBoss671,raidPool417:()=>own,validateCombat(){},setTiers(){},shinyCtx(){return {}},
    dailyPair:()=>({team:ids.slice(0,2)}),league89:(s,g,t,r,list)=>solve(list),friends472:(b,p,list)=>solve(list),
    teamLegal:()=>true,zoneInfo:()=>null,bossUpgrade514:()=>false,
    raidReplay91:(b,team)=>({win:score(team),streams:[score(team),score(team)]})},
    PCJ:{setCancel(){},setData(){},setDeadline(){}},PCMega417:{friends472:(s,b,pair,list,opts)=>{
      daily=opts.priorityFriends;calls.push(list.map(x=>x.u));return {own:ids.slice(0,2),team:[]};
    }},postMessage:m=>{reply=m},importScripts(){},fetch:async()=>({ok:true,json:async()=>({chapters:[]})})});
  c.self=c;vm.runInContext(read('worker'),c);
  async function run(kind,priorityFriends){
    reply=null;calls=[];
    await c.onmessage({data:{t:'friends472',base:'data/',snap,kind,priorityFriends,bid:6,tier:1,
      team:own.map(m=>m.u),current:[],offers:[other,locked],reqId582:42}});
    assert.equal(reply.reqId582,42);assert(!reply.error,reply.error);return reply.result;
  }
  for(const kind of ['daily','boss','league']){
    await run(kind,{mode:'only',groups:[]});assert.deepEqual(calls,[[other.u,locked.u]]);
    await run(kind,only);assert.deepEqual(calls,[[locked.u]]);
    if(kind==='daily'){assert.deepEqual(daily,only);continue}
    normal=1;win=.95;
    const preferred=await run(kind,prefer);
    if(kind==='boss')assert(preferred.team.includes(other.u)&&!preferred.priorityFriend633,'cannot trade a perfect boss team for friendship');
    else assert(preferred.priorityFriend633);
    assert.equal(calls.length,2);
    normal=.8;win=.78;assert((await run(kind,prefer)).priorityFriend633);
    win=.7;assert((await run(kind,prefer)).team.includes(other.u));
  }
  console.log('PASS worker daily, boss and league filters, 95% / 2-point fallback, full replay');
}


async function directory(){
  const bg=read('bg'),idx=bg.indexOf("if(m?.pcp!=='readFriendDirectory633')");
  const handler=bg.slice(bg.lastIndexOf('B.runtime.onMessage.addListener',idx),bg.indexOf('B.runtime.onMessage.addListener',idx))+
    section(bg,'function readMatchingFriends662','// VX567:');
  let listener,online=true,seen=[];
  const list=[{uid:'A',name:'<b>test</b>#1234',status:'accepted',pts:13,since:3,fpIn:[1,3],lend:[{},{}]},
    {uid:'B',name:'x'.repeat(35),status:'accepted',pts:80,since:3,fpIn:[1,3]},
    {uid:'never',name:'hidden',status:'pending'}];
  const B={runtime:{id:'fixture',onMessage:{addListener:f=>{listener=f}}},
    tabs:{query:async q=>{assert.equal(q.url,'https://pokecatch-online.app/*');return [{id:2},{active:true,id:1}]}},
    scripting:{executeScript:async ({target,world,func,args})=>{
      seen.push(target.tabId);assert.equal(world,'MAIN');
      const window={Game:{S:{trainer:snap.seed}},navigator:{onLine:online&&target.tabId===2},Cloud:{user:{},friends:{loaded:true,list}},
        FriendGifts:{level:pts=>[1,15,40,80].filter(n=>n<=pts).length}};
      return [{result:vm.runInNewContext('('+func.toString()+')(...args)',{window,args})}];
    }}};
  vm.runInNewContext(handler,{B,PCP,bgSwallow588(){throw Error('unexpected error')}});
  const send=()=>new Promise(resolve=>listener({pcp:'readFriendDirectory633',owner:PCP.ugOwner(snap)},{id:'fixture'},resolve));
  const result=structuredClone(await send());
  assert.deepEqual(seen,[1,2]);assert(result.ok);
  assert.deepEqual(result.friends,[{group:groups[0],name:'<b>test</b>',tier:1,pts:14,nextPts:1,lendCount:2},
    {group:groups[1],name:'x'.repeat(24),tier:4,pts:81,nextPts:0,lendCount:0}]);
  online=false;assert.equal((await send()).ok,false);
  B.tabs.query=async()=>[];assert.equal((await send()).ok,false);
  console.log('PASS MAIN directory active-tab fallback, hashes, accepted only, FP, offline and no tabs');
  return result;
}
async function ui(engine,payload){
  const browser=await play[engine].launch({headless:true});
  try{
    const page=await browser.newPage({hasTouch:true});
    page.setDefaultTimeout(4500);
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    await page.route('**/*',r=>r.fulfill({contentType:'text/html',body:'<!doctype html><main id="main"></main>'}));
    await page.goto('https://local.test/');
    await page.addStyleTag({path:chrome('style.css')});
    for(const f of ['core','vx570-ui'])await page.addScriptTag({path:chrome(f+'.js')});
    await page.evaluate(({engine,payload})=>{
      window.cache633={};window.offline633=false;window.fail633=false;
      const finish=(v,cb)=>{if(cb){cb(v);return}return Promise.resolve(v)};
      const api={storage:{local:{
        get(k,cb){if(Array.isArray(k))return finish({},cb);if(k!=='pcpPriorityFriends633')throw Error('wrong read');return finish(structuredClone(window.cache633),cb)},
        set(o,cb){
          if(Object.keys(o).join()!=='pcpPriorityFriends633')throw Error('nonlocal setting');
          if(window.fail633)throw Error('offline');
          window.cache633=structuredClone(o);return finish(undefined,cb);
        }
      }},runtime:{sendMessage(m,cb){
        if(m.pcp!=='readFriendDirectory633'||m.owner!==payload.owner)throw Error('unexpected owner');
        return finish(window.offline633?{ok:false}:payload,cb);
      }}};
      if(engine==='firefox')window.browser=api;
      else Object.assign(window.chrome??={},api);
    },{engine,payload});
    const app=read('app');
    assert(app.includes('$'+'{priorityUI633.html()}'));
    const script=section(app,'let swallowed600','// One clock drives')+section(app,'const priorityUI633=','// ---------- 提醒设置')+
      "const SNAP={seed:{id:2,since:3}},PREF={},D={},displayScale=100,status74='',owner7=()=>null,PCP_VERSION_SAFE=()=>'',"+
      "PCR={norm:()=>({on:{}}),events:()=>[],KINDS:[],resetHM:()=>''},select7=()=>'',tradeAnnoCard=()=>'',health74=()=>'';"+
      section(app,'function reminderPage()',"pcpAppBus588.on(document,'change'")+
      "document.querySelector('main').innerHTML=reminderPage();";
    await page.addScriptTag({content:script});
    const card=page.locator('#priority-friends633'),readBtn=card.locator('[data-priority633=read]');
    const toggle=i=>card.locator('[data-priority633=toggle]').nth(i);
    await readBtn.click();
    assert.match(await card.innerText(),/差 1 点升下级 · 借出 2 只/);
    assert.match(await card.innerText(),/Lv.4[\s\S]*已满级/);
    assert.equal(await card.locator('b b').count(),0);
    await toggle(0).click();await toggle(1).click();
    await card.locator('input[value="only"]').check();
    const state=()=>page.evaluate(()=>window.cache633.pcpPriorityFriends633);
    assert.deepEqual((await state()).groups,groups);assert.equal((await state()).mode,'only');
    assert.doesNotMatch(await page.evaluate(()=>PCP_UI570.exportPrefs()),/pcpPriorityFriends633|<b>test|xxxxxx/);
    for(const [width,height] of [[390,844],[820,1180],[1280,800]]){
      await page.setViewportSize({width,height});
      assert(await card.evaluate(el=>{
        const box=el.getBoundingClientRect();
        return box.width>0&&box.left>=-1&&box.right<=innerWidth+1&&el.scrollWidth<=el.clientWidth+1&&
          [...el.querySelectorAll('button,input,label')].every(n=>{
            const b=n.getBoundingClientRect();
            return b.width>0&&b.height>0&&b.left>=box.left-1&&b.right<=box.right+1&&n.scrollWidth<=n.clientWidth+1;
          });
      }),engine+' layout '+width);
      assert((await card.screenshot()).length>2000);
    }
    await card.locator('[data-priority633=remove]').first().click();
    assert.deepEqual((await state()).groups,[groups[1]]);
    await page.evaluate(()=>{window.fail633=true});
    await toggle(0).click();assert.match(await card.innerText(),/保存失败/);
    assert.deepEqual((await state()).groups,[groups[1]]);
    await page.evaluate(()=>{window.fail633=false});
    await card.locator('[data-priority633=clear]').click();
    assert.deepEqual(await state(),{mode:'only',groups:[],labels:{}});
    await page.evaluate(()=>{window.offline633=true});
    await readBtn.click();assert.match(await card.innerText(),/打开游戏并联网/);
    assert.equal(await card.locator('[data-priority633=toggle]').count(),0);
    assert.deepEqual(errors,[]);
    console.log('PASS',engine,'settings 390×844 / 820×1180 / 1280×800, local save, unlock, clear, escaping, offline');
  }finally{await browser.close()}
}
(async()=>{
  await worker();
  const payload=await directory();
  for(const engine of ['chromium','firefox'])await ui(engine,payload);
})().catch(e=>{console.error(e);process.exitCode=1});
