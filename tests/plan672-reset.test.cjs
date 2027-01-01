'use strict';
// Offline, synthetic snapshots. Test the same menu, instant read and click guards as the HUD.
process.env.TZ='Asia/Shanghai';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const folder=path.resolve(process.env.PCP_RESET672||'chrome');
global.self=global;
require(path.join(folder,'core.js'));
const game=fs.readFileSync(path.join(folder,'game.js'),'utf8');
const part=(a,b)=>{
 const i=game.indexOf(a),j=game.indexOf(b,i+a.length);
 assert(i>=0&&j>i,a);return game.slice(i,j);
};
const L=require(path.join(folder,'data/live.json'));
L.routes105=require(path.join(folder,'data/route.json'));
const t0=Date.parse('2026-12-29T12:10:05+08:00'),hour=36e5;
const active=[{k:'absolite',kind:'raid',ci:37}];
function state(){
 const mons=[480,481,482,492,716,717,490].map((i,j)=>({i,u:'m'+j,w:'box'}));
 return {now:t0,rows:active,F:{ci:83,list:[]},snap:{
  seed:{id:1,since:1},team:['m3'],story:{chapter:83,unlocked:101,badges:[]},
  roam:{at:{},caught:[]},wildGifts:{},dexCaught:[479,490],dexLost:[],dexShiny:[],
  items:{'axew-fang':4,'zygarde-cell':99},mons
 },live:{trainer:{id:1,since:1},team:['m3'],stoneParty:[{uid:'m3',id:492}],
  mega:{g:{},s:{},qb:{}},adv:{chapter:83,unlocked:101,gifts:{},nodes:[],badges:[],questFrom:{'egg:490':0}},
  stats:{battles:100,hatched:19}}};
}
const menuFn=Function('PCP','x','L',
 'let saveSnapshot,saveObject,QCACHE=[],AR={tgt:"loop"};const parsedSave=()=>x.live;'+
 'const window={__pcpFarmNow:()=>({F:x.F,LIVE:L})},mapActions={catalog:()=>x.rows},esc2=String;'+
 part('const cnt=(S,g,sh)=>','let QCACHE=[]')+part('function blockWhy(a)','const vis=e=>')+
 part('  function stoneCondition(','  window.__pcpStoneCondition=stoneCondition;')+
 'window.__pcpStoneCondition=stoneCondition;'+
 part('let menu185;','  // Independent of the route worker')+
 'return (preview=false,chosen="loop")=>{saveSnapshot=x.snap;saveObject=x.live;AR.tgt=chosen;const ts=tgts();if(!preview)return ts;const v=preview304(ts,x.live,L,x.now);return {v,html:resetOptions(v)}}');
const factory=x=>{const fn=menuFn(PCP,x,L);return (...args)=>{const clock=Date.now;Date.now=()=>x.now;try{return fn(...args)}finally{Date.now=clock}}};
const has=(rows,id)=>rows.some(t=>t.v===id),field=(rows,id)=>rows.find(t=>t.v===id);
const readFresh=Function('PCP','raw','let arRawStr,arRawObj,saveRaw=null;const rawSave=()=>raw;'+
 part('function arReadSave(','function advNow(')+'return arReadSave(false,true)');
function fresh(x,more={}){
 return readFresh(PCP,JSON.stringify({...x.live,items:{...x.snap.items},dex:{},mons:x.snap.mons.map(m=>({id:m.i,uid:m.u})),...more}));
}
function run(){
 let failed=0,passed=0;
 const test=(name,f)=>{try{const x=state();f(x,factory(x));passed++}catch(e){failed++;console.error('FAIL',name,e.message.slice(0,165))}};
 test('same dex size, another form caught',(x,menu)=>{
  assert(has(menu(),'rotom:47905'));x.snap={...x.snap,dexCaught:[479,47905]};assert(!has(menu(),'rotom:47905'));
 });
 test('base record appears with zero caught',(x,menu)=>{
  x.snap.dexCaught=[490];assert(!has(menu(),'rotom:47905'));x.snap={...x.snap,dexLost:[479]};assert(has(menu(),'rotom:47905'));
 });
 test('same shiny count, different form',(x,menu)=>{
  x.snap.dexShiny=[25];assert(has(menu(),'rotom:47905'));x.snap={...x.snap,dexShiny:[47905]};assert(!has(menu(),'rotom:47905'));
 });
 test('worker item counters',(x,menu)=>{
  assert(has(menu(),'item:zygarde-cell'));x.snap.items={'zygarde-cell':100,'axew-fang':10};
  assert(!has(menu(),'item:zygarde-cell'));assert.match(field(menu(),'item:axew-fang').t,/10\/10/);
 });
 test('badge and current egg progress',(x,menu)=>{
  assert(!has(menu(),'item:unova-stones'));x.live.adv.badges=['Maître Unys','Maître Sinnoh'];
  assert(has(menu(),'item:unova-stones'));assert(!has(menu(),'item:egg:490'));
  x.live.stats.hatched++;assert(has(menu(),'item:egg:490'));x.live.adv.questFrom['egg:490']=1;assert(!has(menu(),'item:egg:490'));
 });
 test('one-time gift from worker',(x,menu)=>{
  assert(has(menu(),'item:sachet'));x.snap.wildGifts={sachet:true};assert(!has(menu(),'item:sachet'));
 });
 test('same team UIDs, changed species',(x,menu)=>{
  assert(has(menu(),'item:orbs'));x.snap.mons=x.snap.mons.map((m,i)=>i?m:{...m,i:25});assert(!has(menu(),'item:orbs'));
 });
 test('current chapter unlock',(x,menu)=>{
  assert(has(menu(),'item:orbs'));x.live.adv.unlocked=40;assert(!has(menu(),'item:orbs'));
 });
 test('caught roaming encounter no longer tracked',(x,menu)=>{
  x.snap.roam.at[243]={ch:15,until:t0+60000};assert(has(menu(),'roam-243'));x.snap.roam.caught=[243];assert(!has(menu(),'roam-243'));
 });
 test('frost starts and expires; same minute clock reversal',(x,menu)=>{
  const rule=PCP.rotomRoutes.find(r=>r.id===47903);
  for(let i=0;i<1200;i++,x.now+=hour)if(PCP.eventOpen104(rule,x.snap,x.now))break;
  assert(has(menu(),'rotom:47903'));
  x.snap.roam.at[642]={ch:55,until:x.now+9000};assert(!has(menu(),'rotom:47903'));
  x.now+=9000;assert(has(menu(),'rotom:47903'));x.now-=1500;assert(!has(menu(),'rotom:47903'));
 });
 test('preview and actions agree after same-minute capture',(x,menu)=>{
  x.live.adv.badges=['Maître Sinnoh'];x.live.stats.hatched=20;
  assert(has(menu(true).v,'item:egg:490'));x.live.stats.hatched=18;
  const v=menu(true).v;assert(!has(v,'item:egg:490'));assert.match(field(v,'look:item:egg:490').t,/18\/20/);
 });
 test('current quest progress before worker receipt',(x)=>{
  const v=fresh(x,{items:{'zygarde-cell':65},link:{stash:{items:{'zygarde-cell':35}}}});
  assert.equal(PCP.itemResetPlan555('zygarde-cell',v,x.snap,x.now).completed,true);
 });
 test('no premature nest from linked fang stash',(x)=>{
  const v=fresh(x,{items:{'axew-fang':9},link:{stash:{items:{'axew-fang':8}}}});
  assert.match(field(PCP.itemResetRows555(x.snap,v,x.now),'item:axew-fang').t,/9\/10/);
 });
 test('current ownership overrides an older box',(x)=>{
  const v=fresh(x,{mons:[{uid:'a',id:480},{uid:'b',id:481}]});
  assert(!has(PCP.itemResetRows555(x.snap,v,x.now),'item:orbs'));
 });
 test('original species required by public game',(x)=>{
  const m=x.snap.mons[3];x.snap.mons[3]={...m,i:49201};
  assert(!has(PCP.itemResetRows555(x.snap,x.live,x.now),'item:gracidea'));
 });
 test('stored and dispatched own members including packed saves',(x)=>{
  x.snap.mons=[];const v=fresh(x,{fmt:2,mons:undefined,mz:{m:[['a',25,null,null,null,null,null,{id:480}]]},
   pension:{mons:[{mon:{uid:'b',id:481}}]},under:{slots:[{mons:[{uid:'c',id:482}]}]}});
  assert(has(PCP.itemResetRows555(x.snap,v,x.now),'item:orbs'));
 });
 test('an ally cannot provide the third lake guardian',(x)=>{
  x.snap.mons=[];const v=fresh(x,{mons:[{uid:'a',id:480},{uid:'b',id:481}],under:{slots:[{mons:[{uid:'c',id:482,lent:true}]}]}});
  assert(!has(PCP.itemResetRows555(x.snap,v,x.now),'item:orbs'));
 });
 test('live party has priority over saved party',(x)=>{
  const v=fresh(x,{road:['m0']});assert(!has(PCP.itemResetRows555(x.snap,v,x.now),'item:gracidea'));
 });
 test('live cooldown and selection changes',(x,menu)=>{
  const key='cameruptite';x.live.mega.qb[key]=99;
  const a=menu(true,'look:'+key);assert(a.html.includes('value="look:'+key+'" selected'));
  assert.match(field(a.v,'look:'+key).desc,new RegExp('再打 '+(L.spotGap-1)+' 场'));
  x.live.stats.battles++;const b=menu(true);
  assert.match(field(b.v,'look:'+key).desc,new RegExp('再打 '+(L.spotGap-2)+' 场'));
  assert(!b.html.includes('value="look:'+key+'" selected'));
  x.live.adv.nodes=[{find:{gem:key}}];assert.match(field(menu(true).v,'look:'+key).desc,/金色问号/);
 });
 test('same minute reuse with and without farm data',(x)=>{
  const orig=PCP.itemResetRows555;let n=0;
  PCP.itemResetRows555=(...args)=>{n++;return orig(...args)};
  try{for(const ready of [true,false]){
   if(!ready){x.F=null;x.rows=[]}
   const m=factory(x);n=0;const a=m(true);for(let i=0;i<6;i++){x.live.stats.battles++;x.now+=550;assert.equal(m(true).html,a.html)}
   assert.equal(n,1);
  }}finally{PCP.itemResetRows555=orig}
 });
 test('same UID XP reuse and exact membership changes',x=>{
  const prev=x.snap.mons,after=prev.slice(),first=PCP.resetBox672(prev);
  after[0]={...after[0],x:1000};
  assert.equal(PCP.resetBox672(after,prev,[[0,after[0]]]),first);
  for(const change of [{i:25},{w:'under0'},{u:'other'},{link89:true}]){
   const next=after.slice();next[0]={...after[0],...change};
   assert.notEqual(PCP.resetBox672(next,after,[[0,next[0]]]),first);
  }
 });
 test('a dex entry still counts after trading Manaphy away',(x,menu)=>{
  x.live.adv.badges=['Maître Sinnoh'];x.live.team=['m6'];
  x.live.adv.questFrom={'egg:490:shiny':0};x.live.stats.hatched=100;
  x.snap.dexCaught=[479];assert(!has(menu(),'item:egg:490:shiny'));
  x.snap.dexLost=[490];assert(has(menu(),'item:egg:490:shiny'));
  const v=fresh(x,{dex:{}});assert(!has(PCP.itemResetRows555(x.snap,v,x.now),'item:egg:490:shiny'));
 });
 test('fresh Kalos league completion changes frost weather',x=>{
  const rule=PCP.rotomRoutes.find(r=>r.id===47903);
  x.snap.story={unlocked:100,badges:[]};const expected={...x.snap,story:{unlocked:101,badges:[]}};
  for(let i=0;i<1200;i++,x.now+=hour)if(PCP.eventOpen104(rule,x.snap,x.now)&&!PCP.eventOpen104(rule,expected,x.now))break;
  assert(PCP.eventOpen104(rule,x.snap,x.now));assert(!PCP.eventOpen104(rule,expected,x.now));
  const v=fresh(x,{dex:{479:[1]}});
  const ev=Function('PCP','saveSnapshot','live','const saveObject=null;'+part('function eventView227(','function rotomResetRows(')+
   part('function owner179(','function eligible179(')+'return eventView227(live,47903)')(PCP,x.snap,v);
  assert(ev);assert(!PCP.eventOpen104(rule,ev,x.now));
 });
 test('choose the right side of the link for active members',x=>{
  x.snap.towerInput={to:'kalos'};x.snap.linkSide='from';x.snap.mons[3].link89=true;
  assert(!has(PCP.itemResetRows555(x.snap,x.live,x.now),'item:gracidea'));
  x.snap.linkSide='to';assert(has(PCP.itemResetRows555(x.snap,x.live,x.now),'item:gracidea'));
 });
 test('no active-team credit for the nursery',x=>{
  x.snap.mons[3].w='pension';assert(!has(PCP.itemResetRows555(x.snap,x.live,x.now),'item:gracidea'));
 });
 console.log('PLAN672',passed,'passed',failed,'failed');
 if(failed)process.exitCode=1;
}
if(require.main===module)run();
else module.exports={state,factory,PCP,L,game};
