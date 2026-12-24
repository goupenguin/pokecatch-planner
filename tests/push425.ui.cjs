'use strict';
const assert=require('node:assert/strict');
const play=require(process.env.PCP_PLAYWRIGHT||'playwright');
const width=+(process.argv[2]||390);
(async()=>{
  const browser=await play[process.env.ENGINE407||'chromium'].launch({headless:true});
  try{
    const page=await browser.newPage({viewport:{width,height:850},hasTouch:true});
    const errors=[];page.on('pageerror',err=>errors.push(err.message));
    await page.setContent('<style>*{box-sizing:border-box}body{margin:0}#host{width:min(92vw,570px);padding:8px}</style><main id="host"></main>');
    await page.evaluate(()=>window.PCP={});
    await page.addScriptTag({path:'chrome/push425.js'});
    const results=await page.evaluate(async()=>{
      // Controlled time, native DOM mutation delivery. No game save or account.
      let now=180000,id=0,queue=new Map(),controller,origin,why,limit,qty,sum,loop,push,go,stop,all,notes,balance,launches,costs,stage,slotClicks=0,trigger,panel;
      const entries=[];
      function ok(cond,what){if(!cond)throw Error(what+' / '+notes?.textContent+' / '+JSON.stringify(launches))}
      Object.defineProperty(performance,'now',{value:()=>now});
      window.setTimeout=(fn,ms)=>{queue.set(++id,{at:now+ms,fn});return id};
      window.clearTimeout=k=>queue.delete(k);
      let frameDelay=17;
      window.requestAnimationFrame=fn=>setTimeout(()=>fn(now),frameDelay);
      window.cancelAnimationFrame=window.clearTimeout;
      const flush=async()=>{await Promise.resolve();await Promise.resolve()};
      async function tick(ms){
        const end=now+ms;
        await flush();
        while(queue.size){
          const [k,task]=[...queue].sort((a,b)=>a[1].at-b[1].at)[0];if(task.at>end)break;
          queue.delete(k);now=task.at;task.fn();await flush();
        }
        now=end;await flush();
      }
      function setSum(n){
        balance=n;
        sum.innerHTML='<span><b>'+n.toLocaleString('en-US')+'</b> 代币</span>';
      }
      function prepare(n=5,available=120){
        controller?.destroy();ok(!queue.size,'orphaned timer');
        stage=document.getElementById('host');
        stage.className='active';stage.dataset.tab='push';
        stage.innerHTML='<div id="cs-sum"></div><button class="cs-start">其他</button><div class="cs-push"><button class="cs-uqty">×10</button><button class="cs-uauto" aria-pressed="false">自动</button><button class="cs-ulaunch"><small class="cs-ucost">100</small></button><div class="cs-ubox"><canvas></canvas></div></div><section></section>';
        const get=q=>stage.querySelector(q);
        stage.querySelector('.cs-start').onclick=()=>slotClicks++;
        qty=get('.cs-uqty');push=get('.cs-ulaunch');loop=get('.cs-uauto');sum=get('#cs-sum');costs=get('.cs-ucost');
        setSum(available);launches=[];why='';trigger=null;
        origin={coins:available,push:{played:8,paid:80,won:15}};
        qty.onclick=()=>{const x=[1,5,10,50,100];const v=x[(1+x.indexOf(+qty.textContent.slice(1)))%5];qty.textContent='×'+v;costs.textContent=v*10};
        push.onclick=()=>{
          ok(qty.textContent==='×1'&&costs.textContent==='10','unsafe quantity');
          launches.push([now,balance]);trigger?.();
        };
        controller=PCP.push425({screen:stage,box:get('section'),owner:'player',guard:()=>why,snapshot:()=>origin,refresh:()=>{}});
        limit=get('[data-count425]');go=get('[data-go425]');stop=get('[data-stop425]');all=get('[data-all425]');
        notes=get('[data-note425]');panel=get('[data-push425]');limit.value=String(n);limit.dispatchEvent(new Event('input'));
        ok(panel.scrollWidth<=panel.clientWidth+1,'overflow');
        ok(!queue.size,'idle polling');
      }
      prepare(1,200);panel.querySelector('[data-pct474="10"]').click();
      trigger=()=>setSum(balance-10);go.click();await tick(3000);
      ok(launches.length===2&&limit.value==='1','next budget reflects the remaining stock');
      setSum(220);await tick(5);
      ok(limit.value==='2'&&launches.length===2,'late payout updates only the next budget');
      entries.push('fixed active budget and new stock on restart');
      prepare(3);go.click();await tick(2000);ok(launches.length===1,'missing receipt must wait');
      setSum(110);setSum(110);setSum(140);
      await tick(759);ok(launches.length===1,'first coin still flying');
      await tick(18);ok(launches.length===2,'one launch after landing frame');
      setSum(130);await tick(100);go.click();await tick(1300);ok(launches.length===2,'pause');
      go.click();await tick(480);ok(launches.length===3,'resume');
      setSum(120);setSum(132);await tick(20000);
      ok(!queue.size&&launches.length===3&&/投完了/.test(notes.textContent)&&/收回 42/.test(notes.textContent),'late prize or extra spin');
      ok(notes.textContent.includes('待核收回 42'),'wallet provisional');
      origin={coins:132,push:{played:11,paid:110,won:25}};controller.update();
      ok(/收回 10/.test(notes.textContent)&&/净花 20/.test(notes.textContent)&&!notes.textContent.includes('待核'),'remove external reward');
      entries.push('receipt + double render + late prize + pause/resume + native ledger');
      prepare();go.click();await tick(510);stop.click();await tick(500);go.click();await tick(1100);
      ok(launches.length===1,'stop waiting');
      setSum(110);await tick(1000);ok(launches.length===1&&/已停止/.test(notes.textContent)&&/1\/5/.test(notes.textContent),'stopped after in-flight');
      prepare();go.click();await tick(12000);go.click();await tick(16000);ok(launches.length===1&&go.disabled,'timeout repeat');
      prepare();go.click();await tick(510);setSum(120);await tick(320);ok(launches.length===1,'win masked debit');
      origin.push.paid+=10;origin.push.won+=10;controller.update();await tick(500);ok(launches.length===1,'paid alone');
      origin.push.played++;controller.update();controller.update();await tick(760);
      ok(launches.length===1,'masked payment still needs a landing');
      await tick(35);ok(launches.length===2,'composite ledger');
      entries.push('stop pending + timeout + masked charge + deduped ledger');
      // A save can lag the table by four seconds, including between rounds.
      // Keep launch totals separate from the label that input.oninput clears.
      for(const [late,reward] of [[0,30],[10,10],[20,10],[0,10]]){
        prepare(1);go.click();await tick(510);setSum(110);await tick(900);
        ok(!go.disabled&&notes.textContent.includes('投完了'),'first budget');
        if(late){setSum(110+late);await tick(5)}
        limit.value='9';limit.dispatchEvent(new Event('input'));go.click();await tick(510);
        if(late){
          ok(launches.length===1,'unconfirmed credit must wait for native totals');
          origin={coins:110+late,push:{played:9,paid:90,won:15+late}};await tick(805);
        }
        ok(launches.length===2,'second round only after the previous credit is verified');
        setSum(100+late+reward);await tick(5);stop.click();controller.update();await tick(1600);
        ok(go.disabled&&launches.length===2,'stale receipt must not release stop');
        origin.coins=balance;origin.push={played:9,paid:90,won:15+late+reward-10};
        controller.update();ok(go.disabled,'previous round snapshot with matching balance');
        origin.push={played:10,paid:100,won:15+late+reward+5};controller.update();
        ok(go.disabled,'wrong won');
        origin.push.won-=5;origin.push.paid=90;controller.update();ok(go.disabled,'wrong paid');
        origin.push.paid=100;controller.update();controller.update();await tick(1200);
        ok(!go.disabled&&/已停止.*1\/9 枚.*已扣 10/.test(notes.textContent)&&notes.textContent.includes('收回 '+reward)&&!queue.size,'second round masked charge');
        ok(launches.length===2,'no repeat after stopped receipt');
      }
      prepare(1);go.click();await tick(520);setSum(110);await tick(900);
      all.click();go.click();await tick(520);setSum(130);await tick(40);
      origin={coins:130,push:{played:10,paid:100,won:45}};controller.update();controller.update();
      await tick(759);ok(launches.length===2,'masked payment cannot skip landing');
      await tick(90);ok(launches.length===3&&/1\/11 枚/.test(notes.textContent),'all + resume exactly once');
      setSum(120);await tick(10);stop.click();await tick(900);
      entries.push('new budget + delayed payout + equal old wallet + composite stop and resume');
      // First round's +10 was unrelated to the pusher. Do not use it as
      // confirmed income for the second round, even at the same wallet value.
      prepare(1,100);go.click();await tick(520);setSum(90);setSum(100);await tick(900);
      panel.querySelector('[data-pct474="10"]').click();go.click();await tick(530);
      ok(launches.length===1,'previous wallet alone cannot confirm income');
      origin={coins:100,push:{played:9,paid:90,won:15}};controller.update();await tick(860);
      ok(launches.length===2,'verified prior ledger releases exactly one launch');
      origin={coins:100,push:{played:10,paid:100,won:25}};controller.update();controller.update();await tick(12000);
      ok(launches.length===2&&!go.disabled&&/投完了.*收回 10/.test(notes.textContent),'masked refund after other income');
      entries.push('unrelated +10 in previous budget');
      prepare(4);go.click();await tick(505);
      why='胡地进化石在台上，请手动瞄准';
      origin={coins:120,push:{played:9,paid:90,won:25,hasMega:true}};
      controller.update();await tick(12000);
      ok(launches.length===1&&/已投 1\/4/.test(notes.textContent)&&/胡地/.test(notes.textContent)&&!queue.size,'first Mega with masked receipt');
      entries.push('Mega pauses immediately and accepts the in-flight receipt');
      prepare(2);origin.coins=140;go.click();await tick(580);setSum(130);
      await tick(470);ok(!launches.length,'no baseline while save lags the table');
      origin.coins=130;origin.push.won+=10;await tick(500);
      ok(launches.length===1&&!notes.textContent.includes('收回'),'matching baseline permits first launch');
      origin.push.played++;origin.push.paid+=10;origin.push.won+=10;
      controller.update();await tick(820);
      ok(launches.length===2&&/收回 10/.test(notes.textContent),'ignore credits preceding first verified baseline');
      setSum(120);await tick(960);ok(!queue.size&&/收回 10/.test(notes.textContent),'new baseline not double counted');
      prepare(2);origin.coins=99;go.click();await tick(7900);
      ok(!launches.length&&!queue.size&&!go.disabled,'save mismatch expires before charging');
      prepare(1);go.click();await tick(530);setSum(110);await tick(920);
      limit.value='2';limit.dispatchEvent(new Event('input'));go.click();await tick(510);
      why='请核对训练家';origin={coins:110,push:{played:10,paid:100,won:25}};controller.update();
      await tick(300);why='';controller.update();await tick(12000);
      ok(launches.length===2&&go.disabled&&!queue.size,'wrong account cannot release masked charge');
      prepare(1);go.click();await tick(500);setSum(110);await tick(820);
      stage.querySelector('canvas').dispatchEvent(new Event('pointerdown',{bubbles:true}));
      go.click();await tick(7000);ok(launches.length===1,'manual takeover clears prior table totals');
      entries.push('stale initial totals + wrong owner + manual takeover');
      prepare(2,10000);all.click();ok(limit.value==='1000','maximum');limit.value='1.5';limit.dispatchEvent(new Event('input'));ok(go.disabled,'fraction');
      prepare(100,30);go.click();await tick(900);ok(!launches.length,'overspend');
      for(const action of ['price','disabled','wrongQty','missing','native','stale','blur','offline','pause','pagehide','owner','other','remove','oldBatch','sync','noHeader','tap','tab','fight']){
        prepare();if(action==='wrongQty')qty.onclick=null;
        go.click();
        if(action==='price')costs.textContent='11';
        if(action==='disabled')push.disabled=true;
        if(action==='missing')push.remove();
        if(action==='native')loop.setAttribute('aria-pressed','true');
        if(action==='stale')stage.classList.remove('active');
        if(['blur','offline','pagehide','pause'].includes(action))dispatchEvent(new Event(action==='pause'?'pcp-pause':action));
        if(action==='owner')why='请核对训练家';
        if(action==='other')why='已让出操作';
        if(action==='remove')sum.replaceWith(sum.cloneNode(true));
        if(action==='oldBatch')setSum(110);
        if(action==='sync')why='同步中';
        if(action==='noHeader')sum.innerHTML='';
        if(action==='tap')stage.querySelector('canvas').dispatchEvent(new Event('pointerdown',{bubbles:true}));
        if(action==='tab')stage.dataset.tab='slots';
        if(action==='fight')why='请先处理战斗';
        await tick(12500);ok(!launches.length&&!slotClicks&&!queue.size,action);
      }
      prepare();loop.setAttribute('aria-pressed','true');await tick(10);ok(go.disabled,'native on');
      loop.setAttribute('aria-pressed','false');await tick(10);ok(!go.disabled,'native off');
      go.click();await tick(500);setSum(110);await tick(5);why='需处理战斗';controller.update();await tick(5000);
      ok(launches.length===1,'fight after receipt');
      prepare(2);trigger=()=>setSum(balance-10);go.click();await tick(1400);
      ok(launches.length===2&&balance===100,'sync click debit');
      ok(!notes.textContent.includes('投完了'),'last receipt is not a landing');
      await tick(900);ok(notes.textContent.includes('投完了')&&!queue.size,'finish after last landing');
      prepare(3);trigger=()=>setSum(balance-10);go.click();await tick(470);
      go.click();await tick(55);go.click();await tick(590);
      ok(launches.length===1,'rapid pause and resume must wait');
      await tick(250);ok(launches.length===2,'resume after landing');
      stop.click();go.click();await tick(500);ok(launches.length===2,'stop and restart must wait');
      await tick(430);ok(launches.length===3,'restart after landing');
      await tick(8000);ok(launches.length===5,'fresh budget');
      prepare(2);frameDelay=650;trigger=()=>setSum(balance-10);go.click();await tick(1790);
      ok(launches.length===1,'stall cannot release a second shot before a frame');
      await tick(150);ok(launches.length===2,'slow landing frame');
      stop.click();await tick(1800);
      ok(launches.length===2&&!queue.size,'cancel frame and timer');
      prepare(2);frameDelay=17;trigger=()=>setSum(balance-10);go.click();await tick(1220);
      stop.click();await tick(1100);
      ok(launches.length===1&&!queue.size,'stop between timeout and frame');
      prepare(2);trigger=()=>setSum(balance-10);go.click();await tick(480);
      controller.destroy();prepare(2);trigger=()=>setSum(balance-10);
      go.click();await tick(620);ok(!launches.length,'same page remount must wait');
      await tick(3200);ok(launches.length===2&&balance===100&&!queue.size,'remount completes 2');
      entries.push('landing frame + rapid pause/restart + tab remount + late frame');
      for(const [key,code] of [[' ','Space'],['Enter','Enter']]){
        prepare(3);go.click();
        ok(qty.textContent==='×1'&&costs.textContent==='10'&&!launches.length,'arm one before native shortcuts');
        await tick(145);
        document.body.dispatchEvent(new KeyboardEvent('keydown',{key,code,bubbles:true}));
        await tick(7000);ok(!launches.length&&!queue.size&&notes.textContent.includes('手动'),'keyboard takeover before launch');
        prepare(3);go.click();await tick(560);setSum(110);await tick(20);
        document.body.dispatchEvent(new KeyboardEvent('keydown',{key,code,bubbles:true}));
        await tick(5200);ok(launches.length===1&&!queue.size,'keyboard takeover after charge');
      }
      prepare(1);go.click();await tick(100);
      limit.dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',code:'Enter',bubbles:true}));
      document.body.dispatchEvent(new KeyboardEvent('keydown',{key:' ',code:'Space',ctrlKey:true,bubbles:true}));
      await tick(510);ok(launches.length===1,'input keys cannot trigger takeover');
      setSum(110);await tick(900);ok(!queue.size,'landing on input case');
      prepare(1);go.click();qty.textContent='×5';costs.textContent='50';await tick(2100);
      ok(!launches.length&&!queue.size,'changed quantity must be checked again');
      entries.push('native Space/Enter takeover + no interference with input or modifiers');
      controller.destroy();ok(!queue.size,'destroy');
      entries.push('native x1/price + 19 blockers + idle/destroy');
      return entries;
    });
    assert.deepEqual(errors,[]);console.log('PASS push',process.env.ENGINE407||'chromium',width,results.join(' | '));
  }finally{await browser.close()}
})().catch(e=>{console.error(e.stack?.slice(0,520));process.exitCode=1});
