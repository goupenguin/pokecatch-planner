const assert=require('node:assert/strict');
global.self=global;
require('./core');
async function race(promise){
 const jobs=[],log=[],keys=Object.keys(PCP.ugGoals);
 let listen,store='legend',visible,expected;
 const api={runtime:{},storage:{local:{
   get(k,cb){const old=store,run=f=>jobs.push(()=>f({[k]:old}));
     return promise?new Promise(run):run(cb)},
   set(x,cb){const run=f=>jobs.push(()=>{store=x.pcpUgGoal;log.push(store);listen({pcpUgGoal:{newValue:store}},'local');f()});
     return promise?new Promise(run):run(cb)}
 }}};
 global.browser=promise?api:undefined;
 const choose=PCP.ugSelection201(api,v=>visible=v,f=>listen=f);
 const step=async i=>{jobs.splice(i%jobs.length,1)[0]();await Promise.resolve()};
 for(let round=0;round<100;round++){
   for(let i=0;i<10;i++){
     expected=keys[(round*7+i)%keys.length];choose(expected);
     listen({pcpUgGoal:{newValue:'legend'}},'local');
     if(jobs.length&&i%4===1)await step(round+i);
     assert.equal(visible,expected);
   }
   while(jobs.length)await step(round);
   assert.equal(store,expected);assert.equal(visible,expected);
   store='mega';listen({pcpUgGoal:{newValue:store}},'local');
   store='money';listen({pcpUgGoal:{newValue:store}},'local');
   await step(1);await step(0);assert.equal(visible,'money');
 }
 assert(log.length<=400);console.log(promise?'Firefox':'Chrome','1000 input changes, writes',log.length);
}
(async()=>{
 await race(false);await race(true);
 const now=Date.parse('2026-12-17T08:30:00Z'),day=PCP.ugDate(now);
 const s=PCP.slim({trainer:{id:1,since:2},mons:[],adv:{unlocked:100,badges:{'Maître Kalos':true}},elite:{382:{cx:{tries:27}}}});
 assert.equal(s.elite[382].cx.tries,27);
 assert.equal(PCP.ugGoal({...s,ugGoal:'mega'}),'mega');
 assert.equal(PCP.ugGoal({...s,story:{unlocked:92},ugGoal:'mega'}),'legend');
 const daily=(under,t=now)=>PCP.dailyTiles({...s,under},t).find(x=>x.key==='ug');
 const u={day,extra:3,sent:2,slots:[]};
 assert.equal(daily(u).value,8);assert.equal(daily(u,now+86400000).value,'待核');
 assert.equal(daily({...u,sent:10}),undefined);
 for(const sent of [-1,11,undefined,null,'',true,'2e0'])assert.equal(daily({...u,sent}).value,'待核');
 assert.equal(daily({...u,slots:[{end:now}]}).value,'领1');
 const resources={...s,worldLive:true,eggs:[{hatchAt:now}],under:u,story:{badges:['Maître Sinnoh','Maître Kalos','Maître Hoenn']},candy:{runs:1,played:day},bloc:{runs:0,played:day}};
 const values=Object.fromEntries(PCP.dailyTiles(resources,now).map(x=>[x.key,x.value]));
 assert.equal(values.egg,'领1');assert.equal(values.candy,1);assert.equal(values.bloc,2);
 assert(!PCP.dailyHTML({...resources,under:{...u,day:'old'}},now).includes('待核</b><small>地下</small><i'));
 console.log('PASS daily rollover, invalid quotas, eggs, candy, bloc, badges, elite count');
})().catch(e=>{console.error(e);process.exitCode=1});
