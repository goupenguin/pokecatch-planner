'use strict';
// No save access. Only synthetic table ticks and confirmed session totals.
const assert=require('node:assert/strict'),play=require(process.env.PCP_PLAYWRIGHT||'playwright');
(async()=>{
 for(const engine of ['chromium','firefox']){
  const b=await play[engine].launch({headless:true});
  try{
   const p=await b.newPage({offline:true,viewport:{width:320,height:760}});
   await p.setContent('<style>body{font:12px system-ui;margin:12px}main{width:100%;overflow-wrap:anywhere}</style><main data-game425="push"></main>');
   for(const name of ['core','push425'])await p.addScriptTag({path:'chrome/'+name+'.js'});
   const got=await p.evaluate(()=>{
    let now=100;
    Object.defineProperty(performance,'now',{value:()=>now});
    const main=document.querySelector('main'),memory=new Map();
    const open=()=>PCP.pushForecast426(main,memory);
    const top=()=>main.querySelector('[data-sky426]').textContent;
    const details=()=>main.querySelector('[data-awards426]').textContent;
    let f=open(),t=2,s={seed:{id:42,since:4},story:{unlocked:101},casino:{push:{played:777,k:3,gg:34,mc:7}}},push=s.casino.push;
    const ledger={at:300,paid:270,won:70,items:{'fire-stone':2,'rare-candy':1,'bad':-5}};
    PCP.prizePreview221=()=>[{name:'光之石'}];
    const drop=(x,y,id='it:moon-stone')=>[x,y,id,0];
    const move=(items,clock=++t)=>{push.board474={t:clock,items};f.update(s,ledger)};
    const check=(v,why)=>{if(!v)throw Error(why+' | '+top()+' | '+details())};
    move([drop(250,232)]);f.budget510(37);f.coin(777,10);
    check(/再投 16 枚.*右侧.*光之石.*本轮差 6 枚/.test(top()),'remaining');
    check(!f.target474()&&main.textContent.includes('右端红口'),'right');
    f.settings();check(details().includes('本场实收 3 件')&&details().includes('回币 25.9%')&&details().includes('11.1 件')&&details().includes('净花 200'),'ledger');
    f.budget510(16);check(!top().includes('差 '),'sufficient');
    f.budget510(15);check(top().includes('本轮差 1 枚'),'one short');
    for(const mode of ['direct','pulse','center','items']){
      f.aim.value=mode;f.budget510(11);check(top().includes('本轮差 5 枚'),'mode '+mode);
      f.budget510();check(!top().includes('本轮差'),'cancel '+mode);
    }
    for(const x of [0,23.9,104,136,167.9,248,272]){
      move([drop(x,204)]);check(!f.target474()&&main.textContent.includes((x<24?'左端':x>=248?'右端':'中间')+'红口'),'red '+x);
    }
    for(const x of [24,103.9,168,247.9]){
      move([drop(x,253)]);check(f.target474()?.x===x&&!main.textContent.includes('红口'),'green '+x);
    }
    move([drop(252,185)]);check(f.target474()&&main.textContent.includes('靠近右端'),'approach');
    move([drop(248,204),drop(64,212)]);check(f.target474()?.x===64&&main.textContent.includes('右端红口'),'keep green');
    move([drop(240,176)],t-1);check(f.target474()?.x===64,'out of order');
    now+=8501;f.render();check(!f.target474()&&!main.textContent.includes('右端红口'),'stale');
    f=open();f.update(s,ledger);check(!f.target474()&&!main.textContent.includes('右端红口'),'reopen');
    now+=30;move([drop(250,235)]);check(main.textContent.includes('右端红口'),'new frame');
    f.settings();f.update(s,{paid:270,won:70});check(!details().includes('每百投')&&details().includes('实收待同步'),'unknown items');
    ledger.items={};ledger.paid=0;ledger.won=0;f.update(s,ledger);
    check(!details().includes('11.1 件')&&!details().includes('NaN')&&!details().includes('25.9%'),'empty');
    push.hasMega=true;f.update(s,ledger);check(f.blocked()&&top().includes('手动瞄准'),'stone');
    s.seed.id++;move([]);push.hasMega=false;push.alakaziteDone=true;f.update(s,null);
    check(!main.textContent.includes('右端红口')&&!details().includes('11.1 件'),'owner');
    return !f.blocked()&&document.documentElement.scrollWidth<=innerWidth;
   });
   assert.equal(got,true);console.log('PASS push552',engine,'budget, receipts, exits, stale board and account');
  }finally{await b.close()}
 }
})().catch(e=>{console.error(e);process.exitCode=1});
