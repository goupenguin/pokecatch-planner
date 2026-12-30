'use strict';
// Exercise real trusted toolbar clicks against disposable native handlers.
const assert=require('node:assert/strict');
const run=require('./page407.cjs'),fixture=require('./plan679-pension-loop.ui.cjs');
const cases=['direct','search','switch','missing','bad','identity','color','rank','team','borrowed','moved','duplicate',
  'occupied','dialog','picked','swap','tab','pagehide','changed-query','duplicate-cell','disabled','stop',
  'no-receipt','wrong-color','wrong-species','wrong-account','wrong-position','partial','batch','delayed'];
const baseline=process.argv.includes('--baseline731');
async function test(label){
  return run(async(page,errors)=>{
    await page.locator('#tabs [data-screen=pension]').click();
    const batch=label==='partial'||label==='batch';
    const button=page.locator(batch?'[data-pcp-pen-shiny679]':'[data-pcp-pen-ditto678]');
    await button.waitFor();
    await page.waitForFunction(()=>!!document.querySelector('[data-pcp-pen-shiny679]:not(:disabled)'));
    await page.evaluate(label=>{
      const q=s=>document.querySelector(s),input=q('#pc-search'),pen=mock.pension;
      const target=()=>mock.mons.find(m=>m.uid==='ditto_s');
      const t=window.test731={clicks:0,searches:0,receipts:0,queries:0};
      const render=()=>input.dispatchEvent(new Event('input',{bubbles:true}));
      if(label!=='direct'){input.value='empty';render()}
      const write=fn=>{fn();pcpGameSave679()};
      input.addEventListener('input',()=>{
        t.queries++;
        if(input.value!=='132'||t.searches++)return;
        const grid=q('#pen-grid'),cell=grid.querySelector('[data-uid=ditto_s]');
        if(label==='switch')write(()=>mock.trainer.since++);
        if(label==='missing'||label==='bad'){
          const read=Storage.prototype.getItem;
          Storage.prototype.getItem=function(k){return k==='gachamon-save-v1'?(label==='bad'?'{':null):read.call(this,k)};
        }
        if(label==='identity')write(()=>target().id=150);
        if(label==='color')write(()=>target().shiny=false);
        if(label==='rank')write(()=>target().rank++);
        if(label==='team')write(()=>mock.team.push(target().uid));
        if(label==='borrowed')write(()=>target().borrowed=true);
        if(label==='moved')write(()=>mock.under.slots.push({mons:[mock.mons.splice(mock.mons.indexOf(target()),1)[0]],end:Date.now()+60000}));
        if(label==='duplicate')write(()=>mock.mons.push({...target()}));
        if(label==='occupied')write(()=>pen.mons.push({mon:mock.mons[0]}));
        if(label==='dialog')q('#modal-root').classList.add('open');
        if(label==='picked')cell.classList.add('picked');
        if(label==='swap')q('#pen-res .pen-res').classList.add('swap');
        if(label==='tab')q('#screen-pension').classList.remove('active');
        if(label==='pagehide')window.dispatchEvent(new Event('pagehide'));
        if(label==='changed-query')input.value='user';
        if(label==='duplicate-cell')grid.append(cell.cloneNode(true));
        if(label==='disabled')cell.setAttribute('aria-disabled','true');
        if(label==='stop'){cell.remove();setTimeout(()=>grid.append(cell),600)}
      });
      const grid=q('#pen-grid');
      grid.addEventListener('click',e=>{
        if(!e.target.closest('[data-uid]'))return;
        t.clicks++;
        if(label==='no-receipt')e.stopImmediatePropagation();
        if(label==='delayed'){
          const read=Storage.prototype.getItem,old=localStorage.getItem('gachamon-save-v1');
          const until=performance.now()+220;
          Storage.prototype.getItem=function(k){
            if(k==='gachamon-save-v1'&&performance.now()<until){t.lag=(t.lag||0)+1;return old}
            return read.call(this,k);
          };
        }
      },true);
      grid.addEventListener('click',()=>{
        t.receipts++;
        if(label==='wrong-species')write(()=>pen.mons.at(-1).mon.id=150);
        if(label==='wrong-color')write(()=>pen.mons.at(-1).mon.shiny=false);
        if(label==='wrong-account')write(()=>mock.trainer.id++);
        if(label==='wrong-position')write(()=>mock.under.slots.push({mons:[pen.mons.pop().mon],end:Date.now()+60000}));
        if(label==='partial')setTimeout(()=>write(()=>mock.mons.find(m=>m.uid==='pika_s').shiny=false),30);
      });
    },label);
    await button.click();
    if(label==='stop')await page.locator('[data-pcp-pen-stop678]').click({timeout:1800});
    if(label==='tab'||label==='switch'||label==='wrong-account'||label==='missing'||label==='bad'||label==='pagehide')
      await page.waitForTimeout(baseline?2700:540);
    else await page.waitForFunction(()=>test731.queries+test731.clicks>0&&!document.querySelector('[data-pcp-pen-stop678]'),
      null,{timeout:4300});
    const v=await page.evaluate(()=>({...test731,pen:mock.pension.mons.map(x=>x.mon.uid),
      message:document.querySelector('[data-pcp-pen-status678]')?.textContent||'',query:document.querySelector('#pc-search').value,
      writes:pcpUnauthorizedSaveWrite679,battles:pcpTestBattles679}));
    const success=['direct','search','batch','delayed'].includes(label);
    const clicks=label==='batch'?2:success||label==='partial'||label.startsWith('wrong-')||label==='no-receipt'?1:0;
    const ok=v.clicks===clicks&&success===v.message.includes('✅')&&!v.writes&&!v.battles&&!errors.length&&
      (label!=='changed-query'||v.query==='user')&&(label!=='direct'||!v.queries)&&
      (!['search','stop'].includes(label)||v.query==='empty')&&(label!=='partial'||v.message.includes('1/2')&&v.receipts===1)&&
      (label!=='delayed'||v.lag>0&&v.receipts===1)&&
      (!success||v.pen.includes('ditto_s'))&&(label!=='batch'||v.pen.includes('pika_s'));
    console.log(ok?'PASS':'MISMATCH',label,JSON.stringify(v),errors.slice(0,1).join(''));
    if(!baseline)assert.ok(ok,label);
  },{width:390,height:844,mini:true,economy:false,prepare407:fixture});
}
(async()=>{
  const chosen=process.env.PEN731_CASES?.split(',')||cases;
  const failed=[];
  for(const k of chosen)try{await test(k)}catch(e){console.error('FAILED',k,e.message.slice(0,255));failed.push(k)}
  console.log('PEN731',process.env.ENGINE407||'chromium',chosen.length,'cases, failed',failed.length,failed.join(','));
  assert.deepEqual(failed,[]);
})().catch(e=>{console.error(e);process.exitCode=1});
