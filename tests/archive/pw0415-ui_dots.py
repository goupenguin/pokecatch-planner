exec(open(r'C:\Users\WINDOWS\pokecatch-gemini-handoff\v042\tmp0415\h.py',encoding='utf-8').read())

RES=[]
def chk(name, ok, info=''):
    RES.append((name,bool(ok))); print(('PASS ' if ok else 'FAIL ')+name, info)
async def main():
    async with async_playwright() as p:
        ctx,page=await launch(p)
        tap=lambda sel,n=0: page.locator(sel).nth(n).tap(timeout=6000)
        s=await show(page,'start')
        chk('HUD visible at start', s['hud']=='flex')
        # ---- clock sizes
        modes=[s['hudMode']]
        for i in range(4):
            await tap('[data-pcp=minbar] [data-pcp=clock]'); await page.wait_for_timeout(900)
            st=await show(page,'clock tap %d'%(i+1)); modes.append(st['hudMode'])
        chk('clock cycles small/medium/large', len(set(modes[:4]))==3 and modes[0]==modes[3] and modes[1]==modes[4], modes)
        # ---- open panel
        await tap('button[data-pcp=btn]'); await page.wait_for_timeout(2500)
        s=await show(page,'opened'); chk('panel opens via 规划 button', s['panel'] and s['fbar'])
        # ---- red
        await tap('[data-pcp=tl]',0); await page.wait_for_timeout(2000)
        s=await show(page,'after red'); chk('red closes panel and stays closed', (not s['panel']) and (not s['fbar']))
        chk('after red a way to reopen exists (HUD or 规划 button)', s['hud']=='flex' or s['btn']=='block', s)
        await tap('button[data-pcp=btn]'); await page.wait_for_timeout(2500)
        s=await show(page,'reopen'); chk('reopen via 规划 button after red', s['panel'] and s['fbar'])
        # ---- yellow
        await tap('[data-pcp=tl]',1); await page.wait_for_timeout(2000)
        s=await show(page,'after yellow'); chk('yellow collapses to HUD and stays collapsed', (not s['panel']) and (not s['fbar']) and s['hud']=='flex', s)
        await tap('[data-pcp=minbar]'); await page.wait_for_timeout(2500)
        s=await show(page,'hud tap'); chk('tap HUD reexpands panel', s['panel'] and s['fbar'])
        # ---- green
        r0=s['fbarRect']
        await tap('[data-pcp=tl]',2); await page.wait_for_timeout(1500)
        s=await show(page,'after green'); chk('green toggles to full width', s['panel'] and s['fbarRect'][0]==0 and s['fbarRect'][2]>=390, s['fbarRect'])
        await tap('[data-pcp=tl]',2); await page.wait_for_timeout(1500)
        s=await show(page,'after green2'); chk('green toggles back to floating window', s['panel'] and s['fbarRect'][2]<395 and s['fbarRect'][0]>0, s['fbarRect'])
        # red again then HUD-level check via desktop-like mouse click
        await page.mouse.click(58,s['fbarRect'][1]+17); await page.wait_for_timeout(2000)
        s=await show(page,'mouse red? (x=58 is yellow)'); chk('mouse click on yellow collapses', (not s['panel']) and s['hud']=='flex', s)
        print('errors', page.errs[:10])
        await ctx.close()
    bad=[n for n,o in RES if not o]; print('SUMMARY', len(RES)-len(bad),'pass',len(bad),'fail',bad)
asyncio.run(main())
