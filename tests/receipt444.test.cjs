'use strict';
// Only the saved preview may supply a delta. No workers, game endpoints or live saves.
const assert=require('node:assert/strict'),fs=require('node:fs');
global.self=global;
require('../chrome/core.js');require('../chrome/cf.js');
const source=fs.readFileSync('chrome/game.js','utf8');
const a=source.indexOf('const previews441='),b=source.indexOf('let candyJob224,',a);
assert(a>=0&&b>a);
let reads=0,forecasts=0,respond;
const lookup=()=>{reads++;return new Promise(resolve=>{respond=resolve})};
const cf={forecast414(floors){forecasts++;return PCF.forecast414(floors)}};
const {render,ref,cache}=Function('PCP','PCF','stGet',source.slice(a,b)+
 ';return {render:receipt441,ref:attempt441,cache:previews441}')(PCP,cf,lookup);
const ids=[1,2,3,4,5,6],day='2026-12-23';
function sample(n,base=89,extra=n/2){
 const s={seed:{id:9,since:11},candy:{runs:1,played:day}};
 const last=s.candy.last={team:ids,day,type:'rock',floor:88,from:1,at:30,got:PCF.predictRewards(88)};
 const {key,id}=ref(s,last,ids,false);
 const row={id,battle:'local',at:20,floors:Array.from({length:n},(_,i)=>base+Number(i<extra))};
 cache.clear();cache.set(key,row);
 const el={children:[{},{},{}]};
 const draw=(info=last,team=ids)=>{render(el,s,info,team,(node,t)=>node.text=t);return el.children[2].text};
 return {s,last,key,row,el,draw};
}
const noDiff=text=>assert.doesNotMatch(text,/比模拟均值/);
for(const n of [12,32,256]){
 const {s,last,row,el,draw}=sample(n);
 const run=s.candy.run={...last,floor:89};
 const before=forecasts;
 noDiff(draw(run));el.open=true;
 delete s.candy.run;
 assert.match(draw(),/比模拟均值 -1\.5 层/);
 assert.match(draw(),new RegExp('开跑前模拟 '+n+' 次 · 平均过 89.5 层'));
 assert.match(el.children[1].text,/实收 XL/);
 assert.equal(el.open,true);
 last.floor=90;assert.match(draw(),/比模拟均值 \+0\.5 层/);
 for(let i=0;i<100;i++)draw();
 assert.equal(forecasts,before+1,'reuse the same preview across settlement and redraws');
 delete last.got;noDiff(draw());last.got={};assert.match(draw(),/比模拟均值 \+0\.5 层/);
 last.floor=-1;noDiff(draw());last.floor=90.5;noDiff(draw());
 render(el,s,null,ids,()=>{});assert(el.hidden&&!el.open);
 assert.equal(row.floors.length,n);
}
assert.match(sample(12,88,0).draw(),/比模拟均值 0 层/);
assert.match(sample(256,88,1).draw(),/比模拟均值 -0\.004 层/);
assert.match(sample(256,87,255).draw(),/比模拟均值 \+0\.004 层/);
assert.match(sample(12,89,1).draw(),/比模拟均值 -1\.08 层/);
const at95=sample(32,95,0);at95.last.floor=94;
assert.match(at95.draw(),/实过 94 层 · 比模拟均值 -1 层/);
at95.last.floor=95;assert.match(at95.draw(),/实过 95 层 · 比模拟均值 0 层/);
at95.last.floor=96;assert.match(at95.draw(),/实过 96 层 · 比模拟均值 \+1 层/);
assert.equal(reads,0);
for(const edit of [
 ({row})=>{row.floors.pop()},({row})=>{delete row.floors[4]},({row})=>{row.floors[1]=NaN},({row})=>{row.battle=''},
 ({row})=>{row.at=30},({last})=>{last.at=0},({last})=>{last.from=11},
 ({last})=>{last.type='water'},({last})=>{last.day='2026-12-22'},({s})=>{s.seed.id++},
 ({s})=>{s.candy.runs=2},({s})=>{delete s.candy.runs},({s})=>{s.seed=null},
 ({last})=>{last.got=null}
]){const f=sample(32);edit(f);noDiff(f.draw())}
noDiff(sample(32).draw(undefined,ids.slice().reverse()));
(async()=>{
 const {s,draw,key,row,last}=sample(12);cache.clear();
 const current=s.candy.run={...last,floor:88};noDiff(draw(current));
 delete s.candy.run;noDiff(draw());respond({[key]:row});await Promise.resolve();
 assert.match(draw(),/比模拟均值 -1\.5 层/);
 const other=sample(32);cache.clear();noDiff(other.draw());const late=respond;
 other.s.seed.since++;noDiff(other.draw());late({[other.key]:other.row});await Promise.resolve();
 noDiff(other.el.children[2].text);
 console.log('PASS receipt: 12/32/256, signed differences, active to settled, same preview once, stale, missing and switched accounts');
})().catch(e=>{console.error(e);process.exitCode=1});
