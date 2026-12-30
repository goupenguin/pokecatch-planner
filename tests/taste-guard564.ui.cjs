'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict'),pw=require(process.env.PCP_PLAYWRIGHT||'playwright');
global.self=global;
for(const f of ['core','calc','bloc','cf','graduation403','grad-view403'])require('../chrome/'+f+'.js');
const D={};
for(const n of ['species','bloc','evo','moves','live','taste','xp','shortlist403','whole403','boss','ug'])D[n]=require('../chrome/data/'+n+'.json');
PCC.setData(D);PCB.set(D.bloc);PCB.setMoves(D.moves);PCF.set(D.bloc,D.moves,D.species,D.evo);

const baseTeam=[48701,717,382,483,589,250].map(i=>({i,u:'u'+i,l:100,r:5,w:'box',s:1}));
const nowCandy={n:12,gate:90,cap:120,team:baseTeam,score:89.33,got:0,rb:0,
  pay:{'exp-candy-xl':51,'exp-candy-big':104.75,'rare-candy':27.08},reward:100,hits:5};
const giratinaRow={
  i:48701,s:1,key:'48701:1',keys:['48701:1'],can:true,ready:false,modeled:false,paid:true,improves:true,
  now:{...baseTeam[0],l:100,r:5},plus:'atk',minus:'spa',level:0,h:'atk',
  otherTaste:{k:'spa',v:25,full:true},rewash:true,
  input:{'taste-spicy':25,'mystery-candy':3},
  baseline:nowCandy,
  after:{...nowCandy,score:91.17,gain:1.84,hits:8,reward:105,improves:true,
    pay:{'exp-candy-xl':51,'exp-candy-big':110,'rare-candy':28.33},
    delta:{'exp-candy-xl':0,'exp-candy-big':5.25,'rare-candy':1.25}}
};
const yveltalRow={
  i:717,s:1,key:'717:1',keys:['717:1'],can:true,ready:false,modeled:false,paid:true,improves:true,
  now:{...baseTeam[1],l:100,r:5},plus:'spa',minus:'atk',level:0,h:'atk',
  otherTaste:null,rewash:false,
  input:{'taste-dry':25},
  baseline:nowCandy,
  after:{...nowCandy,score:90.67,gain:1.34,hits:7,reward:103,improves:true,
    pay:{'exp-candy-xl':51,'exp-candy-big':108.25,'rare-candy':27.91},
    delta:{'exp-candy-xl':0,'exp-candy-big':3.5,'rare-candy':0.83}}
};
const job={kind:'candy',day:'2026-12-26',arg:'ghost',taste:'atk',used:0,left:2,
  snap:{seed:{id:1,since:2},mons:baseTeam,items:{'taste-dry':40,'taste-spicy':0,'mystery-candy':6},under:{gems:{}}}};
const res={kind:'candy',left:2,gate:90,now:nowCandy,rows:[giratinaRow,yveltalRow],joint:[],sources:[],reference:null};
const accurate={n:12,gate:90,focus453:['717:1'],rows:[nowCandy,
  {...giratinaRow.after,keys:['48701:1']},
  {...yveltalRow.after,keys:['717:1']}
]};
const names=Object.fromEntries(baseTeam.map(m=>[m.i,D.species.sp[m.i].n]));

(async()=>{
  for(const engine of ['chromium','firefox']){
    const browser=await pw[engine].launch({headless:true});
    try{
      const page=await browser.newPage();
      await page.route('**/*',r=>r.abort());
      for(const f of ['core','calc','bloc','cf','graduation403'])await page.addScriptTag({path:'chrome/'+f+'.js'});
      await page.addScriptTag({content:fs.readFileSync('chrome/grad-view403.js','utf8').replace('G.PCGraduateView={','G.PCGraduateView={screen,')});
      for(const [width,height] of [[390,844],[820,1180],[1280,800]]){
        await page.setViewportSize({width,height});
        await page.evaluate(({res,job,accurate,names})=>{
          document.body.replaceChildren();
          const host=document.body.appendChild(document.createElement('main'));
          host.style.maxWidth='100%';
          PCGraduateView.screen(host,res,job,{name:i=>names[i]||('#'+i),picks:new Set(),accurate,pending:false,showExact(){}});
        },{res,job,accurate,names});
        const text=await page.locator('main').innerText();
        assert.match(text,/练满（100 级 5 阶 \+ 口味 25）/);
        assert.match(text,/今天练 ✨伊裴尔塔尔/);
        assert.doesNotMatch(text,/今天练 ✨骑拉帝纳/);
        assert.match(text,/差什么：已满级满阶 · 缺吃蓝·涩×25/);
        assert.match(text,/已保原口味不重洗：✨骑拉帝纳 \(起源形态\)（蓝·涩已满）/);
        assert.equal(await page.locator('[data-rank419]').count(),1,'only safe upgrade enters ranked top list');
        const deficitText=await page.locator('[data-rank419="1"] [data-deficit564]').innerText();
        assert.equal(deficitText,'已满级满阶 · 缺吃蓝·涩×25');
        await page.locator('[data-more419]').click();
        const restRow=page.locator('[data-row403="48701:1"]');
        assert.match(await restRow.locator('[data-deficit564]').innerText(),/已有蓝·涩满 · 改红·辣会洗原口味（不建议）/);
        await restRow.locator('summary').click();
        await restRow.getByText(/已有 蓝·涩 25（已喂满），改 红·辣 会清空原口味/).waitFor({timeout:2500});
        const overflow=await page.locator('main').evaluate(el=>el.scrollWidth>el.clientWidth+1);
        assert.equal(overflow,false,'no horizontal overflow at '+width+'x'+height);
        if(process.env.PCP_SHOTS)await page.locator('main').screenshot({path:process.env.PCP_SHOTS+'/taste-guard564-'+engine+'-'+width+'x'+height+'.png'});
        console.log('UI PASS',engine,width+'x'+height);
      }
    }finally{await browser.close()}
  }
})().catch(e=>{console.error(e);process.exitCode=1});
