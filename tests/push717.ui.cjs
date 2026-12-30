'use strict';
// Offline pusher UI. The wallet can move before the per-game totals arrive.
// No page requests or writes to a game save. --baseline keeps the old failures visible.
const assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs');
const play=require(process.env.PCP_PLAYWRIGHT||'playwright');
const engine=process.env.ENGINE407||'chromium',baseline=process.argv.includes('--baseline');
const dir=path.resolve(process.env.PCP_PUSH717||'chrome');
async function setup(page){
  await page.setContent('<meta charset="utf-8"><style>*{box-sizing:border-box}body{background:#101a2b;margin:0;padding:12px;color:white;font:14px system-ui}main{margin:auto;max-width:620px}button,select{background:#284259;color:white;border:1px solid #5f8da9;border-radius:6px;font:inherit;min-height:32px}#cs-sum{margin-bottom:10px}.cs-push{display:flex;gap:8px;margin-top:14px}</style>'+
    '<main class="active" id="screen-casino" data-tab="push"><div id="cs-sum"><b>10</b> 代币</div><section data-game425="push"></section>'+
    '<div class="cs-push"><button class="cs-uauto" aria-pressed="false">自动</button><button class="cs-uqty">×1</button><button class="cs-ulaunch">投币 <b class="cs-ucost">10</b></button></div></main>');
  for(const f of ['core','push425'])await page.addScriptTag({path:path.join(dir,f+'.js')});
  await page.evaluate(()=>{
    let now=12345,tid=0;
    const queue=new Map(),get=s=>document.querySelector(s),screen=get('main'),box=get('section'),sum=get('#cs-sum');
    Object.defineProperty(performance,'now',{value:()=>now});
    window.setTimeout=(fn,ms=0)=>{queue.set(++tid,{at:now+ms,fn});return tid};
    window.clearTimeout=k=>queue.delete(k);
    window.requestAnimationFrame=fn=>setTimeout(()=>fn(now),16);
    window.cancelAnimationFrame=window.clearTimeout;
    async function tick(ms){
      const end=now+ms;let n=0;await Promise.resolve();
      while(queue.size){
        const [k,{at,fn}]=[...queue].sort((a,b)=>a[1].at-b[1].at)[0];
        if(at>end)break;
        if(++n>2000)throw Error('timer loop');
        queue.delete(k);now=at;fn();await Promise.resolve();
      }
      now=end;await Promise.resolve();
    }
    let save,c,launches,why;
    const wallet=n=>{sum.innerHTML='<b>'+n+'</b> 代币'};
    function open(coins,mode='direct',stopAt=0,action=''){
      c?.destroy();if(queue.size)throw Error('leftover timer');
      box.replaceChildren();screen.dataset.tab='push';screen.classList.add('active');
      const aim=document.createElement('select');
      aim.innerHTML='<option value="value">智能投币</option><option value="direct">直接投币</option><option value="alakazite3">胡地三连</option>';
      box.append(aim);
      get('.cs-ucost').textContent='10';get('.cs-uauto').setAttribute('aria-pressed','false');
      wallet(coins);save={coins,push:{played:2,paid:20,won:5}};launches=0;why='';
      c=PCP.push425({screen,box,owner:'demo',forecast:{aim,blocked:()=>false,coin(){},budget510(){}},guard:()=>why,snapshot:()=>save,refresh(){}});
      aim.value=mode;
      get('.cs-ulaunch').onclick=()=>{
        if(++launches!==stopAt)return;
        if(action==='stop')get('[data-stop425]').click();
        if(action==='pause')get('[data-go425]').click();
        if(action==='leave')screen.dataset.tab='slots';
        if(action==='auto')get('.cs-uauto').setAttribute('aria-pressed','true');
        if(action==='cost')get('.cs-ucost').textContent='50';
        if(action==='owner')why='请核对训练家';
        if(action==='shiny')why='遇到野生异色，已暂停';
        if(action==='offline'||action==='pagehide')window.dispatchEvent(new Event(action));
        if(action==='destroy')c.destroy();
      };
    }
    const show=()=>({note:get('[data-note425]')?.textContent,receipt:get('[data-receipt570] span')?.textContent,
      launches,waits:queue.size,button:get('[data-go425]')?.textContent});
    const update=(coins,played,paid,won)=>{save={coins,push:{played,paid,won}};c.update();return show()};
    const go=()=>get('[data-go425]').click();
    window.probe={open,tick,wallet,show,update,go,get,destroy:()=>c.destroy(),repeat:()=>{
      const mo=new MutationObserver(()=>{});mo.observe(box,{attributes:true,childList:true,characterData:true,subtree:true});
      for(let i=0;i<50;i++)c.update();
      const records=mo.takeRecords();mo.disconnect();return records.map(r=>r.attributeName);
    }};
  });
}
async function run(browser,width,height){
  const page=await browser.newPage({viewport:{width,height},hasTouch:true,offline:true}),errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  try{
    await setup(page);
    const result=await page.evaluate(async()=>{
      const {open,tick,wallet,show,update,go,repeat}=probe;
      open(10);go();await tick(650);
      wallet(0);await tick(10);wallet(6);await tick(5000);
      const pending=show(),wrong=update(6,3,20,11),stale=update(0,3,30,5);
      const confirmed=update(6,3,30,7);
      const writes=repeat();
      wallet(9);await tick(100);
      const delayed=show(),final=update(9,3,30,10),late=update(9,3,30,7);
      return {pending,wrong,stale,confirmed,writes,delayed,final,late};
    });
    const {pending,wrong,stale,confirmed,writes,delayed,final,late}=result;
    assert.match(pending.note,/待核收回 6/);
    assert.deepEqual(wrong,pending);assert.deepEqual(stale,pending);
    assert.match(confirmed.note,/收回 2.*净花 8/);
    assert.match(delayed.note,/待核收回 5/);
    assert.match(final.note,/收回 5.*净花 5/);
    assert.equal(final.launches,1);assert.equal(final.waits,0);
    if(baseline){
      assert.match(final.receipt,/回 6.*净花 4/);
      assert.equal(writes.length,50);assert.ok(writes.every(x=>x==='value'));
      assert.match(late.note,/收回 2/);
    }else{
      for(const entry of [pending,delayed]){
        assert.match(entry.receipt,/待核/);assert.doesNotMatch(entry.receipt,/净赚|净花|持平|回币率/);
      }
      assert.match(confirmed.receipt,/回 2.*20%.*净花 8/);
      assert.match(final.receipt,/回 5.*50%.*净花 5/);
      assert.deepEqual(late,final);assert.deepEqual(writes,[]);
    }
    const close=page.getByRole('button',{name:'关闭小结'});
    const r=await close.evaluate(e=>{
      const a=e.getBoundingClientRect(),b=e.parentElement.getBoundingClientRect();
      return {x:a.x+a.width/2,y:a.y+a.height/2,visible:b.left>=0&&b.right<=innerWidth&&b.top>0&&b.bottom<innerHeight&&
        document.elementFromPoint(a.x+a.width/2,a.y+a.height/2)===e&&document.documentElement.scrollWidth<=innerWidth+1};
    });
    assert.ok(r.visible,JSON.stringify(r));
    if(process.env.SHOTS717){
      fs.mkdirSync(process.env.SHOTS717,{recursive:true});
      await page.screenshot({path:path.join(process.env.SHOTS717,engine+'-'+width+'.png')});
    }
    await page.touchscreen.tap(r.x,r.y);
    const closed=await page.evaluate(async()=>{
      probe.wallet(10);await probe.tick(100);return probe.update(10,3,30,11);
    });
    assert.equal(closed.receipt,undefined);assert.equal(closed.launches,1);
    assert.match(closed.note,/收回 6/);
    const scenarios=await page.evaluate(async()=>{
      const {open,tick,wallet,show,update,go,get,destroy}=probe;
      const res=[];
      for(const [event,at] of [['offline',1],['pagehide',2],['stop',1],['pause',2],['auto',1],['leave',1],['cost',1],['owner',2],['shiny',1],['destroy',1],['clean',3]]){
        open(90,'alakazite3',at,event);go();await tick(600);
        const immediate=show();
        if(event==='clean')get('[data-stop425]').click();
        wallet(90-10*at);await tick(10);
        update(90-10*at,2+at,20+10*at,5);await tick(18000);
        const final=show();
        destroy();await tick(1000);
        res.push({event,at,immediate,final,remaining:show().waits});
      }
      return res;
    });
    for(const {event,at,immediate,final,remaining} of scenarios){
      assert.equal(remaining,0,event);
      if(baseline){
        if(event==='offline')assert.equal(immediate.launches,3);
        continue;
      }
      assert.equal(immediate.launches,at,event);
      assert.equal(final.launches,at,event);
      assert.equal(final.waits,0,event);
      if(event==='destroy')assert.equal(final.note,undefined);
      else{
        assert.ok(final.note.includes('已扣 '+10*at),event+' '+final.note);
        assert.doesNotMatch(final.note,/扣款未确认|等扣款/);
        if(event==='pause')assert.equal(final.button,'继续');
      }
    }
    const stop=await page.evaluate(async()=>{
      const {open,tick,wallet,show,update,go,get,destroy}=probe;
      open(10);go();await tick(700);get('[data-stop425]').click();
      go();await tick(500);
      const missing=update(10,3,20,15);
      const masked=update(10,3,30,15);
      await tick(18000);const after=show();destroy();
      open(10);go();await tick(15000);go();await tick(16000);const timed=show();
      destroy();return {missing,masked,after,timed};
    });
    assert.match(stop.missing.note,/等扣款/);
    assert.match(stop.masked.note,/已停止.*已扣 10.*收回 10.*持平/);
    assert.deepEqual(stop.after,stop.masked);
    assert.equal(stop.after.launches,1);assert.equal(stop.timed.launches,1);
    assert.match(stop.timed.note,/扣款未确认/);
    assert.deepEqual(errors,[]);
    console.log(baseline?'BASELINE':'PASS',engine,width,'same-save writes',writes.length,'launches before offline',scenarios[0].immediate.launches,'verified',final.receipt);
  }finally{await page.close()}
}
(async()=>{
  const browser=await play[engine].launch({headless:true});
  try{for(const [w,h] of [[390,844],[820,1180],[1280,800],[320,730]])await run(browser,w,h)}
  finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
