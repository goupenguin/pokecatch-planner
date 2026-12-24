'use strict';
const assert=require('node:assert/strict');
const play=require(process.env.PCP_PLAYWRIGHT||'playwright');
(async()=>{
 const b=await play[process.env.ENGINE407||'chromium'].launch({headless:true});
 try{
  const page=await b.newPage({viewport:{width:390,height:844}});
  await page.setContent('<main></main>');
  await page.addScriptTag({path:'chrome/core.js'});await page.addScriptTag({path:'chrome/push425.js'});
  const result=await page.evaluate(()=>{
   let calls=0;
   const original=PCP.prizePreview221;
   PCP.prizePreview221=(...a)=>{calls++;return original(...a)};
   const tbl=PCP.pushTable426({c:[[20,90,0],[100,23,'it:gem:water.1'],[1300,199,'it:fire-stone']],a:[[2530,2,'it:mega:alakazite']]});
   const session={paid:90,won:30,items:{'gem-fire':2,'fire-stone':1,'water-stone':-1}};
   const report=PCP.pushReport426(tbl,session);
   const view=document.querySelector('main'),controller=PCP.pushForecast426(view);
   const snap={seed:{since:1,id:2},casino:{push:{played:350,gg:49,mc:3299,k:3}},story:{unlocked:48}};
   const line=()=>view.querySelector('[data-sky426]').textContent;
   controller.update(snap,session);
   const first=line();view.querySelector('button').click();
   const mega=view.querySelector('[data-awards426]').children[3].textContent;
   for(let i=0;i<200;i++)controller.update(snap,session);
   const refreshCalls=calls;
   controller.coin();
   const next=line(),before=controller.blocked();
   controller.update(snap,session);
   const stale=line();
   controller.update({...snap,casino:{push:{...snap.casino.push,k:4,played:351}}},session);
   const staleBoard=line();
   controller.coin(351);
   const countedOnce=!controller.blocked()&&line()===staleBoard;
   controller.coin();
   const protectedMega=controller.blocked();
   const hidden=PCP.prizePreview221({...snap,linkSide:'to'},'push');
   const pathCheck=[];
   for(const gg of [0,1,23,48,49]){
     for(const mc of [0,1,2751,3200,3250,3299]){
       const v=PCP.pushForecast426(view);
       v.update({...snap,casino:{push:{gg,mc,k:3,played:1}}},session);view.querySelector('button').click();
       const label=view.querySelector('[data-awards426]').children[3].textContent;
       const n=Number(label.match(/还需 ([\d,]+)/)[1].replaceAll(',',''));
       let count=mc,i=0;
       while(count<3300){i++;if((gg+i)%50)count++}
       if(i!==n)pathCheck.push([i,n]);
     }
   }
   return {first,next,before,stale,staleBoard,countedOnce,hidden,protectedMega,mega,refreshCalls,pathCheck,report,hasMega:tbl.hasMega};
  });
  assert.equal(result.refreshCalls,1);assert.match(result.first,/再投 1 枚.*右侧/);
  assert.match(result.next,/再投 50 枚.*左侧/);assert.equal(result.next,result.stale);assert.equal(result.next,result.staleBoard);assert.ok(result.countedOnce);
  assert.deepEqual(result.pathCheck,[]);assert.equal(result.before,false);assert(result.protectedMega);assert.match(result.mega,/还需 2 枚/);
  assert.deepEqual(result.hidden,[]);assert(result.hasMega);assert.equal(result.report.net,-60);
  assert.match(result.report.board,/少见水宝石.*火之石.*胡地进化石/);
  assert.match(result.report.received,/火宝石 ×2、火之石/);assert.doesNotMatch(result.report.received,/水之石|胡地/);
  console.log('PASS push 30 counter boundaries, sky advance, stale board, item ledger, Mega protection, 200 renders / 1 prize preview');
 }finally{await b.close()}
})().catch(e=>{console.error(e.stack?.slice(0,400));process.exitCode=1});
