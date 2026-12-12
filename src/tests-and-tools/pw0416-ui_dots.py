
exec(open(r'C:\Users\WINDOWS\pokecatch-gemini-handoff\v042\tmp0416\h.py',encoding='utf-8').read())
RES=[]
def chk(name, ok, info=''):
    RES.append((name,bool(ok))); print(('PASS ' if ok else 'FAIL ')+name, info)
async def main():
    async with async_playwright() as p:
        ctx,page=await launch(p)
        print('ver', await page.evaluate("()=>document.documentElement.innerHTML.includes('data-pcp')"))
        tap=lambda sel,n=0: page.locator(sel).nth(n).tap(timeout=6000)
        async def openp():
            await tap('button[data-pcp=btn]'); await page.wait_for_timeout(2500)
        for rnd in range(3):
            await openp(); s=await show(page,'opened'); chk('panel opens %d'%rnd, s['panel'] and s['fbar'])
            await tap('[data-pcp=tl]',0); await page.wait_for_timeout(2200)
            s=await show(page,'after red'); chk('red: panel closed, stays closed, HUD mini %d'%rnd, (not s['panel']) and (not s['fbar']) and 'mini' in (s['hudClass'] or ''), s['hudClass'])
            await openp(); s=await show(page,'reopen'); chk('reopen after red %d'%rnd, s['panel'])
            await tap('[data-pcp=tl]',1); await page.wait_for_timeout(2200)
            s=await show(page,'after yellow'); chk('yellow: HUD bar (not mini), panel closed %d'%rnd, (not s['panel']) and s['hud']=='flex' and 'mini' not in (s['hudClass'] or ''), s['hudClass'])
        # pointer-only (no click event) like Firefox Android dropping click
        await openp()
        await page.evaluate("()=>{const b=document.querySelectorAll('[data-pcp=tl]')[0];const o={pointerType:'touch',bubbles:true,cancelable:true,isPrimary:true,pointerId:7};b.dispatchEvent(new PointerEvent('pointerdown',o));b.dispatchEvent(new PointerEvent('pointerup',o))}")
        await page.wait_for_timeout(1500); s=await show(page,'red pointer-only'); chk('red works without click event', not s['panel'] and 'mini' in (s['hudClass'] or ''))
        await openp()
        await page.evaluate("()=>{const b=document.querySelectorAll('[data-pcp=tl]')[1];b.dispatchEvent(new TouchEvent('touchend',{bubbles:true,cancelable:true}))}")
        await page.wait_for_timeout(1500); s=await show(page,'yellow touchend-only'); chk('yellow works with touchend only', not s['panel'] and s['hud']=='flex' and 'mini' not in (s['hudClass'] or ''))
        # ghost click right after red at the same place must not reopen
        await openp(); r=s=await show(page,'pre-ghost')
        x=s['fbarRect'][0]+15; y=s['fbarRect'][1]+17
        await page.touchscreen.tap(x,y); await page.wait_for_timeout(300); await page.mouse.click(x,y); await page.wait_for_timeout(1500)
        s=await show(page,'after red + ghost click'); chk('ghost click after red does not reopen', not s['panel'])
        # green
        await openp(); s=await show(page,'g0'); r0=s['fbarRect']
        await tap('[data-pcp=tl]',2); await page.wait_for_timeout(1500); s=await show(page,'green1'); g1=s['fbarRect']
        await tap('[data-pcp=tl]',2); await page.wait_for_timeout(1500); s=await show(page,'green2'); g2=s['fbarRect']
        chk('green toggles size and back', s['panel'] and g1!=r0 and g2==r0, [r0,g1,g2])
        # mini -> tap -> HUD -> tap -> panel
        await tap('[data-pcp=tl]',0); await page.wait_for_timeout(1600)
        await tap('[data-pcp=minbar]'); await page.wait_for_timeout(1500); s=await show(page,'mini tapped'); chk('tap mini -> HUD', 'mini' not in (s['hudClass'] or '') and not s['panel'])
        print('errors', page.errs[:10])
        await page.screenshot(path=str(ROOT/'pw-0416-end.png'))
        await ctx.close()
    bad=[n for n,o in RES if not o]; print('SUMMARY', len(RES)-len(bad),'pass',len(bad),'fail',bad)
asyncio.run(main())

