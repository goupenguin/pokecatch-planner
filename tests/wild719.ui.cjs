'use strict';
// The actual planner, a synthetic trainer, fixed forecasts and real pointer/touch actions.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const play=require(process.env.PCP_PLAYWRIGHT||'playwright'),openWild=require('./wild690.ui.cjs');
const engine=process.env.ENGINE407||'chromium',shots=process.env.PCP_SHOTS;
async function run(browser,width,height){
  const {page,errors,fixture,loc,tap}=await openWild(browser,width,height);
  const wait=s=>loc(s).waitFor();
  const period=i=>'.ws-period [data-wperiod="'+(i-1)+'"]';
  const items=()=>page.evaluate(()=>testStore.pcpWildLockQueue?.items||[]);
  const queue='[data-ws-toggle=ws-queue]',row='#ws-queue .wq-row[data-wq-at]';
  const shot=async name=>{
    if(!shots)return;
    fs.mkdirSync(shots,{recursive:true});
    await page.waitForTimeout(250);
    await page.screenshot({path:path.join(shots,[engine,width,name].join('-')+'.png')});
  };
  const bounds=async()=>page.evaluate(()=>{
    const panel=document.querySelector('#wildcard');
    const buttons=[...panel.querySelectorAll('button,input,select')].filter(b=>b.offsetHeight&&b.offsetWidth&&!b.closest('details:not([open])'));
    const rects=buttons.map(b=>b.getBoundingClientRect());
    return {overflow:Math.max(panel.scrollWidth-panel.clientWidth,document.documentElement.scrollWidth-innerWidth),
      collisions:rects.some((a,i)=>rects.slice(i+1).some(b=>a.left<b.right-1&&b.left<a.right-1&&a.top<b.bottom-1&&b.top<a.bottom-1)),
      board:[...panel.querySelectorAll('.ws-period button')].map(b=>{const r=b.getBoundingClientRect();return [r.left,r.top,r.right,r.bottom]})};
  });
  const audit=async name=>{
    await page.waitForTimeout(120);
    const x=await bounds();assert(x.overflow<=1&&!x.collisions,name+JSON.stringify(x));
    await page.waitForTimeout(225);assert.deepEqual(await bounds(),x,'stable geometry '+name);await shot(name);
  };
  try{
    await fixture('new');await tap('[data-t=wild]:visible');await wait('.ws-lead');
    assert.equal(await page.locator('.ws-period button').count(),7);
    assert.match(await loc(period(2)).innerText(),/未排/);
    for(const i of [1,2,6,7])assert(await loc(period(i)+' [data-ws-preview]').count(),'candidate on '+i);
    for(const i of [3,4,5])assert.match(await loc(period(i)).innerText(),/暂无可抓/);
    await audit('board');
    assert((await bounds()).board.every(([x,y,r,b])=>x>=0&&r<=width&&y>=0&&b<=height),'all periods in viewport');
    const choose=async i=>{
      await tap(period(i));await wait('#ws-sort');await wait('.wild-grid [data-wq-add]');
      assert.equal(await loc(period(i)).getAttribute('aria-pressed'),'true');
      assert.equal(await page.locator('.wild-grid .wild-row:not([data-hit-period="'+(i-1)+'"])').count(),0);
    };
    const book=async(i,n,at)=>{
      await choose(i);
      const first=loc('.wild-grid .wild-row:has([data-wq-add])');
      const id=+(await first.getAttribute('data-wid')),name=await first.locator('.wild-title b').innerText();
      await tap('.wild-grid [data-wq-add]');await wait(period(i)+'[data-state=booked]');
      assert((await loc(period(i)).innerText()).includes(name));
      const q=await items();assert.equal(q.length,n);assert.equal(q.find(x=>x.at===at).formId,id);
      return id;
    };
    await choose(2);
    for(const order of ['odds','rare','number','time','smart']){
      await page.selectOption('#ws-sort',order);
      const values=await page.locator('.wild-grid .wild-row').evaluateAll(nodes=>nodes.map(n=>({
        id:PCP_APP.data().species.sp[n.dataset.wid]?.b||+n.dataset.wid,odds:+n.querySelector('[data-catch505]')?.innerText.match(/单球 ([\d.]+)/)?.[1],left:+n.innerText.match(/还差 (\d+) 只/)?.[1]})));
      assert(values.length>=2);
      const key=({number:'id',odds:'odds',time:'left'})[order];
      if(key)assert(values.every((x,i,a)=>!i||(order==='odds'?x[key]<=a[i-1][key]:x[key]>=a[i-1][key])),JSON.stringify(values));
      assert.equal((await items()).length,0);
    }
    await audit('pick');await tap('[data-ws-home]');await wait(period(6)+' [data-ws-preview]');
    const six=await book(6,1,12038),two=await book(2,2,6021);
    assert.deepEqual((await items()).map(x=>x.formId),[two,six]);
    await audit('booked');
    await tap('[data-t=dex]:visible');await tap('[data-t=wild]:visible');await wait(period(6)+'[data-state=booked]');
    await tap(period(6));await wait('[data-ws-booked]');assert.equal(await page.locator('#wild-results [data-wq-add]').count(),0);
    await tap(queue);await wait(row);await audit('queue');
    assert.deepEqual(await page.locator(row).evaluateAll(rows=>rows.map(x=>+x.dataset.wqAt)),[6021,12038]);
    const edit=row+'[data-wq-at="12038"] [data-wq-open]';
    await tap(edit);await wait('[data-wq-back]');assert.equal(await page.locator('[data-wq-del]:visible').count(),0);
    await tap('[data-wq-back]');await wait(edit);assert.deepEqual((await items()).map(x=>x.formId),[two,six]);
    await tap(edit);await wait('#ws-sort');await audit('edit');
    const change='.wild-grid .wild-row:not([data-wid="'+six+'"]):has([data-wq-add])';
    const target=+(await loc(change).getAttribute('data-wid'));
    await tap(change+' [data-wq-add]');await wait(row);
    assert.deepEqual((await items()).map(x=>[x.at,x.formId]),[[6021,two],[12038,target]]);
    await tap('[data-wq-clear]');await wait('[data-wq-clear-confirm]');assert.equal((await items()).length,2);
    await tap('[data-wq-clear-back]');await tap(row+'[data-wq-at="6021"] [data-wq-del]');
    await wait(row+'.active[data-wq-at="12038"]');assert.deepEqual((await items()).map(x=>x.formId),[target]);
    await tap(queue);await wait(period(2)+'[data-state=free]');await tap(period(3));await wait('.ws-empty');
    assert.equal(await page.locator('#wild-results [data-wq-add]').count(),0);
    await fixture('other');await wait('[data-wq-count]');assert.equal(await loc('[data-wq-count]').innerText(),'0');
    assert.equal(await page.locator('#wildcard [data-wq-uid]').count(),0);
    assert.equal(await page.evaluate(()=>saveWrites),0);assert.deepEqual(errors,[]);
    console.log('PASS WILD719',engine,width,height);
  }catch(e){
    console.error(errors,(await loc('#main').innerText()).slice(0,550));await shot('failure');throw e;
  }finally{await page.close()}
}
(async()=>{
 const browser=await play[engine].launch({headless:true});
 try{for(const size of [[390,844],[820,1180],[1280,800]])await run(browser,...size)}
 finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
