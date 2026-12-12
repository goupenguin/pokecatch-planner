exec(open(r'C:\Users\WINDOWS\pokecatch-gemini-handoff\v042\tmp0415\h.py',encoding='utf-8').read())
exec(open(r'C:\Users\WINDOWS\pokecatch-gemini-handoff\v042\tmp0415\lakefn.py',encoding='utf-8').read())

async def main():
    async with async_playwright() as p:
        ctx,page=await launch(p, lake_save())
        for i in range(6):
            await page.wait_for_timeout(4000)
            h=await page.evaluate(HUDJS)
            rows=[r for r in h['rows'] if '超级石' in r or '进化石' in r or '石' in r and '正在刷' in r or '赫拉克罗斯' in r]
            print(i*4+4,'s', rows)
        print(json.dumps(await page.evaluate(HUDJS),ensure_ascii=False)[:1500])
        await ctx.close()
asyncio.run(main())
