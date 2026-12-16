const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
global.self=global;require('./core.js');
const W=require('./data/wild.json'),ch=W.ch.find(c=>c.i===51);
const lock={uid:'case',id:113,ci:51,reg:ch.reg,nm:'Route 210 (sud)',part:4,at:100};
const nodes=ch.routes.flatMap(r=>Array.from({length:r.wild},()=>({name:r.nm,type:'wild'})));
const now=Date.parse('2026-12-14T15:50:00+08:00');
const snap=(node,wildN,extra={})=>({wildN,rst:{ch:51,node,nodes,battle:false,...extra},story:{unlocked:101}});
const check=s=>PCP.wildLockReconcile(lock,s,W,null,{now,onDropNode:true});
const good=check(snap(3,92));
assert.equal(good.guide.state,'continue');
assert.equal(good.unlock,false);
const late=check(snap(4,92));
assert.equal(late.unlock,true);
assert.match(late.reason,/6～8.*第 9 只.*10/);
const active={battle:true,battleKind:'wild',battleWk:89};
assert.equal(check(snap(5,90,active)).action,'restart');
assert.equal(check(snap(5,90,{...active,ch:50})).action,'switch');
assert.equal(check(snap(5,90,{...active,battleShiny:true})).status,'guard');
const js=fs.readFileSync(__dirname+'/game.js','utf8');
const slice=(a,b)=>js.slice(js.indexOf(a),js.indexOf(b,js.indexOf(a)));
let raw;
const c={PCP,localStorage:{getItem:()=>raw},saveRaw:null,AR:{},saveSnapshot:snap(0,84),
 window:{__pcpWildLockOn:()=>true,__pcpWildHandoff:()=>({yield:false,gap:2})},domNodeNow:()=>3};
vm.runInNewContext(slice('function readRawWildLive()', 'const wlShown=')+
 slice('const pcpUnflushedWilds=', '\nconst ')+'\n'+slice('function arCheckHandoff(', '// 检查目标超级石'),c);
const save=battle=>JSON.stringify({wildN:90,adv:{chapter:51,battle},team:[{shiny:true}]});
raw=save({kind:'wild',enemies:[{shiny:false}],wk:89});
assert.equal(c.readRawWildLive().battleShiny,false);
assert.equal(c.readRawWildLive().rw,true);
raw=save({kind:'wild',enemies:[{pad:'x'.repeat(3000)},{shiny:true}],wk:88});
assert.equal(c.readRawWildLive().battleShiny,true);
assert.equal(c.readRawWildLive().rw,false);
raw='invalid';assert.equal(c.readRawWildLive(),null);
assert.equal(c.arCheckHandoff({adv:{chapter:51,nodes}}).yield,true);
// Same-chapter restart must be cancelled if the route changed while opening the map.
assert.equal(check(snap(0,90)).guide.state,'continue');
Object.assign(c,{wildLock:lock,hunt:null,wlFindCh:()=>ch,rawSave:()=>'same',saveRaw:'same',
  saveApplied:1,saveSequence:1,saveObject:{},paused:false,dead:()=>false,wildLockRec:null});
vm.runInNewContext(slice('const WL_LS_KEY=', 'let wildLock=')+
  slice('window.__pcpWildHandoff=','window.__pcpWildLockStats='),c);
// Check both historical six-encounter handoff and today's configured margin.
const margin=vm.runInNewContext('WL_MARGIN',c);
assert(margin>=6);
for(const n of [83,82]){c.saveSnapshot=snap(3,n);assert.equal(c.window.__pcpWildHandoff().yield,101-n-12<=margin)}
c.saveSnapshot=snap(3,101-12-margin);
assert.equal(c.window.__pcpWildHandoff().yield,true);
c.saveSnapshot=snap(3,101-12-margin-1);
assert.equal(c.window.__pcpWildHandoff().gap,1);
const legacy={...c};
vm.runInNewContext('const WL_MARGIN=6;'+slice('window.__pcpWildHandoff=','window.__pcpWildLockStats='),legacy);
legacy.saveSnapshot=snap(3,83);
assert.equal(legacy.window.__pcpWildHandoff().yield,true);
legacy.saveSnapshot=snap(3,82);
assert.equal(legacy.window.__pcpWildHandoff().gap,1);
console.log('PASS 046');
