'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),test=require('node:test');
const root=process.argv[2]||'.';
const read=file=>fs.readFileSync(root+'/chrome/'+file+'.js','utf8');
const game=read('game'),ctx={};ctx.window=ctx;
vm.runInNewContext(read('core'),ctx);
const {PCP}=ctx;
function take(x,y,start=0){
  const a=game.indexOf(x,start),b=game.indexOf(y,a);
  assert(a>=0&&b>a,x);return game.slice(a,b);
}
const src=take('function friendSlots472','let fillOpenPicker')+take('function ugGain514','(function(){')+
 take('function validEntry411','// Several activities')+
 take('function arReadSave(','function advNow')+take('function owner179(','function eligible179')+
 take('function pickerProblem669(','fillRaid88=async(')+
 take('const valid=()=>s.friend472===a&&matches()', 'const finish=',game.indexOf('function friendLane472'))+
 take('const priorityTag633=', ';\n')+';\n'+
 take('const apply=async(data,cached=false)=>','const previous=memo507.get(key);',game.indexOf('function friendLane472'))+
 'worker.onmessage=({data})=>apply(data);';
const modes={legend:'zone:150',elite:'zone:9000150',mega:'zone:73831',league:'league:kanto',under:'under:0',daily:'raid:kanto'};
async function scenario(mode,change,retain){
 const target=modes[mode],daily=mode==='daily',ug=mode==='under',day=PCP.ugDate(),seed={id:41,since:90};
 const guests=(daily?['a','b']:['a']).map((key,j)=>({u:'f:q:'+key,borrowed:true,i:149+j,l:98,r:3,s:0,group:PCP.inputHash('q')}));
 const own=Array.from({length:ug||daily?2:5},(_,j)=>({u:'own'+j,i:j+1}));
 const team=own.concat(guests),ids=team.map(m=>m.u),slots=retain?ids.slice():ids.slice(0,own.length);
 const copies=Object.fromEntries(guests.map(m=>[m.u,{uid:m.u,id:m.i,level:m.l,rank:m.r,lent:{from:'q',u:m.u.slice(4)}}]));
 const save={trainer:{...seed},eventTeams:{[target]:slots.slice()},fl:{day,copies,used:{}}};
 const local=new Map(guests.map(m=>['lend440-'+PCP.inputHash(m.u),m]));
 const wanted=own.map(m=>m.u).concat([...local.keys()]);
 const a={size:daily?6:ids.length,day,daily,local,ug,reqId582:5},s={day,target,size:a.size,owner:PCP.ugOwner({seed}),friend472:a};
 let visibleIds=slots.slice(),status='',moves=0,reads=0;
 const notices=[];
 const pk={querySelectorAll:()=>visibleIds.map(uid=>({dataset:{uid}})),querySelector:()=>true};
 function mutate(){
   if(change==='switch')save.trainer.id++;
   if(change==='used')save.fl.used['f:q:a']=true;
   if(change==='copy')copies['f:q:a'].level--;
   if(change==='order')save.eventTeams[target].reverse();
   if(change==='stale')save.fl.day='1999-01-01';
   if(change==='wild')save.adv={battle:{kind:'wild',enemies:[{id:25,shiny:true}]}};
   if(change==='missing')delete copies['f:q:a'];
   if(change==='one')save.fl.used={'f:q:c':true};
   if(change==='quota')save.fl.used={'f:q:c':true,'f:q:d':true};
 }
 if(retain)mutate();
 const no=()=>false,yes=()=>true,worker={};
 const friend={uid:'q',status:'accepted',lend:change==='withdrawn'?[]:guests.map(m=>({u:m.u.split(':')[2],id:m.i,level:m.l,rank:m.r,shiny:!!m.s}))};
 const c={PCP,swallow588:key=>notices.push(key),window:{Cloud:{friends:{loaded:true,list:[friend]}}},pk,s,a,active472:a,worker,day,target,owner:s.owner,saveSnapshot:{seed},ug,daily,slots,local,
    monOf:u=>own.find(m=>m.u===u),matches:yes,visible:yes,paused:false,pureAFK:false,PREF:{mark:true},ugBatch:{job:null},
    dead:no,conflict103:no,wildDomGuard207:no,document:{hidden:false},PCC:{teamLegal:yes,bossPace514:()=>''},rule:{},msg:{},SP:{},
    f:{k:ug?'ug':daily?'pair':mode==='league'?'league':'boss'},key:'fixture',snap:{seed},snapshot20:()=>c.snap,
    remember507(){},stopFriend472(){},showFriend472(){},finish:t=>status=t,saveRaw:null,arRawStr:null,arRawObj:null,rawSave:()=>{reads++;return JSON.stringify(save)},
    setTeamBusy:false,busy:false,autoTake:yes,control20:{valid:yes},autoFree(){},CSS:{escape:String},performance,
    saveApplied:1,saveSequence:1,async doSetEventTeam(k,n,u,i,names,cb,opts){
      opts.check();moves++;visibleIds=u.slice();save.eventTeams[k]=u.slice();mutate();return {ok:true};
    }};
 vm.runInNewContext(src,c);
 const result={team:wanted,better:true,bonus:2};
 await worker.onmessage({data:ug?{t:'done',gen:a.reqId582,res:{borrow440:result}}:{reqId582:a.reqId582,result}});
 assert(!notices.includes('team.unexpected'),mode+' '+change+' '+status);
 return {status,moves,reads,confirmed:!!a.confirmed,notices};
}
if(process.argv.includes('--counts')){
 (async()=>{
 const sum=[0,0];
 for(const mode of Object.keys(modes))for(const retain of [false,true]){
   const row=await scenario(mode,'none',retain);
   assert.equal(row.moves,Number(!retain));
   assert.match(row.status,/已核对当前队|已借入/);
   sum[Number(retain)]+=row.reads;
 }
 console.log('live reads, changed / retained',sum);
 })().catch(e=>{console.error(e);process.exitCode=1});
}else{
for(const mode of Object.keys(modes)){
 test(mode+' control',async()=>{
   const ok=await scenario(mode,'none',false);assert.equal(ok.confirmed,true,ok.status);
   assert.match((await scenario(mode,'switch',false)).status,/存档已切换/);
   const mismatch=await scenario(mode,'copy',false);
   assert.match(mismatch.status,/借宠回执未确认/);
   assert.deepEqual(mismatch.notices,['team.receipt']);
   assert.match((await scenario(mode,'used',false)).status,/借用状态已变化/);
   assert.match((await scenario(mode,'none',true)).status,/已核对当前队/);
 });
 for(const change of ['switch','used','copy','order','stale','wild','missing','withdrawn'])test(mode+' retained '+change,async()=>{
   const r=await scenario(mode,change,true);assert.equal(r.moves,0);
   assert.doesNotMatch(r.status,/已核对当前队|优势不足|异色捕捉|未能核对队伍/);
 });
}
test('two from one friend require two remaining slots, including retained teams',async()=>{
 const ok=await scenario('daily','one',true);
 assert.equal(ok.moves,0);assert.match(ok.status,/已核对当前队/);
 const r=await scenario('daily','quota',true);
 assert.equal(r.moves,0);assert.match(r.status,/次数不足/);
});
test('daily quota changes while saving',async()=>{
 const r=await scenario('daily','quota',false);assert.equal(r.moves,1);assert.equal(r.confirmed,false,r.status);
});
test('candidate order must not hide an existing guest behind 94 other rows',()=>{
 const day=PCP.ugDate(),uid='f:q:a',target='zone:150',seed={id:41,since:90};
 const current=['o1','o2','o3','o4','o5',uid],snap={seed,eventTeams:{[target]:current}};
 const fl=PCP.ugLendSave440({day,copies:{[uid]:{uid,id:149,level:98,rank:3,lent:{from:'q',u:'a'}}}});
 const rows=Array.from({length:94},(_,j)=>({uid:'f:g'+Math.floor(j/3)+':m'+j,i:9,l:91,r:1,s:0,tier:1}));
 const selected={uid,i:149,selected:true,tier:1};
 const found=list=>PCP.lendOffers472(snap,target,fl,list,current,{9:{},149:{}},day).some(m=>m.selected);
 assert.ok(found([selected,...rows]));assert.ok(found([...rows,selected]));
});
}
