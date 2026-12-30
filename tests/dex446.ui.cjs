'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict'),pw=require(process.env.PCP_PLAYWRIGHT||'playwright');
global.self=global;
for(const f of ['core','calc','bloc','cf','graduation403'])require('../chrome/'+f+'.js');
const D={};
for(const n of ['species','bloc','evo','moves','live','taste','xp','shortlist403','whole403','boss','ug'])D[n]=require('../chrome/data/'+n+'.json');
PCC.setData(D);PCB.set(D.bloc);PCB.setMoves(D.moves);PCF.set(D.bloc,D.moves,D.species,D.evo);
const official=process.env.GAME446&&fs.readFileSync(process.env.GAME446,'utf8');
for(const [i,form] of [[711,'average'],[71101,'small'],[71102,'large'],[71103,'super']]){
  const from=i===711?710:i-100;
  assert(D.whole403.mons[i].src.endsWith(String(from)));
  assert.match(D.whole403.mons[from].where,/卡洛斯第9章/);
  if(official){
    assert(official.includes('gourgeist-'+form));
    assert(official.includes((i===711?'710:[':'egg:'+from+',evo:[')+'{to:'+i+',item:"link-cable"}]'));
  }
}
const mons=[483,716,64601,486,382,471,365,144,638,639,640,647,68,620,534,448,539,214,297,257,286,73821].flatMap(i=>[0,1].map(s=>({u:'unit-'+i+'-'+s,i,s,l:95,r:4,w:'box',taste:{n:3,h:'atk',up:{spa:3},sw:{}}})));
mons.push({i:71101,u:'small',s:1,l:56,r:1,w:'box'},{i:711,u:'medium',s:0,l:65,r:2,w:'box'});
const snap={seed:{id:1,since:2},mons,dexShiny:[],dexCaught:[],autoSwitch:true,story:{chapter:100,unlocked:101,badges:['Maître Hoenn','Maître Kalos']},items:{},under:{gems:{}},eventTeams:{}};
const cases=['bloc','candy'].map(kind=>{
  const job={kind,day:PCP.ugDate(),arg:kind==='bloc'?217:'water',boss:217,taste:'atk',used:0,left:2,snap};
  const res=PCGraduate[kind](job,D);
  console.log(kind,res.simulations,res.reference.team.map(PCGraduate.key));
  for(const m of res.reference.team)assert(res.sources.find(x=>x.key===PCGraduate.key(m))?.where);
  return {job,res,names:Object.fromEntries([...res.now.team,...res.reference.team,{i:217}].map(m=>[m.i,D.species.sp[m.i].n]))};
});
(async()=>{
  for(const engine of ['chromium','firefox']){
    const browser=await pw[engine].launch({headless:true});
    try{
      const page=await browser.newPage();
      await page.route('**/*',r=>r.abort());
      // The browser side of the graduation panel also reads PCF.reason654.
      for(const file of ['core','combat-core569','cf'])await page.addScriptTag({path:'chrome/'+file+'.js'});
      await page.addScriptTag({content:fs.readFileSync('chrome/grad-view403.js','utf8').replace('G.PCGraduateView={','G.PCGraduateView={screen,')});
      for(const width of [320,390,768,820,1280])for(const item of cases){
        await page.setViewportSize({width,height:width===390?844:width===820?1180:800});
        await page.evaluate(({res,job,names})=>{
          document.body.replaceChildren();
          const accurate=res.kind==='candy'?{n:12,rows:[res.now],gate:res.gate}:null;
          PCGraduateView.screen(document.body.appendChild(document.createElement('main')),res,job,{name:i=>names[i],picks:new Set(),accurate,pending:true});
        },item);
        const panel=page.locator('[data-dex446]');
        assert.equal(await panel.locator('[data-ref446]').count(),0);
        await panel.locator(':scope > summary').click();
        await panel.locator('[data-sizes446] summary').click();
        await panel.getByText(/小尺寸 · 普通 未持有/).first().waitFor({timeout:2500});
        const text=await panel.innerText();
        assert.match(text,/中尺寸 · 普通 65 级 · 2 阶/);
        assert.match(text,/小尺寸 · 普通 未持有 \/ 异色 56 级 · 1 阶/);
        assert.match(text,/特大尺寸 · 普通 未持有/);
        assert.doesNotMatch(text,/undefined|满配入选/);
        if(item.res.kind==='candy')assert.match(text,/糖厂仅初筛/);
        const rows=panel.locator('[data-ref446]');
        assert.deepEqual(await rows.evaluateAll(xs=>xs.map(x=>x.dataset.ref446)),item.res.reference.team.map(PCGraduate.key));
        for(const row of await rows.all()){
          const k=await row.getAttribute('data-ref446'),x=item.res.sources.find(x=>x.key===k);
          const line=await row.innerText();
          assert(line.includes(x.where));
          assert(line.includes(x.now?'持有 · 95 级 · 4 阶':'未持有'));
        }
        assert(await panel.evaluate(el=>el.scrollWidth<=el.clientWidth+1));
        if(process.env.PCP_SHOTS)await panel.screenshot({path:process.env.PCP_SHOTS+'/dex-'+engine+width+item.res.kind+'.png'});
        console.log(engine,width,item.res.kind,'ok');
      }
    }finally{await browser.close()}
  }
})().catch(e=>{console.error(e);process.exitCode=1});
