// Run against a mock game only. Check each click, not just the computed plan.
'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict'),{chromium}=require('playwright');
(async()=>{
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']});
try{
 const page=await browser.newPage({viewport:{width:320,height:820}});
 await page.route('http://localhost/**',route=>route.fulfill({contentType:'text/html',body:'<!doctype html><body></body>'}));
 await page.goto('http://localhost/');
 await page.addScriptTag({path:'chrome/core.js'});
 const file=fs.readFileSync('chrome/game.js','utf8');
 const src=file.slice(file.indexOf('function wildDomGuard207'),file.indexOf('// Shared by foreground actions'))+file.slice(file.indexOf('function pilotLive7()'),file.indexOf('function pilotStop7('))+file.slice(file.indexOf('function slots164('),file.indexOf('async function pilotTick7()'));
 const r=await page.evaluate(src=>{
   const run=(test,pct=100)=>{
     document.body.innerHTML='<div id="tabs"><button data-screen="adventure">冒险</button><button data-screen="casino">游戏城</button></div><div id="screen-adventure" class="active"></div><div id="screen-casino" data-tab="pachi"><div id="cs-root"><button data-cs-tab="slots">老虎机</button><div class="cs-slots"><button class="cs-auto" aria-pressed="false"></button><button class="cs-mult">×1</button><button class="cs-start"><small class="cs-betv">2,500 ₽</small>启动</button></div></div></div>';
     const q=x=>document.querySelector(x),screen=q('#screen-casino'),adv=q('#screen-adventure');
     const s={seed:{since:111,id:27},money:2500000,casino:{sq:{},coins:11},story:{chapter:101}};
     const now=Date.now(),a={pct,spent:0,won:0,turns:0,next:0},p={owner:PCP.ugOwner(s),slots164:a,on:true,objective:'auto',start:now,active:now,nextMap:now+300000,plan:{task:'xp',ci:101,until:now+400000},end:now+600000};
     const expected=PCP.casinoAnalyze(s,{tab:'slots',lookahead:Math.min(400,Math.floor(s.money*pct/250000)),reserve:s.money*(100-pct)/100}).slots.portfolio.tokens;
     const ctx={advisor217:{mode:()=>"full",select:(z,budget)=>PCP.slotBudget212(z,budget)},pilot7:p,saveSnapshot:s,stoneBusy106:()=>!!ctx.stone,dead:()=>false,paused:false,pureAFK:false,pilotUntil7:0,tabOwner:{tick:()=>!ctx.other},
       wildFresh:()=>!ctx.block,huntBusy:false,wildNav:false,navigator:{onLine:true}, gap83:()=>!ctx.shiny,travelling:false,panelActive:false,
       autoTake:()=>true,autoFree:()=>{},pilotSend7(){},pilotNote7(){},pilotSave7(){},pilotKey7:'session'};
     const tick=Function('ctx','with(ctx){'+src+';return slots164}')(ctx);
     q('[data-screen=casino]').onclick=()=>{screen.className='active';adv.className=''};
     q('[data-screen=adventure]').onclick=()=>{adv.className='active';screen.className=''};
     q('[data-cs-tab]').onclick=()=>screen.dataset.tab='slots';
     const lanes=[1,5,10,50,100,250],button=q('.cs-mult');let mult=1,clicks=0;
     button.onclick=()=>{mult=lanes[(lanes.indexOf(mult)+1)%6];button.textContent='×'+mult;
       q('.cs-betv').textContent=(test==='price'?1:mult*2500).toLocaleString('en-US')+' ₽'};
     q('.cs-start').onclick=()=>{
       clicks++;
       if(test==='stale')return;
       const k=mult+'x3',at=s.casino.sq[k]||0;s.casino.sq[k]=at+1;
       s.money-=2500*mult;s.casino.coins+=PCP.slotWin164(s,mult,at)+Number(test==='mismatch');
     };
     if(test==='switch')s.linkSide='to';
     if(test==='pending')s.story.pending=true;
     if(test==='zero')s.money=0;
     if(test==='paused')s.training={paused:true};
     if(test==='lock')s.lockOnly=true;
     if(test==='sleep301'){p.objective='sleep';p.night301=true;p.plan.task='home'}
     if(test==='noAuto')p.objective='sleep';
     if(test==='prior')p.plan.task='mega';
     if(test==='worker')q('.cs-auto').setAttribute('aria-pressed','true');
     if(test==='open')ctx.panelActive=true;
     if(test==='shiny')ctx.shiny=true;
     if(test==='owner')p.owner='different';
     if(test==='conflict')ctx.block=true;
     for(let i=0;i<200;i++){
       p.active=now+i*4000;p.nextMap=p.active+120000;p.plan.until=p.active+200000;p.end=p.active+600000;
       if(i===3&&test==='restore')p.slots164=JSON.parse(sessionStorage.session).slots164;
       if(i===3){
         if(test==='drop')ctx.navigator.onLine=false;
         if(test==='other')ctx.other=true;
         if(test==='cancel')p.on=false;
         if(test==='handoff')ctx.shiny=true;
         if(test==='stone')ctx.stone=true;
         if(test==='member')s.seed.id=28;
         if(test==='pausedMid')ctx.pureAFK=true;
         if(test==='manual')ctx.pilotUntil7=now+90000;
         if(test==='popup'){const d=document.createElement('div');d.id='modal-root';d.className='open';document.body.append(d)}
         if(test==='interfere')s.casino.sq['1x3']=11;
         if(test==='poor')s.money=0;
         if(test==='late')ctx.block=true;
         if(test==='page')q('[data-screen=adventure]').click();
       }
       if(test==='late'&&i===12)ctx.block=false;
       if(i===2&&test==='storage')ctx.sessionStorage={setItem(){throw Error('full')}};
       tick(p,s,now+i*4000);
       if(p.slots164.off||p.slots164.next>now+i*4000)break;
     }
     let settled=0;
     for(const pick of expected.picks)for(let i=0;i<pick.steps;i++)settled+=PCP.slotWin164(s,pick.mult,i);
     return {test,clicks,won:s.casino.coins-11,cost:2500000-s.money,expected:[expected.turns,settled,expected.cost],off:!!p.slots164.off,home:!!adv.className};
   };
   return [run('success'),run('restore'),run('cap',25),run('late'),run('sleep301',25),...['poor','interfere','page','drop','other','cancel','handoff','stone','member','pausedMid','manual','popup','switch','pending','zero','paused','lock','storage','noAuto','prior','worker','open','shiny','owner','conflict','price','stale','mismatch'].map(t=>run(t))];
 },src);
 for(const x of r.slice(0,5)){
   assert.deepEqual([x.clicks,x.won,x.cost],x.expected,x.test);assert(x.home&&!x.off);
 }
 for(const x of r.slice(5))assert.equal(x.clicks,['poor','interfere','page','drop','other','cancel','handoff','stone','member','pausedMid','manual','popup','stale','mismatch'].includes(x.test)?1:0,x.test);
 assert(r[2].cost<=625000);
 console.log('PASS native controls, confirmed results, restore, cap, priority, stop on missing or wrong receipt',r[0]);
}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
