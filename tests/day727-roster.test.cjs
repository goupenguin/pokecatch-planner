'use strict';
// Count the actual eligibility checks. Exercise both versions in the same
// process with the same snapshot, date, side conditions and member order.
const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const {execFileSync}=require('node:child_process');
const base=process.env.DAY727_REF||'4d4fe196';
const now=Date.parse('2026-12-15T12:00:00Z');
function load(ref,instrument){
  const c={console,checks:0};c.self=c;vm.createContext(c);
  for(const name of ['reminders','core','decisions']){
    const path='chrome/'+name+'.js';
    let code=ref?execFileSync('git',['show',ref+':'+path],{encoding:'utf8',maxBuffer:10*1024*1024,windowsHide:true}):fs.readFileSync(path,'utf8');
    const point='function restriction(mon,key,bay){';
    if(instrument&&name==='core'){
      assert.equal(code.split(point).length,2);
      code=code.replace(point,point+'globalThis.checks++;');
    }
    vm.runInContext(code,c,{filename:path});
  }
  return c;
}
const old=load(base,true),current=load(null,true),day=current.PCP.ugDate(now);
function sample(n,where=0){
  const mons=Array.from({length:n},(_,i)=>({i:i%721+1,l:80,r:2,u:i+1,w:i<where?'pension':'box'}));
  return {seed:{since:1700000000,id:727},mons,wildN:1200,eggs:[],story:{unlocked:101},
    under:{day,sent:0,slots:[],next:['dark','flooded','volcanic','crystal'],extra:3,used:{},regionBlocked:[]}};
}
function observed(c,s){
  const roster=c.PCP.ugRoster(s,day);
  const get=()=>c.PCDecisions.agenda(s,{now,roster},[]).canSend;
  c.checks=0;const answer=get(),cold=c.checks;
  for(let i=0;i<10;i++)assert.equal(get(),answer);
  return {answer,cold,repeat:c.checks-cold};
}
for(const [name,s] of [['open',sample(1544)],['two',sample(1544,1542)],['last three',sample(1544,1541)],
  ['used',{...sample(1544),under:{...sample(0).under,sent:10}}]]){
  const a=observed(old,s),b=observed(current,s);
  assert.equal(a.answer,b.answer);
  console.log(name,JSON.stringify({old:a,next:b}));
  assert(b.cold<=a.cold);assert.equal(b.repeat,0);
}
let x=727;
const random=n=>(x=(Math.imul(x,1664525)+1013904223)>>>0)%n;
for(let i=0;i<900;i++){
  const s=sample(3+random(20));
  s.eventTeams={};s.zoneTeam218=[];s.candy={run:{mons:[]}};
  for(const m of s.mons){
    const id=String(m.u);
    switch(random(12)){
    case 0:m.w='pension';break;
    case 1:s.under.used[id]=true;break;
    case 2:s.zoneTeam218.push(id);break;
    case 3:s.under.regionBlocked.push(id);break;
    case 4:s.candy.run.mons.push(m.u);break;
    case 5:m.w='under0';break;
    case 6:case 7:case 8:(s.eventTeams['under:'+random(4)]??=[]).push(m.u);break;
    }
  }
  if(i%5===0)s.eventTeams['under:0']=s.eventTeams['under:1']=[1,2,3];
  if(i%7===0)s.under.slots=[{bay:1,mons:[1,2,3],end:now+4000}];
  if(i%13===0)s.under.day='2026-12-14';
  if(i%17===0)s.under.sent=10;
  if(i%19===0)s.mons.push({...s.mons[0],w:'pension'});
  if(i%23===0){
    s.program8={day,mega:73821};s.elite={};
    s.eventTeams['zone:73821']=[1,2,3,4,5,6];
  }
  const roster=current.PCP.ugRoster(s,day);
  for(const bay of [i%4,(i+2)%4,0,3,2,1]){
    const count=Array.from(roster.byUid.values()).filter(m=>!roster.reason(m.u,bay)).length;
    assert.equal(roster.canFill(bay),!!(roster.runs&&count>=3),'case '+i+', bay '+bay);
  }
}
console.log('PASS 5,400 bay decisions against member-by-member eligibility');
