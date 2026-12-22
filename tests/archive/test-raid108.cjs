'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const root=process.argv[2]?path.resolve(process.argv[2]):__dirname;
global.self=global;
require(root+'/core');require(root+'/calc');require(root+'/compute');
const D={};for(const f of ['species','bloc','boss','xp','evo','live','moves','taste','ug','farm','story','mega','wild','guides'])D[f]=require(root+'/data/'+f+'.json');
const C=PCC;C.setData(D);PCJ.setData(D);
const app=fs.readFileSync(root+'/app.js','utf8');
const TYPEZ={steel:'钢',ground:'地面',dragon:'龙',psychic:'超能力'},GT=['普通','少见','稀有','传说','至尊'];
const MEGA_RAID_L=[71501,73801,73821,77191,71502,73841,73811,73831],nm=i=>D.species.sp[i].n,esc=String;
const mons=[376,530,385,483,6,3,9,149,248,70061,130,68,212,230,373,386,38601].map((i,j)=>({i,u:'m'+j,x:0,w:'box',l:j<4?94:100,r:j<4?4:5,s:0}));
mons.push({...mons[0],l:100,r:5,u:'away',w:'pension',s:1});
let SNAP={seed:{id:8,since:1},mons,story:{unlocked:101},travelTo:['kanto','johto','kalos'],under:{gems:{'steel:2':5,'ground:2':3,'psychic:2':2,'steel:3':1}}};
let SH=C.shinyCtx(SNAP),TAB='raids';
const busyMap=()=>PCJ.busyOf(SNAP);
const btn={nextElementSibling:{},closest:()=>({open:true})},queue=[];
const document={querySelector:()=>btn,hidden:false,addEventListener(){}},setTimeout=fn=>queue.push(fn);
const api=eval('(()=>{'+app.slice(app.indexOf('function legend103()'),app.indexOf('function bosses(mode)'))+';return {legend103,price108,candidates103,results108,start108,trialState108}})()');
const initial=JSON.stringify(SNAP);
C.setTiers(SNAP);
const tiers=C.tierKey(),win=C.bossWin;
const runs=[];
C.bossWin=(bid,team,sh,n,opt)=>{
  assert.equal(team.length,6);
  assert(C.teamLegal(team,C.BOSSRULE.mega));
  assert(!team.some(m=>m.u==='away'||m.w!=='box'));
  assert.equal(C.zoneInfo(bid).tier,5);assert(C.zoneInfo(bid).chroma);
  assert.equal(n,128);assert([10801,10802].includes(opt.trialSeed));
  const result=win(bid,team,sh,n,opt);
  runs.push({bid,team,seed:opt.trialSeed,win:result.win});
  return result;
};
function finish(gen){
  for(;;){
    const step=gen.next();
    assert.equal(C.tierKey(),tiers,'stage leaked after yielding');
    if(step.done)return step.value;
  }
}
assert(api.legend103().includes('比较六人队'));assert.equal(runs.length,0);
const report=finish(api.candidates103(SNAP,SH,busyMap()));
assert.equal(report.rows.length,5);assert.equal(runs.length,160);
assert.equal(new Set(runs.map(x=>x.bid)).size,8);
assert(!report.rows.some(x=>x.pair[0].i===385&&x.pair[1].i===483));
let idx=0;
for(const row of report.rows){
  assert.equal(row.results.length,8);assert.equal(row.results[0].bid,77191);
  for(const match of row.results){
    const [a,b,c,d]=runs.slice(idx,idx+4);idx+=4;
    assert.deepEqual(a.team.slice(2),c.team.slice(2));
    assert.deepEqual(a.team.map(x=>x.u),c.team.map(x=>x.u));
    assert.deepEqual([a.seed,b.seed],[c.seed,d.seed]);
    assert.equal(match.now.win,Math.min(a.win,b.win));assert.equal(match.after.win,Math.min(c.win,d.win));
    assert(c.team.slice(0,2).every(m=>m.l===100&&m.r===5));
  }
}
assert.deepEqual(finish(api.candidates103(SNAP,SH,busyMap())),report);
const pair=report.rows[0].pair;
const priced=api.price108(pair,SNAP);
assert.equal(priced.need,10);assert.equal(priced.gap,0);
assert.deepEqual(priced.list[0].paid,{'psychic:2':2,'steel:2':3});
assert.deepEqual(priced.list[1].paid,{'ground:2':3,'steel:2':2});
const rules=C.candyRules(SNAP,D);
assert.equal(priced.xp,2*(C.candyXpTo(mons[0],100,rules)+C.candyXpTo({l:5,x:0,r:5},100,rules)));
assert.equal(api.price108(pair,{...SNAP,under:{gems:{'steel:2':5,'steel:3':100}}}).gap,5);
assert.equal(api.price108(pair,{...SNAP,under:null}).gap,null);
assert.equal(priced.big,2*(C.bigToMax(mons[0],rules)+C.bigToMax({r:5,l:5,x:0},rules)));
assert.equal(api.price108(pair,{...SNAP,mons:mons.map(m=>({...m,x:100}))}).xp,priced.xp-200);
assert.equal(api.price108(pair,{...SNAP,travelTo:null}).big,null);
assert.match(api.results108(report,SNAP),/宝石共需 10 颗 · 宝石够用/);
assert.equal(JSON.stringify(SNAP),initial);
runs.length=0;
api.start108();assert.equal(runs.length,0);assert.equal(btn.textContent,'取消试算');
queue.shift()();queue.shift()();assert.equal(runs.length,1);api.start108();queue.shift()();
assert.equal(runs.length,1);assert.match(btn.nextElementSibling.innerHTML,/已取消/);
api.start108();document.hidden=true;queue.shift()();assert.equal(runs.length,1);
document.hidden=false;api.start108();TAB='home';queue.shift()();assert.equal(runs.length,1);
TAB='raids';api.start108();while(queue.length)queue.shift()();
assert(api.trialState108().report);
const before=runs.length;
SNAP={...SNAP,under:{gems:{}}};
assert.match(api.legend103(),/还差 10 颗/);assert.equal(runs.length,before);
SNAP={...SNAP,mons:mons.map(m=>m.i===530?{...m,w:'under1'}:m).filter(m=>m.i!==483)};
assert.equal(api.trialState108(),null);
const partial=finish(api.candidates103(SNAP,SH,busyMap()));
assert(partial.rows.some(x=>x.pair.find(y=>y.i===530)&&x.results.every(r=>r.now==null)));
assert(partial.rows.some(x=>x.pair.find(y=>y.i===483)&&x.results.every(r=>r.now==null)));
assert.match(api.results108(partial,SNAP),/待获取/);
C.bossWin=()=>({win:1,trial:{n:100}});
assert(!finish(api.candidates103(SNAP,SH,busyMap())).rows.some(x=>x.results.some(r=>r.after)));
C.bossWin=()=>{throw Error('broken data')};const gen=api.candidates103(SNAP,SH,busyMap());gen.next();
assert.throws(()=>gen.next(),/broken data/);assert.equal(C.tierKey(),tiers);
C.bossWin=win;
console.log('PASS R05 5 pairs × 8 bosses × 2 lineups × 2 seeds × 128 battles, joint gems, XP resets, cancellation, repricing, busy/missing, tier isolation');
