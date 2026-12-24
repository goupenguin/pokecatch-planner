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
   const html=ctx.snipeBook(end,rows);assert.match(html,/实出 M25/);assert.match(html,/转糖/);assert.doesNotMatch(html,/遇到未捕获|未捕获 1/);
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
