'use strict';
// Match native offer decisions, including the daily quota and late settlement.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const read=p=>fs.readFileSync(path.join(__dirname,p),'utf8').replace(/\r\n/g,'\n');
let core=read('../chrome/core.js');
const P={},M=60000;
Function('P','MINUTE',core.slice(core.indexOf('const paris107='),core.indexOf('// Use only the posted label')))(P,M);
const src=fs.readFileSync(process.env.PCP_PUBLIC_APP||'dist/public509-app.js','utf8');
function cut(a,b,start=0){
  const i=src.indexOf(a,start),j=src.indexOf(b,i);
  assert(i>=0&&j>i&&j-i<3000,a);
  return src.slice(i,j);
}
const cfg=Function('return {'+cut('SHINY_TICK:[','},ONLINE_TRADE:')+'}')();
const W=Function('t',cut('const Ve=k=>()=>{k|=0,k=k+1831565813',',ja=[',3200000)+';'+
  cut('function he(k){const $=t().SHINY_MOOD','function T(k,$,R,n,I)')+
  ';return {speed:k=>O(Math.floor(k/6e4)),mood:k=>he(Math.floor(k/6e4))}')(()=>cfg);
const decide=Function('Re','const '+cut('se=c=>{let ie=2166136261','const da=()=>Array.isArray(E.S.worldOuts)',3259000)+
  'const '+cut('Gt=(c,ie=Date.now())=>{Xe',';async function Xt(c)')+';return Gt')(()=>W);
const now=Date.parse('2026-12-24T22:59:00Z'),day=P.tradeState107({}, {},now).day;
const base={world:true,id:'world-0',at:now,ready:0,expires:now+180*M,mon:{id:1,shiny:true},want:2,day};
for(let i=0;i<1200;i++){
  const k=i%3+1,at=now+(i-600)*(17*M),o={...base,id:'world-'+at,at,expires:at+180*M,
    tx:cfg.SHINY_TICK[k],tp:cfg.SHINY_TICK_P[k],tf:cfg.SHINY_TICK_FIRST[k],tr:cfg.SHINY_TICK_DECAY,
    t0:3+i%50+.123,tt:cfg.SHINY_TARGET[k],ta:cfg.SHINY_AFTER,sure:!!cfg.SHINY_SURE[k]};
  const ref={...o};decide(ref,o.expires);
  assert.equal(P.npcTime409(o),ref.no?0:ref.ready,i);
}

for(let i=0;i<100;i++){
  const o={...base,mon:{id:1},ready:now+i*1000,ask:.3,roll:i/100},ref={...o};
  decide(ref,o.expires);assert.equal(P.npcTime409(o),ref.no?0:ref.ready);
}
console.log('Official Xe/Gt vs prediction: 1300 matched');
const data={sp:{1:{},2:{}},market72:{tiers:{1:2}}};
const state={worldReset1912:1,worldDay:{d:day,ns:[0,0,1]}};
const row={...base,ready:now+5000};
const rows=(orders,S=state,t=now)=>P.npcOrders409({...S,worldOuts:orders},{},data,t);
const cases=[];
function check(name,got,want){if(got!==want)cases.push({name,got,want})}
check('cap',rows([row])[0].state,'cap');
check('reset',rows([row],{...state,worldReset1912:0})[0].state,'match');
data.market72.tiers[1]=3;
check('tier clamp',rows([row])[0].state,'cap');
data.market72.tiers[1]=2;
const next={...row,ready:now+61001,day:undefined};
check('legacy next day',rows([next,{...next,id:'world-1'}])[1].state,'cap');
check('prior day exempt',rows([{...next,day}])[0].state,'match');
check('saved order',rows([row,{...row,id:'world-2',ready:now+1}],{},now+6000).map(x=>x.state).join(','),'match,cap');
check('seconds',P.npcText409(rows([next])[0],now).endsWith('1 分 2 秒'),true);
check('late catch-up',P.npcText409(rows([row],{},row.expires)[0],row.expires).includes('已到预计接单时间'),true);
check('no target',rows([{...row,want:0,anyId:null}])[0].state,'target');
check('expired unmatched',P.npcText409({state:'none',expires:now},now).includes('已到期'),true);
assert.deepEqual(cases,[]);
console.log('10 quota, clock and settlement checks passed');
