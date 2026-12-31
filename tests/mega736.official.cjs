'use strict';
// Offline public clients and synthetic saves. Never touch a user's browser.
const assert=require('node:assert/strict'),path=require('node:path');
const {loadOfficialBundle}=require('../scripts/audit-official569.cjs');
const {client}=require('./client673.cjs');
global.self=global;
require('../chrome/core');require('../chrome/decisions');
const root=process.env.PCP_DIST633||'dist';
function oracle(id){
  const f=path.join(root,'public-'+id+'-app.js');
  assert.equal(client(f).id,id);
  const A=loadOfficialBundle(f).win;
  A.UI={fmt:String};A.Game.load();A.Adventure.ensure();
  return A;
}
const old=oracle('06354'),A=oracle('0640'),R=A.MegaRaid,G=A.Game,S=G.S;
const now=Date.parse('2026-12-29T12:00:00Z');
let time=now,poster=71501,tests=0;
G.time=()=>time;
A.Cloud={touch(){},user:true,megaRaid:{week:async()=>({data:{week:R.weekKey(),boss:poster}})}};
Object.assign(S,{trainer:{id:'fixture',since:1701000000000},elite:{},team:[],pension:{mons:[],eggs:[],supIn:1,pts:0}});
function snapshot(){
  const snap=PCP.slim(S,{client640:true});
  assert.equal(snap.client640,true);
  const day=PCP.ugDate(time);
  snap.program8=PCP.day8({v:1,day,mega:{week:day,boss:poster}},day);
  return snap;
}
function compare(){
  const snap=snapshot(),day=snap.program8.day;
  const event=PCP.megaEvent417(snap.program8,day,snap);
  assert.deepEqual(event.ids,Array.from(R.bosses()));
  assert.deepEqual(event.left,Array.from(R.left()));
  assert.equal(event.id,R.chosen());
  const pr=PCP.raidPriority105(snap,day);
  assert.equal(pr.id,R.chosen()||0);
  if(!event.id||!event.left.includes(event.id))assert.equal(pr.active,false);
  const legacy=PCP.megaEvent417(snap.program8,day,{...snap,client640:false});
  assert.deepEqual(legacy,{id:poster,slot:day});tests++;
}
(async()=>{
  assert.equal(old.MegaRaid.POSTERS,undefined);
  assert.equal(old.CONFIG.MEGA_RAID.PITY,undefined);
  for(const id of R.BOSSES){
    poster=id;G.setClock(time);
    await R.loadWeek();
    const group=Array.from(R.bosses());assert(group.includes(poster));
    const all=[...new Set(group.map(x=>A.LegendZones.get(x).base))];
    S.megaRaid={};S.adv.zone=null;
    for(let mask=0;mask<2**all.length;mask++){
      S.mons=all.filter((b,j)=>mask&(1<<j)).map((id,i)=>({uid:'m'+i,id,level:100}));
      S.elite={};S.megaRaid={};compare();
      for(const selected of group){
        R.picked(selected);compare();
        S.megaRaid.pick.w='2021-01-05';compare();
        R.picked(selected);
        S.adv.zone={id:group.at(-1)};compare();
        S.adv.zone=null;
        S.elite[selected]={r:{t:5},mc:{caught:true},cx:{caught:true}};compare();
      }
    }
    for(const k of [0,1,248,249,250,251,295,400,920,1237,1238,1239,1400]){
      S.elite={[id]:{mc:{tries:k},cx:{tries:1400-k}}};
      const snap=snapshot();
      for(const shiny of [true,false]){
        const c=PCP.megaCapture640(snap,id,shiny);
        assert.equal(c.rate,R.odds(id,shiny));
        assert.equal(c.tries,shiny?1400-k:k);
        assert.equal(PCP.megaCapture640({...snap,client640:false},id,shiny).rate,.01);
        const counter=shiny?S.elite[id].cx:S.elite[id].mc;
        const start=counter.tries;
        let q50=0,q90=0,mean=0;
        for(let n=1,left=1;left>1e-16;n++){
          mean+=left;left*=1-R.odds(id,shiny);
          counter.tries++;
          if(!q50&&left<=.5)q50=n;
          if(!q90&&left<=.1)q90=n;
        }
        counter.tries=start;
        assert.deepEqual([c.q50,c.q90,c.mean],[q50,q90,Math.round(mean)]);
        assert.deepEqual(PCP.legendBattles658(start,1,1,true),{q50,q90,mean:Math.round(mean)});
        tests++;
      }
    }
    time+=7*86400000;
  }
  // Owned includes pension residents and deployed members, never guests.
  poster=73821;G.setClock(time);await R.loadWeek();
  S.mons=[];S.elite={};S.megaRaid={};
  S.pension.mons=[{mon:{uid:'p',id:382},sup:true}];
  S.under={slots:[{mons:[{uid:'u',id:383},{uid:'f:1',id:384,lent:true}]}]};
  compare();assert.deepEqual(Array.from(R.left()),[73821,73831]);
  S.elite[73821]={got:{1:'capture'},t:5,cx:{caught:true}};
  compare();assert.equal(R.chosen(),73831);
  assert.equal(PCP.megaRate640(249),.01);
  assert.equal(PCP.megaRate640(250),.011);
  // A battle loss does not advance the counter. Independently propagate
  // probabilities per number of failed throws instead of using a binomial.
  for(const tries of [0,247,249,250,291,639,1239])for(const win of [.23,.5,.835]){
    const q=PCP.legendBattles658(tries,1,win,true);
    const a=new Float64Array(q.q90+2);a[0]=1;
    let q50=0,q90=0;
    for(let n=1;n<=q.q90+1;n++){
      let left=0;
      for(let i=n;i>=0;i--){
        const miss=i?1-Math.min(1,.01+Math.max(0,tries+i-250)*.001):0;
        a[i]=a[i]*(1-win)+(i?a[i-1]*win*miss:0);left+=a[i];
      }
      if(!q50&&left<=.5+1e-12)q50=n;
      if(!q90&&left<=.1+1e-12)q90=n;
    }
    assert.deepEqual([q.q50,q.q90],[q50,q90]);tests++;
  }
  // An independent exact enumerator for short routes, with a switch mid-run.
  for(const stage of [0,1,5,6])for(const tries of [0,249,840,1238])for(const shift of [0,3,12,17]){
    const main=[.8,.95,.7,.9,.85,1,.61],backup=[.9,.73,.99,.6,.4,1,.92];
    const delays=[3,4,3,4,3,5,3],end=41;
    const report={stage,main,counters640:{0:tries,6:tries+1},routes:[{kind:'released',ready:shift,backup}]};
    const output=PCDecisions.timedWindow(report,end,delays);
    const got=output.at(-1);
    const memo=new Map();
    function visit(t,j,k,pre){
      if(j===7)return 1;
      const key=[t,j,k,+pre].join();
      if(memo.has(key))return memo.get(key);
      const next=t+delays[j];
      if(next>(pre?shift:end))return pre?visit(shift,j,k,false):0;
      const w=(pre?backup:main)[j],ball=j===0||j===6,p=ball?Math.min(1,.01+Math.max(0,k-249)*.001):1;
      const v=(1-w)*visit(next,j,k,pre)+w*p*visit(next,j+1,j===5?tries+1:0,pre)+
        (p<1?w*(1-p)*visit(next,j,k+1,pre):0);
      memo.set(key,v);return v;
    }
    const want=visit(0,stage,stage===6?tries+1:tries,!!shift);
    assert(Math.abs(got.shiny-want)<1e-12,[stage,tries,shift,got.shiny,want].join());
    tests++;
  }
  console.log('PASS MegaRaid 0.6.40',tests,'poster, eligibility, counters and exact route cases');
})().catch(e=>{console.error(e.stack.slice(-1400));process.exitCode=1});
