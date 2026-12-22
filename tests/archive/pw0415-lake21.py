exec(open(r'C:\Users\WINDOWS\pokecatch-gemini-handoff\v042\tmp0415\h.py',encoding='utf-8').read())
exec(open(r'C:\Users\WINDOWS\pokecatch-gemini-handoff\v042\tmp0415\lakefn.py',encoding='utf-8').read())

async def main():
    async with async_playwright() as p:
        ctx,page=await launch(p, lake_save(node=0))
        await enter(page)
        FT='()=>{const f=document.querySelector("[data-pcp=foot]");return f&&f.innerText.replace(/\\s+/g," ").slice(0,80)}'
        await page.locator('button.pcp-go').tap(timeout=6000)
        for i in range(14):
            await page.wait_for_timeout(5000)
            sj=await page.evaluate(SJ)
            print((i+1)*5,'s', await page.evaluate(FT), sj[:2], len(sj[3])//2)
        await ctx.close()
asyncio.run(main())
