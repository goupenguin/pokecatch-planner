'use strict';
// Local public clients only. Expose the original selectors inside the test VM.
// No application state, profile, game storage, fetches or player identifiers.
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const {client}=require('./client673.cjs'),{loadOfficialBundle}=require('../scripts/audit-official569.cjs');
const folder=process.argv[2]||process.env.PCP_DIST633;
if(!folder){console.log('SKIP MOVES736 requires public-06354-app.js and public-0640-app.js');process.exit(0)}
function official(id){
  const file=path.join(folder,'public-'+id+'-app.js');
  const build=client(file),first=build.hash.startsWith('89f6c77a6f');
  assert.equal(build.id,id);
  // Only expose selectors from a hash-pinned public bundle. Keep their
  // native aliases together so renamed symbols cannot select an old harness.
  const selectors={
    '0.6.41':'Kn:Qn,Zn:ln,ys:as,Tt:Do,ya:wa,ro:qs,Vn:En,ao:Gs,Bt:bt',
    '0.6.42':'Kn:rs,Zn:nn,ys:jn,Tt:fo,ya:Ns,ro:xo,Vn:hr,ao:Xr,Bt:ca',
    '0.6.421':'Kn:us,Zn:Ua,ys:jn,Tt:ko,ya:Is,ro:yo,Vn:gr,ao:Hr,Bt:wa',
    '0.6.401':'Kn:Xn,Zn:_n,ys:fs,Tt:zo,ya:ba,ro:Qs,Vn:qn,ao:Bs,Bt:zt',
    '0.6.40':first?'Kn,Zn,ys,Tt,ya,ro,Vn,ao,Bt':'Kn,Zn,ys,Tt,ya:ga,ro,Vn,ao,Bt',
    '0.6.354':'Kn:Fs,Tt:co,ro:fo,Vn:zr,ao:Gr,Bt:Nt'
  };
  const functions=selectors[build.version];
  assert.ok(functions,'missing move selectors for '+build.version);
  return loadOfficialBundle(file,{instrument(src){
    const marker=src.match(/offline:[\w$]+,zonePool/)[0];
    assert.equal(src.split(marker).length,2);
    return src.replace(marker,()=>'test736:{'+functions+'},'+marker);
  }}).win;
}
const read=f=>fs.readFileSync(path.join(__dirname,'../chrome',f),'utf8');
const box=vm.createContext({console,performance,structuredClone,CustomEvent,postMessage(){},onmessage:null});
box.self=box.window=box;
const run=(f,src=read(f))=>vm.runInContext(src,box,{filename:f});
box.importScripts=(...files)=>files.forEach(f=>run(f));
run('combat-core569.js');run('core.js');
const internals='D,ENG_SM,ENG_SZ,storyPairSpec,storyStrike,storyReset,storyAHpBuf,storyFHpBuf,storyStatus,storyAge,liveMove736,engCounterMove,engBurstMove,specialBase736,buildBossBurstPool,selectBurst736,bossDoBurst571,ebBurst571,ebCur571,bossU32_571';
run('calc.js',read('calc.js').replace('G.PCC=C;',()=> 'G.test736={'+internals+'};G.PCC=C;'));
run('giant-engine.js',read('giant-engine.js')+'\n;self.replay736=giantEngine;');
const {test736:T,PCC:C,PCPCombatCore569:M,replay736:replay}=box;
const data=Object.fromEntries(['moves','bloc','species','boss','taste','story','evo'].map(k=>[k,JSON.parse(read('data/'+k+'.json'))]));
C.setData(data);
const old=official('06354'),next=official('0640'),ids=Object.keys(next.Game.DEX),asJSON=JSON.stringify;
assert.equal(ids.length,910);
assert.equal(ids.filter(i=>asJSON(old.Game.DEX[i].learnAll)!==asJSON(next.Game.DEX[i].learnAll)).length,41);
const states=[undefined,'burn','poison','sleep','freeze','paralysis'];
function tables(a){
  const modern=a===next,g=a.Game;
  C.setTiers({client640:modern});replay.client640=modern;
  M.applyMoves736(replay);
  const t=T.D.moves;
  assert.equal(t===data.moves,!modern);
  assert.equal(M.applyMoves736(replay),false);
  const skills=box.PCP.skillsFor736(),search=box.PCP.searchHelper679(data,modern);
  assert.equal(search.matchMon(716,'大地掌控').hint,modern?'Lv.65 大地掌控':'');
  assert.equal(search.matchMon(500,'高温重压').hint,modern?'Lv.57 高温重压':'');
  assert.equal(search.matchMon(184,'hydro-pump').ok,!modern);
  assert.equal(search.matchMon(308,'psychic').ok,!modern);
  assert.equal(search.matchMon(491,'暗黑洞').hint,'Lv.28 暗黑洞');
  assert.equal(!!box.PCP.plan98({i:716,l:64}).moves.find(m=>m.key==='geomancy'),false);
  assert.equal(!!box.PCP.plan98({i:716,l:65}).moves.find(m=>m.key==='geomancy'),modern);
  const attackKeys=new Set(t.mv.map(x=>x[0]));
  const statusIndex=new Map(T.ENG_SZ.map(([key],i)=>[key,i]));
  for(const id of ids){
    const all=g.DEX[id].learnAll,row=t.learn[id],actual=[];
    for(let i=0;i<row.length;i+=2)actual.push([row[i],t.mv[row[i+1]][0]]);
    assert.equal(asJSON(actual),asJSON(all.filter(([,key])=>g.movePower(key)>0).map(([lv,key])=>[lv,key])),id+' attack table');
    assert.equal(asJSON(replay.Game.DEX[id].learnAll),asJSON(all),id+' replay');
    const statusRows=all.filter(([,key])=>statusIndex.has(key)).flatMap(([lv,key])=>[lv,statusIndex.get(key)]);
    assert.equal(asJSON(T.ENG_SM[id]||[]),asJSON(statusRows),id+' status');
    const guide=skills.rows[id][1],learned=[];
    for(let i=0;i<guide.length;i+=2){
      const key=skills.dict[guide[i+1]][0];
      if(attackKeys.has(key))learned.push([guide[i],key]);
    }
    assert.equal(asJSON(learned),asJSON(actual),id+' guide');
    if(modern)for(const move of box.PCP.plan98({i:+id,l:100}).moves)if(M.dynamic736(move.key)){
      assert.equal(move.optional,'',id+' HP-dependent move');
    }
  }
  for(const [key,type,cat,pow,acc,ban] of t.mv){
    assert.equal(g.movePower(key),pow,key+' power');
    assert.equal(g.moveAcc(key),acc,key+' acc');
    assert.equal(a.MOVES[key].type,type,key+' type');
    assert.equal(a.MOVES[key].cat,cat,key+' cat');
    assert.equal(a.CONFIG.MOVE_BLACKLIST.includes(key),!!ban,key+' banned');
    assert.equal(replay.Game.movePower(key),pow,key+' replay power');
  }
}
for(const a of [old,next,old,next])tables(a);
console.log('PASS MOVES736 both directions, 910 forms, 41 changed learnsets, 11 conditional attacks');
const dynamic=[...Object.keys(next.CONFIG.POWER_IF),...Object.keys(next.CONFIG.POWER_HP)];
assert.equal(dynamic.length,11);
function verifyPower(){
  const G=next.Game,O=next.Adventure.test736;
  G.sandbox(G.freshState(),()=>{
    const a=G.makeMon(184,100,{shiny:false}),b=G.makeMon(493,100,{shiny:false}),am=G.maxHp(a),bm=G.maxHp(b);
    let count=0;
    for(const k of dynamic)for(let s=0;s<6;s++)for(let t=0;t<6;t++)for(let n=0;n<=48;n++){
      a.status=states[s];b.status=states[t];a.hp=Math.ceil(am*n/48);b.hp=Math.floor(bm*(48-n)/48);
      const pow=G.movePower(k);
      assert.equal(M.power736(k,s,t,a.hp,am,b.hp,bm,pow),O.Zn(k,a,b),k+' damage');
      assert.equal(M.power736(k,a.status,b.status,a.hp,am,b.hp,bm,pow,true),O.ys(k,a,b),k+' selection');
      count++;
    }
    for(const key of ['wake-up-slap','smelling-salts'])for(const status of states){
      const target={...b,hp:2,status,bit:1,lost:1,stCap:2,rageMax:8},hit={move:{key},damage:1};
      O.ya(hit,target);
      assert.equal(!!hit.cured,M.cure736(key,status),key+' cure');
      if(hit.cured)assert.equal(target.lockCd,status==='sleep'?3:undefined);
    }
    console.log('PASS MOVES736 status and HP combinations',count);
  });
}
verifyPower();
const replaySelectors=M.battleMoves590(replay,(m,key)=>{
  const effect=replay.CONFIG.STATUS_FX.STAT[m.status];
  return effect?.[0]===key?effect[1]:1;
},false);
function verifyBattle(a){
  const modern=a===next,G=a.Game,O=a.Adventure.test736;
  C.setTiers({client640:modern});
  replay.client640=modern;M.applyMoves736(replay);
  const noon=Date.parse('2026-12-30T12:00:00+08:00');
  G.setClock(noon);replay.Game.setClock(noon);
  replay.Game.sandbox(replay.Game.freshState(),()=>G.sandbox(G.freshState(),()=>{
    const make=id=>G.makeMon(+id,100,{shiny:false});
    const unit=m=>({...G.statsOf(m),i:m.id,l:100,types:G.DEX[m.id].types,hp:G.maxHp(m)});
    const foes=[6,94,132,184,289,308,445,493,660,716,73081].map(make);
    let count=0,ko=0,live=0,areas=0,special=0,unpruned=0,retained=0;
    const selected=new Set();
    for(const id of ids){
      if(!G.DEX[id].learnAll.some(([,k])=>M.dynamic736(k))&&![6,184,308,498,660,716].includes(+id))continue;
      const m=make(id),u=unit(m);
      for(let j=0;j<foes.length;j++){
        const b=foes[j],v=unit(b),pair=T.storyPairSpec(u,v,false);
        for(const [s,t,hp,h] of [[0,0,1,1],[1,2,.02,.7],[2,3,.5,.5],[5,5,.2,.1],[0,4,.07,.002]]){
          m.status=states[s];b.status=states[t];
          m.hp=Math.ceil(u.hp*hp);b.hp=Math.ceil(v.hp*h);
          const pick=O.Kn(m,b),kill=O.Tt({},m,b,true)?.mv;
          const label=[modern,id,b.id,s,t,m.hp,b.hp].join('/');
          let normal,finish;
          if(pair.live){
            unpruned+=G.attacksOf(m).length;retained+=pair.live.best.length;
            normal=T.liveMove736(pair.live,s,t,m.hp,b.hp,0);
            const turn=T.liveMove736(pair.live,s,t,m.hp,b.hp,1);
            finish=turn.ko736?turn:null;live++;
          }else{
            const idx=(s===1?3:s===2?6:0)+(t===3?1:t===4?2:0);
            const spec=idx?T.storyPairSpec(u,v,false,idx):pair;
            normal=spec.mv;finish=spec.lethal.find(f=>f.minDmg>=b.hp)?.sp;
          }
          assert.equal(normal.key,pick.key,'move '+label);
          assert.equal(finish?.key,kill?.key,'guaranteed KO '+label);
          const cached=replaySelectors.best(m,b,null);
          if(!pick.typeless)assert.equal(cached?.key,pick.key,'replay move '+label);
          assert.equal(replaySelectors.finish(m,b,null,true,1,b.hp)?.mv?.key,kill?.key,'replay KO '+label);
          if(kill)ko++;
          if(M.dynamic736(normal.key)&&modern)selected.add(normal.key);
          if(!normal.mhKind){
            const damage=O.ro(m,b,pick,normal.eff,false,.925);
            assert.equal(Math.max(1,Math.floor(normal.base*.925)),damage,'damage '+label);
          }
          count++;
          if(j>2)continue;
          const args=[m.id,100,u,u.types,v,v.types,100,null,false,null],mask=[s===1,s===2,t===3,t===4];
          for(const zone of [false,true]){
            let counter=T.engCounterMove(...args,zone,null,...mask);
            if(counter.counter736)counter=counter.counter736[counter.counter736[0].key===normal.key?1:0];
            const want=zone?O.ao(m,b):O.Vn(m,b);
            assert.equal(counter.key,want.key,'counter '+label);
            if(counter.conditional736){
              const base=T.specialBase736(counter,s,t,m.hp,u.hp,b.hp,v.hp);
              assert.equal(Math.max(1,Math.floor(base*.925)),O.ro(m,b,want,counter.eff,false,.925),'counter damage '+label);
              special++;
            }
          }
        }
      }
      const group=foes.slice(0,4),allies=group.map(b=>({aStats:G.statsOf(b),lv:100,aTy:G.DEX[b.id].types,maxHp:G.maxHp(b)}));
      const pool=T.buildBossBurstPool({bid:m.id,bLv:100,bTy:u.types,bStats:u},allies);
      if(!pool)continue;
      for(const [s,t,p] of [[0,0,1],[1,2,.02],[2,3,.5],[5,5,.25]]){
        m.status=states[s];m.hp=Math.ceil(u.hp*p);
        group.forEach((b,j)=>{b.hp=Math.floor(allies[j].maxHp*(j+1)/4);b.status=states[t]});
        const want=O.Kn(m,group);
        const burst=T.selectBurst736(allies,4,pool,[0,1,2,3],4,s===1||s===2?s:0,group.map(b=>b.hp),group.map(()=>t),s,m.hp,u.hp);
        assert.equal(burst.specs[0].key,want.key,'area '+id+'/'+s+'/'+t);
        areas++;
      }
    }
    assert.ok(ko>0&&areas>0);
    if(modern){
      assert.ok(live>0&&special>0);
      assert.ok(retained<=.8*unpruned);
      console.log('PASS MOVES736 normal attack candidates before/after exact pruning',unpruned,retained);
    }
    else assert.equal(live,0);
    console.log('PASS MOVES736',modern?'0.6.40':'0.6.354',{count,ko,live,areas,special,selected:selected.size});
  }));
  G.setClock(null);replay.Game.setClock(null);
}
verifyBattle(old);verifyBattle(next);
// Isolate each conditional attack by banning the others through the same
// per-monster setting as the official game. Run the actual story strike.
const G=next.Game,O=next.Adventure.test736;
G.sandbox(G.freshState(),()=>{
  const make=id=>G.makeMon(+id,100,{shiny:false});
  const unit=m=>({...G.statsOf(m),i:m.id,l:100,types:G.DEX[m.id].types,hp:G.maxHp(m),ban:m.ban});
  for(const key of dynamic){
    const m=make(ids.find(id=>G.DEX[id].learnAll.some(([,k])=>k===key))),b=make(445);
    m.ban=G.DEX[m.id].learnAll.map(([,k])=>k).filter(k=>k!==key);
    const u=unit(m),v=unit(b),pair=T.storyPairSpec(u,v,false);
    assert.ok(pair.live,key);
    for(const miss of [false,true]){
      T.storyReset([u],[v]);
      const status=key==='wake-up-slap'?3:key==='smelling-salts'?5:2;
      m.status='burn';b.status=states[status];
      m.hp=T.storyAHpBuf[0]=Math.floor(u.hp/32);
      b.hp=T.storyFHpBuf[0]=Math.floor(v.hp/2);
      T.storyStatus[0]=1;T.storyStatus[8]=status;T.storyAge[8]=2;
      const move=O.Kn(m,b);
      assert.equal(move.key,key);
      const damage=miss&&move.acc<100?0:O.ro(m,b,move,O.Bt(move.type,v.types),false,.85+.15*(miss?.999:.5));
      T.storyStrike(pair,0,8,T.storyFHpBuf,()=>miss?.999:.5,0);
      assert.equal(T.storyFHpBuf[0],b.hp-damage,key+' story damage');
      b.hp-=damage;
      O.ya({move,damage},b);
      assert.equal(T.storyStatus[8],states.indexOf(b.status),key+' story status');
      if(!b.status)assert.equal(T.storyAge[8],0);
    }
  }
  // Force the actual burst roll to hit via the native pity bit. Check that
  // a living target is cured and that an immune fixed move uses live Kn.
  for(const [key,id,status] of [['wake-up-slap',35,3],['smelling-salts',296,5],['earthquake',383,0]]){
    const m=make(id),b=make(status?445:6),u=unit(m),v=unit(b);
    m.hp=Math.floor(u.hp/32);b.status=states[status];
    const fixed=T.engBurstMove(id,100,u,u.types,v,v.types,100,null,false,null,key,false,false,status===3,false);
    const liveB736=T.storyPairSpec(u,v,false).live;
    const ally={maxHp:v.hp,bBst:status===3?[null,fixed]:[fixed],liveB736};
    const hp=[v.hp],st=[status],bit=[2],slp=[2],seed=736;
    T.ebBurst571.set([seed,1,0,1,status===5?1:0]);
    T.bossDoBurst571([ally],1,null,[0],1,0,1,hp,st,0,m.hp,u.hp,bit,slp);
    const move=status?O.Vn(m,b,key):O.Kn(m,b);
    assert.equal(!!fixed.fallback736,!status);
    // Match the calculator's trial rolls. Official awayDice belongs to a
    // different mode, so compare the attack with identical crit and spread.
    T.ebCur571[0]=seed;
    const roll=()=>T.bossU32_571()/4294967296,crit=roll()<next.CONFIG.CRIT_CHANCE;
    const d=O.ro(m,b,move,O.Bt(move.type,v.types),crit,.85+roll()*.15);
    assert.equal(hp[0],v.hp-d,key+' burst damage');
    if(status)assert.equal(st[0]+bit[0]+slp[0]+T.ebBurst571[4],0,key+' burst cure');
  }
});
console.log('PASS MOVES736 11 isolated story moves, misses, two burst cures and fixed-move immunity');
