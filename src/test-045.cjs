process.env.TZ='Asia/Shanghai';
const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
global.self=global;require('./core');
const W=require('./data/wild.json'),live=require('./data/live.json'),wx=require('./data/wx.json');
const src=fs.readFileSync(__dirname+'/game.js','utf8');
const part=(a,b)=>{const i=src.indexOf(a),j=src.indexOf(b,i);assert(i>=0&&j>i);return src.slice(i,j)};
const AR={x:{kind:'spot',tag:'galladite',idx:[0]}};
const ctx={PCP,AR,window:{__pcpFarmNow:()=>({LIVE:live})},saveSnapshot:null};
vm.runInNewContext(part('const pcpNodeTime=','//@@PCP-AR-HELPERS-END')+part('  let LC={','  function arCheckHandoff(')+part('  let lastGuard;','  async function arTick()'),ctx);
const save={trainer:{id:2,since:3},team:[1],mons:[{uid:1,id:475},{uid:2,id:282}],mega:{q:{galladite:8},qb:{galladite:100}},stats:{battles:103},
 adv:{unlocked:101,chapter:51,nodes:[{type:'wild',name:'Route 209'}]}};
assert.match(ctx.inspectReset(save),/还缺沙奈朵/);
assert.match(PCP.stoneCheck(live,'galladite',save).text,/必须同时上场/);
save.team.push(2);
assert.equal(ctx.inspectReset(save),'');
assert.equal(ctx.arLive(save).left,12);
assert.equal(PCP.stoneCheck(live,'galladite',PCP.slim(save)).left,12);
const due={...save,stats:{battles:115}};
assert.equal(ctx.arLive(due).left,0);
AR.lastSpot={key:'galladite',n:8};
assert.match(ctx.inspectReset(due),/暂停/);
AR.lastSpot={key:'galladite',n:8,qb:100,b:115,at:Date.now()};
assert.match(ctx.inspectReset({...due,mega:{q:{galladite:8}}}),/暂停/);
assert.match(ctx.inspectReset({...due,mega:{q:{galladite:8},qb:{galladite:99}}}),/暂停/);
assert.match(ctx.inspectReset(due),/不重复重开/);
assert.equal(ctx.inspectReset({...due,mega:{q:{galladite:9},qb:{galladite:115}}}),'');
assert.equal(AR.lastSpot,null);
const waiting={...save,team:[],mega:{wait:{galladite:0}},adv:{...save.adv,nodes:[...save.adv.nodes,{type:'item',name:'Route 209',find:{gem:'galladite'}}]}};
assert.equal(ctx.inspectReset(waiting),'');
assert.equal(ctx.arLive(waiting).stopAt,1);
for(const rule of live.spots){
 const raw={...save,mons:rule.team.map((id,uid)=>({id,uid})),team:rule.team.map((_,i)=>i)};
 assert.equal(PCP.stoneCheck(live,rule.gem,raw).block,'');
 assert.match(PCP.stoneCheck(live,rule.gem,{...raw,team:[]}).block,/还缺/);
}
const t0=Date.parse(wx.t0.replace(' ','T')+':00+08:00');
for(const [ci,n,k] of [[0,'Route 1','rain'],[1,'Pont Pépite','rain'],[7,'Route 1','rain'],[31,'Route 104','rain'],[36,'Route 104','rain'],[34,'Route 112','sun'],[38,'Sommet du Mont Mémoria','fog']]){
 wx.ch[ci].nodes[n].eff.forEach((x,i)=>assert.equal(x===k,PCP.stoneSky(ci,n,t0+i*36e5)===k));
}
const spot=W.ch.flatMap(c=>c.routes.filter(r=>r.spz));
assert.equal(spot.length,20);
for(const r of spot){
 const i=r.dims.spots[0],key='d'+i+':';
 const ids=on=>r.pools[r.cbs[key+on]['day|clear']].map(x=>x[0]);
 assert(!ids(0).includes(i===2?446:349));assert(ids(1).includes(i===2?446:349));
 if(i===2)assert(ids(1).includes(['Route 206','Route 211'].includes(r.nm)?41201:r.nm==='Square Paisible'?41202:412));
}
for(const date of ['2026-03-28','2026-10-24','2026-12-14']){
 const t=Date.parse(date+'T12:00:00Z'),rows=PCP.spotWindows(W,446,t);
 for(const {rule,start,end} of rows){
  const r=spot.find(r=>r.nm===rule.route);
  assert.equal(PCP.wildVariantKey(r,start,W),'d2:1');
  assert.equal(PCP.wildVariantKey(r,end-1,W),'d2:1');
  assert.equal(PCP.wildVariantKey(r,end,W),'d2:0');
 }
}
const safari=W.ch.find(c=>c.i===101).routes[0],sp=require('./data/species.json').sp;
for(const [key,cb] of Object.entries(safari.cbs))for(const i of Object.values(cb)){
 assert(safari.pools[i].length);
 for(const [id] of safari.pools[i])assert(sp[id].t.some(t=>t.toLowerCase()===key.slice(2)));
}
const f={k:'ug',b:'dark',bay:1},pk={querySelector:()=>null,querySelectorAll:()=>[1,2,3]};
const snap={seed:{since:1,id:2},mons:[1,2,3].map(u=>({u,i:u,w:'box'})),under:{day:PCP.ugDate(),used:{},regionBlocked:[],extra:1,slots:[],next:{1:'dark'}}};
const res=[],opening={picker:pk,target:'under:1'};
const env={PCP,saveApplied:1,saveSequence:1,CSS:{escape:String},cur:{f,rec:{team:[1,2,3]}},opening,SNAP:snap,SP:{},PREF:{mark:true},monOf:u=>snap.mons[u-1],paused:false,pureAFK:false,visible:()=>true,fightOf:()=>f,kick(){},
 fillOpenPicker:async(el,key,team,valid)=>{assert(valid());res.push([key,team.map(m=>m.i)])}};
Object.assign(env,{saveSnapshot:snap,ugPreference:'all',release106:'',program8(){},pilot7:null});
vm.runInNewContext(part('function undergroundSnap106(s)','let quietTeam34=')+
 part('activeShift216=s=>','stopShift216=p=>')+part('  function preparePicker(pk)','  function pickerStatus('),env);
env.preparePicker(pk);env.preparePicker(pk);assert.deepEqual(res,[['under:1',[1,2,3]]]);
opening.done=false;snap.under.used[2]=1;env.preparePicker(pk);assert.equal(res.length,1);
delete snap.under.used[2];
snap.team=[2,3];
env.pilot7={saved216:true,on:true,end:Date.now()+28800000,owner:PCP.ugOwner(snap)};
env.preparePicker(pk);assert.equal(res.length,1,'reserved live team');
env.pilot7.on=false;
env.saveSnapshot={...snap,seed:{since:2,id:2}};
env.preparePicker(pk);assert.equal(res.length,1,'picker still showing previous account');
env.saveSnapshot={...snap,mons:[{...snap.mons[0],i:25},...snap.mons.slice(1)]};
env.preparePicker(pk);assert.equal(res.length,1,'stale form');
env.saveSnapshot=snap;
env.saveSequence++;env.preparePicker(pk);assert.equal(res.length,1,'pending sync');
env.saveApplied++;env.preparePicker(pk);assert.equal(res.length,2,'released after stop and sync');
console.log('PASS underground picker, fixed spots, 1197 weather hours, daily rotations, safari type filters');
const hud={PCP,LIVE:live,paceSec(){},stoneEta(){return '统计中'},window:{}};
vm.runInNewContext(part('const pcpDropSe=','const pcpLiveInfo=')+part('  function mkRoll(K,since,id)','  let farmKey=')+part('  function stoneCondition','  window.__pcpStoneCondition')+part('  function lines(F,S)','  let LVH='),hud);
const row=s=>hud.lines(hud.farmInfo(s),s).find(r=>r.stoneKey==='galladite');
assert.match(row({...save,team:[1]}).txt,/必须同时上场.*还缺沙奈朵/);
assert.match(row(save).txt,/再打 12 场/);
assert.match(row(waiting).txt,/捡起来/);
console.log('PASS on-map HUD warnings and pickup priority');
const trip={home:51,key:'galladite',id:2,since:3};
const decide=(s,job=trip)=>PCP.spotTrip(live,job,s,{ok:true});
assert.equal(decide(save).to,83);
assert(decide(waiting).stay);
const away={...save,adv:{...save.adv,chapter:83}};
assert.match(decide(away).msg,/12 场/);
assert.equal(decide({...away,stats:{battles:115}}).to,51);
assert(decide({...away,trainer:{id:15}}).stop);
assert(decide(due,{...trip,returned:8}).stop);
assert.match(row(waiting).txt,/金色问号在第 2 格/);
const ghost={...save,adv:{chapter:4,unlocked:101,nodes:[{name:'Tour Pokémon',type:'wild'}]},team:[1],mons:[{uid:1,id:94}],mega:{q:{gengarite:1},qb:{gengarite:103}}};
assert.equal(decide(ghost,{...trip,key:'gengarite',home:4}).to,83);
assert.match(rowGhost(ghost).txt,/15 场/);
function rowGhost(s){return hud.lines(hud.farmInfo(s),s).find(r=>r.stoneKey==='gengarite')}
console.log('PASS golden question mark, Gengar, inter-chapter battle counter and trainer guard');
