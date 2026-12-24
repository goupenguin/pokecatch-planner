"""Offline candy detail continuity and stale action guards, synthetic roster only."""
import runpy
from pathlib import Path

from playwright.sync_api import sync_playwright

fixture = runpy.run_path(str(Path(__file__).with_name("road441.ui.py")))
fixture["serve"].__globals__["BASELINE"] = None

setup = """async () => {
  const D = {};
  for (const k of ['species','bloc','evo','moves','live','taste','xp','shortlist403','whole403','boss','ug'])
    D[k] = await (await fetch('data/'+k+'.json')).json();
  PCC.setData(D); PCB.set(D.bloc); PCB.setMoves(D.moves);
  PCF.set(D.bloc,D.moves,D.species,D.evo); labels=D.species.sp;
  Object.assign(mons[1], {r:4,l:99});
  Object.assign(mons[5], {r:5,l:99});
  mons.at(-1).r=1;
  show();
}"""

check = """async () => {
  const failures=[];
  const check=(ok,label)=>{if(!ok) failures.push(label)};
  const refresh=()=>box.querySelectorAll('[data-refresh448]').length;
  const detail=box.querySelector('[data-row403] details');
  detail.open=true;
  await new Promise(resolve=>detail.addEventListener('toggle',resolve,{once:true}));
  const action=box.querySelector('[data-status403] button');
  if(!action || action.disabled || detail.children.length<2) throw Error('missing usable detail');
  const content=detail.lastElementChild, n=count.workers;
  const intact=()=>content.isConnected && detail.open && action.isConnected && count.workers===n;
  for(const [label,change] of [
    ['money',s=>s.money=100],['xp',s=>s.mons[1].x=10],
    ['wild',s=>s.wildN=123],['reserve',s=>s.mons.at(-1).l++],
  ]){
    const s=structuredClone(snap); change(s);
    for(let i=0;i<3;i++) show('candy',{...s,readAt:Date.now()+i*30000});
    check(intact() && !refresh() && !action.disabled,label);
    show();
  }
  for(const [label,change] of [
    ['rank4',s=>s.mons[1].l++],['rank5',s=>s.mons[5].l++],
    ['promotion',s=>s.mons.at(-1).r=4],
  ]){
    const s=structuredClone(snap); change(s);
    show('candy',s); show('candy',structuredClone(s));
    check(intact() && refresh()===1 && action.disabled,label);
    if(action.disabled) action.click();
    show();
    check(intact() && !refresh() && !action.disabled,label+' restore');
  }
  return failures;
}"""

with sync_playwright() as pw:
    failures = []
    for engine in ("chromium", "firefox"):
        browser = getattr(pw, engine).launch(headless=True)
        page = browser.new_page(viewport={"width": 390, "height": 844})
        page.route("**/*", fixture["serve"])
        page.on("pageerror", lambda e: failures.append(str(e)))
        page.goto(fixture["ORIGIN"])
        page.evaluate(setup)
        for boundary in ("day", "owner"):
            page.wait_for_function("box.dataset.stage440==='done' && !!box.querySelector('[data-row403] details')", timeout=90000)
            if boundary == "day":
                failures.extend((engine, x) for x in page.evaluate(check))
            detached = page.evaluate("""boundary=>{
              const old=box.querySelector('[data-status403] button');
              if(!old || old.disabled) throw Error('missing active button');
              if(boundary==='day'){
                const now=Date.now;
                Date.now=()=>now()+86400000;
                try { show(); } finally { Date.now=now; }
              }
              else show('candy',{...snap,seed:{id:3,since:4}});
              return !old.isConnected && !box.querySelector('[data-refresh448]');
            }""", boundary)
            if not detached:
                failures.append((engine, boundary))
            if boundary == "day":
                page.evaluate("show()")
        browser.close()
        print(engine, "checked", flush=True)
    assert not failures, failures
