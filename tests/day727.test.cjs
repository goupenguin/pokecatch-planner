'use strict';
const assert=require('node:assert/strict');
global.self=global;
for(const f of ['reminders','core','decisions'])require('../chrome/'+f+'.js');
const now=Date.parse('2026-12-15T22:59:59.999Z'),day=PCP.ugDate(now);
const seed={since:17,id:727},owner=JSON.stringify(seed);
const mons=Array.from({length:12},(_,i)=>({u:String(i+1),i:i+1,l:90,w:'box'}));
const s={seed,story:{unlocked:101},elite:{},program8:{day},wildN:31,eggs:[{hatchAt:now}],
  mons,dexShiny:[],candy:{ignoreLock:true},bloc:{played:day,runs:2},under:{day,used:{},regionBlocked:[],slots:[],next:['dark'],sent:7}};
const item={at:51,seed:'17:727',id:4},manual={items:[item]};
const kinds=(snap=s,queue=manual,opts={})=>{
  const p=PCDecisions.agenda(snap,{now,queue,...opts},[]);
  assert.equal(new Set(p.actions.map(a=>a.tab)).size,p.actions.length);
  return p.actions.map(a=>a.kind);
};
const first=(...args)=>kinds(...args).slice(0,3);
const active={...s,program8:{day,mega:73821},eventTeams:{'zone:73821':mons.slice(0,6).map(m=>m.u)}};
const back={...active,under:{...s.under,slots:[{bay:0,mons:['1','2','3'],end:now}]}};
const auto={...item,smart690:true,rescue102:true};
const done={...s,eggs:[],under:{...s.under,sent:8},candy:{...s.candy,played:day,runs:2}};
const daily={...s,program8:{day,bosses:{kanto:25}},raidDaily:{day,open:true,draw:{day,reg:'kanto'},done:[]}};
const cases=[
 ['manual before routine',first(),['book','egg','dispatch']],
 ['manual behind active raid',first(active),['raid','book','egg']],
 ['return needed by raid',first(back),['return','raid','book']],
 ['20 encounters',first(back,{items:[{...item,at:50}]}),['catch','return','raid']],
 ['live encounter',first({...back,rst:{battleShiny:true}},{}),['catch','return','raid']],
 ['completed raid',first({...active,elite:{73821:{cx:{caught:true}}}}),['book','egg','dispatch']],
 ['auto does not displace routine',first(s,{items:[auto]}),['egg','dispatch','factory']],
 ['manual behind auto',first(s,{items:[auto,{...item,at:52}]}),['book','egg','dispatch']],
 ['manual wish',first(s,{wishes:[{id:25,owner}]}),['book','egg','dispatch']],
 ['auto wish',first(s,{wishes:[{id:25,owner,auto:true}]}),['egg','dispatch','factory']],
 ['completed daily',kinds(done,{}, {dexComplete:true}),[]],
 ['new game day',kinds(done,{}, {dexComplete:true,now:now+1}),['factory','bloc','sync']],
 ['confirmed daily',first(daily),['daily','book','egg']],
 ['caught daily',first({...daily,raidDaily:{...daily.raidDaily,done:['kanto']}}),['book','egg','dispatch']],
 ['unconfirmed daily',first({...daily,raidDaily:{day,open:true,done:[]}}),['book','egg','dispatch']],
 ['old daily',first({...daily,program8:{...daily.program8,day:'2026-12-14'}}),['book','egg','dispatch']],
 ['repeated attempt unavailable',first({...daily,raidDaily:{...daily.raidDaily,done:['johto']}}),['book','egg','dispatch']],
 ['ongoing block',kinds({...done,bloc:{...done.bloc,run:{}}},{},{dexComplete:true}),['bloc']],
 ['current run',first({...done,candy:{...done.candy,run:{mons:[]}}},{}),['running','dex']],
 ['extra attempt',first({...done,program8:{day,candyReset:now},candy:{...done.candy,last:{day,at:now-1}}},{}),['factory','dex']]
];
for(const bad of [{at:30},{status:'missed'},{status:'settled'},{status:'cancelled'},{owner:'other'},{seed:'17:999'}])
  cases.push([JSON.stringify(bad),kinds(done,{items:[{...item,...bad}],wishes:[{id:25,owner:'other'}]}),['dex']]);
const failures=[];
for(const [name,got,expected] of cases)try{assert.deepEqual(got,expected)}catch{failures.push({name,got,expected})}
assert.deepEqual(failures,[]);
console.log('PASS DAY727 priorities, expiry and daily reset',cases.length);
