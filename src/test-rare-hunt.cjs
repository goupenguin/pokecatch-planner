process.env.TZ='Asia/Shanghai';
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
global.self=global;
require('./core.js');
const W=require('./data/wild.json'),species=require('./data/species.json');
PCP.setWildMeta(W);
const now=Date.parse('2026-12-13T21:15:00+08:00');
const gifts={'egg:636':true,'axew-nest':true,spiritomb:true,...Object.fromEntries(PCP.rotomRoutes.map(x=>[x.key,true]))};
const raw={trainer:{since:1234,id:'case0'},adv:{chapter:20,unlocked:100,gifts,nodes:[]},wildN:30,
  items:Object.fromEntries(Object.keys(PCP.huntBerry).map(k=>[k,2])),mons:[],dex:{}};
const s=PCP.lockSnapshot(raw),full=PCP.slim(raw);
for(const k of ['seed','items','wildN','rst','huntCapture','wildGifts'])assert.deepEqual(s[k],full[k]);
assert.equal(PCP.huntIds.length,48);
assert.match(PCP.huntBlock({...s,wildGifts:{}},442),/108/);
assert.match(PCP.huntBlock({...s,wildGifts:{}},479),/首次/);
assert.match(PCP.huntBlock({...s,story:{unlocked:90}},71003),/解锁/);
assert.equal(PCP.huntRoutes.filter(x=>x.id===479).length,2);
assert.equal(PCP.huntBlock(s,20126),'');
assert.match(PCP.huntGate({...s,wildGifts:{}},636),/冠军/);
assert.match(PCP.huntBlock({...s,wildGifts:{}},636),/燃烧虫蛋/);
assert.equal(PCP.huntGate({...s,wildGifts:{}},610),'');
assert.match(PCP.huntBlock({...s,wildGifts:{}},610),/断牙/);
PCP.setWildRareIndex(new Map([[235,{}]]));assert.equal(PCP.wildPriority(235),false);
for(const chapter of [1,67,84])assert.ok(PCP.rotomWeather(chapter,'Route 3',now,{}));
const R=PCP.mkRoll(W.key,s.seed.since,s.seed.id);
function find(snapshot,id){
  const cache={};
  for(let i=0;i<320;i++){
    const start=cache.next??snapshot.wildN;
    const hit=PCP.huntSearch(W,species,snapshot,id,now,cache);
    assert.ok(cache.next-start<=16000);
    if(!hit.rule)continue;
    assert.equal(PCP.huntSearch(W,species,snapshot,id,now+10,cache),hit);
    const {rule,keys,at,win}=hit,chapter=W.ch.find(c=>c.i===rule.chapter);
    assert.equal(rule.id,id);
    const rt=chapter.routes.find(r=>r.nm===rule.route);
    const buffs=Object.fromEntries(keys.map(key=>[PCP.huntBerry[key],{key,until:win.start+3600000}]));
    const ctx=PCP.wildBuffCtx({W,buffs,dexHere:snapshot.dexHere,now:win.start});
    const pool=PCP.wildPoolOf(rt,win.phase,win.sky,chapter.reg,win.start,ctx,gifts);
    assert.equal(PCP.pickWildAt(R,at,pool,chapter.myth||W.myth?.[chapter.reg],W.mew||.0003).id,id);
    assert.ok(R('wild',at)<W.shinyRate*(buffs.shiny?2:1));
    assert.ok(PCP.huntCatch(R,id,at,buffs.capture?.key==='golden-razz-berry'?1.5:buffs.capture?1.25:1));
    return hit;
  }
  assert.fail('no candidate for '+id);
}
const hits=new Map(PCP.huntIds.map(id=>[id,find(s,id)]));
assert.deepEqual(find({...s,items:{}},20126).keys,[]);
assert.equal(PCP.huntCatch((tag,at,i)=>i===3?1:0,479,33,1.5),false);
const hit=hits.get(20126),ch=W.ch.find(c=>c.i===hit.rule.chapter),t=hit.win.start;
const near={...s,wildN:hit.at-hit.entry.max+1};
const move=(change,time=t,h=hit)=>PCP.huntMove({...near,...change},h,ch,time);
const parked={...s.rst,ch:9};
assert.equal(move({},t-1000).type,'park');
assert.equal(move({rst:parked},t-1000).type,'hold');
assert.equal(move({rst:{...parked,ch:11}},t-1000).type,'restartPark');
assert.equal(move({rst:{...parked,battleShiny:true}}).type,'battle');
assert.equal(move({rst:{...parked,why:'对战塔'}}).type,'busy');
assert.equal(move({wildN:hit.at+1}).type,'retry');
const forced={...hit,keys:['starf-berry','nanab-berry']};
assert.equal(move({rst:parked},t,forced).key,'nanab-berry');
const buffs={rare:{key:'nanab-berry',until:t+3600000}};
assert.equal(move({rst:parked,buffs},t,forced).key,'starf-berry');
buffs.shiny={key:'starf-berry',until:t+3600000};
assert.equal(move({rst:parked,buffs},t,forced).type,'switch');
assert.equal(move({rst:parked,buffs},hit.win.end-2000,forced).type,'hold');
assert.equal(move({rst:{...s.rst,battleKind:'wild',battleWk:near.wildN-1},buffs},t,forced).type,'run');
const source=fs.readFileSync(path.join(__dirname,'game.js'),'utf8');
const logic=source.slice(source.indexOf('const HUNT_KEY='),source.indexOf('function wildLockTick()'));
const storage=new Map(),sessionStorage={setItem:(k,v)=>storage.set(k,v),getItem:k=>storage.get(k),removeItem:k=>storage.delete(k)};
function reload(){
  const events={},ctx={PCP,stoneBusy106:()=>false,conflict103:()=>false,navigator:{onLine:true},mapActions:{home(){}},saveSnipeResults(){},tabOwner:{tick:()=>true},sessionStorage,window:{setTimeout:()=>1,clearTimeout(){}},document:{hidden:false,addEventListener(){}},
    syncWatch(){},dead:()=>false,paused:false,fr:null,wildLock:null,wildNav:false,wildData:W,wildSpecies:species,
    onWin:(k,f)=>events[k]=f,offerSave:()=>true,saveSnapshot:s,saveSequence:1,saveApplied:1};
  Object.assign(ctx,{AUTO:{serial:0},pureAFK:false});vm.runInNewContext(logic+source.slice(source.indexOf('let resetPulse212='),source.indexOf('window.__pcpWildLockOn=')),ctx);
  return {ctx,pulse:events['pcp-lock-ready']};
}
const first=reload();
first.ctx.huntStart(20126);
assert.equal(storage.size,1);
const recovered=reload();
recovered.ctx.saveSnapshot={...s,rst:{...s.rst,battleShiny:true,battleEnemyId:20126}};
recovered.pulse();
assert.equal(storage.size,1);
recovered.ctx.saveSnapshot={...s,mons:[{i:20126,s:1,wk:hit.at}]};
recovered.pulse();
assert.equal(storage.size,0);
first.ctx.huntStop('取消');
first.ctx.huntStart(479);
const other=reload();
other.ctx.saveSnapshot={...s,seed:{since:33,id:'other'}};
other.pulse();
assert.equal(storage.size,0);
// The outer AFK poll must see the fast timer even when nothing has changed.
const poll=source.slice(source.indexOf('let saveHour='),source.indexOf('const smooth74='))+
  source.slice(source.indexOf('function watchTick()'),source.indexOf("window.addEventListener('pcp-afk',syncWatch)"));
let ticks=0,millis=0,pending;
vm.runInNewContext(poll+"\nsyncWatch();",{AUTO:{serial:0},saveSequence:1,performance:{now:()=>millis},window:{addEventListener(){},setTimeout:f=>{pending=f;return 1},__pcpWildLockOn:()=>true,__pcpWildLockPulse:()=>ticks++},
  tabOwner:{tick:()=>true},dead:()=>false,document:{hidden:false,addEventListener(){}},paused:false,pureAFK:true,tickPilot:null,mapActions:null,saving110:()=>true,sampleNight(){},checkGameUpdate(){},tickClockAFK(){},offerSave:()=>false});
millis=1000;pending();assert.equal(ticks,1);
console.log('PASS 48 hunt targets, empty inventory, weather, rewind, AFK polling, recovery, catch receipt and trainer change');
