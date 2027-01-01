'use strict';
// Use the same isolated public data panel as the 42-stone regression.
const fs=require('node:fs'),assert=require('node:assert/strict'),path=require('node:path');
const pw=require(process.env.PCP_PLAYWRIGHT||'playwright');
const {openCurrent}=require('./mega442.ui.cjs');
const engine=process.env.ENGINE407||'chromium',key='swampertite',H=3600000;
global.self=global;require('../chrome/core.js');
const skies=t=>[31,36].map(ci=>PCP.stoneSky(ci,'Route 104',t,{megaThrough:101}));
const hours=Array.from({length:168*4},(_,i)=>Date.parse('2027-01-02T00:15:00+08:00')+i*H);
const dry=hours.find(t=>skies(t).includes('storm')&&!skies(t).includes('rain'));
const rain=hours.find(t=>t>dry&&skies(t).includes('rain'));
assert(dry&&rain);
async function check(browser,width,height){
  const errors=[],page=await openCurrent(browser,{width,height},errors);
  const press=async q=>{
    const loc=page.locator(q).first();
    await loc.scrollIntoViewIfNeeded();
    await loc.evaluate(el=>el.scrollIntoView({block:'center'}));
    if(width<1000)await loc.tap();else await loc.click();
  };
  const detail=page.locator('[data-stone-detail="'+key+'"]');
  const photo=async label=>{
    if(!process.env.PCP_SHOTS)return;
    fs.mkdirSync(process.env.PCP_SHOTS,{recursive:true});
    await page.screenshot({path:path.join(process.env.PCP_SHOTS,[engine,width,label].join('-')+'.png'),animations:'disabled'});
  };
  try{
    await page.clock.setFixedTime(new Date(dry));
    await page.evaluate(()=>{
      PCP_APP.setup442();
      const original=PCP.stoneCalendar,rank=PCP.stoneRanks105;
      window.calendarCalls=window.rankCalls=0;
      PCP.stoneRanks105=(...a)=>{rankCalls++;return rank(...a)};
      PCP.stoneCalendar=(...a)=>{calendarCalls++;return original(...a)};
      PCP_APP.update887({route:{megaThrough:101}});
    });
    await press('[data-fold="stone-grid699"]>summary');
    const tile='.mgrid button[data-st="'+key+'"]';
    await page.waitForSelector(tile);
    assert.equal(await page.locator(tile+'.live').count(),0);
    await press(tile);
    async function inspect(label,allowed){
      await detail.waitFor();
      await detail.evaluate(el=>el.scrollIntoView({block:'start'}));
      await page.waitForTimeout(200);
      const row=await detail.evaluate((e,key)=>{
        const rect=e.getBoundingClientRect();
        return {text:e.innerText,live:!!e.querySelector('.fc-list b'),ranks:PCP_APP.ranks887(key),
          rows:e.querySelectorAll('.fc-list li').length,overflow:Math.max(-rect.x,rect.right-innerWidth,document.documentElement.scrollWidth-innerWidth),
          links:[...e.querySelectorAll('.fc-list [data-travel]')].map(b=>b.dataset.travel)};
      },key);
      assert.match(row.text,/要下雨才能刷/);assert.doesNotMatch(row.text,/要.*雷暴.*才能刷|undefined|NaN/);
      assert.equal(row.live,allowed.length>0,label+' '+row.text.slice(0,140));
      assert.deepEqual(row.ranks.sort(),allowed.slice().sort(),label);
      assert.equal(row.rows,6);assert(row.links.length>=1,'forecast route buttons');
      assert(row.overflow<=1,JSON.stringify(row));
      await photo(label);
    }
    await inspect('storm',[]);
    await page.clock.setFixedTime(new Date(rain));
    await page.evaluate(()=>PCP_APP.update887());
    await inspect('rain',[31,36].filter((_,i)=>skies(rain)[i]==='rain'));
    const until=rain+20*60000;
    await page.evaluate(until=>PCP_APP.update887({id:27,route:{megaThrough:101,at:{243:{ch:31,until},245:{ch:36,until}}},detail:'swampertite'}),until);
    await inspect('roaming',[36]);
    await page.evaluate(()=>{
      window.calendarCalls=window.rankCalls=0;
      PCP_APP.update887({id:28,route:{megaThrough:-1},unlocked:0,detail:'swampertite'});
    });
    await detail.getByText(/卡洛斯联盟/).first().waitFor({timeout:2500});
    const locked=await detail.innerText();
    assert.match(locked,/卡洛斯联盟/);assert.match(locked,/下雨/);
    assert.doesNotMatch(locked,/暂无合适天气|现在可刷|现在就可以|正在开放/);
    assert.equal(await page.locator('#main .stc.live,[data-fold=stone-time699],.mdet [data-travel],.mdet [data-raid84]').count(),0);
    await detail.evaluate(e=>e.scrollIntoView({block:'start'}));
    await photo('locked');
    await press('[data-fold=mq-add]>summary');
    await page.locator('.mq-pick [data-mqadd]').first().waitFor({state:'attached',timeout:2800});
    assert.equal(await page.locator('.mq-card [data-travel],.mq-card [data-raid84]').count(),0);
    await press('[data-fold=mq-add]>summary');
    const agenda=await page.evaluate(()=>PCP_APP.agenda887());
    assert.match(agenda,/卡洛斯联盟/);assert.doesNotMatch(agenda,/data-travel|slot84|正在开放/);
    assert.deepEqual(await page.evaluate(()=>[calendarCalls,rankCalls]),[0,0],'locked grid, queue and agenda skip forecasts and rankings');
    await page.evaluate(()=>PCP_APP.update887({badges:['Maître Kalos'],detail:'swampertite'}));
    await detail.getByText(/暂无可用路线/).first().waitFor({timeout:2500});
    assert.match(await detail.innerText(),/暂无可用路线/,'a matching weather interval may have no accessible chapter');
    assert.doesNotMatch(await detail.innerText(),/暂无合适天气/);
    await page.evaluate(()=>PCP_APP.update887({route:{megaThrough:101},unlocked:101,badges:[],detail:'swampertite'}));
    await detail.locator('.fc-list li').nth(5).waitFor({timeout:2500});
    await inspect('unlocked',[31,36].filter((_,i)=>skies(rain)[i]==='rain'));
    await press('[data-dclose=mega]');
    await detail.waitFor({state:'detached',timeout:2300});
    await page.evaluate(()=>{window.calendarCalls=0;PCP_APP.update887({id:34,complete:true})});
    await page.waitForSelector('[data-fold=done441-stones]>summary');
    const complete=await page.evaluate(()=>[calendarCalls,document.querySelectorAll('#main .stc').length,document.querySelectorAll('#main .done441').length]);
    assert.deepEqual(complete,[0,0,1],'collapsed completed collection does no forecast or tile work');
    await press('[data-fold=done441-stones]>summary');
    await page.waitForSelector(tile);
    assert.equal(await page.locator('#main .mgrid>.stc').count(),42);
    await press(tile);await detail.waitFor();
    await press('[data-dclose=mega]');
    await detail.waitFor({state:'detached'});
    await press('[data-fold=done441-stones]>summary');
    await page.evaluate(()=>PCP_APP.update887({detail:'swampertite'}));
    await detail.waitFor();
    assert.deepEqual(errors,[]);
    console.log('PASS',engine,width,'storm, rain, roaming, locked, queue, no route, unlock, switch, 42 complete, deep link, overflow');
  }finally{await page.close()}
}
(async()=>{
  const browser=await pw[engine].launch({headless:true});
  try{for(const [w,h] of [[390,844],[820,1180],[1280,800]])await check(browser,w,h)}
  finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
