"""Offline training-card checks, using the same workers and roster as road441."""
from pathlib import Path
import runpy, os
import tempfile
from playwright.sync_api import sync_playwright
fixture = runpy.run_path(str(Path(__file__).with_name("road441.ui.py")))
ready = "box.dataset.stage440==='done' && !!box.querySelector('[data-priority444]')"
with sync_playwright() as pw, tempfile.TemporaryDirectory() as folder:
    for engine in ("chromium", "firefox"):
        browser = getattr(pw, engine).launch(headless=True)
        context = browser.new_context(service_workers="block", viewport={"width":390,"height":844})
        context.route("**/*", fixture["serve"])
        p = context.new_page()
        p.set_default_timeout(45000)
        errors = []
        p.on("pageerror", lambda e: errors.append(str(e)))
        p.goto(fixture["ORIGIN"])
        p.evaluate("async()=>{labels=(await (await fetch('data/species.json')).json()).sp}")
        for kind in ("bloc","candy"):
            p.evaluate("kind=>show(kind)",kind)
            p.wait_for_function(ready)
            before = p.evaluate("({count:{...count},ranks:[...box.querySelectorAll('[data-rank419]')].map(e=>e.dataset.row403)})")
            panel = p.locator("[data-priority444]")
            panel.locator(":scope > summary").click()
            p.wait_for_function("box.querySelector('[data-priority444]').childElementCount===2")
            assert {1,2,3}.issubset(set(panel.locator("[data-plan453]").evaluate_all("xs=>xs.map(x=>+x.dataset.plan453)")))
            assert "工厂只能用自己的宝可梦" in panel.inner_text()
            assert "来源" in panel.inner_text()
            print(engine,kind,panel.inner_text(),flush=True)
            for width,height in [(320,700),(390,844),(820,1180),(1280,800)]:
                p.set_viewport_size({"width":width,"height":height})
                assert p.evaluate("""async()=>{
                  const el=box.querySelector('[data-priority444]');
                  await document.fonts.ready;
                  const rect=()=>{const r=el.getBoundingClientRect();return [r.x,r.y,r.width,r.height].join()};
                  const prev=rect();
                  await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
                  return prev===rect() && el.scrollWidth<=el.clientWidth+1 && box.scrollWidth<=box.clientWidth+1;
                }""")
                assert len(p.screenshot(path=Path(os.environ.get("PCP_SHOTS") or folder)/f"{engine}-{kind}-{width}.png"))>1000
            for _ in range(2):
                panel.locator(":scope > summary").click()
            assert p.evaluate("({count:{...count},ranks:[...box.querySelectorAll('[data-rank419]')].map(e=>e.dataset.row403)})")==before
            assert not errors,errors
        browser.close()
print("PASS offline Chromium/Firefox training priority, 4 widths, stable layout, unchanged worker counts and ranking")
