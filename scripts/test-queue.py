from playwright.sync_api import sync_playwright
from legacy_browser216 import launch216
from pathlib import Path
import os
with sync_playwright() as pw:
 b=launch216(pw,executable_path=os.getenv('CHROMIUM_PATH'),args=['--no-sandbox'])
 p=b.new_page(timezone_id='Asia/Shanghai',viewport={'width':360,'height':700})
 p.set_default_timeout(12000)
 # A projected tray may be expanded while its parent is still switching tabs.
 # Do not toggle it closed based on a transient zero-sized ancestor.
 def open_tray(name):
  button=p.locator(f'[data-ws-toggle="{name}"]')
  button.wait_for()
  if button.get_attribute('aria-expanded')=='false':button.click()
  assert button.get_attribute('aria-expanded')=='true'
  p.locator('#'+name).wait_for()
 errors=[]
 p.on('pageerror',lambda e: errors.append(e.stack or str(e)))
 # glue.js reads extension storage before app.js installs its schedule fixture.
 p.add_init_script('''window.chrome??={};window.chrome.storage={
   local:{get:(keys,cb)=>cb({}),set:(v,cb)=>cb?.()},onChanged:{addListener(){}}};''')
 def route(r):
  if "pokemon/" in r.request.url:return r.fulfill(path="chrome/icon-48.png",content_type="image/png",headers={"Access-Control-Allow-Origin":"*"})
  path=Path('chrome',r.request.url.split('?')[0].split('invalid/')[-1])
  if not r.request.url.startswith('https://test.invalid/') or not path.is_file():return r.abort()
  if path.name!='app.js':return r.fulfill(path=path)
  js=path.read_text().rsplit('})();',1)[0]+"""
  window.queueFixture=async()=>{
    // The shipped panel reads local weather from the client, not a packaged wx.json.
    D.wx=window.__pcpWX??D.wx;
    for(const key of ['wild','species','mega','capture','breed','evo','route','live','farm','dex','special'])D[key]=await (await fetch('data/'+key+'.json')).json();
    SNAP=PCP.slim({trainer:{id:'queue',since:123456},wildN:5,items:{},mons:[],adv:{unlocked:28,chapter:1,badges:[],nodes:[]}});
    window.check50=async()=>{
      D.ug=await (await fetch('data/ug.json')).json();
      SNAP={...SNAP,story:{unlocked:101},under:{}};
      TAB='ug';render();
    };
    window.check41=()=>{
      const backup=SNAP;
      SNAP={...SNAP,story:{unlocked:100},dexShiny:[134,135],mons:[{i:134,s:1,w:'box'},{i:6,s:1,w:'box'},{i:479,s:1,w:'box'},{i:3,s:1,w:'box',noEgg:true}]};
      const index=familyIndex(),div=document.createElement('div');
      div.innerHTML=breed();
      const eevee=div.querySelector('[data-fold="egg-family-133"]');
      // M03: keep the original 53 active destinations, then verify the added Houndoom night route separately.
      const routes=Object.entries(D.route.r).flatMap(([key,list])=>list.map(row=>({key,ci:row.ci})));
      const added=r=>r.key==='houndoominite'&&r.ci===22;
      const active=routes.filter(r=>travelButton(r.ci).includes('data-travel'));
      const result=[eevee?.querySelectorAll('.egg-link').length,eevee?.textContent,!!div.querySelector('[data-fold="egg-family-479"]'),!!div.querySelector('[data-fold="egg-family-1"]'),familyStatus(4),active.filter(r=>!added(r)).length,active.filter(added),active.length];
      SNAP=backup;return result;
    };
    window.check48=()=>{
      const old=SNAP;
      SNAP={...old,story:{unlocked:101},mega:{g:{},s:{}}};
      agendaFilter='mega';
      const div=document.createElement('div');
      const check=(time,active,minutes)=>{
        div.innerHTML=forecastBody(Date.parse('2026-12-14T'+time+':00+08:00'));
        const hits=div.querySelectorAll('.ag-live [data-st-jump="abomasite"]');
        if(hits.length!==Number(active))throw Error('bad window '+time);
        if(active&&!hits[0].closest('.ag-mega').textContent.includes('18:00 结束 · 还剩 '+minutes))throw Error('bad countdown '+time);
      };
      check('16:59',false);check('17:00',true,'1 小时');check('17:31',true,'29 分钟');check('17:59',true,'1 分钟');check('18:00',false);
      SNAP.mega={g:{abomasite:1},s:{abomasite:1}};
      check('17:15',false);agendaMissing=false;check('17:15',false);
      SNAP.mega.s={};check('17:15',true,'45 分钟');
      agendaMissing=true;check('17:15',false);
      SNAP.dexShiny=[41,361,363];
      const tide=()=>forecastEvents(Date.now(),24,true).filter(x=>/涨潮|退潮/.test(x.title));
      if(tide().length)throw Error('finished tide');
      SNAP.dexShiny=[41,363];SNAP.mons=[];
      if(!tide().length||tide().some(x=>!x.title.includes('退潮')||![...x.notes].join().includes('雪童子')))throw Error('missing tide');
      agendaFilter='mine';check('17:15',false);
      agendaFilter='all';agendaMissing=true;SNAP=old;agendaMemo=null;
    };
    window.check49=()=>{
      const old=SNAP;
      SNAP={...old,story:{unlocked:101},dexShiny:[]};
      agendaHours=6;agendaFilter='rare';
      const container=document.querySelector('main');
      const show=t=>{
        container.innerHTML=forecastBody(Date.parse('2026-12-'+t+':00+08:00'));
        return container.querySelector('.ag-live');
      };
      const late=show('14T23:59');
      if(!late.textContent.includes('明天 07:00 轮换')||!late.textContent.includes('210号道路南段')||!late.textContent.includes('好友狩猎区 · 格斗系'))throw Error('daily window cut off at horizon');
      if(!late.querySelector('[data-special-jump="349"]')||!late.querySelector('[data-special-jump="412"]'))throw Error('missing hunt links');
      const before=show('15T06:59');
      if(!before.textContent.includes('还剩 1 分钟')||!before.textContent.includes('210号道路南段'))throw Error('early reset');
      SNAP={...SNAP,dexShiny:[349,446]};
      const after=show('15T07:00');
      if(after.textContent.includes('210号道路南段')||!after.textContent.includes('206号道路')||!after.querySelector('[data-special-jump="41201"]')||after.querySelector('[data-special-jump="446"],[data-special-jump="349"]'))throw Error('reset or owned mismatch');
      agendaHours=12;agendaFilter='all';agendaMemo=null;SNAP=old;TAB='home';
    };
    window.check43=()=>{
      const old=SNAP,now=Date.parse(D.mega.windows[12].s.replace(' ','T')+':00+08:00')-60000;
      const all=Object.fromEntries(D.mega.stones.map(x=>[x.k,1]));
      const ids=[...PCP.rotomRoutes.map(x=>x.id),442,20126,20127,71003,71103,17201,90225,718,610,636];
      const div=document.createElement('div');
      SNAP={...old,dexCaught:ids,dexShiny:ids,mega:{g:all,s:all}};
      if(!questProgress(SNAP).includes('玛纳霏'))throw Error('missing new quest');
      SNAP={...SNAP,dexCaught:[...ids,490],dexShiny:[...ids,490],wildGifts:{...SNAP.wildGifts,'egg:490:shiny':true}};
      agendaStones=null;agendaMemo=null;
      div.innerHTML=forecastBody(now);
      if(agendaStones?.entries.size||div.querySelector('.agenda-gems')||questProgress(SNAP)||eggHints()||rotomDex(now,true)||megaRaidOverview())throw Error('completed target still visible');
      // Dex retains the full archive. The missing-only schedule must be empty.
      div.innerHTML=rotomDex(now);
      if(div.querySelector('[data-rotom-id]')||!div.textContent.includes('六种异色形态均已登记'))throw Error('completed rotom archive');
      SNAP={...old,seed:{id:'another',since:99},dexCaught:[610,479],dexShiny:[],mega:{g:all,s:{}},items:{'zygarde-cell':39}};
      div.innerHTML=questProgress(SNAP)+eggHints();
      if(div.textContent.includes('牙牙')||!div.textContent.includes('燃烧虫')||!div.querySelector('progress[value="39"]'))throw Error('partial quests');
      const container=document.querySelector('main');
      agendaMissing=false;container.innerHTML=forecastBody(now);
      const btn=container.querySelector('.agenda-gems button');
      if(!btn||btn.querySelectorAll('img').length!==2||!btn.textContent.includes('缺异色'))throw Error('no chips');
      const key=btn.dataset.stJump;
      SNAP={...old,mega:{s:all,g:{}},eggs:[{id:25,laidAt:Date.now()-600000,hatchAt:Date.now()+600000}]};
      div.innerHTML=forecastBody(now);
      if(!div.querySelector('.agenda-gems button').textContent.includes('缺普通'))throw Error('wrong color');
      div.innerHTML=breed();
      if(!div.querySelector('[data-egg-end]+progress[value="50"]'))throw Error('no egg meter');
      agendaMissing=true;SNAP=old;return key;
    };
    TAB='wild';
    window.jump42=to=>{SNAP.story.unlocked=100;pcpJumpTo(to)};
    window.testForecast=()=>{
      Date.now=()=>Date.parse('2026-12-14T06:59:30+08:00');
      SNAP=PCP.slim({trainer:{id:'honey0',since:123456},vivz:{z:'cn'},wildN:5,items:{},mons:[],adv:{unlocked:101,chapter:1,badges:[],nodes:[]}});
      SNAP.wildPace={owner:PCP.ugOwner(SNAP),n:5,at:Date.now(),count:10,ms:8000};
      defaultWild105();WQUEUE={items:[]};WLOCK=null;TAB='wild';render();
    };
    window.checkPreview=()=>{
      const at=Date.now(),s=SNAP;
      const save={...s,buffs:{shiny:{until:at+2500}},roam:{at:{1:{until:at+3000}}}};
      const view=(time,snap=save)=>previewFor(snap,time,snap.wildPace,true);
      const first=view(at);
      if(first!==view(at+10)||first===view(at+2500)||view(at+2600)===view(at+3000)||
         view(at+3000)===view(at+60000)||view(at)===view(at,{...save}))throw Error('preview invalidation');
    };
    window.editState=()=>[WPERIOD,wildEdit,WQUEUE.items.find(x=>x.uid===wildEdit)?.at];
    window.tasks=()=>WQUEUE.wishes?.map(x=>x.id)||[];
    window.queueIds=()=>WQUEUE.items.map(x=>[x.at,x.uid]);
    render();
  };
  })();"""
  r.fulfill(body=js,content_type='application/javascript')
 p.route('**/*',route)
 p.goto('https://test.invalid/planner.html')
 p.wait_for_timeout(400)
 p.evaluate('queueFixture()')
 print(errors,p.locator('main').inner_text()[:180])
 result=p.evaluate('check41()')
 print(result)
 assert result[0]==7 and '仙子伊布' in result[1] and '雷伊布' not in result[1] and result[2:4]==[False,False] and '喷火龙' in result[4] and result[5]==53
 assert result[6:]==[[{'key':'houndoominite','ci':22}],54]
 p.locator('[data-guide105]').first.click()
 p.locator('[data-fold="special-index"] summary').click()
 p.locator('#special-find').fill('结草儿')
 p.locator('#special-results [data-special-jump="41202"]').first.click()
 p.locator('.hunt-cards [aria-pressed=true][data-special="41202"]').wait_for()
 assert p.locator('.hunt-cards [aria-pressed=true]').get_attribute('data-special')=='41202'
 p.locator('.hunt-tabs [data-special]').nth(1).click()
 p.locator('.hunt-tabs [data-special]:nth-child(2)[aria-pressed=true]').wait_for()
 p.locator('.hunt-cards [data-special="390"]').click()
 p.locator('.hunt-cards [aria-pressed=true][data-special="390"]').wait_for()
 assert p.locator('.hunt-cards [aria-pressed=true]').get_attribute('data-special')=='390'
 assert '夜间' in p.locator('.hunt-box').inner_text()
 p.locator('.hunt-tabs [data-special]').nth(2).click()
 p.locator('.hunt-tabs [data-special]:nth-child(3)[aria-pressed=true]').wait_for()
 assert p.locator('.hunt-cards [data-special="235"]').count()==1
 p.locator('.hunt-tabs [data-special]').nth(3).click()
 p.locator('.hunt-tabs [data-special]:nth-child(4)[aria-pressed=true]').wait_for()
 assert p.locator('.hunt-cards button').count()==9
 p.locator('.hunt-cards [data-special="41202"]').click()
 p.locator('.hunt-box .rules105').filter(has_text='互动广场').wait_for()
 assert '互动广场' in p.locator('.hunt-box').inner_text()
 p.locator('.hunt-cards [aria-pressed=true][data-special="41202"]').wait_for()
 assert p.locator('.hunt-cards [aria-pressed=true]').get_attribute('data-special')=='41202'
 p.locator('.hunt-tabs [data-special]').nth(4).click()
 p.locator('.hunt-tabs [data-special]:nth-child(5)[aria-pressed=true]').wait_for()
 p.locator('.hunt-box .rules105').filter(has_text='天冠山').wait_for()
 assert '天冠山' in p.locator('.hunt-box').inner_text()
 p.locator('[data-pick-period]').click()
 # Original queue cases include encounters without a confirmed throw.
 open_tray('ws-filter')
 p.locator('[data-wcatch505="all"][aria-pressed]').click()
 p.locator('[data-wcatch505="all"][aria-pressed=true]').wait_for()
 for i in (0,2,4):
  period=p.locator(f'.ws-period [data-wperiod="{i}"]')
  period.click()
  p.locator(f'.ws-period [data-wperiod="{i}"][aria-pressed=true]').wait_for()
  assert (period.get_attribute('aria-label') or period.inner_text()).startswith(f'第 {i+1} 期')
  assert p.evaluate('editState()[0]')==i
  p.locator('[data-wq-add][aria-label^="预约"]').first.click()
 before=p.evaluate('queueIds()')
 print(before)
 assert len(before)==3
 open_tray('ws-queue')
 p.locator('[data-wq-panel] #ws-queue').wait_for()
 assert int(p.locator('[data-wq-count]').inner_text())==p.evaluate('queueIds().length+tasks().length'),p.evaluate("[document.querySelector('[data-wq-count]').innerText,queueIds().length,tasks()]")
 p.locator(f'[data-wq-uid="{before[1][1]}"] [data-wq-open]').click()
 p.locator('.edit105').wait_for()
 assert p.evaluate('editState()')==[2,before[1][1],before[1][0]]

 assert p.locator('#wild-region').input_value()!='all'
 open_tray('ws-filter')
 p.locator('[data-wcatch505="all"][aria-pressed]').click()
 p.locator('[data-wq-add]').first.click()
 after=p.evaluate('queueIds()')
 print(after,errors)
 assert after[0]==before[0] and after[2]==before[2] and before[1][0]==after[1][0] and before[1][1]!=after[1][1]
 p.evaluate("jump42('mega:galladite')")
 p.locator('.mdet').get_by_text('必须同时上场',exact=False).first.wait_for()
 assert '或 沙奈朵' not in p.locator('.mdet').inner_text()
 p.evaluate("jump42('mega:mawilite')")
 p.wait_for_timeout(350)
 p.locator('.mdet[data-stone-detail="mawilite"]').wait_for()
 if not p.locator('.stc.sel[data-st="mawilite"]').is_visible():p.locator('[data-fold="stone-grid699"] > summary').click()
 p.locator('.stc.sel[data-st="mawilite"]').wait_for()
 assert p.locator('.stc.sel[data-st="mawilite"]').count()==1
 assert p.locator('.mdet [data-travel="41"]').count()>=1
 p.evaluate("jump42('wild:results')")
 p.locator('[data-fold="snipe-book"][open]').wait_for(state='attached')
 p.evaluate("jump42('breed')")
 assert p.locator('[data-fold="egg-normal"]').count()==1
 assert not errors,errors
 print('PASS HUD links to Mawilite, Rain Badge, results and breeding')
 p.evaluate('check48()')
 print('PASS ongoing hour start, countdown, end, inventory and filter')
 p.evaluate('check49()')
 p.locator('.ag-live [data-special-jump="41201"]').click()
 p.locator('.hunt-cards [aria-pressed=true][data-special="41201"]').wait_for()
 assert p.locator('.hunt-cards [aria-pressed=true]').get_attribute('data-special')=='41201'
 print('PASS daily rotations, 6 hour horizon, midnight, account and Burmy form link')
 key=p.evaluate('check43()')
 p.locator('.agenda-gems button').first.click()
 p.locator(f'.mdet[data-stone-detail="{key}"]').wait_for()
 if not p.locator(f'.stc.sel[data-st="{key}"]').is_visible():p.locator('[data-fold="stone-grid699"] > summary').click()
 p.locator(f'.stc.sel[data-st="{key}"]').wait_for()
 assert not errors,errors
 print('PASS account switch, both colors, complete, hidden quests, egg progress and agenda links')
 p.evaluate('check50()')
 for mode in ['legend','mega','value','depth','legend']:
  if mode in ('value','depth'):
   # Secondary goals moved to the full native select under "other resources".
   details=p.locator('[data-fold=goal86]')
   if not details.evaluate('(e)=>e.open'):details.locator('summary').click()
   picker=details.locator('#ug-resource')
   picker.wait_for()
   picker.select_option(mode)
   p.wait_for_function('m=>document.querySelector("#ug-resource")?.value===m && document.querySelector("[data-fold=goal86] summary")?.textContent.includes(PCP.ugGoals[m])',arg=mode)
   assert picker.input_value()==mode and picker.locator('option:checked').get_attribute('value')==mode
   assert picker.is_visible() and picker.evaluate('(e)=>e.getBoundingClientRect().right<=innerWidth')
   continue
  button=p.locator('[data-ug-goal="'+mode+'"]')
  button.click()
  p.locator('[data-ug-goal="'+mode+'"][aria-pressed=true]').wait_for()
  assert button.get_attribute('aria-pressed')=='true'
  assert button.evaluate('(e)=>e.getBoundingClientRect().right<=innerWidth')
 assert not errors,errors
 print('PASS underground mode switching at 360px')
 p.evaluate('testForecast()')
 # Changing the fixture owner resets the smart shortlist. Restore the
 # original full forecast via the same control a player uses.
 open_tray('ws-filter')
 p.locator('#wild-owned').select_option('all')
 assert p.locator('#wild-owned').input_value()=='all'
 p.evaluate('checkPreview()')
 p.locator('.ws-period [data-wperiod]').first.wait_for()
 assert p.locator('.ws-period [data-wperiod]').evaluate_all("opts=>opts.map(o=>o.dataset.wperiod)")==list(map(str,range(7)))
 assert p.locator('#hunt-special').is_visible()
 assert p.locator('.wild-row').first.get_attribute('data-wid') in ['664','665','666','676']
 open_tray('ws-filter')
 p.locator('[data-wmode=forms]').click()
 assert '多丽米亚' in p.locator('#wild-results').inner_text()
 assert '彩粉蝶' in p.locator('#wild-results').inner_text()
 open_tray('ws-filter')
 p.locator('[data-wmode=honey]').click()
 honey=p.locator('.wild-row[data-wid="420"]').first
 assert '甜甜蜜' in honey.inner_text(),p.locator('#wild-results').inner_text()
 assert '当前环境' not in honey.inner_text()
 honey.locator('[data-wq-add]').click()
 assert len(p.evaluate('queueIds()'))==1
 # The status footer and active target now occupy separate rows.
 p.locator('[data-wlock-card] summary').first.wait_for()
 if not p.locator('[data-wlock-status]').is_visible():p.locator('[data-fold=lock-status690] summary').click()
 current=p.locator('.wq-row.active').filter(has_text='樱花宝')
 current.wait_for()
 assert current.count()==1 and current.get_attribute('data-wq-uid')==p.evaluate('queueIds()[0][1]')
 assert p.locator('[data-wlock-status]').is_visible() and p.locator('[data-wlock-status]').inner_text().strip()
 open_tray('ws-filter')
 p.locator('[data-wmode=special]').click()
 assert p.locator('.wild-row').count()>0
 assert not errors,errors
 print('PASS seven periods, projected daily honey, multi-forms and integrated queue')
 p.evaluate('testForecast()')
 p.locator('.switch105 [data-special]').click()
 p.locator('.hunt-tabs [data-special]').nth(3).click()
 p.locator('.hunt-tabs [data-special]:nth-child(4)[aria-pressed=true]').wait_for()
 p.locator('.hunt-cards [data-special="420"]').click()
 p.locator('.hunt-cards [data-special="420"][aria-pressed=true]').wait_for()
 p.locator('[data-direct-id="420"]').first.click()
 assert len(p.evaluate('queueIds()'))==1
 # The status footer and active target now occupy separate rows.
 p.locator('[data-wlock-card] summary').first.wait_for()
 if not p.locator('[data-wlock-status]').is_visible():p.locator('[data-fold=lock-status690] summary').click()
 current=p.locator('.wq-row.active').filter(has_text='樱花宝')
 current.wait_for()
 assert current.count()==1 and current.get_attribute('data-wq-uid')==p.evaluate('queueIds()[0][1]')
 assert p.locator('[data-wlock-status]').is_visible() and p.locator('[data-wlock-status]').inner_text().strip()
 p.evaluate('testForecast()')
 p.locator('.ws-period [data-wperiod]').first.wait_for()
 for i in range(7):
  open_tray('ws-filter')
  p.locator('[data-wcatch505="all"][aria-pressed]').click()
  period=p.locator(f'.ws-period [data-wperiod="{i}"]')
  period.click()
  p.locator(f'.ws-period [data-wperiod="{i}"][aria-pressed=true]').wait_for()
  assert (period.get_attribute('aria-label') or period.inner_text()).startswith(f'第 {i+1} 期')
  assert p.evaluate('editState()[0]')==i
  p.locator('[data-wq-add][aria-label^="预约"]').first.click()
  assert len(p.evaluate('queueIds()'))==i+1
 fixed=p.evaluate('queueIds()')
 assert len(fixed)==7
 p.locator('.switch105 [data-special]').click()
 p.locator('.hunt-tabs [data-special]').first.click()
 p.locator('.hunt-tabs [data-special]:first-child[aria-pressed=true]').wait_for()
 p.locator('.hunt-cards [data-special="479"]').click()
 p.locator('.hunt-cards [data-special="479"][aria-pressed=true]').wait_for()
 assert p.locator('#hunt-act').is_enabled(),p.locator('.hunt-box').inner_text()
 p.locator('#hunt-act').click()
 assert p.evaluate('tasks()')==[479]
 assert p.evaluate('queueIds()')==fixed
 p.locator('#hunt-act:disabled').wait_for()
 p.locator('.hunt-tabs [data-special]').nth(3).click()
 p.locator('.hunt-tabs [data-special]:nth-child(4)[aria-pressed=true]').wait_for()
 p.locator('.hunt-cards [data-special="446"]').click()
 p.locator('.hunt-cards [data-special="446"][aria-pressed=true]').wait_for()
 p.locator('#hunt-act').click()
 assert p.evaluate('tasks()')==[479,446]
 # Like the first wish, require the actual selected card to acknowledge
 # the addition. The old visible tray can still contain the previous count
 # while paint218 defers a scroll-preserving render.
 p.locator('#hunt-act:disabled').wait_for()
 assert p.locator('.hunt-cards [data-special="446"][aria-pressed=true]').count()==1
 open_tray('ws-queue')
 p.locator('[data-wq-panel] #ws-queue').wait_for()
 assert int(p.locator('[data-wq-count]').inner_text())==p.evaluate('queueIds().length+tasks().length'),p.evaluate("[document.querySelector('[data-wq-count]').innerText,queueIds().length,tasks()]")
 p.locator('[data-wish-remove]').first.click()
 assert p.evaluate('tasks()')==[446]
 assert p.evaluate('queueIds()')==fixed
 p.locator('#wildcard [data-wq-clear]').click()
 assert p.evaluate('tasks()')==[] and p.evaluate('queueIds()')==[]
 assert not errors,errors
 p.locator('[data-auto-hunt][aria-pressed="false"]').first.wait_for()
 assert p.locator('[data-auto-hunt]').first.get_attribute('aria-pressed')=='false'
 p.locator('[data-auto-hunt]').first.click()
 assert 20126 in p.evaluate('tasks()') and 570 not in p.evaluate('tasks()')
 p.locator('[data-auto-hunt]').first.click()
 assert p.evaluate('tasks()')==[]
 print('PASS seven existing reservations, two special additions, duplicate protection, removal and clear')
 p.locator('.card-order summary').click()
 p.locator('[aria-label="上移挑选目标"]').click()
 def order():return p.locator('#wildcard > [data-order]').evaluate_all('els=>els.map(x=>x.dataset.order)')
 assert order()[0]=='挑选目标',order()
 p.evaluate("jump42('mega:galladite')")
 p.locator('.mdet').first.wait_for()
 p.evaluate("testForecast()")
 p.locator('#wildcard').wait_for()
 assert order()[0]=='挑选目标'
 p.locator('.card-order summary').click()
 p.locator('[data-reset-order]').click()
 assert order()[0]=='当前目标与队列'
 assert not errors,errors
 print('PASS reorder, revisit and restore')
 b.close()
