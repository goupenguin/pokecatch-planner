const assert=require('node:assert/strict'),fs=require('node:fs'),{chromium}=require('playwright');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']});
 try{
 const page=await browser.newPage({viewport:{width:390,height:844},timezoneId:'Asia/Shanghai'});
 const errors=[];
 page.on('pageerror',e=>errors.push(e.stack.slice(0,290)));
 await page.route('**/*',r=>{
  let p=new URL(r.request().url()).pathname;
  if(p==='/')return r.fulfill({contentType:'text/html',body:'<!doctype html><html><body><div id="screen-adventure" class="active"></div><div id="tabs"><button id="chapter-btn">进度</button><button data-screen="adventure">冒险</button></div><div id="screen-map"><button class="mp-restart" data-restart="31">重开</button></div><div id="modal-root"></div></body></html>'});
  if(/^\/(?:data\/)?[\w.-]+\.(js|css|json)$/.test(p)&&fs.existsSync('chrome'+p))return r.fulfill({path:'chrome'+p});
  r.abort();
 });
 await page.clock.install({time:new Date("2026-12-17T00:25:00+08:00")});
 await page.goto('http://localhost/');
 await page.evaluate(quiet=>{
 const sub=[],store={};
 window.browser={runtime:{id:'simulation',getURL:x=>location.origin+'/'+x,getManifest:()=>({version:'1.2.2'}),sendMessage:async msg=>{window.messages.push(msg.pcp);return {}},onMessage:{addListener(){}}},storage:{onChanged:{addListener(f){sub.push(f)}},local:{get:async k=>Object.fromEntries([].concat(k).map(key=>[key,store[key]])),set:async values=>{Object.assign(store,values);for(const f of sub)f(Object.fromEntries(Object.entries(values).map(([k,v])=>[k,{newValue:v}])),'local')},remove:async()=>{}}}};
 const team=[308,4,7,12,15,25];
 const s=window.state={trainer:{id:45,since:123},adv:{chapter:52,capture:{shiny:false},unlocked:101,nodes:[{name:'Route 214',type:'wild'}],node:0},mons:team.map(id=>({uid:id,id,level:88,rank:4})),team,stats:{playMs:200000,battles:100},mega:{g:{venusaurite:1,lopunnite:1},s:{venusaurite:1},q:{medichamite:1},qb:{medichamite:100}},wildN:100,elite:{}};
 window.save=b=>{s.stats.battles=b;localStorage.setItem('gachamon-save-v1',JSON.stringify(s))};
 const map=document.querySelector('#screen-map');
 window.messages=[];window.visits=[];
 map.insertAdjacentHTML('beforeend','<button class="rg open" data-rg="hoenn">神奥</button><div id="list"></div><div id="detail"></div>');
 map.querySelector('.rg').onclick=e=>{
   e.target.classList.add('active');
   for(const ci of [31,33,52]){
     const b=document.createElement('button');b.className='mp-row';b.dataset.ch=ci;b.textContent='章'+ci;map.querySelector('#list').append(b);
     b.onclick=()=>{
       b.classList.add('sel');const go=document.createElement('button');go.className='mp-go';go.dataset.go=ci;go.textContent='前往';map.querySelector('#detail').replaceChildren(go);
       go.onclick=()=>{visits.push(ci);s.adv.chapter=ci;s.adv.nodes=(ci===31?['Routes 102-103','Route 104']:ci===52?['Route 214','Rive du Lac Courage']:ci===49?['Pré de Floraville']:['Square Paisible']).map(name=>({name,type:'wild'}));save(101);show(false)};
     };
   }
 };
 state.pension={eggs:[{id:25,hatchAt:Date.now()+600000}]};window.clicks=0;state.mons[0].level=30;state.mons[5].level=100;
 if(quiet)sessionStorage.setItem('pcp.afk','active');save(100);
 const show=map=>{document.querySelector('#screen-map').classList.toggle('active',map);document.querySelector('#screen-adventure').classList.toggle('active',!map)};
 document.querySelector('#chapter-btn').onclick=()=>show(true);
 document.querySelector('[data-screen=adventure]').onclick=()=>show(false);
 document.querySelector('.mp-restart').onclick=()=>{
   clicks++;if(window.ignore){show(false);return} s.adv.node=0;s.mega.q.medichamite++;s.mega.qb.medichamite=s.stats.battles;save(s.stats.battles);show(false);
 };
 },!!process.env.QUIET);
 for(const f of require('../chrome/manifest.json').content_scripts[0].js)await page.addScriptTag({path:'chrome/'+f});
 await page.waitForTimeout(1300);
 await page.evaluate(()=>{
 document.querySelector('#screen-adventure').classList.remove('active');
 window.paintTeam=()=>{document.getElementById('screen-team').innerHTML='<div id="team-slots">'+state.team.map(u=>'<div class="slot" data-uid="'+u+'"><span class="name">M'+u+'</span></div>').join('')+'</div>'};
 document.body.insertAdjacentHTML('beforeend','<div id="screen-team" class="active"></div>');paintTeam();
 });
 const panel=page.locator('[data-pcp=team-eta]');
 const check=async()=>{
  const fold=page.locator('[data-pcp=team-eta-fold]');await fold.waitFor();
  assert.equal(await page.locator('#team-slots .slot[data-pcp-native-eta]').count(),6);
  if(!await fold.evaluate(n=>n.open))await fold.locator('summary').click();
  await panel.waitFor({timeout:5000});
  await panel.locator(':scope > div').nth(5).waitFor({timeout:5000});
  const rows=await panel.locator(':scope > div').allInnerTexts();
  assert.equal(rows.length,6);assert.match(rows[0],/30级.*?级.*?分.*?分/s);
  assert.match(rows[5],/100级.*已满级/s);assert.match(await panel.innerText(),/到喂糖线.*到 100 级/s);
 };
 await check();await page.evaluate(()=>paintTeam());await check();
 await page.evaluate(()=>document.querySelector('[data-pcp=team-eta]').remove());await check();
 await page.evaluate(()=>{state.team.reverse();paintTeam();save(102)});
 await page.waitForFunction(()=>document.querySelector('[data-pcp=team-eta] div')?.innerText.includes('已满级'),null,{timeout:7000});
 for(const [name,body,key] of [
  ['pension','<div class="pen-panel"><div class="pen-top"></div></div>','pension-eta'],
  ['casino','<div id="cs-root"><div class="cs-tabs"></div></div>','casino-helper']
 ]){
  await page.evaluate(name=>{
    document.querySelectorAll('.active').forEach(el=>el.classList.remove('active'));
    document.body.insertAdjacentHTML('beforeend','<div class="active" id="screen-'+name+'"><section></section></div>');
  },name);
  const root=page.locator('#screen-'+name+' > section');
  const card=page.locator('[data-pcp='+key+']');
  for(let i=0;i<2;i++){
    await root.evaluate((el,body)=>el.innerHTML=body,body);
    await card.waitFor({timeout:2500});assert.equal(await card.count(),1);
  }
 }
 assert.deepEqual(errors,[]);console.log('PASS team34',process.env.QUIET||'normal');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
