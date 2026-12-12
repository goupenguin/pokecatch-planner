
import asyncio, json, shutil, pathlib, sys, time, zipfile
from playwright.async_api import async_playwright
ROOT=pathlib.Path(r'C:\Users\WINDOWS\pokecatch-gemini-handoff\v042')
EXT=ROOT/'pw-ext-0415'
if EXT.exists(): shutil.rmtree(EXT)
shutil.copytree(ROOT/'work-042', EXT)
ff=json.loads((EXT/'manifest.json').read_text(encoding='utf-8'))
ch=json.loads(zipfile.ZipFile(ROOT/'out'/'pcplanner-chrome.zip').read('manifest.json'))
ch['version']=ff['version'];ch['content_scripts']=ff['content_scripts']
(EXT/'manifest.json').write_text(json.dumps(ch,ensure_ascii=False,indent=1),encoding='utf-8')
PROF=ROOT/('pw-prof-0415-'+str(time.time_ns()))
SAVE=(ROOT/'save'/'save-real.json').read_text(encoding='utf-8')
ST='''()=>{const q=s=>document.querySelector(s);const rc=e=>e?(()=>{const r=e.getBoundingClientRect();return [Math.round(r.left),Math.round(r.top),Math.round(r.width),Math.round(r.height)]})():null;
const bar=q('[data-pcp=minbar]');const fb=q('[data-pcp=fbar]');const pn=q('iframe[data-pcp=panel]');const btn=q('button[data-pcp=btn]');
return {panel:!!pn,fbar:!!fb,fbarRect:rc(fb),hud:bar?getComputedStyle(bar).display:null,hudMode:bar&&bar.dataset.mode,hudRect:rc(bar),hudClass:bar&&bar.className,btn:btn?getComputedStyle(btn).display:null,btnText:btn&&btn.textContent}}'''
async def launch(p, save=None):
    ctx=await p.chromium.launch_persistent_context(str(PROF), headless=False, executable_path=r'C:\Users\WINDOWS\AppData\Local\ms-playwright\chromium-1248\chrome-win64\chrome.exe', args=[f'--disable-extensions-except={EXT}', f'--load-extension={EXT}', '--headless=new'], timeout=60000, viewport={'width':400,'height':850}, is_mobile=True, has_touch=True)
    page=await ctx.new_page()
    page.errs=[]
    page.on('pageerror', lambda e: page.errs.append('pageerror: '+str(e)[:300]))
    await page.goto('https://pokecatch-online.app/', wait_until='domcontentloaded', timeout=60000)
    await page.evaluate('(s)=>localStorage.setItem("gachamon-save-v1", s)', save or SAVE)
    await page.reload(wait_until='domcontentloaded')
    await page.wait_for_timeout(8000)
    return ctx,page
async def show(page,l): 
    s=await page.evaluate(ST); print(l, json.dumps(s, ensure_ascii=False)); return s
