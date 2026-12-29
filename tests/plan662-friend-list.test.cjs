'use strict';
// Synthetic accounts, private fields are traps. No network or real save.
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const src=f=>fs.readFileSync(__dirname+'/../chrome/'+f+'.js','utf8');
const D=Object.fromEntries('species boss ug rewards xp live taste evo bloc moves guides mega'.split(' ').map(k=>[k,require('../chrome/data/'+k+'.json')]));
const a={id:1251,since:452},b={id:1252,since:453};
const mon={key:'live:alpha',group:'a',i:461,l:100,r:5,s:1,sb:14,tier:3,bonus:10};
const other={...mon,group:'b',key:'live:beta',i:635};
const tick=()=>new Promise(resolve=>setImmediate(resolve));
function setup(){
  const listeners=new Set(),timers=new Map(),posts=[],calls=[];
  const g=vm.createContext({console,performance,Date,PCP_TK:'panel',parent:{postMessage:d=>posts.push(d)},
    addEventListener:(t,f)=>t==='message'&&listeners.add(f),removeEventListener:(t,f)=>t==='message'&&listeners.delete(f),
    setTimeout:(fn,ms)=>{timers.set(fn,ms);return fn},clearTimeout:f=>timers.delete(f),
    browser:{runtime:{sendMessage:async m=>{calls.push(m);return {ok:false}}}}});
  g.self=g.window=g;
  for(const file of ['combat-core569','core','calc','boss-calc584'])vm.runInContext(src(file),g);
  const P=g.PCP,C=g.PCC,bc=g.PCBossCalc584,state=bc._state;
  C.setData(D);
  const mons=[248,473,461,464,471,131].map((i,k)=>({u:'own'+k,i,l:100,r:5,w:'box',s:0}));
  const ctxFor=seed=>{
    const snap={seed,mons,dexCaught:[],dexShiny:[],elite:{},team:mons.map(x=>x.u),
      ugLend440:{day:P.ugDate(),copies:{old:{...other,i:80}}}};
    return {C,D,PCP:P,SNAP:snap,SH:C.shinyCtx(snap),nm:String,monBy:u=>mons.find(m=>m.u===u)};
  };
  const mount=seed=>{
    const ctx=ctxFor(seed);
    bc.openWith(ctx,145,'normal',mons);
    const handlers={},status={},rank={replaceChildren(){this.firstChild=null;this.innerHTML=''}};
    const root={querySelector:s=>s==='#bc584-fstatus'?status:s==='#bc584-rank-host'?rank:null,addEventListener:(t,f)=>handlers[t]=f};
    bc.renderPage(ctx);bc.bindEvents(root,ctx);
    const click=ds=>handlers.click({target:{closest:()=>({dataset:ds})}});
    return {ctx,root,status,rank,click,refresh:()=>click({bc584Act:'refresh-friends'})};
  };
  function respond(req,cards,extra={}){
    for(const f of [...listeners])f({source:g.parent,data:{pcp:'friends584',tk:g.PCP_TK,requestId:req.requestId,owner:req.owner,ok:!!cards,cards:cards||[],...extra}});
  }
  const timeout=()=>{for(const [f,ms] of [...timers])if(ms>=900){timers.delete(f);f()}};
  return {g,P,bc,state,mount,respond,posts,timers,timeout,listeners,calls};
}
test('overlapping rereads coalesce, timeout drops old live cards, expired reply cannot complete a retry',async()=>{
  const {mount,state,posts,respond,listeners,timeout,timers,bc}=setup(),v=mount(a);
  const first=posts[0];respond(first,[mon]);await tick();
  assert.equal(state.friends.length,1);
  state.loanRank={ranked:[{offer:mon}]};v.rank.firstChild={};
  v.refresh();v.refresh();v.refresh();
  assert.equal(posts.length,2);assert.equal(listeners.size,1);assert.equal(state.loanRank,null);assert.equal(v.rank.firstChild,null);
  timeout();await tick();assert.equal(state.friendsStatus,'offline');assert.equal(state.friends.length,0);
  assert.equal(listeners.size,0);assert.equal(timers.size,0);
  assert.match(v.status.textContent,/历史|存档/);
  v.refresh();respond(posts[1],[other]);await tick();assert.equal(state.friendsStatus,'loading');
  respond(posts[2],[],{nextIn:5400000});await tick();
  assert.equal(state.friendsStatus,'ready');assert.equal(state.friends.length,0);
  assert.match(v.status.textContent,/90 分钟|1 小时 30 分/);
  v.click({bc584Role:'5:loan'});
  assert.doesNotMatch(bc.renderPage(v.ctx),/value="loan:0"/);
});
test('openWith resets trainer state and ignores late parent replies from a different account',async()=>{
  const {mount,state,posts,respond,listeners,P}=setup();
  mount(a);const first=posts[0];state.slotQuery[1]='private';state.bossQuery='private';state.slotPoolMode[2]='all';
  mount(b);assert.equal(posts.length,2);assert.equal(listeners.size,1);
  assert.equal(posts[1].owner,P.ugOwner({seed:b}));assert.notEqual(first.requestId,posts[1].requestId);
  assert.equal(state.bossQuery,'');assert.equal(state.slotQuery.join(''),'');assert.equal(state.slotPoolMode[2],'own');
  respond(first,[mon]);await tick();assert.equal(state.friendsStatus,'loading');
  respond(posts[1],[other]);await tick();assert.equal(state.friends[0].i,635);assert.equal(listeners.size,0);
});
test('loaded empty list is authoritative, never use stale snapshot or a different tab',async()=>{
  const {mount,state,posts,respond,calls,bc}=setup(),v=mount(a);
  respond(posts[0],[]);await tick();
  assert.equal(state.friendsStatus,'ready');assert.equal(calls.length,0);
  v.click({bc584Role:'5:loan'});const html=bc.renderPage(v.ctx);
  assert.doesNotMatch(html,/value="loan:0"/);assert.match(html,/3 小时/);
});
test('offline history is manual simulation only, retracted or changed borrowed slots retain user edits',async()=>{
  const {mount,state,posts,respond,bc,timers}=setup(),v=mount(a);
  respond(posts[0],[mon]);await tick();v.click({bc584Clear:'5'});v.click({bc584Role:'5:loan'});
  state.slots[5].level=82;
  v.refresh();respond(posts.at(-1),[{...mon,l:92}]);await tick();
  assert.equal(state.slots[5].level,82);
  assert.match(bc.renderPage(v.ctx),/借宠已变化|资料已变/);
  v.refresh();respond(posts.at(-1),[]);await tick();
  assert.match(bc.renderPage(v.ctx),/已撤回|已不在|不在当前/);
  v.refresh();respond(posts.at(-1),null);await tick();
  const html=bc.renderPage(v.ctx);assert.match(html,/历史/);assert.match(html,/value="loan:0"/);
  v.click({bc584Act:'rank-loans'});await tick();
  assert.equal(state.loanRank,null);assert.equal([...timers].filter(([,ms])=>ms<20).length,0);
});
test('late runtime promise and requests without a matching owner do not contaminate the current account',async()=>{
  const {g,mount,state,posts,respond,P}=setup();
  let resolve;g.browser.runtime.sendMessage=()=>new Promise(r=>resolve=r);
  mount(a);respond(posts[0],null);await tick();
  mount(b);respond(posts.at(-1),[other]);await tick();
  resolve({ok:true,owner:P.ugOwner({seed:a}),cards:[mon]});await tick();
  assert.equal(state.friends[0]?.i,635);
});
test('native reader checks trainer, loaded state, friend caps, region, bonuses and anonymity without changing the game',()=>{
  const {P}=setup(),owner=P.ugOwner({seed:a});
  const root=native(a);const before=JSON.stringify(root);
  const read=()=>P.friendPage662(owner,'cards',root);
  assert.equal(P.friendPage662(owner,'local',root).list[0].name,'friendName');
  const r=read();assert.equal(r.ok,true);assert.equal(r.owner,owner);assert.equal(r.nextIn,7200000);
  assert.equal(r.cards.length,1);const card=r.cards[0];
  assert.equal(card.key,'live:'+P.inputHash('f:private:one'));assert.equal(card.group,P.inputHash('private'));
  assert.equal(card.bonus,10);assert.equal(card.taste.h,'atk');assert.equal(card.taste.up.spa,2);
  assert.doesNotMatch(JSON.stringify(r),/private|friendName|email|trainer|token|since|uid|secret/);
  assert.equal(JSON.stringify(root),before);
  root.Cloud.friends.list.reverse();assert.equal(read().cards[0].key,card.key);
  root.Cloud.friends.list=[];assert.equal(read().ok,true);assert.equal(read().cards.length,0);
  root.Cloud.friends.loaded=false;assert.equal(read().ok,false);
  root.Cloud.friends.loaded=true;root.Game.S.trainer=b;assert.equal(read().ok,false);
  root.Game.S.trainer=a;root.navigator.onLine=false;assert.equal(read().ok,false);
});
function native(trainer){
  const used={'f:private:used':1,'f:cap:x':1,'f:cap:y':1,'f:cap:z':1};
  const time=Date.parse('2026-12-28T12:00:00Z');
  const o={u:'one',id:461,level:100,rank:5,shiny:true,sb:14,taste:{h:'atk',up:{spa:2},secret:1}};
  const f={uid:'private',status:'accepted',name:'friendName',pts:38,since:30,fpIn:[1,30],
    lend:[o,{...o,u:'used'},{...o,u:'locked',id:9}]};
  return {navigator:{onLine:true},Game:{S:{trainer,fl:{used,day:'2026-12-28',fp:{private:[1,30]}}},time:()=>time},
    Cloud:{user:{},friends:{loaded:true,nextIn:7200000,list:[f,{...f,uid:'cap'},{...f,status:'pending',uid:'stranger'}],
      refresh(){throw Error('network call')}}},FriendLend:{regionOk:i=>i!==9,total(){throw Error('mutating native call')}}};
}
test('background skips another trainer and stops at the matching empty list',async()=>{
  const {P}=setup();const owner=P.ugOwner({seed:a}),visited=[];
  const pages=[native(b),native(a),native(a)];pages[1].Cloud.friends.list=[];
  const bg=src('bg'),idx=bg.indexOf("if(m?.pcp!=='readFriendsAnyTab584')");
  const listeners=[];
  const api={runtime:{id:'test',onMessage:{addListener:f=>listeners.push(f)}},
    tabs:{query:async()=>[{id:2},{id:1,active:true},{id:3}]},
    scripting:{executeScript:async({func,target,args=[]})=>{
      visited.push(target.tabId);
      const window=pages[target.tabId-1];
      return [{result:vm.runInNewContext('('+func.toString()+')(...args)',{window,navigator:window.navigator,args})}];
    }}};
  vm.runInNewContext(bg.slice(bg.lastIndexOf('B.runtime.onMessage.addListener',idx),bg.indexOf('// VX567:',idx)),{B:api,PCP:P,bgSwallow588(){}});
  // A separate native tab handler may register after the friends handler.
  // Deliver the message to all listeners as the extension runtime does.
  const send=(id,owner)=>new Promise((resolve,reject)=>{
    const timer=setTimeout(()=>reject(Error('no friends response')),2000);
    const reply=value=>{clearTimeout(timer);resolve(value)};
    for(const fn of listeners)fn({pcp:'readFriendsAnyTab584',owner},{id},reply);
  });
  assert.equal((await send('foreign',owner)).ok,false);
  assert.equal((await send('test','')).ok,false);
  const res=await send('test',owner);assert.equal(res.ok,true);assert.equal(res.owner,owner);assert.equal(res.cards.length,0);
  assert.deepEqual(visited,[1,2]);
});
