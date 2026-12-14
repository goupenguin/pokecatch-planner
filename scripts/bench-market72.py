"""Compare board annotation time, supplying the previous game.js as argv[1]."""
from pathlib import Path
import sys,statistics
fixture=Path('scripts/test-market72.py').read_text()
def run(source):
 harness=fixture[:fixture.index(' for n in json.load')]+"""
 for n in json.load(open('chrome/manifest.json'))['content_scripts'][0]['js']:
  if n!='game.js':p.add_script_tag(path='src/'+n);continue
  if 'function bind75()' in source:
   js=source.replace('  function bind75(){','  window.idle72=refresh72;window.measure72=()=>{changed72(marketMO72.mo.takeRecords());refresh72()};function bind75(){')
  # The old stock panel required the retired outgoing list. This fixture has no outgoing offers.
  else:js=source.replace("report72={...res,","report72={outs:[],...res,").replace('window.__pcpTradeStat=', 'window.idle72=()=>{tick();'+('refresh72();' if 'function refresh72(' in source else '')+'};window.measure72=()=>{BOARD="";tick();'+('changed72(marketMO72.mo.takeRecords());refresh72();' if 'function refresh72(' in source else '')+'};window.__pcpTradeStat=')
  p.add_script_tag(content=js)
 p.evaluate('''()=>{
 const board=document.createElement('div');board.className='ot-board';document.getElementById('trade-root').append(board);
 window.populate=()=>{board.innerHTML=Array.from({length:320},(_,i)=>{
 const id=i%20===0?442:i%2?10:25;
 return '<button class="ot-tile" data-oid="world-999-'+i+'"><div class="ot-pair"><div class="ot-box get"><img src="/pokemon/shiny/'+id+'.png"><i class="shiny-ico"></i></div><div class="ot-box give"><img src="/pokemon/shiny/25.png"></div></div></button>'
 }).join('')};
 populate();
 }''')
 if 'function bind75()' in source:p.locator('[data-pcp=market72] summary').wait_for()
 elif 'function refresh72(' in source:p.locator('[data-pcp=market72] strong').wait_for()
 else:p.wait_for_timeout(2500)
 samples=p.evaluate('''()=>{const samples=[];
 const board=document.querySelector('.ot-board'),delta=[];
 for(let i=0;i<14;i++){
  for(let j=0;j<3;j++){const old=board.children[5+j];old.replaceWith(old.cloneNode(true))}
  const t=performance.now();measure72();delta.push(performance.now()-t)
 }
 const t0=performance.now();
 for(let i=0;i<100;i++){if(window.idle72)idle72()}
 const idle=(performance.now()-t0)/100;
 for(let i=0;i<14;i++){
  populate();const t=performance.now();measure72();samples.push(performance.now()-t);
 }
 return [samples.slice(3),document.querySelectorAll('[data-pcp-hard]').length,document.querySelectorAll('.pcp-ot-info').length,delta.slice(3),idle]}''')
 print(samples,errors,flush=True)
 assert not errors
 if 'function refresh72(' in source:assert samples[1]==16
 else:assert samples[2]>0
 p.unroute_all(behavior='wait');b.close()
"""
 ctx=dict(source=source)
 exec(harness,ctx)
 return [statistics.median(ctx['samples'][0]),statistics.mean(ctx['samples'][3]),ctx['samples'][4]]
old=run(Path(sys.argv[1]).read_text())
new=run(Path('src/game.js').read_text())
print('full median, patch mean, idle mean (ms)',old,new,'ratio',[round(y/x,4) if x else None for x,y in zip(old,new)])
