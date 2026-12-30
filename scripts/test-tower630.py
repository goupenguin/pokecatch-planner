"""Synthetic tower result on the native page. No game actions or remote assets."""
from pathlib import Path
from playwright.sync_api import sync_playwright
from legacy_browser216 import launch216

source=Path("chrome/game.js").read_text()
def part(start,end):
    i=source.index(start)
    return source[i:source.index(end,i)]

script="""
let observedTower,towerBox,towerMemo466,towerIdle418,PLAN;
const towerObserver=new MutationObserver(()=>{}),paused=false,dead=()=>false,saving110=()=>false;
const tower706=()=>{},rewardNative174=()=>{},B={runtime:{getManifest:()=>({version:'test'})}};
const ids=Array.from({length:24},(_,i)=>i+1);
const saveSnapshot={mons:ids.map(i=>({u:i,i,s:i===3})),tower:{}};
const SPN=Object.fromEntries(ids.map(i=>[i,{n:'候选成员'+i}]));
window.PCT={weekKey:()=>1,nextTarget:()=>200,week477:()=>({rewardText:'模拟奖励',themeText:'模拟主题'}),
  report418:()=>({gameMs:120000,range:[190,201],floor:195,floors:[190,195,201],roster:ids,
    eligible:18,entered:ids.slice(0,9),team:ids.slice(0,6).map(String)})};
"""+part("function nativeHint(kind)", "// Lives next to")+part("function towerReport466(", "  onGlobal588(window,'pcp-goal635'")+part("function showTower(){","  let raidBox8,")+"showTower();"

with sync_playwright() as pw:
    browser=launch216(pw,args=['--no-sandbox'])
    page=browser.new_page()
    errors=[]
    page.on("pageerror",lambda e:errors.append(str(e)))
    for w,h in [(320,730),(780,360),(390,844)]:
        page.set_viewport_size(dict(width=w,height=h))
        page.goto("about:blank")
        page.set_content('<div class="active" id="screen-raid"><div id="tower-root"><div class="tw-body"><div style="height:120px" class="tw-card">塔</div></div></div></div><div style="height:1200px"></div>')
        page.add_script_tag(content=script)
        card=page.locator('[data-pcp="tower-advice"]')
        summary=card.locator('summary')
        assert card.count()==1 and summary.is_visible() and not page.locator('iframe').count()
        assert not card.locator('details').evaluate('d=>d.open')
        assert summary.evaluate('s=>s.scrollWidth<=s.clientWidth && s.getBoundingClientRect().bottom<=innerHeight')
        title=summary.inner_text()
        assert '195 层' in title and '候选成员1、候选成员2、✨候选成员3、候选成员4、候选成员5、候选成员6' in title
        assert '候选成员7' not in title
        summary.click()
        assert '第七位是后备' in card.inner_text() and '共 24 只' in card.inner_text()
        assert page.evaluate('''()=>{scrollTo(0,70);const y=scrollY;showTower();showTower();
          return y>0&&y===scrollY&&document.querySelectorAll('[data-pcp="tower-advice"] details[open]').length===1}''')
        assert not errors,errors
        print("PASS synthetic first six, details, scroll",w,h)
    browser.close()
