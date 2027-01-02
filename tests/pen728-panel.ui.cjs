'use strict';
// Run the exact busy-team card in isolation, with its live click and message handlers.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const pw=require(process.env.PCP_PLAYWRIGHT||'playwright');
const source=f=>fs.readFileSync(path.resolve(process.env.PCP_EXT728||'chrome',f+'.js'),'utf8');
global.self=global;
require(path.resolve(process.env.PCP_EXT728||'chrome','core.js'));
function relay(){
  const s=source('bg'),a=s.indexOf('// PLAN678/PLAN679:'),b=s.indexOf('function readMatchingFriends662',a);
  assert(a>0&&b>a);
  const script=new vm.Script(s.slice(a,b));
  return async(msg,caller,fail=false)=>{
    const sent=[];
    let handler;
    const B={runtime:{id:'unit',onMessage:{addListener:fn=>handler=fn},getURL:f=>'chrome-extension://unit/'+f},
      tabs:{query:async()=>[{id:2,active:true},{id:5}],sendMessage:async(id,body,frame)=>{
        sent.push([id,body,frame.frameId]);if(fail)throw Error('unconfirmed');return {ok:true};
      }}};
    script.runInNewContext({B,PCP,script431:caller==='script',bgSwallow588(){}});
    const sender={id:'unit',frameId:0,tab:{id:5},url:B.runtime.getURL('planner.html?open=1')};
    if(caller==='native')sender.url='https://pokecatch-online.app/';
    if(caller==='outside')sender.id='elsewhere';
    if(caller==='standalone')sender.tab.id=7;
    const result=await new Promise(resolve=>{
      if(handler(msg,sender,resolve)!==true)resolve();
    });
    return JSON.parse(JSON.stringify({sent,result}));
  };
}
const send=relay();
async function test(browser,w,h){
  const p=await browser.newPage({viewport:{width:w,height:h},hasTouch:true});
  try{
    await p.setContent('<style>body{background:#102039;color:#fff;font:14px sans-serif;margin:12px}main{max-width:560px;margin:auto}</style><main><hr></main>');
    const s=source('grad-view403'),a=s.indexOf('  if(candy&&accurate?.busyAdvice678){'),b=s.indexOf('  compare446(box,res,now,job,nm,dexOpen);',a);
    assert(a>0&&b>a);
    await p.addScriptTag({content:s.replace('G.PCGraduateView={',
      'G.test728=(box,status,candy,accurate,now,job,nm)=>{'+s.slice(a,b)+'};G.PCGraduateView={')});
    await p.evaluate(()=>{
      window.pending728=[];
      window.PCP={ugOwner:s=>s.owner};
      window.browser={runtime:{sendMessage:async msg=>{pending728.push(msg);return {ok:true,message:'已返回选队'}}}};
      const who=(u,i,s)=>({u,i,s,l:83,r:5});
      const pen=who('p',25,1),ug={...who('u',483,0),backAt:Date.UTC(2026,11,29,20,55)};
      const current=[who('r',25,0),who('b',132,1)],label=m=>(m.s?'异色':'普通')+({25:'皮卡丘',132:'百变怪',483:'帝牙卢卡'})[m.i];
      window.draw728=mode=>{
        const box=document.querySelector('main');box.innerHTML='<hr>';
        const pension=mode==='under'?[]:[pen],under=mode==='pension'?[]:[ug];
        const team=[...pension,...under,...current.slice(pension.length+under.length)];
        test728(box,box.firstChild,true,{busyAdvice678:{pension,under,team,score:105,delta:{}}},{team:current,score:99},
          {snap:{owner:'synthetic'},day:'2026-12-29'},label);
      };
      draw728('under');
    });
    const card=p.locator('[data-busy-advice678]'),pull=p.locator('[data-pcp-pen-pull678]');
    assert.equal(await pull.count(),0);
    assert.match(await card.innerText(),/北京时间 04:55/);
    await p.evaluate(()=>draw728('pension'));
    assert.doesNotMatch(await card.innerText(),/地下/);
    await p.evaluate(()=>draw728('both'));
    const text=await card.innerText();
    assert.match(text,/现在可用 普通皮卡丘、异色百变怪/);
    assert.match(text,/99 层 → 全员回来后约 105 层/);
    assert.match(text,/重置寄养进度.*地下队员仍需等候/);
    assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
    if(process.env.PCP_SHOTS){
      fs.mkdirSync(process.env.PCP_SHOTS,{recursive:true});
      await p.screenshot({path:path.join(process.env.PCP_SHOTS,'pen728-panel-'+w+'.png')});
    }
    await pull.evaluate(b=>b.click());
    assert.equal(await p.evaluate(()=>pending728.length),0);
    await pull.click();
    const messages=await p.evaluate(()=>pending728);
    assert.equal(messages.length,1);
    const msg=messages[0];
    assert.deepEqual(msg.members,[{u:'p',i:25,s:1}]);assert.deepEqual(msg.uids,['p']);
    assert.equal(await pull.isDisabled(),true);
    for(const caller of ['native','standalone','embedded']){
      const r=await send(msg,caller);
      assert.deepEqual(r.sent,[[caller==='standalone'?2:5,msg,0]]);assert.ok(r.result.ok);
    }
    const lost=await send(msg,'embedded',true);
    assert.equal(lost.sent.length,1);assert.equal(lost.result.ok,false);
    for(const caller of ['script','outside'])assert.equal((await send(msg,caller)).sent.length,0);
    const duplicates=Array(2).fill(msg.members[0]);
    const five=Array.from({length:5},(_,i)=>({...msg.members[0],u:'id'+i}));
    for(const patch of [{day:null},{owner:''},{members:[]},{uids:[null]},{uids:['not-approved']},
        {members:duplicates,uids:duplicates.map(m=>m.u)},{members:five,uids:five.map(m=>m.u)},
        {pcp:'pensionReturn679'},{target:'boss'}]){
      assert.equal((await send({...msg,...patch},'native')).sent.length,0);
    }
    console.log('PASS',w,'UG only / pension only / mixed / single trusted request / no second tab');
  }finally{await p.close()}
}
(async()=>{
  const browser=await pw[process.env.ENGINE407||'chromium'].launch({headless:true});
  try{for(const [w,h] of [[390,844],[820,1180],[1280,800]])await test(browser,w,h)}
  finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
