"""Exercise the mounted detail card and taste dialog with an offline trainer."""
import json
import os
from pathlib import Path
from playwright.sync_api import sync_playwright
from legacy_browser216 import launch216

src = Path(__file__).resolve().parents[1] / 'chrome'
js = (src/'game.js').read_text()
data = {name: json.loads((src/'data'/f'{name}.json').read_text())
        for name in ('live','species','taste','moves','bloc','evo')}
with sync_playwright() as pw:
    browser = launch216(pw,executable_path=os.getenv('CHROMIUM_PATH'))
    page = browser.new_page(has_touch=True, viewport={'width': 320, 'height': 640})
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.set_default_timeout(2500)
    page.set_content("""<div id="modal-root" class="open"><div class="mon-modal"><div class="mon-card">
      <div class="dc-head"><h2>妙蛙种子</h2></div>
      <div class="dc-hero"><span class="w"><img class="art" src="/1.png"></span><i class="rk-n">II</i></div>
      <div class="dc-facts"><span class="lvl">Lv.100</span></div>
      <div class="dc-sec dc-xp"><div class="xpbar"><span>0</span></div><div class="dc-candies"></div></div>
      </div></div></div>""")
    for name in ('core','calc','bloc'):
        page.add_script_tag(path=src/f'{name}.js')
    page.evaluate('d=>window.loadDataOnce=async k=>d[k]',data)
    page.add_script_tag(content="""
      window.browser={runtime:{getURL:f=>'https://test.invalid/'+f}};
      window.__pcpOnCh=()=>{};const saveObject=null;const reserve429={owner:null,n:0,mode:'red'},rawSave=()=>null;
      const paused=false,pureAFK=false,dead=()=>false,saveSequence=1,saveApplied=1,saveRaw='ok';
      const onWin=(...args)=>window.addEventListener(...args),offerSave=()=>{};
      const saveSnapshot=PCP.slim({trainer:{id:22,since:11},under:{gems:{'grass:2':2,'poison:2':1}},
        mons:[{uid:123,id:1,rank:2,level:100,ban:['tackle']}],items:{'mystery-candy':4}});
    """ + js[js.index('let stopped588='):js.index('function teardownGame588(')] + js[js.index('const nodes588='):js.index('const pcpDomCache588=')] + js[js.index('let careClick;'):js.index('\n}',js.index('function careUid('))+2] + js[js.index('function style95()'):js.index('function jump95(')] + js[js.index('let careData,'):js.index("loadDataOnce('wild').then")])
    card = page.locator('[data-pcp=care]')
    page.locator('[data-pcp=candy-green]').wait_for(state='attached')
    assert not card.count()
    button=page.locator('.dc-candies')
    y=button.bounding_box()['y']
    for i in range(8):
        page.evaluate('''i=>{document.querySelector('.xpbar > span').textContent=String(i);
          dispatchEvent(new Event('pcp-save-ready'))}''',i)
        page.wait_for_timeout(30)
        assert not card.count() and button.bounding_box()['y']==y
    page.evaluate("""()=>{
      document.getElementById('modal-root').innerHTML='<div class="gt-modal"><div class="dc-sum"><span>妙蛙种子</span></div><div class="gt-pv"></div><div class="gt-sqs"><div class="gt-mys"></div></div></div>'}""")
    tip = page.locator('[data-pcp=taste]')
    assert '彩虹糖 × 2' in tip.inner_text(),tip.inner_text()
    page.evaluate("""()=>{Object.assign(saveSnapshot.mons[0],{td:1,taste:{h:'spd',up:{atk:9}}});
      document.querySelector('.gt-sqs').innerHTML='<div class="gt-sq no" data-k="spd"></div>';
      dispatchEvent(new Event('pcp-save-ready'))}""")
    assert '彩虹糖 × 1' in tip.inner_text(),tip.inner_text()
    page.evaluate("""()=>{const card=document.createElement('button');card.dataset.uid='123';
      document.body.append(card);card.click();
      const m=saveSnapshot.mons[0];saveSnapshot.mons.push({...m,u:456});
      const wrap=document.createElement('div');
      wrap.innerHTML='<div class="dc-head"><h2>妙蛙种子</h2></div><div class="dc-hero"><span class="w"><img class="art" src="/1.png"></span><i class="rk-n">II</i></div><div class="dc-facts"><span class="lvl">Lv.100</span></div><div class="dc-sec dc-xp"><div class="dc-candies"></div></div>';
      wrap.className='mon-card';
      document.getElementById('modal-root').innerHTML='<div class="mon-modal"></div>';
      document.querySelector('.mon-modal').append(wrap);
    }""")
    page.wait_for_timeout(100)
    assert not card.count()
    assert not errors,errors
    print('PASS native candy row stays fixed, no career panel, separate taste dialog still updates')
    browser.close()
