'use strict';
// Synthetic first-floor run. The native challenge button remains untouched.
const assert=require('node:assert/strict'),path=require('node:path');
const width=Number(process.argv[2])||390,height=width===390?844:width===820?1180:800;
require('./page407.cjs')(async(page,errors)=>{
  const card=page.locator('pcp-candy-forecast'),details=card.locator('details');
  const wait=label=>page.waitForFunction(t=>document.querySelector('pcp-candy-forecast')?.textContent.includes(t),label);
  await page.evaluate(()=>{
    const screen=document.createElement('section');screen.id='screen-raid';screen.className='screen active';
    screen.innerHTML='<div id="raid-root"><div class="cr-body"><div class="cr-hero"><span class="type" data-type="rock">岩石</span></div><button data-cr-team>队伍</button><button class="on" data-cr-from="1">1</button><button data-cr-go>挑战</button></div></div>';
    document.body.prepend(screen);
    const go=screen.querySelector('[data-cr-go]');
    window.started444=0;go.onclick=()=>started444++;
    const team=mock.team.slice(),day=PCP.ugDate();
    mock.eventTeams.candy=team;mock.candy={runs:0};
    const s=PCP.slim(mock,{}),members=team.map(u=>s.mons.find(m=>m.u===u));
    const row=PCF.replay404(s,members,day,'rock',12),floors=[88,88,89,89,89,89,90,90,90,90,91,91];
    setup407[row.name]={key:row.key,floors,receipts:floors.map(f=>PCF.predictRewards(f))};
    let at;
    window.advance444=finish=>{
      go.disabled=true;
      const info={day,type:'rock',from:1,at:at??=Date.now(),got:PCF.predictRewards(88)};
      mock.candy={played:day,runs:1};
      if(finish)mock.candy.last={...info,team,floor:88};
      else mock.candy.run={...info,mons:team.map(src=>({src})),floor:89};
      store161();window.save444=localStorage.getItem('gachamon-save-v1');
      dispatchEvent(new Event('pcp-save-ready'));
    };
    store161();dispatchEvent(new Event('pcp-save-ready'));
  });
  await wait('过 90 层 6/12 次');
  await page.evaluate(()=>advance444(false));
  await wait('本趟已过 88 层');await wait('开跑前模拟 12 次');
  await card.locator('summary').click();
  assert.doesNotMatch(await details.innerText(),/比模拟均值/);
  await page.evaluate(()=>advance444(true));
  await wait('上趟已过 88 层');await wait('比模拟均值 -1.5 层');
  assert.match(await details.innerText(),/实收 XL[\s\S]*平均过 89.5 层[\s\S]*比模拟均值 -1.5 层/);
  assert(await card.evaluate(el=>el.scrollWidth<=el.clientWidth+1&&el.getBoundingClientRect().right<=innerWidth));
  assert(await page.evaluate(()=>!started444&&localStorage.getItem('gachamon-save-v1')===save444));
  if(process.env.PCP_SHOTS)await card.screenshot({path:path.join(process.env.PCP_SHOTS,(process.env.ENGINE407||'chromium')+'-receipt444-'+width+'.png')});
  assert.deepEqual(errors,[]);console.log('PASS',process.env.ENGINE407||'chromium',width,'receipt, signed delta, no start, no save write');
},{width,height,mini:width<1200,economy:false});
