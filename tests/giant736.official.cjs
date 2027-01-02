'use strict';
// Only synthetic states. Expose the two clients' normal send-in functions inside separate VMs.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const file=process.argv[2]||process.env.PCP_PUBLIC_APP;
const build=require('./client673.cjs').client(file);
assert.equal(build.id,'0640');
const inject=(s,needle,hook)=>{
  assert.equal(s.split(needle).length,2,needle);
  return s.replace(needle,()=>hook+needle);
};
const A=require('../scripts/audit-official569.cjs').loadOfficialBundle(file,{
  instrument(src){
    // Select by the foe-slot bound and the adjoining native send-in function.
    // The external bundle digest is checked before any instrumentation.
    const found=src.match(/\.foeSlots\|\|Math\.min\([\w$]+\.slots,3\);(function ([\w$]+)\(([\w$]+)\)\{const [\w$]+=\[\],[\w$]+=[\w$]+\(\3\)\.slice\(0,[\w$]+\(\3\)\);)/);
    assert.ok(found,'missing native send-in function');
    return inject(src,found[1],build.name+'.Game.deploy736='+found[2]+';');
  }
}).win;
const ctx=vm.createContext(vm.constants.DONT_CONTEXTIFY);
const read=f=>fs.readFileSync('chrome/'+f,'utf8');
Object.assign(ctx,{self:ctx,onmessage:null,postMessage(){},CustomEvent,structuredClone,performance,console,
  importScripts:(...files)=>files.forEach(f=>vm.runInContext(f==='giant-engine.js'?
    inject(read(f),'function Nt(r){const h=[],Re=_t(r).slice(0,rt(r));','n.deploy736=Nt;'):read(f),ctx,{filename:f}))});
vm.runInContext(read('giant-worker.js')+'\nself.engine736=giantEngine;',ctx);
const B=ctx.engine736;
const fields=['status','sleep','bit','confused','lost','stCap','hp'];
const row=(id,i)=>({uid:'p'+i,id,level:90+i%11,rank:5,shiny:false,xp:0,ban:[]});
const forms=[493,...Array.from({length:17},(_,i)=>49301+i)];
const mons=forms.map(row),input={client640:true,god736:.2,mons:[{u:'p0',i:493,l:90,r:5,s:0}],team:['p0'],seed:{id:12,since:3},
  faces736:mons.map(m=>({u:m.uid,i:m.id,l:m.level,r:5,s:0})),badges:[],unlocked:102,dexCaught:[],dexShiny:[]};
const ready=ctx.prepare(input);
assert.equal(ready.mons.length,18);
for(const modern of [false,true,false,true]){
  const state=ctx.prepare({...input,client640:modern});
  assert.equal(state.mons.length,modern?18:1);
  assert.equal(B.Game.DEX[184].stats.atk,modern?90:50);
  assert.equal(B.Game.sandbox(state,()=>B.Game.godStat(state.mons[0])),modern?.2:0);
}
function sample(engine,options){
  const g=engine.Game,s=g.freshState();
  const {count,away,zone,flags,auto,bench,foes,horde,linked}=options;
  s.mons=[...structuredClone(mons),{...row(493,18),shiny:true},row(184,19),row(716,20)];
  for(const [i,m] of s.mons.entries())if(i>=count&&i<=18)m.rank=4;
  if(linked){
    s.link={to:'kalos',side:'from'};
    for(let i=1;i<18;i+=2)s.mons[i].reg='kalos';
  }
  s.team=['p0','p19','p20'];s.road=s.team.slice();s.autoSwitch=auto;
  s.adv={...s.adv,unlocked:102,chapter:83,badges:[]};
  if(zone)s.adv.zone={id:zone,level:100};
  if(away){
    const m=s.mons.splice(7,1)[0];
    const n=s.mons.splice(6,1)[0];
    s.pension={mons:[{mon:n}],eggs:[]};
    s.under={slots:[{mons:[{...m,...(away==='loan'?{lent:true}:{})}]}]};
  }
  return g.sandbox(s,()=>{
    const m=s.mons[0],other=s.mons[1],copy={...m,uid:'clone',src:m.uid};
    const base=[g.godForms(),g.godStat(m),g.godStat(copy),g.godStat({...m,foe:true}),g.godStat({...m,uid:'stranger'}),g.godFaces(m).map(x=>x.uid),g.godFaces(copy).length,g.statsOf(m),g.maxHp(m)];
    if(away||zone)return base;
    m.hp=Math.floor(g.maxHp(m)*.37);
    Object.assign(m,{status:'sleep',sleep:2,bit:1,confused:4,lost:true,stCap:3});
    if(flags){
      const move=(a,b)=>[g.turnInto(a,b),s.road.slice(),s.adv.face&&{...s.adv.face},g.faceOf(b).uid,...[a,b].map(x=>fields.map(k=>x[k]))];
      return [base,move(m,other),move(other,m),move(m,m)];
    }
    const battle=s.adv.battle={allies:[bench?'p19':m.uid],foes:[],queue:[{side:'ally',uid:m.uid},{side:'enemy',uid:m.uid}],
       slots:foes.length,pick:m.uid,horde,kind:'trainer'};
    const deploy=ids=>{
      battle.enemies=ids.map((id,i)=>({...row(id,100+i),hp:900,foe:true}));
      const ev=g.deploy736(battle);
      return [ev,s.road.slice(),s.adv.face&&{...s.adv.face},battle.allies.slice(),battle.pick,battle.queue.map(q=>q.uid)];
    };
    return [base,deploy(foes),deploy(foes),deploy([381,485])];
  });
}
let checks=0,plates=0;
const check=spec=>{
  const want=structuredClone(sample(A,spec)),actual=structuredClone(sample(B,spec));
  assert.deepEqual(actual,want,JSON.stringify(spec));
  if(JSON.stringify(actual).includes('"type":"plate"'))plates++;
  checks++;
};
for(const count of [0,1,3,17,18])for(const extra of [{flags:true},{zone:493},{zone:382},{away:true},{away:'loan'},{flags:true,linked:true}])check({count,...extra});
for(const auto of [true,false])for(const bench of [true,false])for(const horde of [true,false])
  for(const foes of [[6],[145],[184,289],[308,660],[716,718,448],[381,382,383]])check({count:18,auto,bench,horde,foes});
assert(plates>12);
console.log('PASS 0.6.40 giant',checks,'ownership / status / battle cases,',plates,'with automatic face changes');
