from playwright.sync_api import sync_playwright
from legacy_browser216 import launch216
from pathlib import Path
import json, os
with sync_playwright() as pw:
 b=launch216(pw,executable_path=__import__('os').environ.get('CHROMIUM_PATH'),args=['--no-sandbox'])
 p=b.new_page(has_touch=True,viewport={'width':350,'height':720});p.set_default_timeout(4000)
 errors=[];p.on('pageerror',lambda e:errors.append(str(e)))
 def route(r):
  n=r.request.url.split('invalid/')[-1].split('?')[0]
  if n.startswith('data/') and Path('chrome',n).is_file():r.fulfill(path=Path('chrome',n),content_type='application/json')
  else:r.fulfill(body='<html><body style="background:#b3e4cc"></body></html>',content_type='text/html')
 p.route('**/*',route);p.goto('https://test.invalid/')
 p.evaluate("""()=>{localStorage.pcpHudMini='1';const ev={addListener(){},removeListener(){}};
 window.browser={runtime:{id:'test',getManifest:()=>({version:'0.5.36'}),getURL:path=>location.origin+'/'+path,onMessage:ev,sendMessage:async()=>({})},storage:{onChanged:{addListener:f=>window.changed576=f},local:{get:async()=>({}),set:async()=>{},remove:async()=>{}}}}}""")
 for n in json.load(open('chrome/manifest.json'))['content_scripts'][0]['js']:
  if n=='game.js':
   js=Path('chrome/game.js').read_text().replace('const pilotKey7=',"""
   window.testTimeout552=async()=>{
     const clock=Date.now,first=clock(),before=pilot7.clock216?.run||0,original=offerSave;
     let reads=[];
     try{
       saveSnapshot.lockOnly=true;pilotLast7=0;
       offerSave=(reason,force)=>reads.push([reason,force]);
       // Keep the real 12.5s tab lease alive while simulating a slow save.
       // Preserve every 20s review at the original virtual timestamps.
       for(let t=0;t<=180000;t+=5000){
         Date.now=()=>first+t;
         if(!tabOwner.tick())throw Error('ownership lost during sync test');
         if(t%20000===0)runReady200();
       }
       return [pilot7.on,pilot7.interrupted,pilot7.note,(pilot7.clock216?.run||0)-before,reads];
     }finally{Date.now=clock;delete saveSnapshot.lockOnly;pilotLast7=0;offerSave=original}
   };
   window.tick454=()=>pilotTick7();
   window.resume454=()=>pilotCommand7({action:"resume",owner:pilot7.owner});
   window.snapshot454=()=>pilot7&&JSON.parse(JSON.stringify(pilot7));
   window.fixture454=(count=6)=>{
     saveObject={trainer:{id:1,since:1},adv:{chapter:1,unlocked:10,badges:[]},wildN:12,
       team:Array.from({length:count},(_,i)=>i+1),mons:Array.from({length:6},(_,i)=>({uid:i+1,id:1+i,level:40,rank:0}))};
     saveRaw=JSON.stringify(saveObject);localStorage.setItem('gachamon-save-v1',saveRaw);
     // A delivered save starts at generation one. Zero is a cold start
     // and correctly triggers a second read on a focus event in Firefox.
     saveSnapshot=PCP.slim(saveObject);saveApplied=++saveSequence;
     wildData||={ch:[]};
   };
   const pilotKey7=""")
   js=js.replace('ugRequested=retry||!bayTask;', 'ugRequested=retry||!bayTask; if(ugRequested)window.calls628=(window.calls628||0)+1;')
   p.add_script_tag(content=js)
  else:p.add_script_tag(path='chrome/'+n)
 p.wait_for_timeout(1000)
 assert not errors,errors
 p.locator('.pcp-mini-time').click()
 root=p.locator('[data-night454]')
 run=root.locator('[data-run454]')
 run.wait_for()
 assert root.count()==1
 p.evaluate('fixture454(5)')
 run.click()
 p.wait_for_function('document.querySelector("[data-night454] [role=status]").textContent.includes("未满")')
 assert not p.evaluate('snapshot454()?.on')
 for w,h in [(320,730),(780,360),(820,1180),(1280,800),(390,844)]:
  p.set_viewport_size({'width':w,'height':h})
  p.evaluate('fixture454()')
  assert root.evaluate('(e)=>e.scrollWidth<=e.clientWidth+1')
  before=p.evaluate("localStorage.getItem('gachamon-save-v1')")
  run.click()
  p.wait_for_function('snapshot454()?.on')
  value=p.evaluate('snapshot454()')
  if os.getenv('PCP_SHOTS'):
   destination=Path(os.environ['PCP_SHOTS'])
   destination.mkdir(parents=True,exist_ok=True)
   p.screenshot(path=destination/f"night-{b.browser_type.name}-{w}.png")
  assert root.evaluate('e=>e.scrollWidth<=e.clientWidth+1')
  assert root.evaluate('''e=>[...e.querySelectorAll("button,select")].every(el=>{
    const b=el.getBoundingClientRect(),x=b.left+b.width/2,y=b.top+b.height/2;
    return b.width>0&&b.height>0&&el.contains(document.elementFromPoint(x,y))
  })''')
  assert value['end']-value['start']==28800000 and value['cap']==0 and not value.get('slots164')
  picker=root.locator('[data-goal454]');picker.focus();picker.press('End');picker.press('ArrowUp');picker.press('Enter')
  assert p.evaluate('snapshot454().goal216')=='xp'
  run.click()
  assert p.evaluate('!snapshot454().on&&snapshot454().interrupted')
  run.click()
  assert p.evaluate('snapshot454().on&&snapshot454().end')==value['end'],p.evaluate('[snapshot454()?.note,document.querySelector("[data-night454] [role=status]").innerText]')
  root.locator('[data-stop454]').click()
  assert p.evaluate('!snapshot454().on&&!snapshot454().interrupted')
  assert before==p.evaluate("localStorage.getItem('gachamon-save-v1')")
  assert not p.locator('iframe').count()
  assert not errors,errors
  print('PASS',w,h,'start, goal, pause, resume, stop, save unchanged')
 p.evaluate('fixture454()')
 p.evaluate("""()=>{window.savedRead628=browser.storage.local.get;
   browser.storage.local.get=async keys=>{
    if(!Array.isArray(keys)||!keys[3]?.startsWith('pcp.queue645.'))return {};
    window.queueKey628=keys[3];
    window.queue628={owner:keys[3].slice('pcp.queue645.'.length),day:PCP.ugDate(),targets:[{i:25,s:true,id:'abc'}],skip:[]};
    return {[keys[3]]:queue628};
   }}""")
 run.click()
 p.wait_for_function('snapshot454()?.on')
 assert p.evaluate('snapshot454().order645?.targets[0].id')=='abc'
 run.click()
 p.evaluate("changed576({[queueKey628]:{oldValue:queue628,newValue:null}},'local')")
 run.click()
 assert p.evaluate('snapshot454().on&&snapshot454().order645===null')
 root.locator('[data-stop454]').click()
 p.evaluate('browser.storage.local.get=savedRead628')
 print('PASS HUD reads owner queue, clearing while held revokes it before resume')
 p.evaluate('fixture454()')
 p.evaluate("""()=>{const store=browser.storage.local;
   window.read454=store.get;store.get=async()=>{throw Error('unavailable')}}""")
 run.click()
 p.wait_for_function('document.querySelector("[data-night454] [role=status]").textContent.includes("无法核对")')
 assert not p.evaluate('snapshot454()?.on')
 p.evaluate("""()=>{browser.storage.local.get=async keys=>({[keys[0]]:{tasks:['xp','home'],minutes:30},
   [keys[1]]:{cap:2,flash:false,mega:false,rotate:false,back:false,objective:'xp'}})}""")
 run.click()
 p.wait_for_function('snapshot454()?.on')
 snap=p.evaluate('snapshot454()')
 assert snap['tasks']==['xp','home'] and snap['goal216']=='xp' and snap['cap']==2
 assert not any(snap[k] for k in ['flash','mega','rotate','back'])
 p.evaluate("""async()=>{document.body.insertAdjacentHTML('beforeend','<div id="modal-root" class="open"><div class="cl-modal cl-warn"><button>save</button></div></div>');
 document.querySelector('#modal-root button').onclick=()=>window.chose454=true;
 await tick454()}""")
 assert p.evaluate('snapshot454().interrupted&&!snapshot454().on&&!window.chose454')
 p.evaluate("resume454()")
 assert p.evaluate('snapshot454().interrupted&&!snapshot454().on&&!window.chose454')
 p.evaluate("document.querySelector('#modal-root').remove()")
 if not run.is_visible():p.locator(".pcp-mini-time").click()
 run.click()
 p.wait_for_function('snapshot454()?.on')
 timeout=p.evaluate('testTimeout552()')
 assert timeout[:2]==[False,True] and '同步超时' in timeout[2] and timeout[3:]==[0,[['pilot-review',True]]*2],timeout
 print('PASS lock-only sync: two reads, interrupt, no running credit')
 root.locator('[data-stop454]').click()
 p.evaluate("""()=>{browser.storage.local.get=keys=>new Promise(r=>window.delayed454=r)}""")
 run.click()
 p.wait_for_function('typeof delayed454==="function"')
 root.locator('[data-stop454]').click()
 p.evaluate('delayed454({})')
 assert p.evaluate('!snapshot454().on&&!snapshot454().interrupted')
 assert not errors,errors
 p.evaluate('delete window.delayed454')
 run.click()
 p.wait_for_function('typeof delayed454==="function"')
 p.evaluate('document.activeElement.blur()')
 p.keyboard.press('ArrowLeft')
 p.evaluate('delayed454({})')
 assert p.evaluate('!snapshot454().on&&!snapshot454().interrupted')
 assert not errors,errors
 print('PASS manual action cancels pending start')
 p.evaluate("""()=>{browser.storage.local.get=keys=>{
    if(!Array.isArray(keys)||!keys[0]?.startsWith('pcp.schedule216.'))return Promise.resolve({});
    window.keys576=keys;return new Promise((ok,fail)=>window.pending576={ok,fail});
 }}""")
 for i in range(4):
  p.evaluate('fixture454();delete window.pending576')
  run.click()
  p.wait_for_function('!!window.pending576')
  p.evaluate("""i=>{const k=keys576[i],change={oldValue:{cap:3},newValue:{cap:0}};
   changed576({[k+'other']:change},'local');
   changed576({[k]:change},'sync');
   changed576({[k]:{oldValue:{cap:0},newValue:{cap:0}}},'local');
  }""",i)
  assert root.locator('[data-stop454]').is_visible()
  p.evaluate("i=>changed576({[keys576[i]]:{oldValue:{cap:3},newValue:i===2?undefined:{cap:0}}},'local')",i)
  p.evaluate("i=>i===1?pending576.fail(Error('stale')):pending576.ok({})",i)
  assert not p.evaluate('snapshot454()?.on')
  assert '设置已变更' in root.locator('[role=status]').inner_text()
  assert not root.locator('[data-stop454]').is_visible()
 assert not errors,errors
 print('PASS changed schedule, preferences and earnings invalidate pending reads, ignore unrelated notifications')
 print('PASS storage failure, limits and opt-outs, save conflict, explicit resume, late start cancellation')
 # Never-settling extension storage must not leave the only launch button busy.
 # Observe the existing 10 s launch limit with real elapsed time.
 p.evaluate('fixture454();delete window.pending576')
 run.click()
 p.wait_for_function('!!window.pending576')
 p.evaluate('window.late910=pending576;delete window.pending576')
 p.wait_for_timeout(10100)
 assert not p.evaluate('snapshot454()?.on')
 assert '超时' in root.locator('[role=status]').inner_text()
 assert not root.locator('[data-stop454]').is_visible()
 p.evaluate('fixture454()')
 run.click()
 p.wait_for_function('!!window.pending576')
 p.evaluate('late910.ok({})')
 assert not p.evaluate('snapshot454()?.on')
 assert root.locator('[data-stop454]').is_visible()
 p.evaluate('pending576.ok({})')
 p.wait_for_function('snapshot454()?.on')
 root.locator('[data-stop454]').click()
 p.evaluate('fixture454();delete window.pending576;window.day910=PCP.ugDate')
 run.click()
 p.wait_for_function('!!window.pending576')
 p.evaluate("PCP.ugDate=()=> 'next-game-day';pending576.ok({})")
 assert not p.evaluate('snapshot454()?.on')
 assert '跨日' in root.locator('[role=status]').inner_text()
 p.evaluate('PCP.ugDate=day910')
 assert not errors,errors
 print('PASS storage timeout, fresh retry, superseded callback and game-day boundary')
 menu=root.locator('[data-native628]')
 for w,h in [(320,730),(780,360)]:
  p.set_viewport_size({'width':w,'height':h})
  menu.locator('summary').click()
  search=menu.locator('input')
  search.fill('')
  p.wait_for_function('document.querySelectorAll("[data-native628] button").length===13')
  assert menu.evaluate('e=>e.scrollWidth<=e.clientWidth+1')
  search.fill('队伍 喂糖')
  assert menu.locator('button').count()==1
  menu.locator('button').click()
  assert '请在队伍页' in menu.inner_text()
  p.evaluate("""()=>{const e=document.createElement('section');e.id='screen-team';e.className='active';
    e.innerHTML='<details data-pcp="team-eta-fold"><summary>倒计时</summary><button>确认</button></details>';
    e.querySelector('button').onclick=()=>window.spent628=true;document.body.append(e)}""")
  menu.locator('button').click()
  assert p.evaluate("document.querySelector('#screen-team details').open&&!window.spent628")
  p.evaluate("document.querySelector('#screen-team').remove()")
  assert not p.locator('iframe').count()
  assert not errors,errors
  print('PASS',w,h,'13 native entries, missing page safe, live fold opens without confirmation or planner')
  # Only navigation/reveal is under test here. Native receipts have separate fixtures.
  for name,label,attrs,kind in [
   ('team','培养评分','data-pcp-native-score','inner'),
   ('pension','孵蛋预测','data-pcp=eggs171','inner'),
   ('pension','寄养倒计时','data-pcp-pen-toggle','toggle'),
   ('underground','今日计划','data-pcp-ug-route','route'),
   ('underground','地下配队','data-pcp-ug-plan','inner'),
   ('raid','首领备战','data-pcp=prep304','inner'),
   ('raid','团战','data-pcp=raid8','inner'),
   ('raid','糖工七日','data-pcp=training-fold data-kind304=candy','fold'),
   ('raid','方块','data-pcp=training-fold data-kind304=bloc','fold'),
   ('raid','对战塔','data-pcp=tower-advice','inner'),
   ('trade','交换统计与挂单','data-pcp=market72','inner'),
   ('casino','本次收益','data-pcp=casino-helper','inner')]:
   menu.locator('summary').click()
   search.fill(label)
   assert menu.locator('button').count()==1,label
   p.evaluate("""([name,attrs,kind])=>{
     window.calls628=0;const e=document.createElement('section');e.id='screen-'+name;e.className='active';
     const expand='<button aria-expanded="false" '+(kind==='route'?'data-pcp-ug-toggle':attrs)+'>详情</button>';
     const detail='<details '+(kind==='fold'?attrs:'')+'><summary>展开</summary><button>原生确认</button></details>';
     e.innerHTML=kind==='toggle'?expand:kind==='fold'?detail:'<div '+attrs+'>'+(kind==='route'?expand:detail)+'</div>';
     e.querySelector('button').onclick=ev=>{
       if(!ev.target.hasAttribute('aria-expanded')||ev.target.getAttribute('aria-expanded')!=='false')window.spent628=true;
       else ev.target.setAttribute('aria-expanded','true');
     };
     document.body.append(e);
   }""",[name,attrs,kind])
   menu.locator('button').click()
   assert p.evaluate("""name=>{const e=document.getElementById('screen-'+name);
     const ok=e.querySelector('[data-pcp-ug-route]')?calls628===1:!!e.querySelector('details[open],button[aria-expanded=true]');
     e.remove();return ok&&!window.spent628&&!document.querySelector('iframe')}""",name),label
   assert not errors,errors
  print('PASS all 13 reveals, no duplicated confirmation',w,h)
 b.close()
