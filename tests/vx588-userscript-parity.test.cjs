'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const {userScript}=require('../scripts/classic-build.cjs');
const read=file=>fs.readFileSync(path.join(__dirname,'..',file),'utf8');
const root=path.join(__dirname,'..','chrome'),bg=read('chrome/bg.js');
const files=new Map(fs.readdirSync(root,{recursive:true}).map(f=>f.replaceAll('\\','/'))
  .filter(f=>/\.(js|css|html|json|woff2)$/.test(f)).map(f=>[f,read('chrome/'+f)]));
// Use the production builder for the bundle, the decoder and shared source
// offsets. Replace only the call that starts unrelated content scripts.
const script=userScript(files),call='\nlocalCode600();\n';
assert.equal(script.split(call).length,2);
assert.ok(!/__GRID_DECODER__|__GRID_LEVELS__/.test(script),'grid decoder and levels must be embedded');
const origin='https://pokecatch-online.app',saveKey='gachamon-save-v1';
// Run both real background listeners, without starting unrelated background jobs.
const start=bg.lastIndexOf('B.runtime.onMessage.addListener',bg.indexOf("m?.pcp!=='readFriends570'"));
const end=bg.indexOf('// VX567:',start);
assert.ok(start>0&&end>start);
function launcher(background){
  const local='page.testApi=api;\n'+read('chrome/core.js')+'\n;'+(background?'(function(B){'+bg.slice(start,end)+'})(api);':'');
  return new vm.Script(script.replace(call,()=>'\n'+local+'\n'),{filename:'pcplanner.user.js'});
}
const standalone=launcher(false),withBg=launcher(true);
console.log('PASS 1/6 production userscript bundle with and without bg.js readers');

class StorageMock {
  writes=[];
  getItem(key){assert.equal(key,saveKey);return this.raw??null}
  setItem(key,value){this.writes.push([key,value])}
}
async function boot(script=standalone,wrapper){
  const storage=new StorageMock(),messages=[];
  const ctx=vm.createContext({
    console,Blob,Response,DecompressionStream,atob,btoa,URL,URLSearchParams,structuredClone,
    fetch:(url,options)=>{assert.match(String(url),/^blob:/);return fetch(url,options)},
    location:{origin,href:origin+'/'},navigator:{onLine:true},document:{documentElement:{dataset:{}},addEventListener(){}},
    localStorage:storage,addEventListener(type,fn){if(type==='message')messages.push(fn)},
    setTimeout:(fn,ms)=>setTimeout(fn,ms).unref()
  });
  ctx.window=ctx.self=ctx.top=ctx;
  const root=wrapper?(ctx[wrapper]={localStorage:new StorageMock()}):ctx;
  await script.runInContext(ctx);
  assert.ok(ctx.testApi&&ctx.__pcpLoanBridge588);
  const cards=()=>structuredClone(ctx.__pcpLoanBridge588.readBattleLoans588());
  return {ctx,root,storage,cards,messages,api:ctx.testApi};
}
function online(root){
  const friend={uid:'private-id',name:'private-name',nickname:'private-nick',email:'private@email',
    token:'private-token',pts:55,since:'private-date',fpIn:[2,'private-date'],status:'accepted',
    lend:[{u:'private-u',id:25,level:95,rank:4,shiny:true,sb:28},{u:2,id:6,level:80,sb:7},null,{id:'bad'}]};
  root.Game={S:{trainer:{id:7,since:13}}};
  root.Cloud={user:{},friends:{loaded:true,list:[{...friend,status:'pending'},friend]}};
  root.FriendLend={total:f=>f.pts};
  root.FriendGifts={level:total=>[1,15,40,80].filter(n=>n<=total).length};
}
const live=[
  {key:'live588-1-0',i:25,l:95,r:4,s:1,sb:20,tier:3,bonus:10},
  {key:'live588-1-1',i:6,l:80,r:0,s:0,sb:10,tier:3,bonus:10}
];
const snap={ugLend440:{copies:{abc:{i:42,l:135,r:6,s:1,sb:14,tier:4,uid:'private-id'},bad:{i:'no'}}}};
async function main(){
  const {ctx,root,api,storage,cards,messages}=await boot();
  online(root);
  const owner=ctx.PCP.ugOwner({seed:root.Game.S.trainer});
  for(const [i,card] of live.entries()){
    card.key='live:'+ctx.PCP.inputHash('f:private-id:'+(i?'2':'private-u'));
    card.group=ctx.PCP.inputHash('private-id');
  }
  assert.deepEqual(cards(),live);
  for(const pcp of ['readFriends570','readFriendsAnyTab584']){
    assert.deepEqual(structuredClone(await api.runtime.sendMessage({pcp,owner})),{ok:true,owner,nextIn:null,cards:live});
  }
  delete root.FriendGifts;
  root.Cloud.friends.list[1].lend[0].sb=-4;
  assert.deepEqual(cards()[0],{...live[0],tier:3,bonus:10,sb:10});
  console.log('PASS 2/6 live accepted loans, anonymous fields, tier/bonus, shiny bounds and runtime fallback');

  vm.runInContext(read('chrome/boss-calc584.js'),ctx);
  const expected=structuredClone(ctx.PCBossCalc584.snapshotLoanCards(snap)).map(({source,...c})=>c);
  storage.raw=JSON.stringify(snap);
  ctx.navigator.onLine=false;
  assert.deepEqual(cards(),expected);
  ctx.navigator.onLine=true;root.ONLINE=0;
  assert.deepEqual(cards(),expected);
  root.ONLINE=1;root.Cloud.friends.loaded=false;
  assert.deepEqual(cards(),expected);
  root.Cloud={get friends(){throw Error('unavailable')}};
  assert.deepEqual(cards(),expected);
  delete root.Cloud;
  assert.deepEqual(cards(),expected);
  storage.raw=JSON.stringify({ugLend440:{copies:{'f:private-id:one':{i:25}}}});
  assert.deepEqual(cards(),[]);
  const uid='f:private-id:one';
  storage.raw=JSON.stringify({fl:{day:'2026-12-27',copies:{[uid]:{
    uid,lent:{from:'private-id',u:'one'},id:25,level:90,rank:3,shiny:true,sb:13
  }}}});
  assert.deepEqual(cards(),[{key:'snap:'+ctx.PCP.inputHash(uid),i:25,l:90,r:3,s:1,sb:13,tier:0,bonus:0}]);
  for(const raw of ['{bad',null,'{}']){storage.raw=raw;assert.deepEqual(cards(),[])}
  assert.deepEqual(storage.writes,[]);
  console.log('PASS 3/6 offline, missing/throwing Cloud, snapshot and raw game copies, corrupt/missing save');

  const original=storage.setItem;
  const run=api.scripting.executeScript;
  assert.deepEqual(structuredClone(await run({func:(a,b)=>a+b,args:[7,8]})),[{result:15}]);
  assert.deepEqual(structuredClone(await api.tabs.executeScript(1,{func:n=>n+1,args:[5]})),[6]);
  assert.deepEqual(structuredClone(await run({files:['game.js']})),[]);
  assert.deepEqual(structuredClone(await api.tabs.executeScript(1,{file:'game.js'})),[]);
  const attempt=vm.runInContext("()=>localStorage.setItem('gachamon-save-v1','blocked')",ctx);
  await assert.rejects(run({func:attempt}),/Read-only game save/);
  await assert.rejects(api.tabs.executeScript(1,{func:attempt}),/Read-only game save/);
  await Promise.all([1,2].map(()=>assert.rejects(run({func:async()=>{await Promise.resolve();attempt()}}),/Read-only game save/)));
  assert.equal(storage.setItem,original);
  assert.deepEqual(storage.writes,[]);
  await run({func:()=>storage.setItem('other','allowed')});
  assert.deepEqual(storage.writes,[['other','allowed']]);
  console.log('PASS 4/6 scripting and tabs results, file no-op, blocked save writes and guard restoration');

  online(root);
  const replies=[],source={postMessage:(data,target)=>replies.push([structuredClone(data),target])};
  const frame={contentWindow:source,addEventListener(){}};
  api.runtime.openPlanner403(frame,'?embed=1&tk=test-token&v='+api.runtime.getManifest().version);
  const grid=await frame._pcpLocal.get(api.runtime.getURL('data/ug.json'));
  assert.ok(grid.ok&&await grid.text()===files.get('data/ug.json'),'planner must receive the original grid data');
  const request={origin,source,data:{pcp:'request-friends584',tk:'test-token',owner,requestId:'check'},stopImmediatePropagation(){}};
  const emit=event=>messages.forEach(fn=>fn(event));
  emit({...request,source:{}});emit({...request,origin:'https://example.org'});
  emit({...request,data:{...request.data,tk:'bad'}});
  assert.equal(replies.length,0);
  emit(request);
  const header={pcp:'friends584',tk:'test-token',owner,requestId:'check',nextIn:null};
  assert.deepEqual(replies,[[{...header,ok:true,cards:live},origin]]);
  storage.raw=JSON.stringify(snap);
  ctx.navigator.onLine=false;
  emit(request);
  assert.deepEqual(replies[1],[{...header,ok:false,cards:[]},origin]);
  assert.deepEqual(cards(),expected,'only the separate history preview can use offline records');
  storage.raw=null;
  emit(request);
  assert.deepEqual(replies[2],[{...header,ok:false,cards:[]},origin]);
  frame._pcpLocal.off();emit(request);
  assert.equal(replies.length,3);
  console.log('PASS 5/6 friends584 planner reply, frame/token/origin validation and teardown');

  for(const wrapper of [null,'unsafeWindow','wrappedJSObject']){
    const env=await boot(withBg,wrapper);
    online(env.root);
    assert.deepEqual(env.cards(),live);
    const result=await env.api.runtime.sendMessage({pcp:'readFriends570',owner});
    assert.equal(result.list.length,1);
    assert.equal(result.list[0].tier570,3);
    assert.equal(result.list[0].lend[0].id,25);
    const reply=await env.api.runtime.sendMessage({pcp:'readFriendsAnyTab584',owner});
    assert.equal(reply.cards.length,2);
    assert.equal(reply.cards[0].bonus,10);
    assert.doesNotMatch(JSON.stringify(reply),/private|uid|nickname|email|token|pts|since|fpIn/);
    await assert.rejects(env.api.scripting.executeScript({func:()=>env.root.localStorage.setItem(saveKey,'blocked')}),/Read-only game save/);
    assert.deepEqual(env.root.localStorage.writes,[]);
  }
  console.log('PASS 6/6 real bg.js readers retain underground list and anonymous cards across page realms');
}
main().catch(error=>{console.error(error);process.exitCode=1});
