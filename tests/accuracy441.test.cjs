'use strict';
// Local synthetic data. The fixture never calls a game endpoint or starts a run.
const assert=require('node:assert/strict');
const vm=require('node:vm'),fs=require('node:fs');
const src=fs.readFileSync('chrome/game.js','utf8');
const lineup=vm.runInNewContext('const rosters441=new WeakMap();'+src.slice(src.indexOf('function lineup441('),src.indexOf('  // A preview belongs'))+'\nlineup441');
let visits=0;
const box=Array.from({length:1500},(_,i)=>({get u(){visits++;return i}}));
const order=[3,5,2,0,1,4];
const first=lineup(box,order);
assert.equal(visits,6);
assert.equal(lineup(box,order.map(String)),first);assert.equal(visits,6);
assert.equal(lineup(box,order.slice().reverse())[0],box[4]);
assert.equal(lineup(box,[1501])[0],undefined);
assert.equal(lineup([{u:4,l:96}],[4])[0].l,96);
const width=Number(process.argv[2])||390,height=width===390?844:width===820?1180:800;
require('./page407.cjs')(async(page,errors)=>{
  const card=page.locator('pcp-candy-forecast'),summary=card.locator('summary');
  const wait=async text=>page.waitForFunction(text=>document.querySelector('pcp-candy-forecast')?.textContent.includes(text),text,{timeout:5500})
    .catch(async e=>{console.log(await card.textContent({timeout:400}).catch(()=>'<empty>'),errors);throw e});
  await page.evaluate(()=>{
    const screen=document.createElement('section');
    screen.id='screen-raid';screen.className='screen active';document.body.prepend(screen);
    screen.innerHTML='<div id="raid-root"><div class="cr-body"><div class="cr-hero"><span class="type" data-type="rock">岩石</span></div><button data-cr-team>队伍</button><button class="on" data-cr-from="1">1</button><button data-cr-go>挑战</button></div></div>';
    window.clicks441=0;screen.querySelector('[data-cr-go]').onclick=()=>clicks441++;
    const team=mock.team.slice();mock.eventTeams.candy=team;
    mock.candy={runs:0};
    const s=PCP.slim(mock,{}),day=PCP.ugDate(),members=team.map(u=>s.mons.find(m=>m.u===u));
    const samples=[88,88,89,89,89,89,90,90,90,90,91,91];
    const row=PCF.replay404(s,members,day,'rock',12);
    setup407[row.name]={key:row.key,floors:samples,receipts:samples.map(f=>PCF.predictRewards(f))};
    window.extend441=()=>{
      const floors=samples.concat(Array.from({length:20},(_,i)=>i%2?89:90));
      setup407[row.name]={key:row.key,floors,receipts:floors.map(f=>PCF.predictRewards(f))};
    };
    window.draw441=(stage,variation='')=>{
      const c=mock.candy,ids=variation==='order'?team.slice().reverse():team;
      c.played=day;c.runs=stage===3?2:1;
      const current={day,type:'rock',from:variation==='skip'?11:1,at:variation==='early'?1:Date.now(),got:PCF.predictRewards(88)};
      if(stage===1||stage===3){
        c.run={...current,floor:stage===3?2:89,mons:ids.map(src=>({src}))};
        if(stage===3)c.run.got={};
      }else{
        delete c.run;
        c.last={...current,at:variation?current.at:window.first441||current.at,floor:88,team:ids};
      }
      if(stage===1)window.first441=current.at;
      document.querySelector('[data-cr-go]').disabled=true;
      store161();window.raw441=localStorage.getItem('gachamon-save-v1');
      dispatchEvent(new Event('pcp-save-ready'));
    };
    store161();dispatchEvent(new Event('pcp-save-ready'));
  });
  await wait('过 90 层 6/12 次');
  assert.equal(await card.count(),1);
  assert.equal(await card.locator('details').isVisible(),false);
  const keys=()=>page.evaluate(()=>Object.keys(setup407).filter(k=>k.startsWith('pcpCandyStart441_')));
  assert.equal((await keys()).length,1);
  await page.evaluate(()=>extend441());
  await card.getByText('补到 32 次').click();
  await wait('过 90 层 16/32 次');
  const before=await page.evaluate(()=>JSON.stringify(Object.entries(setup407).filter(([k])=>k.startsWith('pcpCandyStart441_'))));
  assert.doesNotMatch(before,/trainer|since|seed|uid|team|mons/);
  const draw=(stage,v)=>page.evaluate(([n,v])=>draw441(n,v),[stage,v]);
  await draw(1);await wait('本趟挑战第 89 层');await wait('开跑前模拟 32 次');
  assert.match(await summary.textContent(),/本趟已过 88 层/);
  assert.equal(await card.locator('details').evaluate(e=>e.open),false);
  await summary.click();
  assert.match(await card.innerText(),/第 1 层起 · 实收 XL/);
  assert.match(await card.innerText(),/平均过 89.5 层 · 88～91 层/);
  assert.equal(await card.evaluate(e=>Array.from(e.children).slice(0,3).every(n=>n.offsetLeft===e.firstElementChild.offsetLeft)),true);
  if(process.env.PCP_SHOT441)console.log('SHOT '+(await card.screenshot()).toString('base64'));
  await draw(2);await wait('上趟已过 88 层');await wait('按当前资料复算');
  assert.match(await card.textContent(),/开跑前模拟 32 次/);
  assert.equal(await page.evaluate(()=>localStorage.getItem('gachamon-save-v1')===raw441),true);
  await draw(3);await wait('本趟挑战第 2 层');await wait('本趟已过 1 层');
  assert.doesNotMatch(await card.textContent(),/上趟已过|开跑前模拟/);
  await draw(2,'early');await wait('上趟已过 88 层');await wait('未记录开跑前预测');
  await draw(2,'order');await page.waitForFunction(()=>document.querySelector('pcp-candy-forecast details')?.hidden);
  await card.locator('button').first().click();await wait('上次队伍');await wait('未记录开跑前预测');
  await draw(2,'skip');await wait('上趟已过 88 层');await wait('第 11 层起');
  assert.doesNotMatch(await card.textContent(),/开跑前模拟/);
  await page.evaluate(()=>{mock.trainer={id:9001,since:456};draw441(1)});
  await wait('本趟挑战第 89 层');await wait('未记录开跑前预测');
  assert.doesNotMatch(await card.textContent(),/开跑前模拟/);
  assert.equal(await page.evaluate(()=>clicks441),0);
  assert.equal(await page.evaluate(()=>localStorage.getItem('gachamon-save-v1')===raw441),true);
  assert.equal(await page.evaluate(()=>JSON.stringify(Object.entries(setup407).filter(([k])=>k.startsWith('pcpCandyStart441_')))),before);
  assert.equal(await card.evaluate(e=>e.scrollWidth<=e.clientWidth+1&&e.getBoundingClientRect().right<=innerWidth),true);
  assert.deepEqual(errors,[]);
  console.log('PASS 441 / '+width+' / opening preview, active floor, receipts, repeated run, timestamps, order, skip, no start');
},{width,height,mini:width<1200,economy:false});
