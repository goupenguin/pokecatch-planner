'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict'),{chromium}=require('playwright');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']});
 try{
 const page=await b.newPage({viewport:{width:320,height:700}});
 await page.route('http://localhost/**',r=>r.fulfill({contentType:'text/html',body:'<body></body>'}));
 await page.goto('http://localhost/');
 await page.addScriptTag({path:'chrome/core.js'});
 const file=fs.readFileSync('chrome/game.js','utf8');
 const res=await page.evaluate(async ([cycle,ui,scheduler])=>{
 document.body.innerHTML='<div id="tabs">'+['shop','casino','adventure'].map(n=>'<button data-screen="'+n+'">'+n+'</button>').join('')+'</div><div id="screen-adventure" class="active"></div><div id="screen-shop"><button data-sh-mode="sell" class="on"></button><div class="sh-sell" data-id="fire-stone"><input class="sh-qty" max="5"><button class="sell"></button></div></div><div id="screen-casino" data-tab="slots"><div id="cs-root"><div class="cs-tabs"><button data-cs-tab="slots"></button><button data-cs-tab="pachi"></button></div><div class="cs-slots"><button class="cs-mult">×1</button><button class="cs-start"><small class="cs-betv">2500</small></button><button class="cs-auto" aria-pressed="false"></button></div><div class="cs-pachi"><span class="cs-ballsv">0</span><button class="cs-pqty">×100</button><button class="cs-launch"><small class="cs-betv">500</small></button><button class="cs-auto" aria-pressed="false"></button></div></div></div>';
 const q=x=>document.querySelector(x),cs=q('#screen-casino'),yes=()=>true,no=()=>false;
 for(const x of q('#tabs').children)x.onclick=()=>{q('.active').className='';q('#screen-'+x.dataset.screen).className='active'};
 for(const x of q('.cs-tabs').children)x.onclick=()=>cs.dataset.tab=x.dataset.csTab;
 const wildFresh=yes,autoTake=yes,autoFree=no,dead=no,conflict103=no,manualSafe166=()=>!block,reason169=()=>block,offerSave=()=>requests++,candyOwns166=no,pilotReady7=yes,pilotSave7=()=>{sessionStorage.setItem("test-rotation",JSON.stringify(p));return true},gap83=yes,casinoBatch164=no,stopBatch164=no;
 const pureAFK=false,paused=false,panelActive=false,travelling=false,AUTO={},tabOwner={tick:yes},NativeObserver=MutationObserver,onWin=()=>{},watchScreen=(id,f)=>f();
 let advisor217={mode:()=>'full',select:(s,amount)=>PCP.slotBudget212(s,amount)};
 const s={mons:[{i:1}],money:201000,seed:{id:12,since:401},story:{chapter:93},team:[12],casino:{sq:{},coins:11}},saveSnapshot=s;
 const realWin=PCP.slotWin164;PCP.slotWin164=()=>500;PCP.setSlotPolicy213(s,'100');const bag={'fire-stone':5,'rare-candy':3,'exp-candy-big':8,'exp-candy-xl':6,coin:11},saveObject={bag166:bag};
 const a={stock:{'fire-stone':3},next:0,pct:100,coins:11,cash:1000,spent:0,phase:'sell',sold:0,balls:0,round:0};
 const p={end:8000000,owner:PCP.ugOwner(s),plan:{ci:93,leadUid:12},cycle166:a},pilot7=p;
 let msg='',clicks=0,sold=0,balls=0;const pilotNote7=x=>msg=x;
 q('.sell').onclick=()=>{sold+=+q('input').value;bag['fire-stone']-=sold;s.money+=50000};
 const mult=q('.cs-mult'),start=q('.cs-start');
 mult.onclick=()=>{const m=[1,5,10,50,100,250],x=m[(m.indexOf(+mult.textContent.slice(1))+1)%6];mult.textContent='×'+x;q('.cs-betv').textContent=2500*x};
 start.onclick=()=>clicks++;q('.cs-launch').onclick=()=>{balls++;bag.coin-=500};
 const records=[];
 for(const button of [q('.sell'),start,q('.cs-launch')])button.addEventListener('click',()=>{
   records.push(JSON.parse(sessionStorage.getItem('test-rotation'))?.cycle166?.wait?.kind);
 },{capture:true,once:true});
 const {tick,wildDomGuard207,sellable224}=eval('(()=>{'+cycle+';return {tick:cycle166,wildDomGuard207,sellable224}})()');
 for(let n=1;n<=6;n++)tick(p,s,n*4000);
 if(clicks!==1||sold!==2)throw Error(JSON.stringify({a,msg,clicks,sold}));
 s.casino.sq['100x3']=1;s.money=1000;bag.coin+=PCP.slotWin164(s,100,0);
 for(let n=7;n<=13;n++)tick(p,s,n*4000);
 if(balls!==1||bag.coin!==11||a.spent!==250000||a.balls!==100||a.sold!==2||a.off||a.owns)throw Error(JSON.stringify({a,msg,balls}));
 if(records.join(',')!=='sell,slots,pachi')throw Error('missing persisted intent before click '+records);
 PCP.slotWin164=realWin;const old=clicks;s.money=3000000;q('[data-screen="casino"]').click();cs.dataset.tab='slots';
 // Keep the real panel/HUD eligibility checks, advancing only the interval clock.
 let cb,clock=0;
 const {hudInterval,clearInterval}=Function('window','document','Date','panelActive','dead','PERF','paused','pureAFK',
   scheduler+';return {hudInterval,clearInterval}')({setInterval(fn){cb=()=>{clock+=1000;fn()};return 1},clearInterval(){cb=null}},
   document,{now:()=>clock},false,dead,{until:0},paused,pureAFK);
 let block="同步中",requests=0;eval(ui);let btn=q('[data-fast166]');if(!btn||btn.disabled||btn.getBoundingClientRect().width>320)throw Error('missing compact action');
 const sync=()=>window.dispatchEvent(new Event('pcp-save-ready'));
 btn.click();if(requests!==1||cb||clicks!==old)throw Error('early bet');
 btn.click();block='';sync();if(cb||clicks!==old)throw Error('cancel');
 block='同步中';btn.click();s.money--;block='';sync();if(cb||clicks!==old)throw Error('money');
 block='闪光锁定中';btn.click();if(!q('[data-result166]').textContent.includes('闪光')||cb)throw Error('lock');
 block='同步中';btn.click();cs.dataset.tab='pachi';block='';sync();if(cb||clicks!==old)throw Error('leave');
 cs.dataset.tab='slots';s.money++;await Promise.resolve();btn=q('[data-fast166]');block='同步中';btn.click();block='';sync();sync();if(!cb||!btn.textContent.includes('停止'))throw Error(btn.textContent);
 cb();if(clicks!==old+1)throw Error('duplicate spin');
 const m=+mult.textContent.slice(1),k=m+'x3',prev=s.casino.sq[k]||0;
 s.casino.coins+=PCP.slotWin164(s,m,prev);s.casino.sq[k]=prev+1;s.money-=m*2500;cb();
 if(!btn.textContent.includes('1 把'))throw Error(btn.textContent);
 btn.click();if(cb)throw Error('stop');
 return [sold,balls,a.spent,bag['rare-candy'],bag['exp-candy-xl']];
 },[file.slice(file.indexOf('function wildDomGuard207('),file.indexOf('let advisor217;'))+file.slice(file.indexOf('function cycle166('),file.indexOf('function slots164(')).trim(),file.slice(file.indexOf('(function mountCasino(){'),file.indexOf('let fillOpenPicker')),
 file.slice(file.indexOf('const timers=new Map()'),file.indexOf('function setPaused('))+
 file.slice(file.indexOf('const schedule=(hud'),file.indexOf('const setTimeout=(f,t'))]);
 assert.deepEqual(res,[2,1,250000,3,6]);console.log('PASS sync/cancel/money/lock/leave/duplicate 320px compact manual slots, receipts, stop, net sale, protected stock and pachi',res);
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
