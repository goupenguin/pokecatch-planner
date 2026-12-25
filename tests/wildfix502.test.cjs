'use strict';
const vm=require('node:vm'),assert=require('node:assert/strict');
const root=require('node:path').basename(__dirname)==='dist'?'./wildfix502':'..';
const read=name=>require('node:fs').readFileSync(__dirname+'/'+root+'/chrome/'+name+'.js','utf8');
const C=vm.createContext({});C.self=C.window=C;
for(const f of ['core','calc','save-worker'])vm.runInContext(read(f),C);
const game=read('game');
vm.runInContext(game.slice(game.indexOf('let lockTrail=null'),game.indexOf('function saveSnipeResults(')),C);
const P=C.PCP,W={ch:[{i:0,label:'A',reg:'kanto',routes:[{nm:'field',wild:4}]}]};
const L={uid:'test',at:7,id:25,ci:0,nm:'field',part:1},later={...L,uid:'later',at:10};
const b=(id,kind='wild',wk=7)=>({kind,wk,enemies:[{id,shiny:true}]});
const m=(id,wk=7)=>({id,wk,shiny:true});
let msg,i=0,now=1800000000000;
const run=C.__pcpCreateSaveProcessor({...C,postMessage:x=>msg=x});
async function frame(n,battle=null,mons=[],ack,extra={}){
 const raw={trainer:{since:1,id:'mock'},wildN:n,stats:{battles:999},mons,dex:{25:{shiny:true}},adv:{chapter:0,nodes:[{name:'field',type:'wild'}],battle},...extra};
 await run({data:{id:++i,type:'save',lockOnly:true,raw:JSON.stringify(raw),lockAck:ack}});
 assert.equal(msg.type,'result',msg.message);
 const s=msg.snapshot;
 assert.equal(s.wildN,Number.isSafeInteger(n)&&n>=0?n:null);
 assert.equal(JSON.stringify(s.rst),JSON.stringify(P.slim(raw).rst));
 return s;
}
function step(s,q=[L,later]){
 const opt={now:++now,reuseReceipts:true};
 const head=(q.items||q)[0];
 C.noteLockTrail(head,s,'frame',now);
 const one=P.wildLockReconcile(head,s,W,null,opt);
 const r=P.wildLockQueueReconcile(q,s,W,null,opt);
 const rows=C.snipeRows(s,r,now);
 return {one,r,rows,q:r.queue};
}
function check(label,actual,expected){
 const ok=JSON.stringify(actual)===JSON.stringify(expected);
 console.log(ok?'PASS':'FAIL',label,JSON.stringify(actual),ok?'':'expected '+JSON.stringify(expected));
 if(!ok)process.exitCode=1;
}
(async()=>{
 const fresh=()=>vm.runInContext('lockTrail=null',C);
 for(const n of [null,'7',-1,7.5,0,8])await frame(n);
 console.log('PASS worker counter and slim battle parity');
 let x=step(await frame(8,b(16)));
 check('wrong shiny in battle',[x.one.status,x.rows[0]?.report.actualId,x.q.items[0]?.at],['expired',16,10]);
 fresh();x=step(await frame(8,null,[m(16)]));
 check('wrong shiny caught',[x.one.status,x.rows[0]?.report.actualId],['expired',16]);
 fresh();x=step(await frame(8,b(25)));
 check('live target',[x.one.status,x.one.blockManualReset,x.rows.length],['encountered',true,0]);
 const seen=x.q;
 x=step(await frame(8),seen);
 check('dex shiny alone',[x.one.outcome,x.rows[0]?.report.actualId],['pending',25]);
 x=step(await frame(8,null,[m(25)]),seen);
 check('caught',[x.one.outcome,x.rows[0]?.status],['caught','caught']);
 for(const n of [7,6]){
  fresh();const a=step(await frame(8,b(25)));
  const back=step(await frame(n),a.q),head=back.q.items[0];
  check('rollback '+n,[head?.seenBattleAt??null,head?.seenEnemy??null,head?.armedWildN??null],[null,null,n===7?7:null]);
  const end=step(await frame(9),back.q);
  check('rollback trail '+n,end.rows[0]?.report.actualId??null,null);
 }
 fresh();x=step(await frame(8,b(16,'boss')));
 check('boss excluded',[x.one.status==='encountered',x.rows[0]?.report.actualId??null],[false,null]);
 fresh();x=step(await frame(8,b(25),[m(16)]));
 check('stale receipt vs live target',[x.one.status,x.rows.length],['encountered',0]);
 fresh();x=step(await frame(8,b(16),[m(25)]));
 check('stale target receipt vs live wrong shiny',[x.rows[0]?.status,x.rows[0]?.report.actualId],['missed',16]);
 fresh();x=step(await frame(6,null,[m(25),m(25,10)]));
 check('future receipts after rollback',[x.one.unlock,x.q.items.length],[false,2]);
 fresh();x=step(await frame(8,null,[{...m(25),ot:'foreign'},m(25,6)]),seen);
 check('foreign and prior ordinal',x.one.outcome,'pending');
 fresh();x=step(await frame(8,{...b(16),enemies:[{id:16},{shiny:true}]}));
 check('missing shiny id must not borrow ordinary id',x.rows[0]?.report.actualId??null,null);
 fresh();const first=step(await frame(8,b(25)));
 const rewind=step(await frame(6),first.q);
 const again=step(await frame(8,b(25)),rewind.q);
 check('new sighting timestamp',again.q.items[0]?.seenBattleAt,now);
 fresh();x=step(await frame(11,b(25,'wild',10),[m(25,10)]));
 check('later live period not pre-settled',x.r.settledLater.length,0);
 fresh();x=step(await frame(8,{...b(16),raid:true}));
 check('raid flag excluded',x.rows[0]?.report.actualId??null,null);
 fresh();x=step(await frame(8,null,[m(16),m(25,10)]));
 check('head receipt must not validate a future receipt',x.r.settledLater.length,0);
 fresh();x=step(await frame(11,null,[m(16),m(25,10)]));
 check('two results one transition',[x.rows.length,x.r.missed.length,x.r.settledLater.length,x.q.closed31],[2,1,1,1]);
 fresh();x=step(await frame(8,b(16),[m(25)]),[L]);
 check('single lock live mismatch',[x.rows[0]?.status,x.rows[0]?.report.actualId],['missed',16]);
 fresh();x=step(await frame(7,null,[m(25),m(25,10)]),seen);
 check('rewind to target ignores old box',[x.q.items.length,x.q.items[0]?.seenBattleAt,x.rows.length],[2,null,0]);
 fresh();x=step(await frame(8,null,[m(25,10)]));
 check('isolated future receipt',x.r.settledLater.length,0);
 fresh();x=step(await frame(11,null,[m(25),m(25,10)]));
 check('confirmed pair',[x.rows.map(r=>r.status),x.q.items.length],[['caught','caught'],0]);
 await frame(8,null,[m(25)]);const ack=i;
 await frame(8,null,[m(16)],ack);
 check('changed species invalidates worker reference',[msg.lockRef??null,msg.snapshot.mons?.[0]?.i],[null,16]);
 await frame(8,null,[],undefined,{fmt:2,mz:{m:[[0,25,0,0,0,0,0,{id:16,shiny:true,wk:7}]]}});
 check('packed override',msg.snapshot.mons[0]?.i,16);
})().catch(e=>{console.error(e.stack);process.exitCode=2});
