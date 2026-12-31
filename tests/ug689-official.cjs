'use strict';
// Compare local single-player rolls, loaned members and dex bonuses with the
// caller-supplied public client. Test data is synthetic, never a user save.
const assert=require('node:assert/strict');
const file=process.argv[2]||process.env.PCP_PUBLIC_APP;
if(!file){console.log('SKIP optional UG689 / ARC736 public bundle');process.exit(0)}
const client=require('./client673.cjs').client(file),client640=client.id==='0640';
assert(['06354','0640'].includes(client.id));
global.self=global;
for(const f of ['combat-core569','engine-data570','core','calc','compute'])require('../chrome/'+f);
const A=require('../scripts/audit-official569.cjs').loadOfficialBundle(file,{timeout:f=>setTimeout(f,0)}).win;
const D=Object.fromEntries(['species','bloc','boss','xp','evo','live','moves','taste','ug','farm','story','mega','wild','guides','rewards']
  .map(k=>[k,require('../chrome/data/'+k+'.json')]));
PCJ.setData(D);
const G=A.Game,U=A.Underground,cfg=A.CONFIG.UNDERGROUND;
const regions=A.STORY.REGIONS.filter(r=>r.key&&r.dex&&!r.follows);
const biomes=Object.keys(D.ug.biomes);
assert.equal(A.CONFIG.SOLO,true);
assert.deepEqual(Array.from(A.CONFIG.FRIENDS.LEVELS),[1,15,40,80]);
assert.deepEqual(Array.from(A.CONFIG.FRIENDS.LOOT),[.03,.06,.1,.15]);
function make(seq,mode,forms){
  const S=G.reset(),open=regions.map(r=>r.key);
  for(const r of regions)r.open=true;
  Object.assign(S,{trainer:{...S.trainer,id:1+mode,since:2},adv:{chapter:101,unlocked:101,badges:[cfg.OPEN_BADGE]},travel:{to:open},
    under:{n:seq,top:170,geodes:[0,0,0,0,0],slots:[],opened:[0,0,0,0,0]},mega:{g:{},s:{}}});
  const trio=[forms?493:64602,373,716].map((id,i)=>({id,uid:i+1,level:mode===3&&i===2?92:100,rank:5,shiny:i===1||i===0&&mode>0,xp:0}));
  if(mode){
    const ids=D.species.regions.unova.ids;
    for(const id of ids.slice(0,Math.ceil(ids.length*mode*.25)))S.dex[id]={shiny:1,caught:1};
    const other=D.species.regions.hoenn.ids;
    for(const id of other.slice(0,Math.ceil(other.length*(mode-1)*.4)))S.dex[id]={shiny:1,caught:1};
    Object.assign(trio[1],{uid:'f:friend:loan',lent:{from:'friend',u:'loan'},...(mode===3?{}:{sb:mode===1?0:18})});
    if(mode===2)trio[1].taste={h:'spe',up:{atk:25}};
  }
  S.mons=trio.filter(m=>!m.lent); S.team=S.mons.map(m=>m.uid);
  if(forms){
    const growing=forms==='grow';
    if(growing)Object.assign(trio[0],{level:76,rank:2});
    S.mons.push(...Array.from({length:forms==='few'?4:17},(_,i)=>({
      id:49301+i,uid:'f'+i,rank:growing?i%5+1:5,level:growing?42+i*3:100,
      shiny:!!trio[0].shiny,xp:0
    })),{id:49302,uid:'other-color',rank:5,level:100,shiny:!trio[0].shiny,xp:0});
    for(const m of S.mons){m.reg='sinnoh';m.uid=String(m.uid)}
    S.team=trio.map(m=>m.uid);
  }
  const snap=PCP.slim(S,{client640});
  if(forms){
    assert.equal(snap.god736.count,G.godForms());
    assert.equal(snap.god736.bonus,G.godStat(trio[0]));
    assert.equal(snap.god736.faces.length,forms==='few'?6:19);
  }
  PCC.setTiers({...snap,client640});
  const ctx=PCC.shinyCtx(snap);
  const team=trio.map(m=>m.lent?{i:m.id,u:m.uid,s:1,l:m.level,r:m.rank,borrowed:true,sb:m.sb,taste:m.taste}:snap.mons.find(x=>x.u===m.uid));
  for(let i=0;i<3;i++)assert.equal(ctx.bonus(team[i]),G.shinyStat(trio[i]),'dex or lender bonus '+mode+'/'+i);
  if(mode)assert.equal(PCC.ugShinyBonus689(team[1],ctx),G.shinyDex('hoenn').bonus);
  return {S,trio,snap,team,sh:{...ctx,ugLimit:721,ugXp123:PCC.candyRules(snap)}};
}
(async()=>{
  const failures=[];
  let checked=0,clears=0;
  for(const forms of client640?[null,'few','full','grow']:[null])
  for(let mode=0;mode<4;mode++)for(let j=0;j<biomes.length;j++){
    const seq=j+mode*biomes.length,b=biomes[j],start=[1,25,50,75,100,150][(j+mode)%6];
    const {S,trio,snap,team,sh}=make(seq,mode,forms);
    assert.deepEqual(PCC.ugGuards(b),Array.from(U.guardsOf(b)),b+' guards');
    const m=PCC.ugFixed252(b,team,sh,start,snap.seed,seq,true);
    const actual=await U.simulate(trio,U.themeOf(b),start,seq);
    const first=m.trace.findIndex((v,k)=>v[0]!==actual.at[k+start-1]||trio.some((t,i)=>v[i+1]!==Math.round(actual.hp[t.uid][k+start-1]*100)));
    const loot=U.lootSum({res:actual},actual.floors),view=PCP.ugPreview(snap,start,actual.floors);
    if(m.floor!==actual.floors||Math.abs(m.seconds-(actual.end+1)*2.8)>1e-6||first!==-1)
      failures.push({forms,mode,b,start,first,forecast:m.floor,actual:actual.floors});
    assert.deepEqual(view.geo,Array.from(loot.geodes));
    assert.equal(view.totals252.money,loot.money);
    assert.equal(view.totals252.shards,loot.shards);
    assert.equal(view.totals252.plate,loot.plates.length);
    assert.equal(view.totals252.fossil,loot.fossils.length);
    checked++;clears+=actual.floors-start+1;
  }
  assert.equal(failures.length,0,JSON.stringify(failures.slice(0,8)));
  console.log('PASS',client.version,checked,'trips',clears,'cleared floors, HP, time, own dex, lender sb, loot');
})().catch(e=>{console.error(e);process.exitCode=1});
