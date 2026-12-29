'use strict';
const assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs');
const src=path.resolve('chrome');
global.self=global.window=global;
global.importScripts=(...files)=>files.forEach(f=>require(path.join(src,f)));
global.fetch=async file=>({ok:true,json:async()=>JSON.parse(fs.readFileSync(path.join(src,file),'utf8'))});
require(path.join(src,'worker.js'));
const C=PCC;
const mons=[248,473,461,464,471,131].map((i,j)=>({u:'o'+j,i,r:5,l:100,s:0,w:'box',x:0}));
const team=mons.map(x=>x.u);
const snap={seed:{id:'test676',since:1},mons,team,dexShiny:[],dexCaught:[],elite:{},story:{chapter:101,unlocked:101,badges:[]},under:{slots:[]}};
const loan=(u,i,group=u)=>({u,i,group,borrowed:true,r:5,l:100,s:1,sb:.12,statMult:1.10});
const loans=[loan('fast',409),loan('safe',142),loan('third',376)];
async function request(offers=loans,opt={}){
 let msg;
 global.postMessage=r=>{if(!['prog','idle'].includes(r.t))msg=r};
 await global.onmessage({data:{t:'friends472',kind:'boss',snap,base:'data/',bid:145,normal:true,rule:C.BOSSRULE.plain,
   reqId582:676,current:team,team,tempo647:true,offers,...opt}});
 return msg;
}
async function worker(offers=loans,opt={}){
 const msg=await request(offers,opt);
 assert(!msg?.error,msg?.error);
 assert.equal(msg.reqId582,676);assert.equal(msg.result.team.length,6);
 return msg.result;
}

(async()=>{
 const real=C.bossWin;
 let scenario,record;
 const sim=(n,steps,wins=n)=>({win:wins/n,dealt:1,samples:n,trial:{n,wins,meanWinSteps:steps,meanTurns:3}});
 C.bossWin=(id,t,sh,n,opt,...args)=>{
   const guest=t.find(x=>x.borrowed)?.u||'own';
   const k=t.map(x=>x.u).join('/');
   record.push({guest,n,k,seed:opt?.trialSeed});
   return scenario(guest,n,opt?.trialSeed,t,k);
 };
 const check=async(fn,expected,opts={},offers=loans)=>{
   scenario=fn;record=[];
   const start=JSON.stringify([snap,offers]);
   const r=await worker(offers,opts);
   assert.equal(JSON.stringify([snap,offers]),start,'mutated roster or guest');
   assert.equal(r.borrowed,expected,JSON.stringify([r.team,r.trial,expected]));
   assert.equal(r.trial.n,4000);
   assert.equal(r.team.filter(u=>offers.some(x=>x.u===u)).length,expected||r.retained&&opts.current?.some(u=>offers.some(o=>o.u===u))?1:0);
   if(expected)assert(r.team.includes(expected));
   assert.equal(new Set(r.team).size,6);
   assert(!JSON.stringify(r).match(/finalists|statMult|"group"/),'internal candidates leaked');
   const verify=record.filter(x=>x.n===2000);
   assert.equal(verify.length,new Set(verify.map(x=>x.k+':'+x.seed)).size,'repeated full replay');
   return r;
 };
 const fast=(g,n,seed)=>sim(n,{own:80,fast:20,safe:40,third:60}[g],g==='fast'&&seed===9713291?n-1:n);
 const a=await check(fast,'safe');
 assert.equal(a.trial.wins,4000);assert.equal(a.currentTrial.meanWinSteps,80);
 assert.equal(a.trial.meanWinSteps,40);
 assert(record.some(x=>x.guest==='safe'&&x.n===512),'one candidate used every seat');
 const sets=record.filter(x=>x.n===48).map(x=>x.k.split('/').sort().join('/'));
 assert.equal(sets.length,new Set(sets).size,'one lineup used two slots for the same guest');
 console.log('PASS fastest short sample lost 1/4000, safe loan replaces it');
 // The winner of the short sample isn't always the quickest confirmed team.
 await check((g,n)=>sim(n,g==='fast'&&n===2000?55:{own:80,fast:20,safe:40,third:60}[g]),'safe');
 await check((g,n,seed)=>sim(n,g==='fast'&&seed===9713291?81:{own:80,fast:20,safe:40,third:50}[g]),'safe');
 await check((g,n,seed)=>sim(n,g==='fast'&&seed===9713291?81:g==='fast'?20:80),null);
 await check((g,n,seed)=>sim(n,g==='own'?80:20,g!=='own'&&seed===9713291?n-1:n),null);
 const result=await check(fast,'safe',{priorityFriends:{mode:'only',groups:['safe','third']}});
 assert(!record.some(x=>x.guest==='fast'));assert.equal(result.trial.wins,4000);
 await check(fast,'safe',{priorityFriends:{mode:'prefer',groups:['fast','third']}});
 await check((g,n)=>sim(n,g==='own'?80:40),'safe',{priorityFriends:{mode:'prefer',groups:['safe']}});
 await check((g,n)=>sim(n,g==='own'?80:40),'safe',{priorityFriends:{mode:'only',groups:['safe']}},[loans[0],{...loans[1],i:409}]);

 // A confirmed current team takes precedence over a slower owned lineup.
 const current=[...team.slice(0,5),'third'];
 const preserve=await check((g,n)=>sim(n,{own:80,fast:40,safe:50,third:35}[g]),null,{current});
 assert(preserve.retained);assert.deepEqual(preserve.team,current);
 const pick2=await check(fast,'safe',{current});
 assert.equal(pick2.currentTrial.meanWinSteps,60);
 // A favourite that looks quicker in the short sample must not hide
 // a tied favourite. Never give up a win to use a favourite.
 const tie=await check((g,n,seed)=>sim(n,g==='own'?80:g==='safe'?(seed===9713291?53:30):40),
   'third',{priorityFriends:{mode:'prefer',groups:['safe','third']}});
 assert(tie.priorityFriend633);
 const stop=await check(fast,null,{deadline:Date.now()+800});
 assert.equal(stop.limited676,true);assert.equal(stop.retained,true);
 assert(!record.some(x=>x.n===2000&&x.guest!=='own'));
 // A roster with five own members and one already borrowed can still be full.
 const five=await check((g,n)=>sim(n,{own:80,fast:50,safe:60,third:35}[g]),null,
   {current,snap:{...snap,mons:mons.slice(0,5)},team:team.slice(0,5)});
 assert(five.retained);assert.deepEqual(five.team,current);
 const fill={snap:{...snap,mons:mons.slice(0,5),team:team.slice(0,5)},team:team.slice(0,5),current:[]};
 // Short all-wins can disappear in both full replays. Rank the verified
 // win counts before considering pace, even without a six-member reference.
 const near=(g,n)=>sim(n,{own:80,fast:15,safe:40,third:60}[g],
   n===2000?n-({fast:5,safe:1,third:3,own:8}[g]):n);
 const nearPick=await check(near,'safe',fill);
 assert.equal(nearPick.trial.wins,3998);
 const best=await check((g,n)=>sim(n,n===2000&&g==='fast'?50:{own:80,fast:20,safe:30,third:60}[g]),'safe',
   {...fill,priorityFriends:{mode:'prefer',groups:['safe','third']}});
 assert(best.priorityFriend633);
 const quick=record.filter(x=>x.n===48||x.n===512);
 assert.equal(quick.length,new Set(quick.map(x=>x.k+':'+x.n)).size,'re-screened a preferred guest');
 scenario=near;record=[];
 const short=await request(loans,{...fill,deadline:Date.now()+800});
 assert(short.limited676&&!short.result,'unfinished screening is not a missing member');
 assert(!record.some(x=>x.n===2000),'started a long replay after the cutoff');
 const kept=await check(near,null,{...fill,current,deadline:Date.now()+800});
 assert(kept.limited676&&kept.retained);assert.deepEqual(kept.team,current);
 const empty=await request([],{...fill,deadline:Date.now()+800});
 assert.equal(empty.error,'可上场成员不足');assert(!empty.limited676);
 console.log('PASS mandatory guest: verified wins before pace, preferred guest reuse and deadline safety');
 // Incomplete results never authorize replacement, even if the ratio is 1.
 await check((g,n,seed)=>g!=='own'&&n===512?sim(96,5):fast(g,n,seed),null);
 // A non-perfect reference keeps the existing win-first path.
 const regular=await check((g,n)=>sim(n,g==='fast'?20:40,Math.round(n*(g==='own'?.5:g==='safe'?.9:.6))),'safe');
 assert.equal(regular.trial.wins,3600);assert(record.filter(x=>x.n===512).length<=4);
 assert.equal(record.filter(x=>x.n===2000).length,4);
 C.bossWin=real;
 const pick=await worker();
 assert.equal(pick.trial.wins,4000);assert(pick.trial.meanWinSteps<pick.currentTrial.meanWinSteps);
 const by=new Map(mons.concat(loans).map(m=>[m.u,m]));
 const verify=C.raidReplay91(145,pick.team.map(k=>by.get(k)),C.shinyCtx(snap));
 assert.deepEqual(pick.trial,verify.trial);
 console.log('PASS real Zapdos',pick.borrowed,pick.currentTrial.meanWinSteps,pick.trial.meanWinSteps);
 // These two real lineups both win every replay. The 512-fight favourite
 // is slightly slower than the winner of the two independent full runs.
 const close=[306,299,169].map((i,j)=>({...loan('b'+j,i),l:90+3*j}));
 const final=await worker(close),ctx=C.shinyCtx(snap);
 const sample=C.friends472(145,mons,close,ctx,C.BOSSRULE.plain,team);
 const refMap=new Map([...mons,...close].map(m=>[m.u,m]));
 const replay=r=>C.raidReplay91(145,r.team.map(u=>refMap.get(u)),ctx);
 const previous=replay(sample),selected=replay(final);
 assert.equal(sample.borrowed,'b0');assert.equal(final.borrowed,'b2');
 assert.equal(previous.trial.wins,4000);assert.equal(selected.trial.wins,4000);
 assert.deepEqual(selected.trial,final.trial);
 assert(selected.trial.meanWinSteps<previous.trial.meanWinSteps);
 console.log('PASS two unbeaten loans',previous.trial.meanWinSteps,selected.trial.meanWinSteps);

 // Five owned + a compulsory guest. Short trials put Aerodactyl first,
 // but the two independent 2,000-fight replays expose six losses.
 const own5=mons.slice(0,5).map(x=>({...x,r:3,l:98})),ids5=own5.map(x=>x.u);
 const vacant={snap:{...snap,mons:own5,team:ids5},team:ids5,current:[]};
 const finalSlot=[{...loan('a',142),l:96,statMult:1},{...loan('b',376),statMult:1}];
 const verify5=g=>C.raidReplay91(145,[...own5,g],C.shinyCtx(vacant.snap));
 const old5=C.friends472(145,own5,finalSlot,ctx,C.BOSSRULE.plain,ids5);
 assert.equal(old5.borrowed,'a');assert.equal(old5.trial.wins,512);
 const [miss,perfect]=finalSlot.map(verify5);
 assert.equal(miss.trial.wins,3994);assert.equal(perfect.trial.wins,4000);
 for(const current of [[],ids5]){
   const best5=await worker(finalSlot,{...vacant,current});
   assert.equal(best5.trial.n,4000,'never present the 512-trial screen as the completed team');
   assert.equal(best5.borrowed,'b');assert.deepEqual(best5.trial,perfect.trial);
   if(current.length)assert.deepEqual(best5.team,[...current,'b']);
 }
 const restricted=await worker(finalSlot,{...vacant,priorityFriends:{mode:'only',groups:['a']}});
 assert.equal(restricted.borrowed,'a');assert.deepEqual(restricted.trial,miss.trial);
 assert.equal(C.bossPace514(restricted),'','six losses must not be called a perfect team');
 console.log('PASS mandatory guest: 512/512 short favourite lost 6/4000, confirmed 4000/4000 selected');
})().catch(e=>{console.error(e);process.exitCode=1});
