'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict'),pw=require(process.env.PCP_PLAYWRIGHT||'playwright');
global.self=global;
for(const f of ['core','calc','bloc','cf','graduation403','grad-view403','endgame-view565'])require('../chrome/'+f+'.js');
const D={};
for(const n of ['species','bloc','evo','moves','live','taste','xp','shortlist403','whole403','boss','ug','endgame565'])D[n]=require('../chrome/data/'+n+'.json');
PCC.setData(D);PCB.set(D.bloc);PCB.setMoves(D.moves);PCF.set(D.bloc,D.moves,D.species,D.evo);

const snap={
  seed:{id:123,since:456},
  program8:{day:PCP.ugDate(),candy:'ghost',bloc:{boss:71}},
  items:{'taste-dry':40,'taste-spicy':10,'mystery-candy':5},
  mons:[
    {u:'m-yv',i:717,s:1,l:100,r:5,w:'box',td:1,taste:{h:'atk',up:{def:9.0377},sw:{},n:0}},
    {u:'m-ray',i:384,s:1,l:100,r:5,w:'box',td:2,taste:{h:'spa',up:{def:9.0377},sw:{},n:0}},
    {u:'m-dialga',i:483,s:1,l:100,r:5,w:'box',td:1,taste:{h:'atk',up:{spa:25},sw:{},n:25}},
    {u:'m-gir',i:48701,s:1,l:100,r:5,w:'box',td:3,taste:{h:'atk',up:{spa:25},sw:{},n:25}},
    {u:'m-hooh',i:250,s:1,l:88,r:4,w:'box',td:1,taste:{h:'spa',up:{def:9.0377},sw:{},n:0}}
  ]
};
const slimD={species:D.species,whole403:D.whole403,live:D.live,endgame565:D.endgame565};

(async()=>{
  for(const engine of ['chromium','firefox']){
    const browser=await pw[engine].launch({headless:true});
    try{
      const page=await browser.newPage();
      await page.route('**/*',r=>r.abort());
      await page.addScriptTag({path:'chrome/core.js'});
      await page.addScriptTag({path:'chrome/calc.js'});
      await page.addScriptTag({path:'chrome/endgame-view565.js'});
      for(const [width,height] of [[390,844],[820,1180],[1280,800]]){
        await page.setViewportSize({width,height});
        await page.evaluate(({snap,D})=>{
          document.body.style.cssText='margin:0;padding:8px;background:#0b1524;color:#eef5ff;font-family:system-ui';
          document.body.replaceChildren();
          const host=document.body.appendChild(document.createElement('section'));
          PCEndgameView565.render(host,snap,D,{jump(){}});
        },{snap,D:slimD});
        const today=await page.locator('section').innerText();
        assert.match(today,/下一步推荐练|今天先练谁/);
        assert.equal(await page.locator('[data-core-row565]').count(),0);
        await page.getByRole('button',{name:/待练优先/}).click();
        const text=await page.locator('section').innerText();
        assert.match(text,/全游戏终极毕业进度/);
        assert.match(text,/2 \/ \d+ 只已毕业/);
        assert.match(text,/下一步推荐练|今天先练谁/);
        assert.match(text,/异色 伊裴尔塔尔/);
        assert.match(text,/已满级满阶 · (?:缺吃)?蓝·涩×25/);
        assert.match(text,/88级4阶 · 升到 5 阶、练到 100 级、红·辣×25/);
        const overflow1=await page.locator('section').evaluate(el=>el.scrollWidth>el.clientWidth+1);
        assert.equal(overflow1,false,'no overflow on todo view at '+width+'x'+height);
        if(process.env.PCP_SHOTS&&engine==='chromium'&&width===390){
          await page.locator('section').screenshot({path:process.env.PCP_SHOTS+'/endgame565-todo-390.png'});
        }
        // Switch to "各玩法最强队"
        await page.getByRole('button',{name:/各玩法最强队/}).click();
        const tText=await page.locator('section').innerText();
        assert.match(tText,/⭐ 今天 · 幽灵系糖厂/);
        assert.match(tText,/18系\(6人\)/);
        const overflow2=await page.locator('section').evaluate(el=>el.scrollWidth>el.clientWidth+1);
        assert.equal(overflow2,false,'no overflow on teams view at '+width+'x'+height);
        if(process.env.PCP_SHOTS&&engine==='chromium'&&width===390){
          await page.locator('section').screenshot({path:process.env.PCP_SHOTS+'/endgame565-teams-390.png'});
        }
        await page.getByRole('button',{name:'收起列表'}).click();
        console.log('ENDGAME UI PASS',engine,width+'x'+height);
      }
    }finally{await browser.close()}
  }
})().catch(e=>{console.error(e);process.exitCode=1});
