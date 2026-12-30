'use strict';
// Offline checks against the hash-verified public game. Only this VM has
// local daily data and test access to the game's own status selector.
const {loadOfficialBundle}=require('../scripts/audit-official569.cjs'),path=require('node:path'),fs=require('node:fs'),assert=require('node:assert/strict'),vm=require('node:vm');
const file=path.join(process.env.PCP_DIST633||'dist','public-06354-app.js');
assert.equal(require('./client673.cjs').client(file).id,'06354');
const {win:A}=loadOfficialBundle(file,{random:()=>.25,instrument(src){
 const marker='function _r(u,S){let Je=null;const ft=n.DEX[S.id].types;for(const Ve of n.statusesOf(u))';
 assert.equal(src.split(marker).length,2);
 return 'location.hostname="localhost";'+src.replace(marker,'t.pickStatus715=_r;'+marker);
}});
const G=A.Game,T=A.Tower,F=A.CandyRun;
const engine={console};engine.self=engine;vm.createContext(engine);
for(const name of ['core','calc','compute','bloc','decisions']){
  const s=fs.readFileSync('chrome/'+name+'.js','utf8');
  vm.runInContext(s.replace('G.PCC=C;', 'G.probe={engLearnOf,engStatusMoves};G.PCC=C;'),engine);
}
const {PCP:P,PCC:C,PCJ:J,PCB:B,PCDecisions:K,probe}=engine;
const data=Object.fromEntries(['species','boss','xp','taste','evo','live','bloc','moves','ug'].map(n=>[n,JSON.parse(fs.readFileSync('chrome/data/'+n+'.json','utf8'))]));
C.validateCombat(data);J.setData(data);B.set(data.bloc);B.setMoves(data.moves);
const normal=x=>JSON.parse(JSON.stringify(x));
const ids=[82,644,74601,598,470,254], bid=73821, tier=5;
const codes=['','burn','poison','sleep','freeze','paralysis','confusion'];
let now=Date.parse('2026-12-29T12:00:00+08:00'),pairs=0,fallbacks=0;
G.time=()=>now;
const fresh=G.freshState();
G.sandbox(fresh,()=>{
  const mons=ids.map((id,i)=>({...G.makeMon(id,100,{shiny:true}),uid:i+1,rank:5,ban:i===0?['thunder-wave']:[]}));
  Object.assign(G.S,{mons,eventTeams:{candy:mons.map(m=>m.uid)},adv:{badges:[A.CONFIG.CANDY_RUN.UNLOCK]}});
  const mon=mons[0],hit=G.learnAllOf(mon).filter(([l,k])=>l<=mon.level&&G.movePower(k,mon)>0).map(r=>r[1]);
  assert.ok(hit.length>1);
  for(const l of [9,10,14,15,100])for(const b of [[],['supersonic'],['thunder-wave'],['supersonic','thunder-wave'],hit.concat('supersonic','thunder-wave')]){
    const a={...mon,ban:b,level:l};
    const learn=G.learnOf(a).filter(r=>r[0]<=l).map(r=>r[1]);
    assert.deepEqual(normal(probe.engLearnOf(a.id,l,b).filter(r=>r[0]<=l).map(r=>r[1][0])),normal(learn.filter(k=>G.movePower(k,a)>0)));
    if(b.length>2){
      assert.deepEqual(normal(learn),normal(G.learnOf({...a,ban:[]}).filter(r=>r[0]<=l).map(r=>r[1])));
      fallbacks++;
    }
    for(const id of [10,25,27,92,81]){
      const d={id,level:100},types=G.DEX[id].types;
      const official=A.pickStatus715(a,d),local=probe.engStatusMoves(a.id,l,types,b)?.at(-1);
      assert.equal(local?codes[local.code]:null,official?.status??null,JSON.stringify([l,b,id]));
      assert.equal(local?.ch,official?.chance);
      assert.equal(B.pick(a.id,l,b,types)?.key,G.bestMoveAgainst(a,types)?.key);
      pairs++;
    }
  }
  assert.equal(A.pickStatus715(mon,{id:10}).status,'confusion');
  assert.equal(A.pickStatus715({...mon,ban:[]},{id:10}).status,'paralysis');
  for(const id of [25,27])assert.equal(A.pickStatus715({...mon,ban:['supersonic']},{id}),null);
  const views=[];
  for(const ban of [['thunder-wave'],[],['supersonic']]){
    const raw={mons:mons.map((m,i)=>i?m:{...m,ban:ban.slice()}),trainer:{id:81,since:1},team:mons.map(m=>m.uid)};
    const before=JSON.stringify(raw),snap=P.slim(raw,{}),team=snap.mons.map(m=>({...m,b:m.b||[],bonus:.14}));
    assert.deepEqual(normal(team[0].b),ban);assert.equal(team.length,6);assert.ok(team.every(m=>m.s));
    const spec={team,bid,status93:true,moves440:true,mode:{tier,chroma:false}},copy=JSON.stringify(spec);
    const key=K.skillKey(snap,data,'a',93,spec);
    assert.notEqual(key,K.skillKey(snap,data,'b',93,spec));
    const nextGame={...data,meta:{game:{bundle:'other-client'}}};
    assert.notEqual(key,K.skillKey(snap,nextGame,'a',93,spec));
    const r=C.skillAudit(spec);C.setTiers(null);assert.ok(C.setBattleMode(bid,tier,false));
    const streams=[7353323,9713291].map(trialSeed=>C.bossWin(bid,team,{bonus:m=>m.bonus},2000,{trialSeed}).win);
    assert.deepEqual(normal(r.current.streams),streams);assert.equal(r.current.n,4000);
    assert.equal(JSON.stringify(raw),before);assert.equal(JSON.stringify(spec),copy);
    views.push({key,r});
  }
  assert.equal(new Set(views.map(x=>x.key)).size,3);
  for(const {r} of views)assert.deepEqual(normal(r.open),normal(views[1].r.current));
  assert.ok(views.every(x=>x.r.current.win>0&&x.r.current.win<1));
  assert.notDeepEqual(normal(views[0].r.current.streams),normal(views[1].r.current.streams));
  console.log('same team, current/open/manual',views.map(x=>normal(x.r.current.streams)));
  const t=T.newRun(),f=F.newRun();
  assert(t&&f);const banOf=run=>normal(run.mons.find(m=>m.src===mon.uid).ban);
  mon.ban[0]='supersonic';
  for(const run of [t,f])assert.deepEqual(banOf(run),['thunder-wave']);
  F.finish();T.finish();assert.equal(F.why(),'played');now+=86400000;
  for(const run of [T.newRun(),F.newRun()])assert.deepEqual(banOf(run),['supersonic']);
});
console.log('PASS MOVES715 official 0.6.354',pairs,'move/status pairs,',fallbacks,'fallbacks, Tower/Candy old and next runs');
// The result page already has a UID index for the team. Rendering advice
// must not traverse the entire box a second time, even for an empty result.
{
  const app=fs.readFileSync('chrome/app.js','utf8');
  const cardSource=app.slice(app.indexOf('function banCard('),app.indexOf('function blocKey462('));
  const compile=(src,snap)=>new Function('SNAP','chip302','esc',src+';return banCard;')(snap,m=>'member'+m.u,String);
  const members=Array.from({length:1550},(_,u)=>({u,i:u+10,l:100,r:5}));
  let visits=0;
  const traced=new Proxy(members,{get(target,k){if(typeof k==='string'&&/^\d+$/.test(k))visits++;return target[k]}});
  const byU=Object.fromEntries(members.map(m=>[m.u,m])),snap={mons:traced};
  const adv=u=>({u,i:byU[u].i,add:['skill'+u],drop:[],now:.7,best:.9});
  const result={team:[members[5]],adv:[adv(22),adv(5)]};
  const draw=compile(cardSource,snap);
  const markup=draw(result,byU);
  assert.ok(markup.indexOf('member5')>=0&&markup.indexOf('member5')<markup.indexOf('member22'));
  assert.match(markup,/单场对比/);
  assert.doesNotMatch(markup,/无需禁招|已最优/);
  assert.match(draw({...result,adv:[]},byU),/暂未找到/);
  assert.match(draw({...result,adv:null},byU),/没算出/);
  assert.doesNotMatch(draw({...result,adv:[{...adv(5),i:222}]},byU),/member5/);
  assert.equal(visits,0);
  assert.match(app,/\$\{banCard\(r,byU\)\}/);
  console.log('PASS shared block index; 0 additional member visits');
}
