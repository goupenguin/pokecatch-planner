'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
global.self=global;
require('../chrome/core.js');
const P=global.PCP,read=name=>fs.readFileSync(__dirname+'/../chrome/'+name+'.js','utf8');
const game=read('game'),app=read('app'),sync=read('sync');
const part=(s,a,b)=>{const x=s.indexOf(a),y=s.indexOf(b,x);assert(x>=0&&y>x,a);return s.slice(x,y)};
const start=Date.parse('2026-12-24T22:59:58Z'),W={ch:[{i:0,label:'A',reg:'kanto',routes:[{nm:'field',wild:4}]}]};
const lock={uid:'test',at:7,nm:'field',ci:0,id:25,part:1,createdAt:start-2000};
const battle=(id=25,shiny=true)=>({kind:'wild',wk:7,enemies:[{id,shiny}]});
const shot=(wildN=8,b=null,mons=[],opts={})=>P.lockSnapshot({trainer:{id:opts.owner||'A'},wildN,mons,buffs:opts.buffs,
  stats:{caught:100,throws:200},dex:{25:{shiny:true}},
  adv:{chapter:0,unlocked:1,nodes:[{name:'field',type:'wild'}],battle:b,...opts.adv}});
const q=(s=shot(7))=>P.wildLockQueueNormalize([lock],W,s);
const run=(queue,s,now=start,opt={})=>P.wildLockQueueReconcile(queue,s,W,null,{now,capture:{25:[45,0],16:[255,0]},...opt});
const receipt={id:25,wk:7,shiny:true};
function create(){
 const data={},ctx={PCP:P,window:{},sprImg:()=>'',nm:id=>'M'+id,esc:s=>String(s).replaceAll('<','&lt;'),huntLink:()=>'',dateCN:()=>'2026-12-24',PCR:{HM:()=>''},wildNm:String,
   browser:{storage:{local:{get:async()=>data,set:async x=>Object.assign(data,x)}}}};
 vm.runInNewContext(part(game,'let lockTrail=', 'function huntStore(')+part(app,'function snipeBook(','// Only planner previews')+
   part(sync,'function traceRows(','function pick(')+';this.wait=()=>resultWrites;',ctx);
 return Object.assign(ctx,{data});
}
test('79 duplicate-to-candy, wrong or missing receipts never prove a failed throw',()=>{
 const s=shot(8,battle()),ctx=create(),seen=run(q(),s);
 assert.equal(seen.rec.status,'encountered');
 for(const mons of [[],[{...receipt,wk:8}],[{...receipt,ot:'foreign'}],[{...receipt,shiny:false}]]){
   const end=shot(8,null,mons),res=run(seen.queue,end,start+4000);
   assert.equal(res.settled[0].rec.outcome,'pending');assert.equal(res.queue.items.length,0);
   const rows=ctx.snipeRows(end,res,start+4000),row=rows[0];
   assert.equal(row.status,'pending');assert.equal(row.report.actualId,25);
   const html=ctx.snipeBook(end,rows);assert.match(html,/实出 M25/);assert.match(html,/可能已换成经验糖/);assert.doesNotMatch(html,/已换经验糖，未入包/);assert.doesNotMatch(html,/遇到未捕获|未捕获 1/);
   assert.match(html,/10\.6%/);assert.match(html,/估算/);
   assert.match(ctx.snipeBook(shot(8,null,[receipt]),rows),/已捕获 M25/);
 }
 const end=shot(8,null,[receipt]),res=run(seen.queue,end,start+4000);
 assert.equal(res.settled[0].rec.outcome,'caught');assert.equal(ctx.snipeRows(end,res,start+4000)[0].status,'caught');
 assert.equal(ctx.snipeRows(shot(8,null,[receipt],{owner:'B'}),res,start+4000).length,0);
});
test('81 rollback clears evidence once, retains booking, does not leak a prior target into another attempt',()=>{
 const ctx=create(),s=shot(8,battle()),one=run(q(),s),item=one.queue.items[0];
 ctx.noteLockTrail(item,s,'first',start,'battle');
 const back=shot(7),fresh=run(one.queue,back,start+500);
 assert.equal(fresh.queue.items[0].seenBattleAt,null);assert.equal(fresh.queue.items[0].armedWildN,7);
 assert.equal(fresh.queue.items[0].uid,item.uid);
 const repeated=run(fresh.queue,back,start+600);
 assert.equal(repeated.changed,false);assert.equal(repeated.queue.items[0].seenBattleAt,null);
 ctx.noteLockTrail(item,back,'again',start+500,'near');
 const end=shot(),r=run(repeated.queue,end,start+1100),row=ctx.snipeRows(end,r,start+1100)[0];
 assert.equal(row.status,'pending');assert.equal(row.report.actualId,undefined);
 assert(!row.report.steps.some(x=>x.text==='first'));assert.doesNotMatch(ctx.snipeBook(end,[row]),/10\.6%|实出 M25/);
 const other=shot(8,battle(16));ctx.noteLockTrail(item,other,'second',start+800,'battle');
 const miss=run(repeated.queue,other,start+800),wrong=ctx.snipeRows(other,miss,start+800)[0];
 assert.equal(wrong.status,'missed');assert.equal(wrong.report.actualId,16);
 assert.match(ctx.snipeBook(other,[wrong]),/实出 M16/);
 assert.equal(run(one.queue,shot(undefined,battle()),start+900).queue.items[0].seenBattleAt,start);
 assert.equal(run(one.queue,{...back,wildN:null},start+1000).queue.items[0].seenBattleAt,start);
 assert.equal(run(one.queue,back,start+1000,{allowUnlock:false}).queue.items[0].seenBattleAt,start);
});
test('79 refreshed attempt keeps observed chance separate from a throw and respects active berry and battle override',()=>{
 const buffs={capture:{key:'golden-razz-berry',until:start+100}},ctx=create();
 for(const [t,b,p] of [[start,battle(),15.9],[start+100,battle(),10.6],[start,{...battle(),rate:17},10]]){
   const s=shot(8,b,[],{buffs,adv:{capture:{on:false}}}),seen=run(q(),s,t),end=shot();
   const res=run(JSON.parse(JSON.stringify(seen.queue)),end,start+2000),rows=ctx.snipeRows(end,res,start+2000),html=ctx.snipeBook(end,rows);
   assert.match(html,/捕捉开关关闭/);assert(html.includes(p+'%'),html);assert.match(html,/未确认投球/);assert.equal(rows[0].status,'pending');
 }
});
test('57/81 same ordinal in other content is not a wild encounter',()=>{
 for(const opts of [{event:{}},{zone:{}},{tower:{}},{league:{}}]){
   const ctx=create(),s=shot(8,battle(16),[],{adv:opts}),item=q().items[0];
   ctx.noteLockTrail(item,s,'not wild',start,'battle');
   const row=ctx.snipeRows(s,{settled:[{item}]},start)[0];assert.equal(row.report.actualId,undefined);
   assert.notEqual(run(q(),s).rec?.status,'encountered');
 }
});
test('57 legacy uncertain results stay pending on display and sync, late matching receipts win',async()=>{
 const ctx=create(),s=shot(),legacy={id:25,at:7,when:start,status:'uncaught',reason:'未捕获',report:{actualId:25,steps:[]}};
 assert.doesNotMatch(ctx.snipeBook(s,[legacy]),/遇到未捕获|未捕获 1/);assert.equal(ctx.traceRows([legacy])[0].status,'pending');
 assert.equal(legacy.status,'uncaught');assert.match(ctx.snipeBook(shot(8,null,[receipt]),[legacy]),/已捕获 M25/);
 const event={settled:[{item:q().items[0]}]};
 ctx.saveSnipeResults(s,event,start+10);ctx.saveSnipeResults(shot(8,null,[receipt]),event,start+20);ctx.saveSnipeResults(s,event,start+30);
 await ctx.wait();const log=ctx.data['pcpSnipeLog_'+P.ugOwner(s)];assert.equal(log.length,1);assert.equal(log[0].status,'caught');
});

test('505 only a single adjacent throw can settle a failed catch, direct conversions and closed capture are separate',()=>{
 const W0={...W,key:require('../chrome/data/wild.json').key};
 for(const [balls,caught,opts,status] of [[1,0,{},'escaped'],[0,1,{},'converted'],[1,1,{},'landed'],[0,0,{off:true},'disabled'],
    [0,0,{},'pending'],[2,0,{},'pending'],[1,0,{after:9},'pending'],[1,0,{node:3},'pending'],[1,0,{late:1},'pending'],[1,0,{otherBattle:1},'pending']]){
   const adv={capture:{on:!opts.off,shiny:true}};
   const live=shot(8,battle(),[],{adv}),ctx=create();
   const o={now:start,capture:{25:[45,0]}};
   const first=P.wildLockQueueReconcile(q(),live,W0,null,o);
   const held=first.queue.items[0];
   assert.equal(held.seenThrows,200);assert.equal(held.seenCaught,100);
   assert.equal(held.seenShakes,P.wildShakes505(P.mkRoll(W0.key,'','A'),7,45*.6/255));
   const end=shot(opts.after||8,opts.otherBattle?battle(16,false):null,[],{adv:{...adv,node:opts.node||0}});
   end.capture505.throws+=balls;end.capture505.caught+=caught;
   if(opts.otherBattle)end.rst.battleWk=8;
   const t=start+(opts.late?120001:5000);
   const res=P.wildLockQueueReconcile(first.queue,end,W0,null,{...o,now:t});
   assert.equal(res.settled[0]?.rec.outcome,status,JSON.stringify(opts));
   const rows=ctx.snipeRows(end,res,t);
   assert.equal(rows[0].status,status);
   const html=ctx.snipeBook(end,rows);
   if(status==='escaped'){assert.match(html,/未抓到/);assert.match(html,/已投 1 球/);assert.match(html,/10\.6%/)}
   if(status==='converted')assert.match(html,/未投球，已换经验糖/);
   if(status==='disabled')assert.match(html,/捕捉关闭，未投球/);
   if(status==='pending')assert.doesNotMatch(html,/已投 1 球/);
   assert.equal(ctx.traceRows(rows)[0].status,status);
 }
});
test('505 preflight rechecks the exact ordinal, berry expiry, account and capture switch without cancelling a manual target',()=>{
 const W0={...W,key:require('../chrome/data/wild.json').key};
 const R=P.mkRoll(W0.key,'','A'),capture={25:[120,0]};
 let at=10;while(at<10000&&(P.huntCatch(R,25,at,1,120)||!P.huntCatch(R,25,at,1.5,120)))at++;
 assert(at<10000);
 const input={...lock,at,requireCatch505:true};
 const s=shot(at,null,[],{buffs:{capture:{key:'golden-razz-berry',until:start+1}}});
 const normalized=P.wildLockQueueNormalize([input],W0,s).items[0];
 assert.equal(normalized.requireCatch505,true);
 assert.equal(P.wildPreflight505(normalized,s,W0,null,capture,start),'');
 assert.match(P.wildPreflight505(normalized,s,W0,null,capture,start+1),/挣脱/);
 const rec=P.wildLockReconcile(normalized,s,W0,null,{now:start+10,capture,guide:{state:'switch',left:1}});
 assert.equal(rec.action,'none');assert.equal(rec.unlock,false);assert.equal(rec.status,'drift_pause');
 s.capture505.on=false;
 assert.match(P.wildPreflight505(normalized,s,W0,null,capture,start),/已关/);
});

test('864 collapsed reports use the first valid receipt and the same unlogged shiny as the full book',()=>{
 const ctx=create(),held=[{wk:92,i:25,s:true},{wk:92,i:26,s:true},{wk:92,i:27,s:true},
   {wk:94,i:25,s:false},{wk:95,i:26,s:true,o:1},{wk:96,i:26,s:true,ot:1}];
 const s={mons:held,wildN:102};
 const results=[null,{id:1,at:4,when:0},{id:25,at:92,when:start,status:'uncaught'},
   ...Array.from({length:48},(_,i)=>({at:i,id:27,when:start-i,status:'missed',normal506:true})),
   {id:26,at:92,when:start,status:'missed',normal506:true},
   {id:26,at:92,when:start,status:'missed'}];
 let ordinary=0;
 ctx.PCP={...P,ordinaryRecord506(...args){ordinary++;return P.ordinaryRecord506(...args)}};
 const closed=ctx.snipeBook(s,results,false);
 assert.match(closed,/M26 · #92/);assert.match(closed,/已捕获 M25/);
 assert.doesNotMatch(closed,/最近 50 条|查看经过/);assert.equal(ordinary,0);
 const opened=ctx.snipeBook(s,results);
 assert.equal(closed,opened.split('</summary>')[0]+'</summary></details>');
 assert.match(opened,/最近 50 条 · 捕获 1/);
 assert.match(opened,/其他野生异色 · 2 只/);
 assert.match(ctx.snipeBook(s,[results[51]],false),/错过或解除 M26/);
 assert.match(ctx.snipeBook({mons:[]},[],false),/等待首次记录/);
});
