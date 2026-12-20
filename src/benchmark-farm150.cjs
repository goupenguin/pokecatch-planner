'use strict';
process.env.TZ='Asia/Shanghai';
const fs=require('fs');
global.self=global.window=global;
const read=f=>fs.readFileSync('chrome/'+f+'.js','utf8');
require(process.cwd()+'/chrome/giant.js');
// Local, optional replay of the exact public release audited in QA-1.6.4.
function engine164(){
 const wrapper=read('giant-engine');
 if(process.argv[2]!=='kalos164')return wrapper;
 const official=fs.readFileSync(process.argv[3],'utf8');
 if(require('node:crypto').createHash('sha256').update(official).digest('hex')!=='c76e4027d8cb338bccb1cdd32c827f92c14a15c3e44d2c3799656d0db03f99ac')
   throw Error('Expected the 0.6.251 reference');
 const end=official.indexOf('a.SPRITE_BOUNDS=');
 if(end<0)throw Error('Missing replay boundary');
 return wrapper.slice(0,wrapper.indexOf('return (function(){')).replace('performance:self.performance','Date,performance:self.performance')+
  'return '+official.slice(0,end)+'null;return a})()})();\n'+wrapper.slice(wrapper.indexOf('const giantNames='));
}
const {Game,Adventure,CONFIG,WEATHER,STORY,n,prepare,setClock}=new Function(engine164()+'\n'+read('giant-worker').split('function simulate(')[0].replace("importScripts('giant-engine.js');","")+';return {...{Game,Adventure,CONFIG,WEATHER,STORY:giantEngine.STORY,n:giantNames,prepare,setClock:t=>clock=t}}')();
for(const reg of STORY.REGIONS)if(reg.key)reg.open=true;
const evolution=new Set(CONFIG.SHOP.filter(x=>x.price===500000).map(x=>x.id));
const board=PCGIANT_GLOBAL.rows;
const steps=STORY.CHAPTERS.flatMap(x=>x.steps),badges=steps.map(x=>x.badge).filter(Boolean);
const gifts=Object.fromEntries(steps.flatMap(x=>[x.candy,x.once,x.gift?.key]).filter(Boolean).map(x=>[x,true]));
const ids=Object.keys(Game.DEX).map(Number);
const index=require(process.cwd()+'/chrome/data/story.json').chapters;
const seed={id:12345,since:1672000000000},team=[1,2,3,4,5,6];
const base=prepare({seed,team,badges,unlocked:101,autoSwitch:false,buffs:{},items:{},wildN:20000,dexCaught:ids,dexShiny:ids,giantContext:{gifts},story:{paid:STORY.CHAPTERS.flatMap((x,j)=>x.steps.map(k=>j+":"+k.leader))},mons:[64602,150,151,249,250,251,].map((i,j)=>({i,l:j?50:100,r:5,x:0,u:j+1}))});
const delay=Math.max(CONFIG.ACTION_MS,CONFIG.STEP_MS);
function run(ch,id,h,trials,debug=false,day=0,offset=0,late216=false){
 let switched=0;
 const ts=new Date(2026,11,16+day,h).getTime(),a=board.find(x=>x.id===id);
 setClock(ts); const type=Adventure.safariType();
 let last=0,big=0,xl=0,townAt={},townAny=0,cash=0,sales=0,rare=0,xp=0,ms=0,wins=0,down=0;
 const lead={...base.mons[0],id,shiny:true,taste:{up:{[a.atkStat]:25,spe:25}}};
 const template={...base,mons:[],dex:{},adv:{...base.adv,chapter:ch,loops:[ch]}};
 for(let s=1;s<=trials;s++){
   const now=ts+ms%(2*36e5);if(now<last){townAt={};townAny=0}last=now;setClock(now);
   const st=structuredClone(template);
   if(late216)st.autoSwitch=false;
   st.adv.townAt=townAt;st.adv.townAny=townAny;st.mons=[{...lead},...base.mons.slice(1).map(x=>({...x}))];st.dex={...base.dex};
   st._party=new Map(st.mons.map(x=>[x.uid,x]));
   const money=st.money;
   Game.sandbox(st,()=>{
     Math.random=Game.awayDice(10000+s+offset);Game.setDice(Game.awayDice(s+offset));
     if(!Adventure.setChapter(ch))throw Error('chapter');
     const stepMs=delay/Adventure.speed();
     if(debug&&s===1)console.log('speed',stepMs,'cap',STORY.levelCap(st.adv),'xp',Game.xpForNext(50,st.mons[1]),Game.expCandyXp('exp-candy-xl'),st.adv.nodes.map(x=>x.name).filter(x=>/Noire|Blanche/.test(x)));
     for(let k=1;k<=3000;k++){
       // Counterfactual only. Start each trip with switching disabled.
       // After three full rounds against a surviving opponent, enable the
       // native switch heuristic for the remainder of that trip.
       if(late216&&!st.autoSwitch){
         const b=st.adv.battle;
         if(b?.turn>=3&&!b.queue?.length&&b.enemies?.some(e=>e.hp>0)){
           st.autoSwitch=true;switched++;
         }
       }
       const batch=Adventure.step();Adventure.addTime(delay);ms+=stepMs;st.lastTick=now+k*stepMs;setClock(st.lastTick);
       if(batch.some(e=>e.type==='allyKo'&&e.uid===1))down++;
       if(batch.some(e=>['chapterEnd','defeat'].includes(e.type))){
         if(batch.some(e=>e.type==='chapterEnd'))wins++;
         townAt=st.adv.townAt;townAny=st.adv.townAny;
         big+=st.items['exp-candy-big']||0;xl+=st.items['exp-candy-xl']||0;
         cash+=st.money-money;
         for(const m of st.mons.slice(1,6)){xp+=m.xp;for(let i=50;i<m.level;i++)xp+=Game.xpForNext(i,m)}
         for(const [key,v] of Object.entries(st.items)){
           if(key==='rare-candy')rare+=v;
           if((/berry|stone|^exp-candy-[sm]$/.test(key)||evolution.has(key))&&!/mega/.test(key))sales+=Game.sellPrice(key)*v;
         }
         if(debug&&s===1)console.log(st.items,st.money-money,st.mons.slice(0,6).map(x=>[x.level,x.xp]),Object.keys(st.adv.paidLeaders).slice(-3));
         return;
       }
     }throw Error('step cap');
   });Game.setDice(null);
 }
 const rate=x=>Math.round(x*36e5/ms);
 return {...(late216?{switched}:{}),day,type,ch,id,name:n[id],h,trials,wins,down,xp:rate(xp),cash:rate(cash),sales:rate(sales),rare,big:rate(big*100)/100,xl:rate(xl*100)/100,sec:Math.round(ms/trials/1000)};
}
if(process.argv[2]==='test'){
 console.log(run(83,64602,22,10,true),run(83,64602,12,10,true));
 console.log(index.filter(x=>x.i>=74||x.i===56).map(x=>[x.i,x.nameZh]));
 Game.sandbox(base,()=>{for(let r of [0,5])console.log([77,80,100].map(l=>Array.from({length:l-1},(_,j)=>Game.xpForNext(j+1,{rank:r})).reduce((x,y)=>x+y)),Game.expCandyXp('exp-candy-big'))});
}
if(process.argv[2]==='maps'){
 const maps=[[83,22],[83,12],[75,12],[76,12],[56,12],[95,12],[100,12],[101,12],[94,12],[93,12],[82,12],[65,12]];
 const leads=board.filter(x=>x.obtainable&&x.clean===32).sort((a,b)=>a.seconds-b.seconds).slice(0,12);
 for(const [k,[ch,h]] of maps.entries()){
   if(k%4!==+process.argv[3])continue;
   const trials=leads.map(a=>run(ch,a.id,h,10)).filter(x=>x.wins===10&&x.down===0).sort((a,b)=>a.sec-b.sec);
   if(!trials.length)continue;
   const best=trials.slice(0,3).map(a=>run(ch,a.id,h,40)).filter(x=>!x.down&&x.wins===40).sort((a,b)=>a.sec-b.sec)[0];
   if(!best)continue;
   console.log(JSON.stringify(run(ch,best.id,h,256)));
 }
}
if(process.argv[2]==='leaders'){
 const [ch,h]=[+process.argv[3],+process.argv[4]];
 const fastest=(xs,num)=>xs.map(a=>run(ch,a.id,h,num)).filter(x=>!x.down&&x.wins===num).sort((a,b)=>a.sec-b.sec||b.xp-a.xp);
 const all=board.filter(x=>x.obtainable);
 const list=fastest(all,3).slice(0,15);
 const top=fastest([...new Map([...list,...board.filter(x=>x.obtainable&&x.clean===32).sort((a,b)=>a.seconds-b.seconds).slice(0,12)].map(x=>[x.id,x])).values()],35).slice(0,10);
 const final=fastest(top,320);
 console.log(JSON.stringify({count:all.length,final}));
}
if(process.argv[2]==='night')for(const [ch,id] of [[100,72571],[101,64602],[93,409]])console.log(JSON.stringify(run(ch,id,22,320)));
if(process.argv[2]==='cycle'){
 const lane=+process.argv[3];
 const out=x=>console.log(JSON.stringify(x));
 if(lane<5)for(let day=lane;day<18;day+=5)for(const h of [12,22])for(const id of [64602,484,382,483,72571,74451,409])out(run(101,id,h,80,false,day));
 else for(const ch of [[13,29,30,47],[64,65,82,100],[83,93],[56,75,76,94,95],[30,47]][lane-5]){
  for(const h of ([30,65,83,93].includes(ch)?[12,22]:[12])){
   const all=board.filter(x=>x.obtainable&&x.clean===32).sort((a,b)=>a.seconds-b.seconds).slice(0,12).map(x=>x.id);
   const good=x=>!x.down&&x.trials===x.wins;
   const fastest=ids=>ids.map(id=>run(ch,id,h,10)).filter(good).sort((a,b)=>b.xp-a.xp);
   const top=fastest([...new Set([...all,64602,484,382,483,72571,74451,409,72141])]).slice(0,4);
   for(const a of top)out(run(ch,a.id,h,200,false,0,500));
  }
 }
}
if(process.argv[2]==='extra'){
 const lane=+process.argv[3];
 for(const [ch,id,h] of [[[83,483,22],[83,483,12],[93,409,12],[93,409,22]],[[29,74451,12],[13,72571,12],[100,72571,12],[82,72141,12]],[[83,72571,12],[83,483,22],[93,409,12],[93,409,22]]][lane])
 console.log(JSON.stringify(run(ch,id,h,400,false,0,lane===2?1800:0)));
}
if(process.argv[2]==='repeat'){
 const lane=+process.argv[3],out=x=>console.log(JSON.stringify(x));
 if(lane<6)for(let d=lane;d<18;d+=6)for(const h of [12,22])for(const id of [64602,484,382])out(run(101,id,h,120,false,d,3000+d*150));
 else for(const [ch,id,h] of [[[13,72571,12],[29,74451,12],[47,72571,12],[100,72571,12],[82,74451,12]],[[83,72571,12],[83,483,22],[93,409,12],[93,409,22]]][lane-6])out(run(ch,id,h,600,false,0,3300));
}
if(process.argv[2]==='league'){
 const lane=+process.argv[3],all=[9,10,11,12,25,26,27,28,43,44,45,46,60,61,62,63,77,78,79,80,81,96,97,98,99];
 for(const [j,ch] of all.entries())if(j%8===lane){
  const shortlist=[...new Set([72571,74451,64602,483,484,72141,643,409,...board.filter(x=>x.obtainable&&x.clean===32).sort((a,b)=>a.seconds-b.seconds).slice(0,12).map(x=>x.id)])];
  const a=shortlist.map(id=>run(ch,id,12,10)).filter(x=>x.wins===10&&!x.down).sort((a,b)=>b.xp-a.xp);
  for(const r of a.slice(0,3))console.log(JSON.stringify(run(ch,r.id,12,240,false,0,6500)));
 }
}

if(process.argv[2]==='kalos164'){
 const group=process.argv[4],lane=+process.argv[5],initial=group==='fresh';
 if(!['fresh','more'].includes(group)||!Number.isInteger(lane)||lane<0||lane>(initial?7:8))throw Error('expected fresh 0-7 or more 0-8');
 const index=Math.floor(lane/2),ch=[93,101,83,95][index];
 const ids=initial?[[409,146,72141,70062,72571,74451],[64602,484,382,483,72571,74451],[72571,64602,483,484,74451,382],[74451,72571,64602,483,484,382]]:
   [[409,146,72571,70062],[64602,484,483],[72571,64602,483],[74451,72571,64602]];
 const emit=(ch,id,h)=>console.log(JSON.stringify(run(ch,id,h,initial?200:400,false,0,initial?500:3300)));
 if(lane===8){for(const h of [12,22])for(const id of [72141,74451])emit(93,id,h)}
 else for(const id of ids[index])emit(ch,id,lane%2?22:12);
}
