'use strict';
// Offline public browser bundle and a new synthetic profile only.
const assert=require('node:assert/strict');
const path=require('path'),file=process.argv[2]||process.env.PCP_PUBLIC_APP||(process.env.PCP_DIST633&&path.join(process.env.PCP_DIST633,'public-0640b-app.js'));
if(!file){console.log('SKIP optional UG745 public client');process.exit(0)}
const build=require('./client673.cjs').client(file);assert.equal(build.id,'0640');
const A=require('../scripts/audit-official569.cjs').loadOfficialBundle(file,{timeout:f=>setTimeout(f,0)}).win;
const G=A.Game,U=A.Underground,X=A.CONFIG.UNDERGROUND;
global.self=global;require('../chrome/core');
const regions=A.STORY.REGIONS.filter(r=>r.key&&r.dex&&!r.follows);
const s=G.reset();
for(const r of regions)r.open=true;
Object.assign(s,{trainer:{...s.trainer,id:1,since:2},adv:{chapter:101,unlocked:101,badges:[X.OPEN_BADGE]},
 travel:{to:regions.map(r=>r.key)},mega:{g:{},s:{}},
 mons:[64602,373,716,493,49307,49317].map((id,i)=>({id,uid:'m'+i,rank:5,level:100,reg:'sinnoh'})),
 under:{day:PCP.ugDate(),used:{},sent:0,extra:3,n:2,top:170,geodes:[120,120,120,120,120],
 slots:[],opened:[0,0,0,0,0],next:['dark','crystal','ancient','frozen']}});
const snap=PCP.slim(s,{client640:true});

require('../chrome/calc');
PCC.setData({ug:require('../chrome/data/ug.json'),bloc:require('../chrome/data/bloc.json')});
snap.localUnder689=true;
const {page,entry}=PCP.ugFloors745;
const step=A.Adventure.step;
let nodes;
A.Adventure.step=(...args)=>{nodes||=G.S.adv.nodes;return step(...args)};
async function check(bay,start,plan){
  nodes=null;
  const team=s.mons.slice(0,3),seq=snap.under.seq+plan.length;
  const game=await U.simulate(team,U.theme(bay),start,seq);
  const row={b:s.under.next[bay],start,bay,team:team.map(m=>m.uid),fixed252:{seq,floor:game.floors}};
  const index=plan.length;plan.push(row);
  const before=PCC.ugPathStats252.generated;
  assert.match(entry(snap,plan,index),/data-ug-floor745/);
  assert.equal(PCC.ugPathStats252.generated,before,'closed card must not compile any floors');
  let p=page(snap,plan,index,'first'),pos=0,camps=0,guards=0,n=0,extra=0;
  assert.equal(p.rows.length,10);
  assert.equal(PCC.ugPathStats252.generated-before,10);
  assert.deepEqual(page(snap,plan,index,'first'),p);
  assert.equal(PCC.ugPathStats252.generated-before,10,'reopen must reuse cached prefix');
  const drops=[];
  for(;;){
    for(const r of p.rows){
      const f=start+n++;assert.equal(r.floor,f);
      const fight=(id,rank,guard=false)=>{
        const node=nodes[pos++];assert.equal(node.type,'trainer');assert.equal(!!node.guard,guard);
        assert.equal(node.team[0][0],id,'opponent '+f);
        assert.equal(node.team[0][2]||0,rank,'rank '+f);
      };
      assert.equal(r.foes[0],game.foes[f-1]);assert.equal(r.foes[1],game.ranks[f]||0);
      for(let j=0;j<r.foes.length;j+=2){fight(r.foes[j],r.foes[j+1]);if(j)extra++}
      assert.equal(r.camp,game.camps.includes(f));
      if(r.camp){assert.equal(nodes[pos++].type,'heal');camps++}
      assert.equal(r.guard,game.gfoes[f]??null);
      if(r.guard!=null){assert.equal(nodes[pos++].type,'heal');fight(r.guard,r.guardRank,true);guards++}
      const expected=Array.from(game.loot[f-1]||[]).filter(e=>e.k==='geode'&&e.t>=3).map(e=>e.t);
      assert.deepEqual(r.drops,expected,'geodes '+f);
      for(const t of r.drops)drops.push([f,t]);
      assert.equal(r.stop,f>game.floors);
    }
    if(p.end===p.last)break;
    p=page(snap,plan,index,'next',p.from);
  }
  assert.equal(n,Math.min(game.floors+1,1000)-start+1);assert.equal(PCC.ugPathStats252.generated-before,n);
  if(drops.length)assert.equal(page(snap,plan,index).from,drops[0][0]);
  console.log('PASS',build.hash.slice(0,10),row.b,{start,seq,n,extra,camps,guards,drops,stop:p.last});
}
(async()=>{
  const plan=[];
  await check(0,100,plan);await check(1,150,plan);await check(2,25,plan);await check(3,150,plan);
  const [r]=plan,deny=(state,rows=plan,i=0)=>assert.ok(page(state,rows,i).why);
  for(const patch of [{eggServer:true},{localUnder689:false},{seed:null},{lockOnly:true}])deny({...snap,...patch});
  for(const patch of [{seqKnown252:false},{seq:20},{day:'2000-01-01'},{next:[]}])deny({...snap,under:{...snap.under,...patch}});
  for(const patch of [{wave:1},{fixed252:null},{team:[]},{b:'crystal'}])deny(snap,[{...r,...patch}]);
  deny(snap,[plan[1],r],1);
  const chain={...snap,under:{...snap.under,plateOpen:true,plateRemaining252:1}};
  assert.equal(page(chain,plan,1).loot,true);
  assert.equal(page({...chain,under:{...chain.under,plateRemaining252:null}},plan,1).loot,false);
  const fixed252={...r.fixed252,loot:{seq:r.fixed252.seq,rare:[[100,4],[100,3],[r.fixed252.floor+1,4]]}};
  const same=[{...r,fixed252}];assert.deepEqual(page(snap,same,0).rows[0].drops,[4,3]);
  assert.equal(page(snap,same,0).rare,1);
  assert.equal(page(snap,[{...r,fixed252:{...fixed252,floor:r.start-1}}],0).rows[0].drops.length,0);
  snap.under.seq=7;
  await check(0,100,[]);
  console.log('PASS sequence, day, server, theme, plate chain, multiple drops and defeat guards');
})().catch(e=>{console.error(e);process.exitCode=1});
