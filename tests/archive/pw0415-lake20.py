exec(open(r'C:\Users\WINDOWS\pokecatch-gemini-handoff\v042\tmp0415\h.py',encoding='utf-8').read())
exec(open(r'C:\Users\WINDOWS\pokecatch-gemini-handoff\v042\tmp0415\lakefn.py',encoding='utf-8').read())

async def main():
    async with async_playwright() as p:
        ctx,page=await launch(p, lake_save(node=3))
        await enter(page)
        print('active', await page.evaluate('()=>[...document.querySelectorAll(".screen.active")].map(x=>x.id)'), 'before', await page.evaluate(SJ))
        await page.locator('button.pcp-rst').tap(timeout=6000)
        for i in range(12):
            await page.wait_for_timeout(900)
            print(i, await page.evaluate(TT), await page.evaluate(SJ))
        await ctx.close()
asyncio.run(main())
