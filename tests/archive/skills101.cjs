// node src/skills101.cjs rebuild <empty scratch directory>  (offline; run after build-skills98)
const fs=require('fs'),assert=require('node:assert/strict');
global.self=global;
require('./core');require('./calc');require('./compute');require('./tower');
const d=Object.fromEntries(['species','ug','boss','xp','taste','evo','live','bloc','moves','guides'].map(n=>[n,require('./data/'+n+'.json')]));
PCJ.setData(d);PCC.setTiers(null);
const ids=[...new Set([...d.boss.bosses,...PCJ.bossJobs(d.guides).map(x=>x.bid)])].sort((a,b)=>a-b);
const cases99=ids.map(bid=>({bid,elite:PCC.setBattleMode(bid,5,true)}));
const species=d.species.sp,types=i=>d.bloc.sp[i][1],stats=i=>d.bloc.sp[i][0],all=Object.keys(species).map(Number),sh={bonus:()=>.14};
const member=i=>({i,u:String(i),l:100,s:true,r:5,b:[]});
const pool=all.filter(i=>stats(i).reduce((a,b)=>a+b,0)>=490);
const dex=PCP.skills98,choices=i=>dex.rows[i][2].map(j=>dex.dict[j][0]);
const strength=(i,bid)=>{
 const eff=(a,b)=>Math.max(...types(a).map(t=>types(b).reduce((v,u)=>v*(d.bloc.tc[t]?.[u]??1),1)));
 const [hp,a,b,c,e]=stats(i);return Math.max(a,c)*Math.sqrt(hp*(b+e))*eff(i,bid)/Math.sqrt(.5+eff(bid,i));
};
const teamFor=(bid,lead)=>{
 const t=lead?[member(lead)]:[];
 for(const i of [...pool].sort((a,b)=>strength(b,bid)-strength(a,bid))){
  if(i!==lead&&PCC.canAdd(t,member(i),PCC.BOSSRULE.elite))t.push(member(i));
  if(t.length===6)break;
 }
 assert.equal(t.length,6);return t;
};
const teams=new Map(ids.map(bid=>[bid,teamFor(bid)]));
// Offline training only. Preserve a damaging move of each original type.
const engine=fs.readFileSync(__dirname+'/calc.js','utf8');
const effects=JSON.parse(engine.match(/const ENG_SD=(.*?);/)[1]);
const prior=i=>dex.enabled.includes(i)?choices(i):[];
const attack=i=>[...new Set(d.moves.learn[i].filter((_,j)=>j%2))].map(ix=>d.moves.mv[ix]);
const status=i=>[...new Set(dex.rows[i][1].filter((ix,j)=>j%2&&ix>=d.moves.mv.length).map(ix=>dex.dict[ix][0]))];
const key=b=>[...b].sort().join(',');
function options(i){
 const a=attack(i),s=status(i),out=new Set([key(prior(i)),'']);
 for(let mask=1;mask<2**s.length;mask++)out.add(key(s.filter((_,j)=>mask>>j&1)));
 // Compare suppressing a secondary effect and forcing it instead of a stronger hit.
 for(const m of a){
  if(!effects[m[0]])continue;
  const same=a.filter(x=>x!==m&&x[1]===m[1]);
  if(!same.length)continue;
  const alt=same.filter(x=>!effects[x[0]]&&x[2]===m[2]&&x[3]>m[3]);
  if(same.some(x=>x[2]===m[2]&&x[3]>=m[3]*.72&&!effects[x[0]]))out.add(key([...prior(i),m[0]]));
  if(alt.length&&alt.every(x=>m[3]>=x[3]*.7)&&effects[m[0]][1]>=30)out.add(key([...prior(i),...alt.map(x=>x[0])]));
 }
 return [...out].map(x=>x?x.split(','):[]);
}
const league=cases99.filter(x=>x.elite).map(x=>x.bid);
let samples=0;
function train(i){
 const opts=options(i);if(opts.length===1)return;
 const foes=league.slice().sort((a,b)=>strength(i,b)-strength(i,a)).slice(0,4);
 const teams=foes.map(bid=>teamFor(bid,i).map(m=>({...m,b:prior(m.i)})));
 function run(b,n,seed){
  return teams.map((t,j)=>{
   const r=PCC.bossWin(foes[j],[{...t[0],b},...t.slice(1)],sh,n,{trialSeed:seed+foes[j]});
   assert.equal(r.trial?.n,n);samples+=n;return r.win;
  })
 }
 const avg=a=>a.reduce((v,x)=>v+x,0)/a.length;
 const scores=opts.map(b=>avg(run(b,64,317)));
 const win=opts[scores.indexOf(Math.max(...scores))];
 if(Math.max(...scores)<scores[0]+.02)return;
 for(const seed of [5013,82219]){
  const base=run(opts[0],256,seed),next=run(win,256,seed);
  if(avg(next)-avg(base)<.01||next.some((v,j)=>v<base[j]-.035))return;
 }
 return win;
}
if(process.argv[2]==='train'){
 const changes={};
 for(const i of all)if(i%4===+process.argv[3]){const win=train(i);if(win)changes[i]=win}
 console.log(JSON.stringify({samples,changes}));process.exit();
}
const profiles=[null,{up:{atk:25},h:'spa'},{up:{spa:25},h:'atk'}];
if(process.argv[2]==='scan'){
 // Expose the shipped two attack selectors only in this offline process.
 eval(engine.replace('function compileAlly(',`
 C.scan101=(m,foes)=>{
   const used=new Set(),hits={},A=engStatsOf(m.i,100,1.15**5,m,{}),ty=D.bloc.sp[m.i][1];
   const check=(B,bt,w,night,rt,index)=>{
    const a=Math.floor(index/3),b=index%3;
    const main=engBestMove(m.i,100,m.b,A,ty,B,bt,100,w,night,rt,a===1,a===2,b===1,b===2).key;used.add(main);hits[main]=(hits[main]||0)+1;
    for(const f of engLethalMoves(m.i,100,m.b,A,ty,B,bt,100,w,night,rt,1,index))used.add(f.sp.key);
   };
   for(const id of foes)check(engStatsOf(id,100,1.15**5,null,null),D.bloc.sp[id][1],null,false,null,0);
   return {used,hits};
 };
 C.scanBoss101=(m,bid,sh)=>{
  const cfg=bossModeCfg(bid,C.bossIdx(bid),[m],null,sh),al=compileAlly(m,sh,cfg),used=new Set(al.aBest.map(v=>v.key));
  for(let j=0;j<9;j++)for(const f of engLethalMoves(m.i,100,m.b,al.aStats,al.aTy,cfg.bStats,cfg.bTy,100,cfg.weather,cfg.night,cfg.raidTypes,1,j))used.add(f.sp.key);
  return {used,normal:al.aBest[0].key,finish:engLethalMoves(m.i,100,m.b,al.aStats,al.aTy,cfg.bStats,cfg.bTy,100,cfg.weather,cfg.night,cfg.raidTypes,1,0).map(x=>x.sp.key)};
 };
 function compileAlly(`));
 PCC.setData(d);PCC.setTiers(null);for(const bid of ids)PCC.setBattleMode(bid,5,true);
 const changes=JSON.parse(fs.readFileSync(process.argv[4])),rows={};
 for(const i of all){
  if(i%4!==+process.argv[3]||i===132)continue;
  const b=changes[i]||prior(i),moves=attack(i).filter(x=>!b.includes(x[0]));
  rows[i]=profiles.map(taste=>{
   const m={...member(i),s:false,taste,b},{used,hits}=PCC.scan101(m,all),main=new Set();
   for(const bid of ids){
    const q=PCC.scanBoss101(m,bid,sh);main.add(q.normal);
    for(const k of q.finish)main.add(k);
    for(const k of q.used)used.add(k);
   }
   const spare=[],rare=[];
   for(const x of moves){
    const ix=d.moves.mv.indexOf(x),k=x[0];
    if(effects[k]||main.has(k))continue;
    if(!used.has(k))spare.push(ix);
    else if((hits[k]||0)<=all.length*.01&&moves.some(y=>y[1]===x[1]&&y[2]!==x[2]&&main.has(y[0])||y[1]===x[1]&&y[2]!==x[2]&&y[3]>=x[3]&&used.has(y[0])))rare.push(ix);
   }
   if(spare.length+rare.length>=moves.length)return [[],[]];
   return [spare,rare];
  });
 }
 console.log(JSON.stringify(rows));process.exit();
}
if(process.argv[2]==='validate'){
 const changes=JSON.parse(fs.readFileSync(process.argv[4]));
 for(const [id,b] of Object.entries(changes)){
  const i=+id;if(i%4!==+process.argv[3])continue;
  const foes=league.slice().sort((a,b)=>strength(i,b)-strength(i,a)).slice(0,4);
  const test=foes.map(bid=>{
    const t=teamFor(bid,i).map(m=>({...m,b:prior(m.i)}));
    return [prior(i),b].map(b=>PCC.bossWin(bid,[{...t[0],b},...t.slice(1)],sh,1024,{trialSeed:145532+bid}).win);
  });
  const t=teamFor(foes[0],i).map(m=>({...m,b:prior(m.i)}));
  const tower=[0,0];
  for(let s=0;s<16;s++)[prior(i),b].forEach((b,j)=>{
   const mons=[{...t[0],b},...t.slice(1)];
   tower[j]+=PCT.run({mons,lastTick:Date.parse('2026-12-15T04:00Z')},s%2?'2026-12-14':'2026-12-07',987+s).floor;
  });
  const diff=test.map(([a,b])=>b-a),gain=diff.reduce((a,b)=>a+b,0)/4;
  const ok=gain>=.01&&Math.min(...diff)>=-.025&&tower[1]>=tower[0];
  console.log(JSON.stringify({i,name:species[i].n,b,gain,tower,ok,foes,test}));
 }
 process.exit();
}
if(process.argv[2]==='merge'){
 const path=require('path'),dir=process.argv[3],load=(name)=>fs.readFileSync(path.join(dir,name),'utf8').trim();
 const val=[0,1,2,3].flatMap(j=>load('val101-'+j).split('\n').filter(Boolean).map(x=>JSON.parse(x)));
 const changes=Object.fromEntries(val.filter(x=>x.ok).map(x=>[x.i,x.b]));
 // Additional powder sweep (powders, grass, tower). Prioritize raid wins over 0.34 tower floors.
 changes[465]=[];
 assert.deepEqual(changes,JSON.parse(load('accept101')));
 const rows=Object.assign({},...[0,1,2,3].map(j=>JSON.parse(load('scan101-'+j))));
 assert.equal(Object.keys(rows).length,all.length-1);
 for(const [id,plans] of Object.entries(rows)){
  const common=plans[0].flat().filter(ix=>plans.every(p=>p.flat().includes(ix)));
  const unused=common.filter(ix=>plans.every(p=>p[0].includes(ix)));
  plans.push([unused,common.filter(ix=>!unused.includes(ix))]);
  if(!plans.flat(2).length)delete rows[id];
 }
 const file=__dirname+'/core.js',marker='// Generated skills101';
 fs.writeFileSync(file,fs.readFileSync(file,'utf8').split(marker)[0].trimEnd()+'\n'+marker+'\n;globalThis.PCP.skillBook101='+JSON.stringify({changes,rows})+';\n');
 console.log({species:all.length,bosses:ids.length,optional:Object.keys(rows).length,changes});
}
if(process.argv[2]==='compare'){
 const rows=[];
 for(const bid of ids){
  const t=bid===73821?[644,74601,71,465,598,470].map(member):teams.get(bid);
  const scores=['old','new','optional'].map(mode=>{
   const team=t.map(m=>{const p=PCP.plan98(m);return {...m,b:mode==='old'?prior(m.i):p.moves.filter(x=>!x.enable||mode==='optional'&&x.optional==='可关').map(x=>x.key)}});
   return PCC.bossWin(bid,team,sh,512,{trialSeed:921748+bid}).win;
  });
  rows.push([bid,...scores]);
 }
 console.log(JSON.stringify(rows));
 const t=[644,74601,71,465,598,470].map(member);
 const extra=attack(644).filter(x=>effects[x[0]]?.[0]===5).map(x=>x[0]);
 for(const kind of ['all','old','plan','no paralysis','stun on']){
   const team=t.map(m=>({...m,b:kind==='all'?[]:kind==='old'?prior(m.i):PCP.plan98(m).target.filter(k=>kind!=='stun on'||k!=='stun-spore')}));
   if(kind==='no paralysis')team[0].b.push(...extra);
   const r=PCC.raidReplay91(73821,team,sh);
   console.log(kind,team.map(m=>m.b),r.win,r.trial.n);
 }
}
if(process.argv[2]==='powders'){
 const t=[644,74601,71,465,598,470].map(member);
 const powder=['stun-spore','poison-powder','sleep-powder'];
 const rows=[];
 for(let mask=0;mask<64;mask++){
  const team=t.map((m,j)=>({...m,b:j===2||j===3?powder.filter((k,z)=>mask>>(3*(j-2)+z)&1):[]}));
  const r=PCC.bossWin(73821,team,sh,1024,{trialSeed:129734});
  rows.push([mask,r.win,team[2].b,team[3].b]);
 }
 rows.sort((a,b)=>b[1]-a[1]);
 console.log(rows.slice(0,5),rows.findIndex(x=>x[0]===33));
 for(const [mask,,a,b] of rows.filter((x,i)=>i<5||x[0]===33)){
  const team=t.map((m,j)=>({...m,b:j===2?a:j===3?b:[]}));
  console.log(mask,[0,1,2,3].reduce((x,j)=>x+PCC.bossWin(73821,team,sh,2000,{trialSeed:901873+j}).win,0)/4);
 }
}
if(process.argv[2]==='grass'){
 const t=[644,74601,71,465,598,470].map(member);
 const foes=league.slice().sort((a,b)=>strength(465,b)-strength(465,a)).slice(0,6);
 for(const bid of [...new Set([...foes,...PCJ.MEGA_RAID_IDS])]){
  const base=teamFor(bid,465);
  const opts=[base,t].map(team=>[true,false].map(off=>{
   const members=team.map(m=>({...m,b:m.i===465?(off?['sleep-powder']:[]):PCP.plan98(m).target}));
   return PCC.raidReplay91(bid,members,sh).win;
  }));
  console.log(bid,opts);
 }
}
if(process.argv[2]==='tower'){
 const t=[644,74601,71,465,598,470].map(member);
 const scores=[0,0];
 for(let j=0;j<32;j++)[true,false].forEach((off,index)=>{
   const mons=t.map(m=>({...m,b:m.i===465?(off?['sleep-powder']:[]):PCP.plan98(m).target}));
   scores[index]+=PCT.run({mons,lastTick:Date.parse('2026-12-15T04:00Z')},j%2?'2026-12-14':'2026-12-07',331+j).floor;
 });
 console.log(scores);
}

if(process.argv[2]==='rebuild'){
 const dir=process.argv[3],file=n=>require('path').join(dir,n);
 fs.mkdirSync(dir,{recursive:true});assert(!fs.readdirSync(dir).length);
 const run=(mode,id,input)=>require('child_process').execFileSync(process.execPath,[__filename,mode,String(id),input||''],{encoding:'utf8'});
 const train={},accept={465:[]};
 for(let i=0;i<4;i++)Object.assign(train,JSON.parse(run('train',i)).changes);
 fs.writeFileSync(file('candidate101'),JSON.stringify(train));
 for(let i=0;i<4;i++){
   const v=run('validate',i,file('candidate101'));fs.writeFileSync(file('val101-'+i),v);
   for(const record of v.trim().split('\n').filter(Boolean).map(r=>JSON.parse(r)))if(record.ok)accept[record.i]=record.b;
 }
 fs.writeFileSync(file('accept101'),JSON.stringify(accept));
 for(let i=0;i<4;i++)fs.writeFileSync(file('scan101-'+i),run('scan',i,file('accept101')));
 console.log(run('merge',dir));
}
