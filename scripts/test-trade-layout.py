"""The native exchange owns normal offers, filters, counters and wish UI."""
from pathlib import Path
import json
from playwright.sync_api import sync_playwright
fixture=Path('scripts/test-market72.py').read_text()
# Share the offline extension bootstrap and inventory with the wish test.
exec(fixture[:fixture.index(" for n in json.load")]+'''
 p.evaluate("""()=>{
   const shiny=document.querySelector('[data-ot-tab]');
   const tabs=document.createElement('div');tabs.className='ot-tabs';shiny.before(tabs);tabs.append(shiny);
   shiny.className='';
   window.tab=x=>{shiny.classList.toggle('on',x==='1');document.querySelector('#board').innerHTML=[442,25,570,113,10].map(id=>
    '<button class="ot-sp ot-cell" data-k="'+id+':1"><span class="ot-box get"><img src="/pokemon/shiny/'+id+'.png"></span></button>').join('')};
   document.querySelector('#trade-root').insertAdjacentHTML('beforeend','<div class="ot-day-m">0 / 5</div><div id="board"></div>');
   tab('');window.jobs=0;
   const post=Worker.prototype.postMessage;
   Worker.prototype.postMessage=function(m,...args){if(m.t==='market72')jobs++;return post.call(this,m,...args)};
 }""")
 for n in json.load(open('chrome/manifest.json'))['content_scripts'][0]['js']:
  if n=='game.js':
   js=Path('chrome/game.js').read_text().replace('  function bind75(){','  window.anno75=setAnno;window.pool75=()=>!!pool72;function bind75(){')
   p.add_script_tag(content=js)
  else:p.add_script_tag(path='chrome/'+n)
 host=p.locator('[data-pcp=market72]')
 def cleared():
  p.wait_for_function("!pool75()&&!document.querySelector('[data-pcp=market72],[data-pcp-hard],[data-pcp-gap]')")
  assert not host.count()
  assert not p.locator('[class*="pcp-ot"]').count()
 p.wait_for_timeout(1600)
 cleared()
 assert p.evaluate('jobs')==0
 for key in ['mine','normal']:
  p.evaluate("tab('1')")
  host.locator('summary').wait_for()
  p.wait_for_function("document.querySelectorAll('[data-pcp-hard]').length===1")
  assert p.locator('[data-pcp-hard]').get_attribute('data-k')=='442:1'
  assert set(p.locator('[data-pcp-gap]').evaluate_all("els=>els.map(e=>e.dataset.k)"))=={'25:1','570:1','113:1','10:1'}
  assert p.locator('.ot-day-m').inner_text()=='0 / 5'
  assert host.locator('details').get_attribute('open') is None
  assert not any(word in host.text_content() for word in ['今日剩余','尚无实盘','在挂','已选','暂无','野外','孵蛋'])
  for width in [320,390,780]:
   p.set_viewport_size({'width':width,'height':720})
   assert host.evaluate('el=>el.scrollWidth<=el.clientWidth+1&&el.offsetHeight<=42')
  p.evaluate("k=>tab(k)",key)
  cleared()
  before=p.evaluate('jobs')
  p.evaluate("()=>{for(let i=0;i<20;i++)tab('mine')}")
  p.wait_for_timeout(500)
  assert p.evaluate('jobs')==before
 p.evaluate("tab('1')")
 host.locator('summary').wait_for()
 p.evaluate("anno75(false)")
 cleared()
 p.evaluate("anno75(true)")
 host.locator('summary').wait_for()
 assert not errors, errors
 print('PASS native tabs, rare-only annotations, no inactive forecast, teardown, re-enable')
 p.unroute_all(behavior='wait')
 b.close()
''')
