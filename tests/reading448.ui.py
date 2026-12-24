import runpy
from pathlib import Path
from playwright.sync_api import sync_playwright
fixture = runpy.run_path(str(Path(__file__).with_name('road441.ui.py')))
with sync_playwright() as pw:
    for engine in ('chromium','firefox'):
        b = getattr(pw,engine).launch(headless=True)
        p = b.new_page(viewport={'width':390,'height':844})
        p.route('**/*',fixture['serve'])
        errors=[]
        p.on('pageerror',lambda e:errors.append(e.stack))
        p.goto(fixture['ORIGIN'])
        p.evaluate("async()=>{const D={};for(const k of ['species','bloc','evo','moves','live','taste','xp','shortlist403','whole403','boss','ug'])D[k]=await (await fetch('data/'+k+'.json')).json();PCC.setData(D);PCB.set(D.bloc);PCB.setMoves(D.moves);PCF.set(D.bloc,D.moves,D.species,D.evo);labels=D.species.sp;show()}")
        done="box.dataset.stage440==='done' && !!box.querySelector('[data-grad-list405]')"
        p.wait_for_function(done,timeout=60000)
        p.evaluate('''()=>{
          box.querySelector('[data-more419]')?.click();
          for(const d of box.querySelectorAll('[data-row403] details'))d.open=true;
        }''')
        q=p.locator('[data-swaps448]').first
        q.locator('button').click()
        p.wait_for_function("document.querySelector('[data-swaps448]').innerText.includes('单换最佳')",timeout=45000)
        print(engine,q.inner_text()[:150],flush=True)
        assert q.inner_text().count('换下 ')>=6
        if engine=='chromium':
            q.locator('button').click()
            p.wait_for_function("document.querySelector('[data-swaps448]').innerText.includes('每队 256 趟')",timeout=60000)
        for w in (390,820,1280):
            p.set_viewport_size({'width':w,'height':844})
            assert p.evaluate('box.scrollWidth<=box.clientWidth+1')
        assert p.evaluate('''()=>{
          const old=box.querySelector('[data-swaps448]'),n=count.workers;
          for(let i=1;i<=4;i++)show('candy',{...snap,readAt:Date.now()+i*30000,money:i});
          const changed=structuredClone(snap);changed.mons.at(-1).l++;
          show('candy',changed);show('candy',changed);
          return count.workers===n&&old.isConnected&&box.querySelectorAll('[data-refresh448]').length===1
        }''')
        p.evaluate("show()")
        assert p.locator('[data-refresh448]').count()==0
        assert p.locator('[data-swaps448]').first.inner_text()
        p.locator('[data-status403] button').first.click()
        p.wait_for_function("box.dataset.samples405==='32'",timeout=90000)
        p.evaluate("show('candy',{...snap,seed:{id:3,since:4}})")
        assert not p.evaluate("!!box.querySelector('[data-swaps448]')")
        assert not errors,errors[:1]
        b.close()
        print('PASS',engine,'read, swap, invalidation, owner')
