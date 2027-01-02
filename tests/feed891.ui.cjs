'use strict';
// Use the offline native fixture. Switch settings immediately before the first
// profile read so its synchronous result precedes the worker acknowledgment.
const fs=require('node:fs'),assert=require('node:assert/strict'),run=require('./candy514.ui.cjs');
const src=fs.readFileSync('chrome/game.js','utf8');
const content=src.replace('function profileSnapshot185(view){',`$&
  if(view.rare&&!window.switched891){
    window.switched891=true;
    const g=real440.Game;
    if(mode891==='switch')g.S.trainer.id=891;
    g.S.candyRare=false;
    g.save();
  }`).replace('view.initial185=PCP.slim(JSON.parse(raw),{})',
   "$&;if(view.rare)window.cold891={native:view.initial185.candyRare,old:saveObject?.candyRare}");
const sel='[data-pcp=feed514] input',action='[data-pcp=feed503]';
async function scenario(mode){
  await run('full',{
    content,prepareArg:mode,
    prepare(mode){window.mode891=mode},
    async probe(page){
      const rare=page.locator(sel),press=page.locator(action);
      await page.waitForSelector(action+':enabled');
      assert.deepEqual(await page.evaluate(()=>window.cold891),{native:false,old:true});
      assert.equal(await rare.isChecked(),false);
      const set=flag=>page.evaluate(flag=>{
        const k='pcpFeedRare514-'+PCP.ugOwner({seed:real440.Game.S.trainer});
        return browser.storage.local.set({[k]:flag});
      },flag);
      const native=async flag=>{
        await page.evaluate(flag=>{
          real440.Game.S.candyRare=flag;real440.Game.save();
        },flag);
        await page.waitForFunction(flag=>__pcpFastSave(['candyRare'])?.candyRare===flag,flag,{timeout:8000});
      };
      if(mode==='follow'){
        await native(true);
        await page.waitForSelector(sel+':checked');
        await native(false);
        await page.waitForSelector(sel+':not(:checked)');
      }
      if(mode==='explicit'||mode==='clear'){
        await set(true);
        await page.waitForSelector(sel+':checked');
        await native(true);
        await native(false);
        assert.equal(await rare.isChecked(),true);
        if(mode==='clear'){
          await set(undefined);
          await page.waitForSelector(sel+':not(:checked)');
          await native(true);
          await page.waitForSelector(sel+':checked');
          await native(false);
          await page.waitForSelector(sel+':not(:checked)');
        }
      }
      if(mode==='manual')await rare.check();
      const use=mode==='explicit'||mode==='manual';
      assert.equal(await rare.isChecked(),use);
      await press.tap();
      await page.waitForFunction(({action,use})=>at440.length===(use?23:2)&&
        document.querySelector(action)?.textContent!=='取消喂糖',{action,use},{timeout:12000});
      const result=await page.evaluate(()=>[real440.Game.getMon(2).level,
        real440.Game.S.items['rare-candy'],at440.length,document.querySelector('[data-pcp=feed514]').innerText]);
      assert.deepEqual(result.slice(0,3),use?[100,4,23]:[79,25,2]);
      assert.doesNotMatch(result[3],/设置已变化|账号或存档已变化/);
      if(use){
        await page.waitForFunction(()=>document.querySelector('[data-pcp=feed503]:enabled')?.textContent==='升阶');
        // An unrelated battle card in the save cannot hide the real promotion.
        await page.evaluate(()=>{
          const key=real440.CONFIG.SAVE_KEY,plain=JSON.parse(localStorage.getItem(key));
          localStorage.setItem(key,JSON.stringify({testHistory891:{trainer:{id:50,since:0}},...plain}));
        });
        await press.tap();await page.waitForSelector('.rk-modal');
        assert.equal(await page.evaluate(()=>real440.Game.getMon(2).rank),3);
      }
      console.log('PASS',mode,...result.slice(0,3));
    }
  });
}
(async()=>{
  const args=process.argv.slice(3);
  for(const mode of args.length?args:['follow','switch','explicit','clear','manual'])await scenario(mode);
})().catch(e=>{console.error(e);process.exitCode=1});
