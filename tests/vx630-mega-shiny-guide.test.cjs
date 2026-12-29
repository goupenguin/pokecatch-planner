'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict'),path=require('node:path');
const root=path.join(__dirname,'../chrome');
const files=['combat-core569.js','core.js','calc.js','mega-shiny-guide630.js'];
global.window=global;global.self=global;
for(const f of files)require(path.join(root,f));
const D=Object.fromEntries('meta species boss bloc moves guides live mega ug xp taste wx'.split(' ').map(k=>[k,require(path.join(root,'data',k+'.json'))]));
const C=global.PCC,G=global.PCMegaShinyGuide630;
C.setData(D);
function save(l,r,late=false){
  const ids=late?Object.keys(D.species.sp).map(Number).filter(i=>D.bloc.sp[i]):[248,635,445,376,448,257,382,383,384,149,130,460,260,306,466,598,473,716,717,373,212,530,464,681,700,65,94,230,249,250,150,144,145,146,359,485,483,484,717,646,310,254,407,461,131,609,625,681,376,604];
  return {seed:{id:42,since:1000},story:{unlocked:101,badges:[]},travelTo:['johto','hoenn','sinnoh','unova','kalos'],elite:{150:{t:2}},items:{},under:{gems:{}},dexCaught:[150],dexShiny:late?ids:[],
    mons:ids.map((i,j)=>({i,u:'m'+j,l,r,x:0,w:'box',s:1,b:[],td:0,taste:{h:D.taste.by[i]?.up==='spa'?'atk':'spa',up:late?{[D.taste.by[i]?.up||'atk']:25}:{}}}))};
}
assert.deepEqual(G.IDS,[71501,71502,73801,73811,73821,73831,73841,77191]);
assert.ok(!fs.readFileSync(path.join(root,files.at(-1)),'utf8').includes('\r'));
assert.deepEqual(G.tastes,{atk:['taste-spicy','红·辣（物攻）'],spa:['taste-dry','蓝·涩（特攻）'],spd:['taste-bitter','绿·苦（特防）'],def:['taste-sour','黄·酸（防御）'],spe:['taste-sweet','粉·甜（速度）']});
const mid=save(95,3),late=save(100,5,true);
for(const s of [mid,late]){
  C.ensureTiers(s);
  const before=JSON.stringify(s),key=C.tierKey();
  let cold=0,warm=0;
  for(const id of G.IDS){
    const t=performance.now(),p=G.analyze(id,s,D,C),ms=performance.now()-t;
    const start=performance.now(),q=G.analyze(id,s,D,C),hit=performance.now()-start;
    cold=Math.max(cold,ms);warm=Math.max(warm,hit);
    assert.equal(q,p);assert.ok(ms<500,id+' cold '+ms);assert.ok(hit<5,id+' warm '+hit);
    assert.equal(C.tierKey(),key);assert.equal(JSON.stringify(s),before);
    assert.equal(p.budgetTeam.length,6);assert.ok(C.teamLegal(p.budgetTeam,C.BOSSRULE.mega));
    assert.ok(p.budgetTeam.filter(m=>m.borrowed).length<=1);
    if(s===mid){
      assert.ok(p.baseWin<.35&&p.steps.length&&p.farm.length);
      assert.equal(p.steps.filter(x=>x.crossed).length,Number(p.reached));
      assert.ok(p.steps.every(x=>x.after>=x.before&&x.before<.6));
      if(p.reached)assert.ok(p.steps[p.budgetSteps-1].crossed);
      else assert.ok(p.missingMons.length);
      if([73831,73821].includes(id))console.log(id,JSON.stringify({base:p.baseWin,at:p.budgetSteps,win:p.budgetWin,final:p.finalWin,team:p.budgetTeam.map(m=>D.species.sp[m.i].n+(m.borrowed?'(借)':'')),cost:p.budgetCost}));
    }else assert.ok(p.baseWin>=.6&&!p.steps.length&&!p.farm.length);
    C.setBattleMode(id,5,true);
    assert.equal(C.bossWin(id,p.budgetTeam,C.shinyCtx(s),600).win,p.budgetWin);
    C.ensureTiers(s);
  }
  console.log('PASS',s===mid?'mid':'late','8 bosses, max cold/warm ms',cold.toFixed(2),warm.toFixed(2));
}
const sources=G.farming({'psychic:3':2,'taste-bitter':1,'mystery-candy':2,'exp-candy-big':1,'rare-candy':2},mid,D,C);
assert.ok(sources[0].first.includes('超梦 精英 III、IV'));
assert.ok(!G.firstClears('psychic:3',{elite:{150:{t:4}}},D,C).some(x=>x.startsWith('超梦 ')));
assert.ok(!G.firstClears('ghost:3',mid,D,C).some(x=>x.startsWith('骑拉帝纳 精英 I、')));
for(const text of ['地下通道','碎片','推币机','宝可方块','彩虹方块','糖果工厂','巨人洞窟'])assert.ok(JSON.stringify(sources).includes(text));
const temp=save(95,3);C.ensureTiers(temp);C.setBattleMode(150,4,false);
const prev=C.tierKey(),original=C.bossWin;
try{
  C.bossWin=()=>{throw Error('interrupted')};
  assert.throws(()=>G.analyze(73831,temp,D,C),/interrupted/);
  assert.equal(C.tierKey(),prev);
}finally{C.bossWin=original;C.ensureTiers(temp)}
const old=G.analyze(73831,temp,D,C);
assert.equal(old.budgetCost['water:3'],9);
// Same mid-game team. Daily friendship multipliers do not apply to this fight.
const legacy=G.analyze(73831,{...temp,legacyBoss677:true},D,C);
assert.equal(legacy.budgetCost['rare-candy'],292);
assert.equal(old.budgetCost['rare-candy'],325);
assert.equal(old.reached,false);
assert.equal(old.budgetWin,164/600);
assert.equal(old.budgetCost['rare-candy'],old.steps.slice(0,old.budgetSteps).flatMap(x=>x.items).filter(x=>x.key==='rare-candy').reduce((n,x)=>n+x.n,0));
assert.ok(old.budgetTeam.some(m=>m.borrowed&&m.statMult===1&&m.sb===20));
const withStock=save(95,3);
withStock.under.gems={'water:3':9};
const funded=G.analyze(73831,withStock,D,C);
assert.ok(!funded.farm.some(x=>x.key==='water:3'));
const actual=G.analyze(73831,temp,D,C,{friendCards:[{i:693,l:100,r:5,s:1,bonus:15,sb:18,taste:{h:'atk',up:{spa:25}}}]});
assert.ok(actual.budgetTeam.some(m=>m.borrowed&&m.i===693&&m.sb===18&&!m.example));
temp.items['rare-candy']=999;
const updated=G.analyze(73831,temp,D,C);
assert.notEqual(old,updated);assert.ok(!updated.farm.some(x=>x.key==='rare-candy'));
console.log('PASS taste, first clears, farming, cache invalidation, exception restoration');
async function ui(){
  const play=require(process.env.PCP_PLAYWRIGHT||'playwright');
  for(const engine of [play.chromium,play.firefox]){
    const browser=await engine.launch();
    try{
      const page=await browser.newPage(),errors=[];
      page.on('pageerror',e=>errors.push(e.message));
      await page.route('https://**/*',r=>r.abort());
      await page.setContent('<!doctype html><meta charset="utf-8"><div id="guide"></div>');
      await page.addStyleTag({path:path.join(root,'style.css')});
      for(const file of files)await page.addScriptTag({path:path.join(root,file)});
      await page.evaluate(({s,D})=>{
        PCC.setData(D);PCC.ensureTiers(s);
        PCMegaShinyGuide630.render(document.querySelector('#guide'),s,D,PCC,{onOpenCalc:(id,t)=>window.opened=[id,t.length]});
      },{s:mid,D});
      for(const [width,height] of [[320,720],[390,844],[820,1180],[1280,800]]){
        await page.setViewportSize({width,height});
        for(const id of [73821,73831]){
          await page.locator('[data-msg630="'+id+'"]').click({timeout:4000});
          await page.locator('.msg630-calc').click({timeout:4000});
          assert.deepEqual(await page.evaluate(()=>window.opened),[id,6]);
          const bad=await page.evaluate(()=>[document.documentElement.scrollWidth>innerWidth,...Array.from(document.querySelectorAll('#guide button,#guide summary')).filter(b=>b.offsetHeight&&(b.offsetHeight<40||b.offsetWidth<40||b.getBoundingClientRect().right>innerWidth)).map(b=>b.textContent)]);
          assert.deepEqual(bad,[false]);
        }
        await page.evaluate(()=>scrollTo(0,0));
        assert.ok((await page.screenshot()).length>1000);
      }
      assert.deepEqual(errors,[]);
      console.log('PASS',engine.name(),'320/390/820/1280, chips, calculator, touch, overflow, page errors');
    }finally{await browser.close()}
  }
}
ui().catch(e=>{console.error(e);process.exitCode=1});
