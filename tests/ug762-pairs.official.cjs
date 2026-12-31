'use strict';
// Replay both recommendations AND the displayed tradeoffs in the supplied
// public client. The client's trainer and entire box are synthetic.
const assert=require('node:assert/strict');
const file=process.argv[2]||process.env.PCP_PUBLIC_APP;
if(!file){console.log('SKIP optional UG762 public client');process.exit(0)}
const client=require('./client673.cjs').client(file);
const {setup,make,solve,ids}=require('./ug762-cases.cjs');
setup();
const app=require('../scripts/audit-official569.cjs').loadOfficialBundle(file,{timeout:f=>setTimeout(f,0)}).win;
const G=app.Game,U=app.Underground;
(async()=>{
  let trips=0,floors=0,plans=0;
  const field=ids.concat([130,350,462,143,466,243]);
  const cases=[make(),make(['flooded','industrial'],92,'mega'),make(['flooded','industrial'],92,'legend'),
    make(['frozen','dark'],58,'depth','max',true,field.slice(0,12)),
    make(['volcanic','flooded','crystal'],58,'legend','max',true,field.slice(0,9)),
    make(['flooded','dark','galleries','ancient'],58,'legend','max',true,field.slice(0,12)),
    make(['dark','flooded','galleries','ancient'],71,'mega','max',true,field)];
  for(const s of cases){
    const r=solve(s);
    const S=G.reset(),regions=app.STORY.REGIONS.filter(x=>x.key&&x.dex&&!x.follows);
    for(const x of regions)x.open=true;
    Object.assign(S,{trainer:{...S.trainer,...s.seed},adv:{chapter:100,unlocked:101,badges:[app.CONFIG.UNDERGROUND.OPEN_BADGE]},
      travel:{to:regions.map(x=>x.key)},under:{n:s.under.seq,top:392,geodes:[0,0,0,0,0],slots:[],opened:[0,0,0,0,0]},mega:{g:{},s:{}}});
    S.mons=s.mons.map(m=>({uid:m.u,id:m.i,level:m.l,rank:m.r,shiny:!!m.s,xp:m.x}));
    S.team=[];
    assert.equal(r.plan.length,s.under.next.length);
    if(s.ugSearch==='max')assert.equal(r.search.pairs762.allKnown,s.mons.length);
    else assert.equal(r.search.pairs762.alternatives.length,2);
    for(const option of [{...r.totals,head:r.plan},...(r.search.pairs762.alternatives||[])]){
      const used=new Set();let direct=0,mega=0;
      for(const [k,row] of option.head.entries()){
        for(const uid of row.team){assert(!used.has(uid));used.add(uid)}
        const trio=row.team.map(u=>S.mons.find(m=>m.uid===u));
        S.under.n=s.under.seq+k;
        const actual=await U.simulate(trio,U.themeOf(row.b),row.start,S.under.n);
        assert.equal(row.floor,actual.floors);
        if(row.fixed252){
          assert(Math.abs(row.seconds-(actual.end+1)*2.8)<1e-6);
          for(const [i,h] of row.fixed252.trace.entries()){
            const ix=i+row.start-1;
            assert.deepEqual(h,[actual.at[ix],...trio.map(m=>Math.round(actual.hp[m.uid][ix]*100))]);
            floors++;
          }
        }
        const loot=U.lootSum({res:actual},actual.floors);
        direct+=loot.geodes[3];mega+=loot.geodes[4];trips++;
      }
      assert.equal(direct,option.direct);assert.equal(mega,option.mega);plans++;
    }
  }
  console.log('PASS',client.version,plans,'complete plans',trips,'trips, floors and geodes,',floors,'main-route HP/time checks');
})().catch(e=>{console.error(e);process.exitCode=1});
