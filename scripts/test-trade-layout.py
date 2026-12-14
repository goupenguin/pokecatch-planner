from playwright.sync_api import sync_playwright
from pathlib import Path
import json
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=__import__('os').environ.get('CHROMIUM_PATH'),args=['--no-sandbox'])
 p=b.new_page(viewport={'width':350,'height':720});p.set_default_timeout(4000)
 errors=[];p.on('pageerror',lambda e:errors.append(str(e)))
 def route(r):
  n=r.request.url.split('invalid/')[-1].split('?')[0]
  if n.startswith('data/') and Path('src',n).is_file():r.fulfill(path=Path('src',n),content_type='application/json')
  else:r.fulfill(body='<html><body style="background:#b3e4cc"></body></html>',content_type='text/html')
 p.route('**/*',route);p.goto('https://test.invalid/')
 p.evaluate("""()=>{localStorage.pcpHudMini='1';const ev={addListener(){},removeListener(){}};
 window.browser={runtime:{id:'test',getManifest:()=>({version:'0.5.36'}),getURL:path=>location.origin+'/'+path,onMessage:ev,sendMessage:async()=>({})},storage:{onChanged:ev,local:{get:async()=>({}),set:async()=>{},remove:async()=>{}}}}}""")
 from pathlib import Path
 import os
 # Optional external CSS is used as styling only. No third-party scripts.
 sheet=os.getenv('TRADE_CSS')
 if sheet:p.add_style_tag(content=Path(sheet).read_text())
 else:p.add_style_tag(content="""
 *{box-sizing:border-box}.ot-cell,.ot-tile{display:flex;flex-direction:column;align-items:center;gap:3px}
 .ot-box{display:flex;align-items:center;justify-content:center;width:var(--px);height:var(--px);overflow:hidden}
 .ot-cell{width:96px}.ot-pair,.ot-grid{display:grid}.ot-pair{align-items:center;justify-items:center}
 .ot-grid{grid-template-columns:repeat(auto-fill,minmax(96px,1fr));gap:8px}
 .ot-pick-give,.ot-pending{display:flex;align-items:center;gap:8px}
 .ot-tile{height:118px}.ot-pair{width:100%}
 """)
 p.add_style_tag(content="""#screen-trade.active,#modal-root.open,.ot-dlg{display:block!important;position:static!important;max-width:100%;width:100%;padding:0!important}
 .ot-grid{display:grid!important}.ot-box .sprbox{display:block;width:calc(var(--px) - 6px);height:40px;flex:none}
 .ot-box img{width:100%;height:100%}.ot-board{display:grid!important}""")
 p.evaluate("""()=>{
 const box=(id,side='give',size=72)=>'<div class="ot-box '+side+'" style="--px:'+size+'px"><div class="sprbox"><img src="/pokemon/shiny/'+id+'.png"></div><i class="shiny-ico"></i></div>';
 const cell=(id,cls='')=>'<button class="ot-cell '+cls+'">'+box(id)+'<span class="ot-cell-l">✨Lv.100</span></button>';
 document.body.innerHTML='<div id="screen-trade" class="active"><div id="trade-root"><div class="ot-board pc-grid"><button class="ot-tile"><div class="ot-pair"><span class="ot-dest">'+box(6,'get')+'</span><span class="ot-arrow">⇄</span>'+box(25)+'</div></button></div><div class="ot-sp-board ot-grid">'+cell(6,'ot-sp')+'</div><div class="ot-pending">'+box(25)+'<div class="ot-pending-t">等待确认</div></div></div></div><div id="modal-root" class="open"><div class="ot-pickdlg ot-dlg"><div class="ot-pick-give">'+box(25,'get',56)+'<div>你想要化石翼龙</div></div><div class="ot-grid">'+cell(25).repeat(48)+'</div></div></div>';
 }""")
 for n in json.load(open('chrome/manifest.json'))['content_scripts'][0]['js']:
  if n!='game.js':p.add_script_tag(path='src/'+n);continue
  js=Path('src/game.js').read_text()
  js=js.replace("window.__pcpTradeStat=", """window.simulate44=()=>{saveSnapshot={seed:{id:3,since:1},mons:Array.from({length:150},(_,u)=>({u,i:25,s:1})),dexCaught:[25],dexShiny:[25]};saveApplied++;tick()};
  window.run44=tick;window.__pcpTradeStat=""")
  p.add_script_tag(content=js)
 p.evaluate('simulate44()')
 p.wait_for_timeout(1000)
 p.evaluate('__pcpTradeTick()')
 print(p.evaluate('__pcpTradeStat()'),errors)
 assert p.locator('.ot-box .pcp-ot-cnt').count()==0
 assert p.locator('.ot-cell>.pcp-ot-cnt').count()==49
 assert p.locator('.ot-pick-give .pcp-ot-cnt').count()==1
 assert p.locator('.ot-pair>.pcp-ot-cnt').count()==2
 assert p.locator('.ot-pair>.ot-box:last-child').count()==1
 assert p.locator('.ot-pending-t>.pcp-ot-cnt').count()==1
 assert not p.locator('[data-pcp=minbar]').is_visible()
 for w,z in [(320,1.2),(360,1),(485,1),(720,1),(970,1),(1280,1)]:
  p.set_viewport_size({'width':w,'height':680})
  result=p.evaluate("""z=>{
    document.body.style.zoom=z;
    const rect=e=>e.getBoundingClientRect(),bad=[];
    for(const el of document.querySelectorAll('.ot-cell,.ot-pair,.ot-pending,.ot-pick-give')){
     const boxes=[...el.querySelectorAll('.ot-box')].map(rect);
     for(const spr of el.querySelectorAll('.sprbox')){
       const a=rect(spr),r=rect(spr.parentElement);
       if(Math.abs(a.left+a.right-r.left-r.right)>3)bad.push(['off-center',el.className]);
     }
     for(const label of el.querySelectorAll('.pcp-ot-cnt,.pcp-ot-b')){
       const a=rect(label);
       if(label.scrollWidth>label.clientWidth+1||!a.height)bad.push(['clip',el.className,label.textContent]);
       if(boxes.some(r=>a.left<r.right-1&&a.right>r.left+1&&a.top<r.bottom-1&&a.bottom>r.top+1))bad.push(['overlap',el.className,label.textContent]);
     }
    }
    return bad.slice(0,5)
  }""",z)
  print(w,result);assert not result
 bench=p.evaluate("""()=>{const before=__pcpTradeStat(),t=performance.now();for(let i=0;i<100;i++)run44();const after=__pcpTradeStat();return [after.skipped-before.skipped,performance.now()-t]}""")
 print(bench);assert bench[0]==100
 p.evaluate("""()=>{document.querySelector('.ot-pickdlg .ot-cell img').src='/pokemon/shiny/6.png'}""")
 p.wait_for_timeout(850)
 assert '本0' in p.locator('.ot-pickdlg .ot-cell .pcp-ot-cnt').first.inner_text()
 p.evaluate('__pcpTradeSet(false)')
 assert not p.locator('.pcp-ot-cnt,.pcp-ot-b').count()
 assert not errors,errors
 print('PASS trade layout and refresh')
 b.close()
