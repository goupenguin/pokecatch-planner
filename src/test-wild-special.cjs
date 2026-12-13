const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const path=require('node:path');
global.self=global;
require('./core.js');
const wild=require('./data/wild.json');
const species=require('./data/species.json');
const chapters=new Map(wild.ch.map(chapter=>[chapter.i,chapter]));
const source=fs.readFileSync(path.join(__dirname,'app.js'),'utf8');
const snapshot={wildGifts:{},story:{unlocked:999}};
const ui={PCP,D:{wild,story:require('./data/story.json'),capture:require('./data/capture.json'),species,gameVersion:'test'},SNAP:snapshot,esc:String,nm:id=>species.sp[id].n};
vm.runInNewContext(source.slice(source.indexOf('const wildSpecialNames='),source.indexOf('function wildPanel()')),ui);
const rareIndex=ui.ensureWildRareIndex();
assert(rareIndex.size>0,'build cached low encounter / low capture index');
for(const id of [20101,20125,20126,20127,47901,47905,71001,71002,71003,71101,71102,71103])assert.ok(PCP.wildPriority(id),`special form ${id} should be lock-prioritized`);
const rareId=rareIndex.keys().next().value;
assert.ok(ui.wildBadge(rareId).includes(String(rareIndex.get(rareId).score)),'special badge exposes its rare index');
const cases=[
  [479,'night','clear','day','clear','洛托姆'],
  [47901,'day','ash','day','clear','加热洛托姆'],
  [47902,'day','rain','day','clear','清洗洛托姆'],
  [47903,'night','blizzard','day','blizzard','结冰洛托姆'],
  [47904,'day','storm','day','rain','旋转洛托姆'],
  [47905,'morning','clear','night','clear','切割洛托姆']
];
for(const [id,phase,sky,wrongPhase,wrongSky,name] of cases){
  const rule=PCP.rotomRoutes.find(entry=>entry.id===id);
  const chapter=wild.ch.find(entry=>entry.reg==='sinnoh'&&entry.routes.some(route=>route.nm===rule.route));
  const route=chapter.routes.find(entry=>entry.nm===rule.route);
  const pool=(time,weather)=>PCP.wildPoolOf(route,time,weather,'sinnoh').filter(row=>row.id===id);
  snapshot.wildGifts={};
  PCP.setWildMeta(wild,snapshot.wildGifts);
  assert.equal(pool(phase,sky).length,0);
  const alert=()=>ui.rotomWindows([chapter],phase,()=>sky,new Set([479]));
  assert.ok(alert().includes(name));
  if(id!==479)assert.ok(!ui.rotomWindows([chapter],phase,()=>sky,new Set()).includes(name));
  snapshot.wildGifts={[rule.key]:true};
  PCP.setWildMeta(wild,snapshot.wildGifts);
  assert.ok(!alert().includes(name));
  assert.deepEqual(pool(phase,sky).map(row=>row.w),[5]);
  assert.equal(pool(wrongPhase,wrongSky).length,0);
  const region={next:{left:7},maps:[{id:479,formId:id,nm:rule.route,label:chapter.label,ci:chapter.i}]};
  const html=ui.wildHighlights([region],chapters,2);
  assert.ok(html.includes(name)&&html.includes('第 3 期')&&html.includes('再打 7 只'));
}
for(const id of [479,47901,47902,47903,47904,47905,442,132,636,637,610,611,612])assert.ok(ui.wildBadge(id));
for(const id of [25,172,133,129,47906,17201])assert.equal(ui.wildBadge(id),'');
assert.ok(ui.wildBadge(492,true));
assert.equal(ui.wildHighlights([],chapters,0),'');
assert.equal(PCP.rotomActive(PCP.rotomRoutes.find(rule=>rule.id===47903),'night','snow'),false);
const seed=PCP.mkRoll(wild.key,123456,123);
const options={regs:['sinnoh'],phase:'day',wxOf:()=>'sun'};
PCP.setWildMeta(wild,{});
const before=PCP.predictWildRegions(seed,0,wild,options)[0];
PCP.setWildMeta(wild,{'rotom-heat':true});
const after=PCP.predictWildRegions(seed,0,wild,options)[0];
assert.notEqual(before.maps,after.maps);
assert.deepEqual(before.next,after.next);
const morning=Date.parse('2026-12-13T08:00:00+08:00');
const schedule=(id,time)=>PCP.rotomSchedule(PCP.rotomRoutes.find(rule=>rule.id===id),time);
assert.equal(schedule(479,morning-1).current.end,morning);
assert.equal(schedule(479,morning).current,null);
assert.equal(schedule(47905,morning).current.end,morning+12*3600000);
assert.equal(schedule(479,morning).upcoming[0].end,morning+24*3600000);
vm.runInNewContext(source.slice(source.indexOf('function rotomDex('),source.indexOf('function howToGet(')),ui);
const card=ui.rotomDex(morning);
assert.ok(card.includes('12-13 20:00–12-14 08:00'));
for(const [id,,,,,name] of cases){
  assert.ok(card.includes(name));
  const {upcoming}=schedule(id,morning);
  assert.equal(upcoming.length,3);
  assert.ok(upcoming.every(({start,end},index)=>start>(upcoming[index-1]?.end||morning)&&end>start));
}
console.log('Special shiny and Rotom checks passed');
