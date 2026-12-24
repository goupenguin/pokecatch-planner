'use strict';
// Run the production page timer, paint hook and trip formatter with a deterministic wall clock.
const assert=require('node:assert/strict'),fs=require('node:fs'),{execFileSync}=require('node:child_process');
const before=execFileSync('git',['show','cee36f1:chrome/app.js'],{encoding:'utf8',maxBuffer:8<<20});
const after=fs.readFileSync('chrome/app.js','utf8');
function extract(src){
  const clock=src.slice(0,src.indexOf('(function(){'));
  const countdown=src.slice(src.indexOf('function ugTripStatus('),src.indexOf('\n})();',src.indexOf('function ugTripStatus(')));
  const paint=src.slice(src.indexOf('function paintMain('),src.indexOf('  arrangeCards(main);',src.indexOf('function paintMain(')))
    .split('\n').find(line=>line.includes('updateUgCountdown()'));
  assert(clock.includes('function pcpWakePage(')&&countdown.includes('pcpEvery(updateUgCountdown,1000')&&paint);
  return clock+'\nlet TAB="home";pcpEvery(()=>{},10000);pcpEvery(()=>{},30000);pcpEvery(()=>{},60000);\n'+countdown+
    '\nreturn {show(tab){if(TAB!==tab){TAB=tab;pcpWakePage()}'+paint+'},wake:pcpWakePage,status:ugTripStatus}';
}
const pair=[before,after].map(extract);
function fixture(source,dom){
  const assert=ok=>{if(!ok)throw Error('timer overlap or loop')};
  let t=100000,id=0,timer,visibility,scans=0,calls=0,eggs=0,nodes=[];
  const doc={hidden:false,addEventListener:(name,fn)=>{if(name==='visibilitychange')visibility=fn},
    querySelectorAll:sel=>{if(sel!=='[data-ug-end]')return [];scans++;return dom?dom.querySelectorAll(sel):nodes},getElementById:()=>null};
  const page=new Function('document','Date','setTimeout','clearTimeout','PCP',source)(
    doc,{now:()=>t},(fn,d)=>{assert(!timer);timer={id:++id,at:t+d,fn};return id},
    i=>{if(timer?.id===i)timer=null},{pichu:{updateCountdown:()=>eggs++}});
  function paint(tab,ends=[]){
    if(dom){
      const row=dom.getElementById('trips');
      row.innerHTML=ends.map(end=>page.status({end})).join('');
      nodes=Array.from(row.children);
    }else nodes=ends.map(ugEnd=>({dataset:{ugEnd},textContent:''}));
    page.show(tab);
  }
  function advance(ms){
    const end=t+ms;
    while(timer&&timer.at<=end){const job=timer;timer=null;t=job.at;calls++;job.fn();assert(calls<100000)}
    t=end;
  }
  return {paint,advance,text:()=>nodes.map(n=>n.textContent),now:()=>t,stats:()=>({scans,calls,eggs}),
    hide:hidden=>{doc.hidden=hidden;visibility()},back:ms=>{t-=ms;page.wake()},status:page.status};
}
function check(){
  for(const tab of ['home','ug']){
    const logs=pair.map(source=>{const p=fixture(source);p.paint(tab);p.advance(300000);return p.stats()});
    console.log(tab,logs);
    assert.deepEqual(logs.map(s=>s.calls),[300,30]);
    assert.deepEqual(logs.map(s=>s.scans),[301,tab==='home'?0:1]);
  }
  const [old,now]=pair.map(source=>fixture(source));
  for(const p of [old,now]){
    assert(!p.status({end:600000,recalled:true}).includes('data-ug-end'));
    p.paint('ug');p.advance(20000);p.paint('ug',[119999,122000,124001]);
    assert.deepEqual(p.text(),['已完成，待领取','剩余 0分2秒','剩余 0分5秒']);
  }
  const advance=ms=>{old.advance(ms);now.advance(ms);assert.deepEqual(now.text(),old.text())};
  for(let i=0;i<5;i++)advance(1000);
  assert(now.text().every(t=>t==='已完成，待领取'));
  const idle=now.stats().scans;advance(25000);assert.equal(now.stats().scans,idle);
  for(const p of [old,now])p.back(29000);
  advance(5);assert.equal(now.text()[2],'剩余 0分3秒');
  for(const p of [old,now])p.hide(true);
  const hidden=now.stats();advance(80000);assert.deepEqual(now.stats(),hidden);
  for(const p of [old,now])p.hide(false);
  advance(5);assert(now.text().every(t=>t==='已完成，待领取'));
  for(const p of [old,now])p.paint('ug',[p.now()+30000]);
  advance(1000);
  for(const p of [old,now])p.paint('ug',[]); // recall, empty roster or new owner
  const stopped=now.stats().scans;advance(15000);assert.equal(now.stats().scans,stopped);
  for(const p of [old,now])p.paint('breed');
  advance(3000);assert.equal(now.stats().eggs,old.stats().eggs);assert(now.stats().eggs>=4);
  for(const p of [old,now]){p.paint('home');p.advance(10000);p.paint('ug',[p.now()+3670000])}
  advance(1000);assert.match(now.text()[0],/^剩余 1小时1分10秒/);
  console.log('VX445 timers pass');
}
if(require.main===module)check();
module.exports={pair,fixture};
