'use strict';
// Offline public clients only. The game runs its own startZone, phase shuffle,
// move selection, damage, status and counter code inside Game.sandbox. Only
// event availability/progression and the externally supplied world row are fixtures.
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const {loadOfficialBundle}=require('../scripts/audit-official569.cjs');
const {client}=require('./client673.cjs');
const dist=process.env.PCP_DIST633||path.resolve(__dirname,'../dist');
const modernFile=process.argv[2]||path.join(dist,'public-0640-app.js');
const oldFile=process.argv[3]||path.join(dist,'public-06354-app.js');
const read=name=>fs.readFileSync(path.resolve(__dirname,'../chrome',name+'.js'),'utf8');
const data=Object.fromEntries('species boss ug rewards xp live taste evo bloc moves guides mega'.split(' ').map(k=>[k,require('../chrome/data/'+k+'.json')]));
const rows=[],ctx={performance,record:r=>rows.push(r)};
ctx.self=ctx.window=ctx;
for(const f of ['combat-core569','core'])vm.runInNewContext(read(f),ctx);
// Observe the production loop without substituting combat logic or modifying
// random draws. Each record is the state immediately before a live action.
let src=read('calc');
function before(mark,hook){
  assert(src.includes(mark)&&src.indexOf(mark)===src.lastIndexOf(mark),'ambiguous observer '+mark);
  src=src.replace(mark,hook+mark);
}
before('function bossModeCfg(','Object.assign(C,{cfg:bossModeCfg,face:bossFace736,compile:compileAlly});');
before('const rawParts=new Array(K);','globalThis.selected736=team[0];');
before('const act=qArr[qi];',
  'if(qArr[qi]===K||aHp[qArr[qi]]>0)globalThis.record({run,turn,act:qArr[qi],cursor,bHp,bRage,phase,bSt,hp:Array.from(aHp.slice(0,K)),ids:faces&&order.map(i=>cfg.faces[i].bid)});');
before('ran++;totalTurns+=turn;','globalThis.record({run,end:true,bHp,won,steps,turn});');
vm.runInNewContext(src,ctx,{filename:'calc.js'});
const C=ctx.PCC,P=ctx.PCP;
C.setData(data);
const counts={battles:0,actions:0,old:0,changes:0,clipped:0,counters:0,bursts:0,burstAtChange:0,poison:0,burn:0,dotChange:0,confusion:0,forms:0,switches:0};
const revealed=new Set(),judgments=new Set(),members=new Set();
const defaultTypes=['fire','water','grass'];
const standard=[131,248,461,464,471,473];
const word=0x6d2b79f5;
function official(file,id){
  assert.equal(client(file).id,id);
  let setup=0,cursor=null;
  const random=()=>{
    if(cursor==null)return ((setup=Math.imul(1664525,setup)+1013904223)>>>0)/4294967296;
    let t=cursor=cursor+word|0;
    t=Math.imul(t^t>>>15,1|t);
    t^=t+Math.imul(t^t>>>7,61|t);
    return ((t^t>>>14)>>>0)/4294967296;
  };
  const {win:A}=loadOfficialBundle(file,{random});
  const {Game:G,LegendZones:L,WorldBoss:W}=A;
  const regions=A.STORY.REGIONS.filter(r=>r.key&&r.dex&&!r.follows);
  for(const r of regions)r.open=true;
  L.eliteOpen=L.eliteCan=()=>true;
  L.chromaStage=()=>2;
  L.state=()=>'open';
  L.over=L.shut=()=>false;
  const defaultHp=W.trioHp;
  const modern=id==='0640';
  const start=({bid=493,mode=1,ids=standard,extras=[],types=defaultTypes,hpx,auto=false,type=null,fixtureSeed},run)=>{
    if(fixtureSeed!=null)setup=fixtureSeed;
    cursor=null;
    const base=G.reset();
    const mons=[...ids,...extras].map((v,i)=>({uid:i+1,level:100,rank:5,shiny:true,xp:0,...(typeof v==='number'?{id:v}:v)}));
    base.mons=mons;
    const team=mons.slice(0,ids.length).map(m=>m.uid),best=Math.max(0,mode-1);
    const s={...base,trainer:{...base.trainer,id:1,since:2},autoSwitch:auto,
      adv:{...base.adv,unlocked:101,chapter:101,badges:[],nodes:[{type:'wild'}],node:0,gifts:{}},
      travel:{to:regions.map(r=>r.key)},under:{slots:[],n:0},mega:{g:{},s:{}},
      team,eventTeams:{['zone:'+bid]:team.slice()},elite:{[bid]:{t:best,r:{t:best}}}};
    const world={second:true,caught:true,n:1,type,types,hpx};
    if(bid===493&&modern){
      W.trio=()=>types;
      W.trioHp=()=>hpx||defaultHp({second:{}});
      W.shinyId=()=>type?A.FORMS.plateForm(type):493;
      W.newTry=()=>{};
    }
    return G.sandbox(s,()=>{
      assert.equal(A.Adventure.startZone(bid,mode),true,'zone '+bid+'/'+mode);
      s.adv.node=s.adv.nodes.findIndex(n=>n.type==='static'&&n.zone===bid);
      assert(s.adv.node>=0);
      const entry=A.Adventure.step();
      const b=s.adv.battle,e=b.enemies[0];
      assert.equal(b.kind,'static');
      const snapshot=P.slim(s,{client640:modern,client641:A.CONFIG.VERSION==='0.6.41'});
      const active=team.map(u=>snapshot.mons.find(m=>String(m.u)===String(u)));
      if(modern&&bid===493){
        if(e.trio){
          const live=Array.from(e.trio,i=>G.DEX[i].types[0]);
          assert.deepEqual(Array.from(snapshot.world736.live),live);
          assert.deepEqual([...live].sort(),[...types].sort());
          world.live=live;
          revealed.add(live.map(t=>types.indexOf(t)).join(''));
          assert.equal(entry.filter(x=>x.type==='morph').length,1);
        }
        snapshot.world736=world;
      }
      function config(snap){
        C.setTiers(snap);
        const valid=C.setBattleMode(bid,Math.min(mode,5),mode===6);
        if(modern||bid!==493)assert.equal(valid,true);
        else assert.equal(valid,false,'old world row has no selectable elite preview');
        const sh=C.shinyCtx(snap),cfg=C.cfg(bid,C.bossIdx(bid),active,null,sh);
        assert.equal(cfg.bMaxHp,G.maxHp(e),bid+'/'+mode+' max HP');
        assert(Math.abs(cfg.hpP-b.hpPower)<1e-12,bid+'/'+mode+' HP factor');
        assert(Math.abs(cfg.pwr-b.power)<1e-12,bid+'/'+mode+' damage factor');
        return {cfg,sh};
      }
      const {cfg,sh}=config(snapshot);
      return run({A,G,s,b,e,snapshot,active,cfg,sh,config});
    });
  };
  // For a single foe, the game's pick still consumes a targeting draw before
  // an ally attack. The planner has no need to sample that choice. Replay
  // each action from its exact combat cursor, accounting for that one draw.
  function action(row,n){
    cursor=row.cursor-(row.act<n?word:0);
    return A.Adventure.step();
  }
  return {start,action,modern};
}
function sample(bid,active,sh,seed,n=1){
  rows.length=0;
  const result=C.bossWin(bid,active,sh,n,{trialSeed:seed,lossSteps667:true});
  assert(!result.invalid&&rows.length>0,'expected a fresh simulation');
  return result;
}
function replay(game,args,seed){
  const {bid=493,mode=1}=args;
  game.start(args,({G,s,b,e,active,cfg,sh})=>{
    const label=bid+'/'+mode+' seed '+seed;
    const allies=s.team.map(i=>G.getMon(i)),n=allies.length;
    assert.deepEqual(Array.from(b.allies),Array.from(s.team));
    assert.equal(new Set([...allies,e].map(x=>G.statsOf(x).spe)).size,n+1,'fixture requires distinct speeds');
    const r=sample(bid,active,sh,seed);
    const status=['','burn','poison','sleep','freeze','paralysis'];
    let done=false;
    for(let i=0;i<rows.length-1;i++){
      const before=rows[i],next=rows[i+1],where=label+' step '+i;
      assert(!done&&!before.end,where);
      assert.equal(before.bHp,e.hp,where+' boss HP');
      assert.equal(before.bRage,e.rage,where+' rage');
      assert.equal(before.phase,e.ph||0,where+' phase');
      assert.equal(status[before.bSt],e.status||'',where+' status');
      assert.deepEqual(Array.from(before.hp),Array.from(allies,m=>G.curHp(m)),where+' party HP');
      if(e.trio){
        assert.deepEqual(Array.from(before.ids),Array.from(e.trio),where+' live order');
        assert.equal(cfg.faces[e.ph].bid,e.id,where+' face');
      }
      const face=e.id,ph=e.ph||0,oldHp=e.hp;
      const events=game.action(before,n);
      const attack=events.find(x=>x.type==='attack');
      if(attack)assert.equal(attack.uid,before.act===n?e.uid:allies[before.act].uid,where+' actor');
      const rage=events.find(x=>x.type==='rage');
      if(rage){
        assert.equal(rage.id,face,where+' pre-morph counter');
        if(rage.full)counts.bursts++;
        else counts.counters++;
        const alive=before.hp.filter(h=>h>0).length;
        members.add(alive);
        assert.equal(rage.rage,Math.min(8,before.bRage+6/alive),where+' rage increment');
      }
      if(e.trio)for(const x of events.filter(x=>x.rage&&x.cast)){
        const key=cfg.faces[ph].burstKey;
        assert.equal(x.cast.key,key,where+' Judgment');
        judgments.add(key);
      }
      const tick=events.find(x=>x.type==='status'&&x.side==='enemy'&&x.what==='hurt');
      if(tick){
        if(tick.status==='burn'||tick.status==='poison'){
          counts[tick.status]++;
          assert.equal(tick.damage,Math.max(1,Math.floor(cfg.bMaxHp/cfg.hurtDiv)),where+' status damage');
        }else if(tick.status==='confusion')counts.confusion++;
      }
      if(e.ph>ph){
        counts.changes++;
        assert.equal(e.ph,ph+1,where);
        assert.equal(e.hp,cfg.limits[ph],where+' protected HP');
        assert.equal(events.at(-1).type,'morph',where+' last event');
        assert.equal(events.at(-1).from,face,where);
        assert.equal(events.at(-1).to,e.id,where);
        if(tick)counts.dotChange++;
        if(rage?.full)counts.burstAtChange++;
        if((tick?.damage||attack?.damage||0)>oldHp-e.hp)counts.clipped++;
      }
      counts.actions++;
      assert.equal(e.hp,next.bHp,where+' after action');
      done=s.adv.battle!==b;
      assert.equal(done,!!next.end,where+' end');
      if(done){
        assert.equal(next.won,Number(events.some(x=>x.type==='victory'||x.type==='eliteWin')),where+' outcome');
        assert.equal(r.win,next.won);
        assert.equal(next.steps,i+1);
      }
    }
    assert(done,label);
    if(!game.modern)counts.old++;
    counts.battles++;
  });
}
const game=official(modernFile,'0640');
const teams=[standard,[110,169,197,229,317,609],[106,112,135,143,214,609],[130,149,248,376,445,635],[131,143,212,230,317,609]];
const groups=[defaultTypes,['steel','fairy','ghost'],['poison','ground','dragon'],['fighting','bug','normal'],['ice','psychic','dark'],['rock','electric','flying']];
let seed=2000;
for(const ids of teams)for(const types of groups)for(let mode=1;mode<=6;mode++)replay(game,{ids,types,mode},++seed);
replay(game,{mode:0},++seed);
for(const hpx of [[.5,.6],[.5,.6,.8,.9]])for(const mode of [1,5,6])replay(game,{mode,hpx},++seed);
// Compare the six possible hidden encounter orders to a revealed in-battle
// order, with the same three types, the same team and the same difficulty.
game.start({mode:5,hpx:[2,3,1.3,1.5]},({active,snapshot,config,e})=>{
  const orders=[];
  for(const live of [null,snapshot.world736.live]){
    const snap={...snapshot,world736:{...snapshot.world736,live}};
    const {sh,cfg}=config(snap);
    assert.equal(!!cfg.live,!!live);
    sample(493,active,sh,++seed,12);
    const starts=rows.filter(r=>r.turn===1&&r.act!=null&&r.bHp===cfg.bMaxHp);
    const order=Array.from({length:12},(_,i)=>Array.from(starts.find(r=>r.run===i).ids).join(','));
    if(live)assert(order.every(x=>x===e.trio.join(',')));
    else{
      assert.equal(new Set(order.slice(0,6)).size,6);
      assert.deepEqual(order.slice(0,6),order.slice(6));
      orders.push(...order);
    }
  }
  assert(orders.includes(e.trio.join(',')));
});
for(const type of ['fire','ghost','fairy'])for(const mode of [1,5,6])
  replay(game,{mode,types:null,type},++seed);

// The score is verified through the face actually chosen at battle entry.
// The other colour can add to mastery but cannot replace the active colour.
const forms=[493,...Array.from({length:17},(_,i)=>49301+i)];
const scenarios=[
  forms.slice(1),
  forms.slice(1).map(id=>({id,shiny:false})),
  forms.slice(1).map((id,i)=>({id,level:90+i%11,rank:i%6})),
  forms.slice(1).map((id,i)=>({id,shiny:i%2===0})),
  forms.slice(1,5),
  []
];
for(const extras of scenarios)for(const shiny of [false,true]){
  const ids=[{id:493,shiny},143,212,230,317,609];
  for(const bid of [144,145,146,150,249,250,382,383,384,483,484,487,488,491,643,644,646,649,716,717,718])for(const mode of [0,1,5,6]){
    const label='face '+bid+'/'+mode+' '+extras.length+' '+Number(shiny);
    game.start({bid,mode,ids,extras,auto:!!(counts.forms%2)},({G,active,cfg,sh,snapshot})=>{
      const input=active[0],picked=C.face(input,sh,cfg),ally=C.compile(picked,sh,cfg);
      const actual=G.teamMons().find(x=>G.isArceus(x.id));
      assert.equal(snapshot.god736.count,G.godForms(),label+' mastery count');
      assert.equal(snapshot.god736.bonus,G.godStat(actual),label+' bonus');
      assert.equal(+picked.u,actual.uid,label+' identity');
      assert.equal(picked.i,actual.id,label+' species');
      assert.equal(!!picked.s,shiny,label+' colour');
      assert.equal(ally.maxHp,G.maxHp(actual),label+' HP');
      assert.deepEqual({...ally.aStats},{...G.statsOf(actual)},label+' stats');
      ctx.selected736=null;
      sample(bid,active,sh,30000+counts.forms);
      assert.equal(+ctx.selected736.u,actual.uid,label+' face in engine');
      assert.equal(active[0],input,label+' unchanged caller team');
      counts.forms++;
      if(+picked.u!==+input.u)counts.switches++;
    });
  }
}
const old=official(oldFile,'06354');
for(const bid of [144,716])for(const mode of [0,1,5,6])replay(old,{bid,mode},894+mode);
replay(old,{bid:493,mode:0},894);
replay(game,{mode:1,hpx:[.45,.7,.85,.95]},++seed);
// Regression: turn 17, one ally has 2 HP and Arceus has 48 HP. The last
// knockout ends the battle before a 125 HP poison tick could reverse it.
const poisonCase={mode:5,fixtureSeed:3,hpx:[.8,.95,1,1],ids:teams[1]};
replay(game,poisonCase,-1516944442);
// Preserve the precise damage boundary as a second case after the 4% cut.
if(client(modernFile).version==='0.6.41')
  replay(game,{...poisonCase,hpx:[.8,.95,1,1/.96]},-1516944442);
assert.equal(rows.at(-2).bSt,2);
assert.equal(rows.at(-2).hp.reduce((a,b)=>a+b),2);
assert.equal(rows.at(-1).bHp,48);
assert.equal(rows.at(-1).won,0);
assert.equal(revealed.size,6);
assert.equal(judgments.size,18);
assert.equal(members.size,6);
for(const key of ['changes','clipped','counters','bursts','burstAtChange','poison','burn','dotChange','confusion','switches'])assert(counts[key]>0,key);
assert.equal(counts.forms,1008);
assert.equal(counts.old,9);
console.log('PASS ARC736 official',JSON.stringify({...counts,orders:revealed.size,judgments:judgments.size}));
