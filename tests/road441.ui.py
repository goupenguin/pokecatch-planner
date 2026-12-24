"""Exercise the two existing workers on a synthetic save without network or game access."""
import os
import subprocess
import time
from pathlib import Path
from playwright.sync_api import sync_playwright

CHROME = Path(__file__).resolve().parents[1] / 'chrome'
ORIGIN = 'https://offline.invalid/'
BASELINE = os.environ.get('ROAD441_BASE')
PAGE = """<!doctype html><meta charset=utf-8>
<style>body{margin:4px;background:#101928;font-family:Arial,sans-serif}main{margin:auto;max-width:630px}</style>
<main></main>
<script src=core.js></script><script src=calc.js></script><script src=cf.js></script>
<script src=bloc.js></script><script src=graduation403.js></script><script src=grad-view403.js></script>
<script>
const local={},count={workers:0,road:0,live:0,posts:0,reads:0};
window.browser={storage:{local:{
  get:async keys=>{count.reads++;return Object.fromEntries([keys].flat().map(k=>[k,structuredClone(local[k])]))},
  set:async x=>Object.assign(local,structuredClone(x)),remove:async x=>x.forEach(k=>delete local[k])
}}};
const make=async file=>{
  const w=new Worker(file),post=w.postMessage.bind(w),stop=w.terminate.bind(w);
  count.workers++;count.live++;
  w.postMessage=q=>{if(q.road441)count.road++;if(q.experiment)count.posts++;post(q)};
  w.terminate=()=>{count.live--;stop()};
  return w;
};
const mons=[483,716,64601,486,74601,382,471,365,144,638,639,640,647,68,620,534,448,539,214,297,257,286,73821]
  .flatMap(i=>[0,1].map(s=>({u:'test-'+i+'-'+s,i,s,l:84,r:3,w:'box',taste:{n:3,h:'atk',up:{spa:3},sw:{}}})));
const snap={seed:{id:1,since:2},mons,dexShiny:[],dexCaught:[],autoSwitch:true,story:{chapter:100,unlocked:101,badges:['Maître Hoenn','Maître Kalos']},items:{},under:{gems:{}},eventTeams:{},savedAt435:Date.now()};
const box=document.querySelector('main'),create=()=>PCGraduateView.controller(make,'data/',i=>labels[i]?.n||'宝可梦'+i);
let ctrl=create(),labels={},job;
function show(kind='candy',s=snap){
  job={kind,day:PCP.ugDate(),arg:kind==='candy'?'dragon':217,taste:kind==='candy'?null:'atk',used:0,left:2,snap:s,t:'run'};
  ctrl.mount(box,job);
}
function selectOwned(){
  const res=local['pcpGraduate403_'+job.kind].res;
  const owned=res.rows.filter(x=>x.can&&!x.future);
  const a=owned[0],b=owned.find(x=>PCF.legal([a.now,x.now]));
  const keys=[a.key,b.key],hidden=keys.some(k=>!box.querySelector('[data-key403="'+k+'"]'));
  if(hidden)box.querySelector('[data-more419]').click();
  for(const k of keys)box.querySelector('[data-key403="'+k+'"]').click();
  return keys;
}
</script>"""


def serve(route):
    url = route.request.url
    if not url.startswith(ORIGIN):
        return route.abort()
    name = url[len(ORIGIN):]
    if not name:
        return route.fulfill(body=PAGE, content_type='text/html')
    if BASELINE and name in ('grad-view403.js','graduation403.js'):
        code = subprocess.check_output(['git','show',BASELINE+':chrome/'+name],cwd=CHROME.parent)
        return route.fulfill(body=code,content_type='application/javascript')
    path = (CHROME / name).resolve()
    if path.is_relative_to(CHROME) and path.suffix in ('.js', '.json') and path.is_file():
        return route.fulfill(path=str(path), content_type='application/javascript' if path.suffix == '.js' else 'application/json')
    return route.abort()


def exercise(page):
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.set_default_timeout(25000)
    page.goto(ORIGIN)
    load = time.monotonic()
    page.evaluate("async()=>{labels=(await (await fetch('data/species.json')).json()).sp;show()}")
    ready = "box.dataset.stage440==='done' && !!box.querySelector('[data-grad-list405]')"
    page.wait_for_function(ready)
    print('cold',round((time.monotonic()-load)*1000),page.evaluate('({...count})'),flush=True)
    assert page.evaluate('count.road===0 && !count.live && !box.querySelector("[data-future408]").checked')
    if BASELINE:
        return
    def plan(kind):
        started = time.monotonic()
        page.locator('[data-road441] > summary').click()
        page.wait_for_function("""()=>{const p=box.querySelector('[data-road441]');
          return p?.open && !p.querySelector('button') && p.children[1].textContent.length>0}""", timeout=21000)
        elapsed = round((time.monotonic()-started)*1000)
        assert elapsed < 20000
        assert page.locator('[data-grad-list405]').count() == 1
        assert page.evaluate('count.live===0')
        print(kind, elapsed, page.evaluate('({...count})'), page.locator('[data-road441]').inner_text()[:180], flush=True)
        for width, height in [(390,844),(820,1180),(1280,800)]:
            page.set_viewport_size({'width':width,'height':height})
            page.evaluate("window.scrollTo(0,0)")
            assert page.evaluate("box.scrollWidth<=box.clientWidth+1 && [...box.querySelectorAll('[data-road441],[data-round441],[data-row403]')].every(x=>x.scrollWidth<=x.clientWidth+1)")
            path = Path(__file__).with_name(f'road441.{kind}-{width}.png') if os.getenv('ROAD441_KEEP') else None
            assert len(page.screenshot(path=path))>1000
        old = page.evaluate('count.workers')
        for _ in range(2):
            page.locator('[data-road441] > summary').click()
        assert page.evaluate('count.workers') == old
        return page.locator('[data-round441]').count()
    try:
        assert page.evaluate('count.road===0')
        # Exercise the real hard deadline without making the suite sleep for 19.5 s.
        page.evaluate("""()=>{window.nativeTimer=window.setTimeout;
          window.setTimeout=(fn,ms,...args)=>nativeTimer(fn,ms===19500?1:ms,...args)}""")
        page.locator('[data-road441] > summary').click()
        page.wait_for_function("box.querySelector('[data-road441]').innerText.includes('已暂停')")
        page.evaluate("window.setTimeout=window.nativeTimer")
        page.locator('[data-road441] > summary').click()
        page.wait_for_function("count.live===0 && !box.querySelector('[data-road441]').open")
        page.locator('[data-road441] > summary').click()
        page.locator('[data-road441] button').first.click()
        page.wait_for_function("count.live===0 && !box.querySelector('[data-road441]').open")
        rounds = plan('candy')
        page.locator('[data-road441] > summary').click()
        page.locator('[data-status403] button').first.click()
        page.wait_for_function(ready+" && box.dataset.samples405==='32'")
        rounds += plan('candy32')
        page.locator('[data-road441] > summary').click()
        keys = page.evaluate('selectOwned()')
        page.locator('[data-controls405] button').first.click()
        page.wait_for_function(ready+" && !!local.pcpGradTarget441_candy?.team && box.dataset.samples405==='32'")
        assert page.locator('[data-combo403]').is_visible()
        page.evaluate('ctrl.stop();ctrl=create();show()')
        page.wait_for_function(ready)
        assert sorted(keys)==sorted(page.evaluate("[...box.querySelectorAll('[data-key403]:checked')].map(c=>c.dataset.key403)"))
        page.evaluate("""()=>{const last=local.pcpGradTarget441_candy;
          const team=last.team.map(m=>m.u);[team[0],team[1]]=[team[1],team[0]];
          const changed=structuredClone(snap);
          changed.candy={last:{day:job.day,type:job.arg,at:999,team,floor:75}};
          show('candy',changed)}""")
        page.wait_for_function(ready)
        page.locator('[data-audit441] > summary').click()
        page.wait_for_function("box.querySelector('[data-audit441]').innerText.includes('最近一趟实战')")
        assert '在第 2 位' in page.locator('[data-audit441]').inner_text()
        page.locator('[data-controls405] button').last.click()
        assert page.evaluate("local.pcpGradTarget441_candy===null")
        page.evaluate("show('bloc')")
        page.wait_for_function(ready)
        rounds += plan('bloc')
        assert rounds >= 1
        page.evaluate("selectOwned()")
        for checked in [True,False]:
            page.locator('[data-future408]').click()
            page.wait_for_function(ready)
            assert page.locator('[data-future408]').is_checked() is checked
            assert page.locator('[data-key403]:checked').count()==2
        page.evaluate("show('bloc',{...snap,seed:{id:9,since:2}})")
        page.wait_for_function(ready)
        assert page.locator('[data-key403]:checked').count()==0
        assert not errors,errors
        print('PASS 441 / offline workers, cancellation, warm reopen, manual picks, actual slots, scope, owner, 3 widths')
    finally:
        if errors:
            print('errors',errors)
        print(page.evaluate("({count,text:box.innerText.slice(0,200)})"))


if __name__=='__main__':
    with sync_playwright() as pw:
        browser=pw.chromium.launch(headless=True)
        context=browser.new_context(viewport={'width':390,'height':844},service_workers='block')
        context.route('**/*',serve)
        exercise(context.new_page())
        browser.close()
