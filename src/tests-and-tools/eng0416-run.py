
import asyncio, json, pathlib, sys, time, re
from playwright.async_api import async_playwright
ROOT=pathlib.Path(r'C:\Users\WINDOWS\pokecatch-gemini-handoff\v042')
PROF=ROOT/('pw-prof-eng-'+str(time.time_ns()))
SAVE=(ROOT/'save'/'save-real.json').read_text(encoding='utf-8')
JS=(ROOT/sys.argv[1]).read_text(encoding='utf-8')
ARG=json.loads(pathlib.Path(sys.argv[2]).read_text(encoding='utf-8')) if len(sys.argv)>2 else {}
OUT=ROOT/sys.argv[3] if len(sys.argv)>3 else None
async def main():
    async with async_playwright() as p:
        ctx=await p.chromium.launch_persistent_context(str(PROF), headless=True, timeout=60000)
        page=await ctx.new_page()
        async def handle(route):
            resp=await route.fetch(); body=await resp.text()
            if 'a.TabLock=function(){' in body: body=body.replace('a.TabLock=function(){','globalThis.__PCA=a;a.TabLock=function(){',1)
            await route.fulfill(response=resp, body=body)
        await page.route(re.compile(r'.*/app[^/]*\.js(\?.*)?$'), handle)
        await page.goto('https://pokecatch-online.app/', wait_until='domcontentloaded', timeout=60000)
        await page.evaluate('(s)=>localStorage.setItem("gachamon-save-v1", s)', SAVE)
        await page.reload(wait_until='domcontentloaded')
        await page.wait_for_timeout(9000)
        out=await page.evaluate(JS, ARG)
        s=json.dumps(out, ensure_ascii=False)
        if OUT: OUT.write_text(s,encoding='utf-8')
        print(s[:6000])
        await ctx.close()
asyncio.run(main())


