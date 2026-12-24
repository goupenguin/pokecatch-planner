"""Offline candy worker failure and roster rollback regression."""
import runpy
from pathlib import Path

from playwright.sync_api import sync_playwright

fixture = runpy.run_path(str(Path(__file__).with_name('road441.ui.py')))
READY = "box.dataset.stage440==='done' && !count.live && !box.dataset.comparing405"


def serve(route):
    # Keep offline sprite requests from generating unrelated browser console errors.
    if route.request.resource_type == 'image':
        return route.fulfill(content_type='image/svg+xml', body='<svg xmlns="http://www.w3.org/2000/svg" width="1" height="1"/>')
    return fixture['serve'](route)


def exercise(page, engine):
    errors = []
    page.on('pageerror', lambda e: errors.append(f'{e.message} {str(e.stack)[:180]}'))
    page.on('console', lambda msg: errors.append(msg.text) if msg.type == 'error' else None)
    page.set_default_timeout(90000)
    page.goto(fixture['ORIGIN'])
    page.evaluate("""async()=>{
      const D={};
      for(const k of ['species','bloc','evo','moves','live','taste','xp','shortlist403','whole403','boss','ug'])
        D[k]=await (await fetch('data/'+k+'.json')).json();
      PCC.setData(D);PCB.set(D.bloc);PCB.setMoves(D.moves);
      PCF.set(D.bloc,D.moves,D.species,D.evo);labels=D.species.sp;
      const post=Worker.prototype.postMessage;
      window.fault={mode:'',hits:0};
      Worker.prototype.postMessage=function(q,...args){
        if(!q.experiment||!fault.mode)return post.call(this,q,...args);
        fault.hits++;
        if(fault.mode==='fail')queueMicrotask(()=>this.onerror(new ErrorEvent('error')));
        // In hold mode leave the live worker waiting for roster cancellation.
      };
      show();
    }""")
    page.wait_for_function(READY+" && box.dataset.samples405==='12'")
    page.evaluate("""()=>{
      box.querySelector('[data-more419]')?.click();
      for(const d of box.querySelectorAll('[data-row403] details'))d.open=true;
      fault.mode='fail';
    }""")
    swaps = page.locator('[data-swaps448]').first
    swaps.locator('button').click()
    page.wait_for_function('fault.hits>0 && !count.live')
    page.evaluate("fault.mode=''")
    print(engine, swaps.inner_text()[:100], errors[:2], flush=True)
    if '模拟中断' in swaps.inner_text() and swaps.locator('button:enabled').count():
        swaps.locator('button').click()
        page.wait_for_function("box.querySelector('[data-swaps448]').innerText.includes('单换最佳') && !count.live")
        print(engine, 'swap retry OK', flush=True)
    else:
        errors.append('Missing failure text or enabled swap retry')

    status = page.locator('[data-status403]')
    extend = status.get_by_role('button', name='加算到 32 趟')
    page.evaluate("fault.mode='hold';fault.hits=0")
    extend.click()
    page.wait_for_function("fault.hits>0 && count.live>0 && box.dataset.comparing405==='32'")
    assert status.get_by_text('停止模拟').is_visible()
    page.evaluate("""()=>{
      const changed=structuredClone(snap);
      const lead=local.pcpGraduate403_candy.exact.rows[0].team[0];
      changed.mons.find(m=>m.u===lead.u).l++;
      show('candy',changed);
    }""")
    page.wait_for_function(READY+" && !!box.querySelector('[data-refresh448]')")
    page.evaluate("fault.mode='';show()")
    assert not page.locator('[data-refresh448]').count()
    print(engine, 'restored', status.inner_text(), flush=True)
    if extend.count() and extend.is_enabled() and '停止模拟' not in status.inner_text():
        extend.click()
        page.wait_for_function(READY+" && box.dataset.samples405==='32'")
        assert '停止模拟' not in status.inner_text()
        assert page.evaluate('local.pcpGraduate403_candy.exact.n===32')
        print(engine, '12 -> cancel -> 32 OK', flush=True)
    else:
        errors.append('Stale controls after rollback: '+status.inner_text())
    assert not errors, errors


if __name__ == '__main__':
    failures = []
    with sync_playwright() as pw:
        for engine in ('chromium', 'firefox'):
            browser = getattr(pw, engine).launch(headless=True)
            try:
                context = browser.new_context(viewport={'width':390,'height':844}, service_workers='block')
                context.route('**/*', serve)
                exercise(context.new_page(), engine)
            except Exception as exc:
                failures.append((engine, repr(exc)))
                print(engine, 'FAIL', repr(exc), flush=True)
            finally:
                browser.close()
    assert not failures, failures
