const {firefox}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs');
(async()=>{
 const b=await firefox.launch();
 try{
  const p=await b.newPage({viewport:{width:320,height:700}});
  await p.setContent('<main id="host"></main>');
  await p.evaluate(()=>{
   window.PCP={ugDate:()=>'2026-12-19',ugOwner:s=>s.seed.id,eventDaily:()=>({left:1,used:0})};
   window.PCT={weekKey:()=>'2026-12-14',signature:s=>s.mons.map(m=>m.u+':'+m.l).join(','),ZH:{}};
   window.s={seed:{id:1},lastTick:Date.parse('2026-12-19'),tower:{runFloor:195,bestWeek:'2026-12-14',bestFloor:194},mons:[
    {u:1,i:445,l:95,r:3,w:'box',s:true},{u:2,i:382,l:90,r:4,w:'box'}]};
   window.responses=0;window.jobs=[];
   window.fixture={kind:'tower',base:{values:[196,198,200],mean:198,pay:{}},record:194,paid:194,next:{f:200,n:3,before:1,extra:{}},
      rows:[{u:1,hits:2,mean:200,gain:2,need:9,delta:{},score:1},{u:2,hits:1,mean:199,gain:1,need:5,delta:{},score:1}],
      path174:[{u:1,hits:2,mean:200,gain:2},{u:2,hits:3,mean:203,gain:3}],done174:true,checked:2,total:30,
      rotation:{roster:[1,2],eligible:2,entered:[[1,1],[2,1]]}};
   window.make=()=>({terminate(){},postMessage(job){window.jobs.push(job);setTimeout(()=>{window.responses++;this.onmessage({data:{t:'done',res:structuredClone(fixture)}})},5)}});
  });
  await p.addScriptTag({content:fs.readFileSync('chrome/view140.js','utf8')});
  await p.evaluate(()=>{
   const job=PCInvestView.request('tower',s,{});
   if(typeof job==='string'||!job.goalFirst215)throw Error('active tower blocked');
   if(typeof PCInvestView.request('candy',{...s,candy:{run:true}},{} )!=='string')throw Error('factory guard lost');
   window.ctl=PCInvestView.controller(make,'data/',i=>({445:'烈咬陆鲨',382:'盖欧卡'}[i]||String(i)));
   ctl.mount(document.querySelector('main'),'tower',s,{},{});
  });
  await p.getByText('推荐先练 2 只 · 本批样本全部通过').waitFor();
  const panel=p.locator('[data-pcp=training140]');
  const txt=await panel.innerText();assert.match(txt,/冲击 200 层/);assert.match(txt,/烈咬陆鲨.*五阶 100 级/);assert.match(txt,/盖欧卡.*五阶 100 级/);
  assert.match(txt,/练后 3\/3 趟通过 200 层/);assert.match(txt,/不改变本轮/);
  assert(!txt.includes('首趟实际轮换'));assert(await panel.evaluate(el=>el.scrollWidth<=el.clientWidth+1));
  const before=await p.evaluate(()=>JSON.stringify(s));
  await p.evaluate(()=>ctl.mount(document.querySelector('main'),'tower',s,{},{}));
  assert.equal(await p.evaluate(()=>jobs.length),1);assert.equal(await p.evaluate(()=>JSON.stringify(s)),before);
  await panel.getByText('查看全部单练排名、收益及阵容').click();
  await panel.getByText('查看首趟实际轮换（模拟）').click();
  await panel.getByText('第 1 层上场 · ✨烈咬陆鲨').waitFor();
  await p.evaluate(()=>{fixture.base.values=[201,203,200];fixture.base.mean=201.33;fixture.next.before=3;fixture.path174=null;});
  await panel.getByText('按当前阵容重算').click();
  await panel.getByText(/建议先打，不必急着花糖/).waitFor();
  await p.evaluate(()=>{fixture.base.values=[196,198,200];fixture.base.mean=198;fixture.rows=[];fixture.next.before=1;fixture.checked=2;fixture.total=30});
  await panel.getByText('按当前阵容重算').click();
  await panel.getByText(/本批尚未找到有效培养对象/).waitFor();
  console.log('PASS active 195 floor, goal 200, visible names, tested joint route, no mutation, cache, diagnostics, empty and no-training states');
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
