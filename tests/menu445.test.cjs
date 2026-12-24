'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const read=f=>fs.readFileSync('chrome/'+f,'utf8').replace(/\r\n/g,'\n');
const source=read('app.js');
function slice(text,start,end){
  const a=text.indexOf(start),b=text.indexOf(end,a);assert(a>=0&&b>a,start);return text.slice(a,b);
}
const species=require('../chrome/data/species.json'),mega=require('../chrome/data/mega.json'),obtainable=require('../chrome/data/obtainable.json');
const keys=['regirock','regice','registeel','regigigas','landorus','keldeo'];
const ids=[377,378,379,486,645,647],allDoors=Object.fromEntries(keys.map(k=>[k,true]));
const ctx={console};ctx.self=ctx;vm.runInNewContext(read('core.js'),ctx);
const P=ctx.PCP;
const fixture=doors=>P.slim({adv:{chapter:2},zoneDoors:doors,mons:[]});
const full=fixture({...allDoors,opaque:'ignore'});
assert.deepEqual(Object.keys(full.story.doors445).map(Number),ids);
assert(Object.values(full.story.doors445).every(v=>v===true));
assert(!JSON.stringify(full.story).includes('ignore'));
for(const bad of [undefined,null,'bad',[]])assert.equal(fixture(bad).story.doors445,null);
const partial=fixture({regirock:1,regice:'true',landorus:0});
assert.equal(partial.story.doors445[377],true);
assert.equal(partial.story.doors445[378],false);
assert.equal(partial.story.doors445[645],false);
const sig={self:{}};vm.runInNewContext(slice(read('save-worker.js'),'let quietBase123=','// The packed format'),sig);
const changed={...full,story:partial.story};
assert.notEqual(sig.self.__pcpSnapSig(full),sig.self.__pcpSnapSig(changed),'UI must refresh after a solution');
assert.equal(sig.self.__pcpCalcSig(full),sig.self.__pcpCalcSig(changed),'doors must not invalidate simulations');
const sync={};vm.runInNewContext(slice(read('sync.js'),'const KEYS=','const fnv='),sync);
assert(!('story' in sync.pick(full)));assert(!JSON.stringify(sync.pick(full)).includes('doors445'));
function load(src){
  const c={PCP:{...P},D:{species,obtainable,mega},SNAP:full,esc:String,nm:String,sprImg:()=>'',wildName:String,
    meter:()=>'',DEXF:'both',dexPriority:false,ugSource301:()=>null,ugPool301:()=>null};
  vm.runInNewContext([
    slice(src,'const collectionCache=','function goalsCard('),
    slice(src,'let counts163;','function homeQuick105('),
    slice(src,'let formIndex441','document.addEventListener(\'click\',e=>{\n  const b=e.target.closest?.(\'[data-form-how]\')'),
    slice(src,'function dexForms(','function dex()')
  ].join('\n'),c);
  return c;
}
const c=load(source);
assert.doesNotMatch(c.collectionChecklist(),/data-fold="doors445"/);
assert.match(c.collectionChecklist(),/石门解谜 · 6/);
for(const [i,key] of keys.entries()){
  c.SNAP=fixture({...allDoors,[key]:false});
  const html=c.collectionChecklist();
  assert.match(html,/石门解谜 · 还差 1 项/);
  assert(html.includes('data-door="'+ids[i]+'"'));
  assert.match(html,/石门解谜 · 5/);
}
c.SNAP=fixture({});assert.match(c.collectionChecklist(),/石门解谜 · 还差 6 项/);
c.SNAP=fixture(null);assert.match(c.collectionChecklist(),/石门解谜 · 待同步/);
c.SNAP={...full,story:{...full.story,doors445:{...full.story.doors445,999:false}}};
assert.match(c.collectionChecklist(),/data-door="999"/);
const allForms=Object.keys(species.sp).map(Number).filter(id=>+species.sp[id].b&&+species.sp[id].b!==id);
const both={held:new Set(allForms),spark:new Set(allForms)};
both.spark.delete(90225);
assert.match(c.dexForms(both),/done441-forms/);
assert.doesNotMatch(c.dexForms(both),/data-form-how="90225"/);
for(const id of [49317,...P.megaIds417]){
  both.held.delete(id);both.spark.delete(id);
  const html=c.dexForms(both);
  assert.match(html,/data-fold="form-dex"/);
  assert(html.includes('data-form-how="'+id+'"'));
  both.held.add(id);both.spark.add(id);
}
c.D.species={...species,sp:{...species.sp,91000:{b:25}}};
assert.match(c.dexForms(both),/done441-forms/);
c.D.obtainable={...obtainable,ids:[...obtainable.ids,91000]};
assert.match(c.dexForms(both),/data-form-how="91000"/);
both.held.add(91000);both.spark.add(91000);
assert.match(c.dexForms(both),/done441-forms/);
const old=require('node:child_process').execFileSync('git',['show',(process.argv[2]||'cee36f1')+':chrome/app.js'],{encoding:'utf8',maxBuffer:16e6});
function bench(src){
  const f=load(src);let calls=0;
  f.PCP.ownCnt=(...a)=>{calls++;return P.ownCnt(...a)};
  const g=Object.fromEntries(mega.stones.map(x=>[x.k,1]));
  const snap={...full,mega:{g,s:{...g}}};
  f.SNAP=snap;
  const check=()=>f.collectionChecklist().match(/缺少的超级石 · (\d+) 组/)?.[1]||'0';
  assert.equal(check(),'0');const cold=calls;
  for(let n=0;n<100;n++)assert.equal(check(),'0');
  const repeated=calls-cold;
  f.SNAP={...snap,mega:{g,s:{}}};calls=0;
  assert.equal(check(),String(mega.stones.length));const missing=calls;
  calls=0;f.D.mega={stones:[...mega.stones,{k:'new',zh:'added'}]};
  assert.equal(check(),String(mega.stones.length+1));const update=calls;
  return {cold,repeated,missing,update};
}
const before=bench(old),after=bench(source);
assert.equal(after.repeated,0);assert(after.missing<before.missing);
const inv=load(source),[first,second,third]=mega.stones;
inv.SNAP={...full,mega:{g:{[first.k]:1},s:{[second.k]:1}}};
const mixed=inv.collectionChecklist();
for(const [st,label] of [[first,'缺异色'],[second,'缺普通'],[third,'两色都缺']])
  assert(mixed.includes(st.zh+' · '+label));
inv.SNAP={...full,mega:null};
assert.doesNotMatch(inv.collectionChecklist(),/缺少的超级石/);
console.log('PASS doors, local-only state, stable calculation key, forms, table replacement and snapshot refresh', {before,after});
