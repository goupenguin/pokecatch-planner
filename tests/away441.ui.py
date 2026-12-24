"""Run the shipped idle block, real workers and planner on an offline synthetic save."""
import runpy
from pathlib import Path
from playwright.sync_api import sync_playwright

fixture=runpy.run_path(str(Path(__file__).with_name("road441.ui.py")))
chrome=fixture["CHROME"]
game=(chrome/"game.js").read_text(encoding="utf-8")
source=game[game.index("  if(globalThis.PCPIdle416&&"):game.rindex("\n})();")]
page_html=fixture["PAGE"]+"<script src=idle416.js></script><script src=view140.js></script>"
bootstrap="""
let tick441=0,id441=0,tasks441=new Map(),hooks={},change441;
const start441=PCPIdle416.create;
PCPIdle416.create=opts=>start441({...opts,now:()=>tick441,clear:k=>tasks441.delete(k),
  schedule:(f,d)=>{tasks441.set(++id441,{f,due:tick441+d});return id441}});
function advance441(ms){
  const until=tick441+ms;
  for(const [k,v] of [...tasks441])if(v.due<=until){tick441=v.due;tasks441.delete(k);v.f()}
  tick441=until;
}
const nativeStore=browser.storage.local,write=nativeStore.set;
nativeStore.set=async obj=>{
  await write(obj);change441?.(Object.fromEntries(Object.entries(obj).map(([k,v])=>[k,{newValue:v}])),'local');
};
let idleQueue416,saveSnapshot={...snap,program8:{day:PCP.ugDate(),bloc:{boss:217,taste:'atk'}}},
  paused=false,panelActive=false,towerBusy=false,roamBusy222=false,wildFastTimer=0,DAY={},PLAN={};
const B={storage:{local:nativeStore},runtime:{getURL:s=>s}},AUTO={},tabOwner={blocked:false};
const dead=()=>false,saving110=()=>false,conflict103=()=>false,program8=()=>saveSnapshot.program8,dayL=()=>PCP.ugDate();
const battery441={level:.9,charging:false,addEventListener:(ev,fn)=>hooks[ev]=fn};
const readBattery220=()=>battery441,onWin=(ev,fn)=>window.addEventListener(ev,fn);
const createPCPWorker=make;
window.__pcpOnCh=fn=>change441=fn;
const show441=()=>{ctrl.stop();ctrl=create();job=PCInvestView.request('bloc',saveSnapshot);ctrl.mount(box,job)};
"""
def run(pw,engine):
    browser=getattr(pw,engine).launch(headless=True)
    context=browser.new_context(viewport={"width":390,"height":844},has_touch=True,service_workers="block")
    blocked=[]
    idle=False
    def serve(route):
        url=route.request.url
        if url==fixture["ORIGIN"]:
            return route.fulfill(body=page_html,content_type="text/html")
        if not idle and url.startswith("https://pokecatch-online.app/assets/pokemon/") and route.request.resource_type=="image":
            return route.fulfill(body='<svg xmlns="http://www.w3.org/2000/svg" width="40" height="40"/>',content_type='image/svg+xml')
        if not url.startswith(fixture["ORIGIN"]):
            blocked.append(url)
            return route.abort()
        return fixture["serve"](route)
    context.route("**/*",serve)
    page=context.new_page()
    errors=[]
    page.on("pageerror",lambda err:errors.append(str(err)))
    page.set_default_timeout(25000)
    page.goto(fixture["ORIGIN"])
    page.add_script_tag(content=bootstrap+source)
    ev=page.evaluate
    wait=page.wait_for_function
    ready="box.dataset.stage440==='done' && !!box.querySelector('[data-grad-list405]')"
    try:
        ev("show441()")
        wait(ready)
        wait("[...document.images].every(x=>x.complete||x.loading==='lazy')")
        ev("selectOwned()")
        ev("""ctrl.stop();box.replaceChildren();
          saveSnapshot={...saveSnapshot,eventTeams:{bloc:saveSnapshot.mons.slice(0,2).map(m=>m.u)}};
          advance441(899999)""")
        assert ev("count.workers===1&&!idleQueue416.state().running")
        idle=True
        ev("advance441(1)")
        wait("count.live===1")
        page.touchscreen.tap(8,8)
        assert ev("!idleQueue416.state().running&&!count.live&&!local.pcpGraduate403_bloc_combo")
        ev("advance441(899999)")
        assert ev("count.workers===2")
        ev("advance441(1)")
        wait("count.live===1")
        ev("battery441.level=.25;hooks.levelchange()")
        assert ev("!idleQueue416.state().running&&!count.live")
        ev("advance441(60000)")
        assert ev("count.workers===3")
        ev("battery441.charging=true;advance441(60000)")
        wait("count.live===1")
        ev("panelActive=true;window.dispatchEvent(new Event('pcp-panel-change'))")
        assert ev("!idleQueue416.state().running&&!count.live")
        ev("panelActive=false;advance441(60000)")
        wait("count.live===1")
        ev("""saveSnapshot={...saveSnapshot,seed:{id:22,since:2}};
          window.dispatchEvent(new Event('pcp-save-ready'))""")
        assert ev("!idleQueue416.state().running&&!count.live&&!local.pcpGraduate403_bloc_combo")
        ev("saveSnapshot={...saveSnapshot,seed:snap.seed};advance441(60000)")
        wait("count.live===1")
        ev("""Object.defineProperty(document,'hidden',{value:true,configurable:true});
          document.dispatchEvent(new Event('visibilitychange'))""")
        assert ev("!idleQueue416.state().running&&!count.live&&!local.pcpGraduate403_bloc_combo")
        ev("advance441(60000);delete document.hidden;advance441(60000)")
        wait("count.live===1")
        ev("change441({pcpGradTarget441_bloc:{}},'local')")
        assert ev("!idleQueue416.state().running&&!count.live&&!local.pcpGraduate403_bloc_combo")
        ev("advance441(60000)")
        wait("count.live===1")
        page.keyboard.press("ArrowDown")
        assert ev("!idleQueue416.state().running&&!count.live&&!local.pcpGraduate403_bloc_combo")
        ev("advance441(899999)")
        assert ev("count.workers===8")
        ev("advance441(1)")
        wait("!!local.pcpGraduate403_bloc_combo && !count.live")
        assert ev("count.workers===9 && local.pcpGraduate403_bloc.res.chosen===null && !!local.pcpChecked403_bloc")
        idle=False
        ev("advance441(900);advance441(300000);show441()")
        wait(ready)
        assert ev("count.workers===9 && box.querySelectorAll('[data-key403]:checked').length===2")
        page.locator("[data-controls405] button").first.click()
        wait("!!local.pcpGradTarget441_bloc.team")
        assert page.locator("[data-combo403]").is_visible()
        assert ev("count.workers===9 && !count.live")
        for w,h in [(390,844),(820,1180),(1280,800)]:
            page.set_viewport_size({"width":w,"height":h})
            assert ev("box.scrollWidth<=box.clientWidth+1")
        assert not blocked and not errors,(blocked,errors)
        print("PASS",engine,"15 min simulated clock / touch / battery / panel / owner / one shared worker / cached manual pick",ev("({...count})"))
    finally:
        if errors:
            print(errors)
        print(engine,ev("({count,state:idleQueue416?.state(),keys:Object.keys(local),tick441})"))
        browser.close()

if __name__=="__main__":
    with sync_playwright() as p:
        for engine in ("chromium","firefox"):
            run(p,engine)
