'use strict';
// Check the real settings page, not just the reminder clock functions.
const assert=require('node:assert/strict'),path=require('node:path');
const {prepare699}=require('./slim699.ui.cjs');
const pw=require(process.env.PCP_PLAYWRIGHT||'playwright');
const engine=process.env.ENGINE407||'chromium',shots=process.env.PCP_SHOTS;
const dates=[
  ['2026-03-27','07:00','03/31 06:00'],
  ['2026-10-23','06:00','10/27 07:00'],
  ['2026-07-06','06:00','07/07 06:00'],
  ['2026-12-28','07:00','12/29 07:00'],
  ['2026-03-29','06:00','03/31 06:00','07:35'],
  ['2026-10-25','07:00','10/27 07:00','06:35']
];
async function run(browser,width,height){
  const {page,load,fixture,errors}=await prepare699(browser,width,height);
  const mismatch=[];
  try{
    await load();
    for(const [date,daily,weekly,early] of dates){
      await page.clock.setFixedTime(Date.parse(date+'T'+(early||'12:20')+':00+08:00'));
      await fixture('large');
      const jump=async to=>{
        await page.evaluate(to=>{
          window.PCP_REM={on:{weekly:true,daily:true,world:false,berry:false,mega:false,trade:false,egg:false}};
          postMessage({pcp:'jump',to},location.origin);
        },to);
        await page.waitForFunction(t=>document.querySelector('main')?.dataset.page===t,to);
        await page.waitForTimeout(230);
      };
      await jump('rem');
      const section=page.locator('main details[data-fold=kinds]');
      assert.match(await section.locator('summary').innerText(),/北京时间/);
      if(!await section.evaluate(el=>el.open))await section.locator('summary').click();
      await section.scrollIntoViewIfNeeded();await page.waitForTimeout(180);
      const info=await page.evaluate(()=>{
        const text=k=>document.querySelector('[data-rk="'+k+'"]').closest('label').innerText.trim();
        const next=k=>document.querySelector('[data-fold^="rem-'+k+'|"] time')?.textContent;
        const box=document.querySelector('details[data-fold=kinds] .tgl');
        return [text('daily'),text('weekly'),next('daily'),next('weekly'),box.scrollWidth-box.clientWidth,window.saveWrites];
      });
      console.log(date,engine,width,JSON.stringify(info));
      if(!info[0].endsWith(daily)||!info[1].endsWith(weekly.slice(-5))||
        !info[2]?.endsWith(daily)||info[3]!==weekly||info[4]>1||info[5]!==0)mismatch.push([date,info]);
      if(shots&&date===dates[0][0])await page.screenshot({path:path.join(shots,'wake-rem-'+engine+'-'+width+'.png')});
      if(early){
        await page.evaluate(()=>{
          const s=structuredClone(sample699);
          Object.assign(s.under,{used:{},regionBlocked:[],sent:8,extra:0,day:PCP.ugDate()});
          PCP_APP.setSnap(s,'manual');
        });
        await jump('ug');
        const note=page.locator('main section.card').filter({hasText:'今天的地下出发次数已用完'}).last();
        await note.waitFor({state:'attached'});
        assert.ok((await note.textContent()).includes('北京时间 '+daily));
        assert.equal(await page.evaluate(()=>window.saveWrites),0);
        if(shots&&date==='2026-03-29'){
          await note.evaluate(el=>{for(let p=el.parentElement;p;p=p.parentElement)if(p.tagName==='DETAILS')p.open=true});
          await note.scrollIntoViewIfNeeded();
          await page.screenshot({path:path.join(shots,'wake-ug-'+engine+'-'+width+'.png')});
        }
      }
      await jump('home');
    }
    assert.deepEqual(errors,[]);assert.deepEqual(mismatch,[]);
    console.log('PASS WAKE693 reminder settings',engine,width);
  }finally{await page.close()}
}
(async()=>{
  const b=await pw[engine].launch({headless:true});
  try{for(const [w,h] of [[390,844],[820,1180],[1280,800]])await run(b,w,h)}finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
