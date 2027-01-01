'use strict';
// Real route tables and the same catalog/target/preview path as the HUD.
// PCP_RESET672 can point to an extracted baseline for a repeatable comparison.
process.env.TZ='Asia/Shanghai';
const assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs');
const dir=path.resolve(process.env.PCP_RESET672||'chrome');
global.self=global;
require(path.join(dir,'core.js'));
const get=k=>require(path.join(dir,'data',k+'.json'));
const L=get('live'),W=get('wild'),wx=null,mega=get('mega');
L.routes105=get('route');
const game=fs.readFileSync(path.join(dir,'game.js'),'utf8');
const take=(a,b)=>{const i=game.indexOf(a),j=game.indexOf(b,i+a.length);assert(i>=0&&j>i);return game.slice(i,j)};
const setup=Function('PCP','L','wildData','window','x',
 'let saveSnapshot,saveObject,QCACHE=[],AR={tgt:"loop"};const parsedSave=()=>x.live,esc2=String;'+
 take('function chapterRaid90','async function recommend88')+take('let catalogKey104','// Only a completed planner')+
 'const mapActions={catalog:stoneCatalog104};'+
 take('const cnt=(S,g,sh)=>','let QCACHE=[]')+take('function blockWhy(a)','const vis=e=>')+
 take('  function stoneCondition(','  window.__pcpStoneCondition=stoneCondition;')+
 'window.__pcpStoneCondition=stoneCondition;'+take('let menu185;','  // Independent of the route worker')+
 'return ()=>{saveSnapshot=x.snap;saveObject=x.live;const t=tgts(),v=preview304(t,x.live,L,Date.now());return {t,v,html:resetOptions(v)}}');
let now=Date.parse('2026-12-01T22:00:01+08:00');Date.now=()=>now;
const team=['t0','t1','t2','t3','t4','t5'];
const raw={trainer:{since:3,id:8},adv:{chapter:73,unlocked:101,badges:[],gifts:{},nodes:[]},stats:{battles:99,hatched:9},
 mons:Array.from({length:1538},(_,i)=>({uid:'a'+i,id:25,level:8})).concat(team.map((uid,j)=>({uid,id:[480,481,482,716,717,323][j],level:99}))),
 items:{'axew-fang':4,'zygarde-cell':99},dex:{479:{caught:1},25:{caught:1}},team,mega:{g:{},s:{}},elite:{}};
const {items,mons,dex,...page}=raw;
const x={snap:PCP.slim(raw,{}),live:{...page,stoneParty:mons.slice(-6).map(({uid,id})=>({uid,id}))}};
const F={ci:73,list:[]},window={__pcpFarmNow:()=>({F,LIVE:L}),__pcpWX:wx,__pcpMegaD:mega};
const menu=setup(PCP,L,W,window,x);
const has=(r,v)=>r.t.some(t=>t.v===v);
const key='houndoominite';
let checks=0;
function check(){
 const r=menu(),cold=setup(PCP,L,W,{...window},x)();
 assert.deepEqual(r.t,cold.t);
 assert.deepEqual(r.v,cold.v);assert.equal(r.html,cold.html);
 assert.equal(new Set(r.v.map(t=>t.v)).size,r.v.length);
 const ranks=PCP.stoneRanks105(x.snap,W,L,wx,L.routes105,now);
 const best=ranks.get(key)?.[0],row=r.t.find(t=>t.k===key);
 if(best&&!raw.mega.g[key]){assert.equal(row?.ci,best.ci);assert.deepEqual(row.names,best.names)}
 if(ranks.joint?.[0])assert.equal(r.t.find(t=>t.kind==='combo')?.ci,ranks.joint[0].ci);
 checks++;return r;
}
const first=check();assert(has(first,'item:zygarde-cell'));assert(has(first,'item:orbs'));
const initial=first.html;
for(let i=0;i<10;i++)menu();
const times=[];
for(let j=0;j<7;j++){
 const start=performance.now();
 for(let i=0;i<50;i++){x.live.stats.battles++;assert.equal(menu().html,initial)}
 times.push(+(performance.now()-start).toFixed(2));
}
console.log('1544 members, party last, 50 frames ms',JSON.stringify(times),'median',times.slice().sort((a,b)=>a-b)[3]);
if(!process.env.BENCH672){
 x.snap.items['zygarde-cell']=100;assert(!has(check(),'item:zygarde-cell'));
 raw.mons.at(-6).id=25;x.snap=PCP.slim(raw,{});assert(!has(check(),'item:orbs'));
 x.snap.dexCaught=[25,47903];x.snap.dexLost=[479];assert(!has(check(),'rotom:47903'));
 now=Date.parse('2026-12-04T12:00:01+08:00');assert(!check().t.some(t=>t.k===key));
 now=Date.parse('2026-12-04T22:00:01+08:00');assert(check().t.some(t=>t.k===key));
 raw.mega.g[key]=raw.mega.s[key]=1;x.snap=PCP.slim(raw,{});assert(!check().t.some(t=>t.k===key));
 x.live.adv.badges=['Maître Unys'];assert(has(check(),'item:unova-stones'));
 x.snap.buffs={horde:{until:now+2000,key:'example'}};check();now+=2000;check();
 x.snap={...x.snap,seed:{since:3,id:42},dexCaught:[479],dexLost:[]};x.live.trainer=x.snap.seed;check();
 console.log('PASS',checks,'warm vs cold menus, live route ranking, joint drops, releases, roster, day/night, badge, buff and owner');
}
