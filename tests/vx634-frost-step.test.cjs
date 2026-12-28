'use strict';
// 结冰洛托姆卡在第 1 步：目标已在后面时要等着打，本轮没有目标时仍要重开。
// 进度页开着时，等待要先关掉页面；重开不能被进度页吞掉。
process.env.TZ='Asia/Shanghai';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.resolve(__dirname,'..');
const chrome=f=>path.join(root,'chrome',f);
global.self=global;
require(chrome('core.js'));
const rule=PCP.rotomRoutes.find(r=>r.id===47903);
assert.equal(rule.key,'rotom-frost');
assert.equal(rule.chapter,55);
const hour=3600000,start=Date.parse('2026-12-30T20:00:00+08:00');
const base={dexCaught:[479],dexLost:[],dexShiny:[],wildGifts:{}};
const quiet={...base,story:{unlocked:100,badges:[]},roam:{megaThrough:-1}};
const lock={...base,lockOnly:true,story:{unlocked:100},roam:{megaThrough:100}};
const prefix=[
  {type:'wild',name:'Mont Couronné (Route 216)'},
  {type:'trainer',name:'Mont Couronné (Route 216)'},
  {type:'wild',name:'Route 216'},
  {type:'trainer',name:'Route 216'},
  {type:'wild',name:'Route 217'},
  {type:'wild',name:'Route 217'},
  {type:'trainer',name:'Route 217'},
  {type:'item',name:'Route 217'},
  {type:'wild',name:'Route 217'}
];
const spot={type:'static',once:'rotom-frost',id:47903,name:'Route 217'};
const adv=(nodes,extra)=>({chapter:55,unlocked:100,node:0,gifts:{},nodes,...extra});
let real=0,calm=0;
for(let i=0;i<400;i++){
  const t=start+i*hour;
  if(PCP.wildPhaseAt(t)!=='night')continue;
  const open=PCP.rotomWeather(55,'Route 217',t,null,quiet);
  const calmed=PCP.rotomWeather(55,'Route 217',t,null,lock);
  if(!real&&open==='blizzard')real=t;
  if(!calm&&open==='blizzard'&&calmed==='snow')calm=t;
  if(real&&calm)break;
}
assert(real&&calm,'need one real blizzard night and one calmed blizzard night');
const present=PCP.firstEventPlan(rule,adv([...prefix,spot]),quiet,real);
assert.equal(present.act,'wait');
assert.match(present.why,/已找到目标/);
const missed=PCP.firstEventPlan(rule,adv(prefix),quiet,real);
assert.equal(missed.act,'reset');
assert.equal(missed.why,'本轮没有可用的目标事件，重开');
assert.equal(PCP.eventArrival(rule,adv(prefix),quiet,real,missed,null).act,'reset');
const calmed=PCP.firstEventPlan(rule,adv(prefix),lock,calm);
assert.equal(calmed.act,'wait');
assert.match(calmed.why,/等夜间暴风雪/);
assert.equal(PCP.firstEventPlan(rule,adv([...prefix,spot]),lock,calm).act,'wait');
assert.equal(PCP.rotomWeather(55,'Route 217',calm,null),'blizzard');
const repeatMap=adv(prefix,{gifts:{'rotom-frost':true}});
const repeat=PCP.firstEventPlan(rule,repeatMap,{...quiet,wildGifts:{'rotom-frost':true}},real,false,true);
assert.equal(repeat.act,'wait');
assert.equal(repeat.wildEnd,prefix.findLastIndex(n=>n.type==='wild'&&n.name==='Route 217'));
const src=fs.readFileSync(chrome('game.js'),'utf8');
const block=src.slice(src.indexOf('//@@PCP-AR-HELPERS-BEGIN'),src.indexOf('//@@PCP-AR-HELPERS-END'));
const ctx={};
vm.runInNewContext(block+'\nthis.pcpStopAt=pcpStopAt;this.pcpRotomScreen634=pcpRotomScreen634;',ctx);
const wilds=prefix.map((n,i)=>n.type==='wild'&&n.name==='Route 217'?i:-1).filter(i=>i>=0);
const cut=ctx.pcpStopAt([wilds],{nodes:prefix});
assert(wilds.includes(cut.stopAt)&&cut.stopAt>0);
assert.equal(ctx.pcpRotomScreen634('wait',true),'close');
assert.equal(ctx.pcpRotomScreen634('reset',true),'reset');
assert.equal(ctx.pcpRotomScreen634('go',true),'go');
assert.equal(ctx.pcpRotomScreen634('wait',false),'wait');
const tick=src.slice(src.indexOf('async function firstEventTick'),src.indexOf('async function itemResetTick555'));
assert(tick.includes('pcpRotomScreen634(plan.act,mapActive())'));
assert(tick.includes("screen634==='close'"));
assert(tick.includes('#screen-map.active .pg-det-x'));
assert(tick.includes('closeProgressSync()'));
assert(tick.includes("if(mapActive()&&plan.act!=='reset')return"));
assert(!tick.includes("||mapActive()||panelActive"));
const closeAt=tick.indexOf("screen634==='close'");
const waitAt=tick.indexOf("if(plan.act==='wait'){AR.nextAt",closeAt);
assert(closeAt>=0&&waitAt>closeAt);
assert(tick.slice(closeAt,waitAt).includes('.pg-det-x'));
assert(!tick.slice(waitAt,waitAt+700).includes('.pg-det-x'));
console.log('PASS frost step 1: hit waits, miss still resets, open progress closes only on wait');
