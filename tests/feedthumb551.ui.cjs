'use strict';
// Offline native client. All inventory counts, trainers and teams are made
// in the fixture. Record successful deductions, not just requested clicks.
const assert=require('node:assert/strict');
process.env.ENGINE407=process.argv[3]||'chromium';
const run=require('./candy514.ui.cjs');
function prepare(kind){
 const a=real440,E=a.Game,s=E.S,m=E.getMon(2);
 const keys=['big','xl','m','s','rare'];
 const id=k=>k==='rare'?'rare-candy':'exp-candy-'+k;
 s.candyBig=kind==='largest';s.candyRare=kind!=='eighty';
 Object.assign(s.items,{'exp-candy-big':100,'exp-candy-xl':50,'exp-candy-m':70,'exp-candy-s':30,'rare-candy':15});
 const at=(l,rank,gap)=>{m.rank=rank;m.level=l;m.xp=gap?E.xpForNext(l,m)-gap:0};
 at(88,3,810000+202500*2+12150*3+811);
 if(kind==='zero'||kind==='one'||kind==='reset')at(kind==='one'?90:97,kind==='one'?1:0,1);
 if(kind==='tiny'||kind==='twin')at(88,3,1500);
 if(kind==='twin'){s.mons.push({...m,uid:22});s.team[2]=22}
 if(kind==='short'){at(88,3,12150+3*810);s.items['exp-candy-s']=1}
 if(kind==='eighty')at(5,3,0);
 if(kind==='rarechange')at(88,3,810000*3+202500);
 if(kind==='partial'){at(88,3,950000);s.items={'exp-candy-s':1,'exp-candy-xl':1,'exp-candy-big':0,'exp-candy-m':1,'rare-candy':50}}
 s.under.gems={[a.Underground.rankOf(m).key]:5};
 E.save();a.Screens.team.render();
 const use=E.useItem;window.taken551=[];
 E.useItem=(...args)=>{
   const prev=keys.map(k=>s.items[id(k)]||0);
   const ok=use(...args);
   if(ok){
     const changes=keys.filter((k,i)=>prev[i]-(s.items[id(k)]||0)===1);
     taken551.push([changes.join(','),m.level,m.xp]);
   }
   return ok;
 };
}
async function probe(p,b,k){
 const btn=p.locator('[data-pcp=feed503]'),head=p.locator('[data-pcp=candy-green]'),row=p.locator('[data-pcp=feed514]');
 const state=()=>p.evaluate(()=>({log:taken551,level:real440.Game.getMon(2).level,xp:real440.Game.getMon(2).xp,
  rare:real440.Game.S.items['rare-candy'],plans:window.plans||0,whole:work440.calls,
  originalBig:real440.Game.S.candyBig,other:real440.Game.getMon(22)?.level}));
 const book=await state();
 const low=['zero','one','reset'].includes(k);
 if(low){
   assert.equal(await head.textContent(),'红线不喂');
   assert.ok(await btn.isDisabled());assert.ok(await head.isEnabled());
   assert.doesNotMatch(await row.innerText(),/100 级/);
   const rect=await head.boundingBox();assert.ok(rect.width>40&&rect.height>=34&&rect.x+rect.width<=p.viewportSize().width);
   await head.tap();assert.equal(await head.textContent(),k==='one'?'黄线 91 级':'黄线 98 级');
   assert.equal((await state()).log.length,0);
   if(k==='reset'){
     await head.tap();assert.ok(await btn.isDisabled());await head.tap();
     await p.evaluate(()=>browser.storage.local.set({['pcpReserve429-'+PCP.ugOwner(PCP.slim(real440.Game.S,{}))]:2}));
     await p.waitForFunction(()=>document.querySelector('[data-pcp=candy-green]').textContent==='红线不喂');
     assert.ok(await btn.isDisabled());assert.equal((await state()).log.length,0);return;
   }
 }
 if(k==='eighty'){
   // Inject this illustrative line only in this test. Production keeps
   // the six established red/yellow targets unchanged.
   await p.evaluate(()=>{PCC.RED[3]=80;window.dispatchEvent(new Event('pcp-candy-settings'))});
   await p.waitForFunction(()=>document.querySelector('[data-pcp=candy-green]').textContent==='红线 80 级');
 }
 assert.ok(await btn.isEnabled(),await row.innerText());await btn.tap();
 if(k==='rarechange'){
   await p.waitForFunction(()=>taken551.length>=1);
   const before=await p.evaluate(async()=>{
     const n=taken551.length;
     await browser.storage.local.set({['pcpFeedRare514-'+PCP.ugOwner(PCP.slim(real440.Game.S,{}))]:false});
     return n;
   });
   await p.waitForTimeout(460);
   const cur=await state();
   assert.equal(cur.log.length,before,'changing rare preference must interrupt the pending plan');
   assert.equal(cur.rare,15);assert.equal(await row.locator('input').isChecked(),false);return;
 }
 await p.waitForFunction(()=>window.plans&&document.querySelector('[data-pcp=feed503]').textContent!=='取消喂糖',null,{timeout:k==='eighty'?18000:8900});
 const cur=await state(),seq=cur.log.map(x=>x[0]);
 assert.equal(cur.whole,0);assert.equal(cur.plans,1);assert.equal(cur.originalBig,book.originalBig);
 const expected=({zero:'s',one:'s',tiny:'ss',twin:'ss',short:'mm',partial:'xms',eighty:'b'.repeat(79)+'x'+'m'.repeat(16)+'sssss'})[k]||'bxxmmmss';
 const rare=k==='partial'||k==='eighty'?0:k==='one'?9:k==='zero'?2:11;
 assert.deepEqual(seq,[...(expected+'r'.repeat(rare))].map(s=>({b:'big',x:'xl',m:'m',s:'s',r:'rare'})[s]),k+' '+await row.innerText());
 assert.equal(cur.level,k==='eighty'?80:k==='partial'?88:100);
 assert.equal(cur.rare,book.rare-rare);
 if(k==='eighty'){
   assert.equal(cur.xp,361);
   assert.equal(cur.log[78][1],79);
 }
 if(k==='partial')assert.match(await row.innerText(),/经验糖不足/);
 if(k==='twin')assert.equal(cur.other,88);
 if(k==='largest'){
   assert.equal(await p.locator('.rk-modal').count(),0);
   await btn.tap();await p.waitForSelector('.rk-modal');await p.locator('.rk-modal .btn.ghost').tap();
   await p.waitForTimeout(240);assert.equal(await p.evaluate(()=>real440.Game.getMon(2).rank),3);
   assert.equal((await state()).log.length,seq.length);
 }
}
(async()=>{
 const list=process.argv.slice(4);
 if(!list.length)list.push('eighty','largest','smallest','tiny','short','partial','twin','zero','one','reset','rarechange');
 while(list.length)await Promise.all(list.splice(0,2).map(async k=>{
   await run(k,{prepare,probe});
   console.log('PASS feed551',process.env.ENGINE407,k);
 }));
})().catch(e=>{console.error(e);process.exitCode=1});
