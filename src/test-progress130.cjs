'use strict';
const assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs');
const dir=path.resolve(process.argv[2]||'chrome');
global.self=global;
for(const name of ['core','decisions','calc','compute'])require(dir+'/'+name+'.js');
const D={};for(const f of ['species','bloc','boss','xp','evo','live','moves','taste','ug','farm','story','mega','wild','guides','special'])D[f]=require(dir+'/data/'+f+'.json');
PCC.setData(D);PCJ.setData(D);PCJ.setLate();
const P=PCDecisions,all=P.speciesSources(D.special);
let rowCount=0;
for(const [k,list] of Object.entries(D.special))for(const [i,[where,ids,ch]] of list.entries()){
 for(const id of ids)assert(all.get(id).some(r=>r.kind===k&&r.row===i+1&&r.ch===ch&&r.where===where));
 rowCount++;
}
const now=new Date(2026,11,15,7,59,58).getTime();
for(const r of PCP.firstEvents)assert(all.get(r.id).find(x=>x.event===r));
for(const r of PCP.huntRoutes)assert(all.get(r.id).find(x=>x.kind==='狙击路线'&&x.ch===r.chapter));
const a={chapter:2,unlocked:80,node:0,nodes:[{type:'wild'}]},s={wildGifts:{},roam:null};
const rule=PCP.firstEvents[0];
const decision=PCP.firstEventPlan(rule,a,s,now);
assert.equal(decision.act,'go');assert.equal(PCP.eventArrival(rule,a,s,now,decision,D.wild.ch).act,'wait');
assert.equal(PCP.eventArrival(rule,a,s,now-9000,decision,D.wild.ch).act,'go');
const target={...a,chapter:49,nodes:[{type:'static',once:rule.key,id:rule.id}]};
assert.match(PCP.firstEventPlan(rule,target,s,now+4000).why,/目标/);
assert.equal(PCP.firstEventPlan(rule,a,s,now,true).act,'wait');
const rows=[{rate:10,t:{g:{xp:20},f:{xp:80}}},{rate:5,t:{g:{xp:30},f:{xp:50}}},{rate:0,t:{g:{done:1},f:{blocked:true}}}];
assert.deepEqual(P.trainingHours(rows,'g'),{n:2,blocked:0,sum:8,parallel:6});
assert.deepEqual(P.trainingHours(rows,'f'),{n:2,blocked:1,sum:18,parallel:10});
assert.deepEqual(P.horizon123(.75,3,{hours:12,gain:1}),{delay:14,days:14.75});
const rates=[.9,.84,.77,.7,.56,.41,.28],backup=rates.map(v=>v/2);
for(let stage=0;stage<=6;stage++)for(const seconds of [0,7,60,118,900,7200]){
 const x={stage,main:rates,routes:[{kind:'held',ready:0},{kind:'released',ready:320,backup}],training:[{rates:Array(7).fill(.99)}]};
 const flat=P.raidWindow(x,seconds,60),timed=P.timedWindow(x,seconds,Array(7).fill(60));
 assert.equal(flat.length,timed.length);
 for(const [j,r] of flat.entries()){
  assert.equal(timed[j].kind,r.kind);assert(Math.abs(timed[j].shiny-r.shiny)<1e-11);
  assert(Math.abs(timed[j].unlocked-r.unlocked)<1e-11);
 }
}
const x={stage:5,main:Array(7).fill(1),routes:[{kind:'held',ready:0}]};
for(const [secs,p] of [[149,0],[150,.01],[180,.0199]])assert(Math.abs(P.timedWindow(x,secs,[60,60,60,60,60,120,30])[0].shiny-p)<1e-10);
const observe=Date.parse("2026-12-15T17:00Z"),meter=PCP.fieldMeter123(),day={day:PCP.ugDate(observe),mega:77191};
const raid={seed:{id:44,since:134},cur:{zone:'77191'},elite:{},dexShiny:[],eventTeams:{'zone:77191':[1,2,3,4,5,6]}};
for(let i=0;i<=16;i++){
 raid.battles=i>>2;meter.sample(raid,day,observe+3000*i,true);
}
assert.deepEqual(raid.cycles123[0],[12,3]);
meter.sample(raid,day,observe+50000,false);assert.equal(raid.cycles123,undefined);
raid.dexShiny=[1,2];meter.sample(raid,day,observe+7*3600000,true);assert.equal(raid.collection123.gain,2);
raid.seed.id++;meter.sample(raid,day,observe+7*3600000+1,true);assert(!raid.cycles123&&!raid.collection123);
const G=require('node:vm').runInThisContext(fs.readFileSync(dir+'/giant-engine.js','utf8')+';giantEngine');
let cases=0;
for(const [id,exp] of Object.entries(G.BASE_EXP))for(const level of [1,5,8,10,23,55,100])for(const active of [true,false]){
 const c=G.CONFIG;
 const low=level<c.XP_LOW.BELOW?1+(c.XP_LOW.MAX-1)*Math.min(1,(c.XP_LOW.BELOW-level)/(c.XP_LOW.BELOW-2)):1;
 const expected=Math.round(low*G.Game.levelXp(level)/c.XP_WINS_PER_LEVEL*Math.sqrt((exp||c.XP_BASE_REF)/c.XP_BASE_REF)*(active?c.XP_ACTIVE_BONUS:1));
 assert.equal(PCC.ugEarn123(+id,level,active),expected);cases++;
}
const team=[445,149,373].map((i,k)=>({u:k+1,i,l:45,s:0,r:0,x:Math.floor(.8*45**2.4+10)*(40**(1/13))**(35/8)*3-2})),sh={bonus:()=>0,ugLimit:721};
function calc(cap){
 const samples=[],meta={},value=PCC.ugDepth('dark',team,{...sh,ugXp123:{cap,mult:1}},1,64,7,samples,meta);
 return {value,samples,meta};
}
const original=JSON.stringify(team),low=calc(45),mid=calc(60);
assert.equal(mid.meta.growth,true);assert(mid.value>low.value);
assert.deepEqual(calc(45),low);assert.deepEqual(calc(60),mid);assert.equal(JSON.stringify(team),original);
const gate=PCP.panelGate123();
let writes=0;
for(let i=0;i<28800;i++)if(!gate({rst:{},story:{chapter:2}},'calc','file',now+i*3000,true))writes++;
assert.equal(writes,1440);
for(const data of [{rst:{battleShiny:true}},{story:{activity:'zone'}},{items:{berry:1}},{story:{pending:true}}])assert(!gate(data,'calc','file',now+86400000,true));
console.log('PASS',rowCount,'special rows',all.size,'species, 7 stages + changeovers, 24 h panel gate, XP reference checks',cases,'UG simulated depth',low.value,mid.value);

const spec={status93:true,team:[{i:149,l:100,b:[]}]};
const key=(v='1.3.0',data=D)=>P.skillKey(raid,data,v,93,spec),before=key();
raid.battles+=5;assert.equal(before,key());
assert.notEqual(before,key('1.3.1'));
assert.notEqual(before,key('1.3.0',{...D,moves:{ver:777}}));
raid.seed.id++;assert.notEqual(before,key());
assert(P.skillValid(spec,{changes:[],count:0}));
assert(!P.skillValid(spec,{changes:[{i:123,name:'x'}],from:.1,to:.2}));
assert(!P.skillValid(spec,{changes:'damaged'}));

const quest={seed:raid.seed,wildN:10,wildGifts:{},story:{unlocked:90,badges:[]},items:{'axew-fang':9}};
const fang=PCP.unlockRule(quest,610),egg=PCP.unlockRule(quest,636);
assert(fang&&egg&&PCP.firstEvents.length===9);
assert.equal(PCP.huntGate(quest,610),'');
const cave={...a,chapter:72,nodes:[{type:'item',find:{item:'axew-fang'}}]};
assert.equal(PCP.firstEventPlan(fang,cave,quest,now).act,'wait');
assert.equal(PCP.firstEventPlan(fang,{...cave,nodes:a.nodes},quest,now).act,'reset');
quest.items['axew-fang']=10;
assert.equal(PCP.firstEventPlan(fang,{...cave,nodes:[{id:610,once:'axew-nest',type:'static'}]},quest,now).act,'wait');
assert.equal(PCP.firstEventPlan(egg,a,quest,now).act,'stop');
assert.match(PCP.huntGate(quest,636),/冠军/);
quest.story.badges=['Maître Unys'];
assert.equal(PCP.huntGate(quest,636),'');
assert.equal(PCP.firstEventPlan(egg,{...a,chapter:69,nodes:[{type:'item',name:egg.route}]},quest,now).act,'wait');
const t=Array.from({length:168},(_,i)=>now+i*3600000).find(t=>PCP.eventOpen104(egg,quest,t));
assert(t);assert.equal(PCP.firstEventPlan(egg,a,quest,t).act,'go');
quest.wildGifts[egg.key]=true;
assert.equal(PCP.firstEventPlan(egg,a,quest,t).act,'stop');
