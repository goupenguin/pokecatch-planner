const assert=require('node:assert/strict'),fs=require('node:fs'),{firefox:chromium}=require('playwright');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']});
 const server=require('node:http').createServer((req,res)=>{
   const file=req.url.split('?')[0];
   if(!/^\/[\w.-]+\.js$/.test(file)||!fs.existsSync('chrome'+file))return res.writeHead(404).end();
   res.setHeader('Content-Type','text/javascript');res.end(fs.readFileSync('chrome'+file));
 });
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 try{
 for(const mode of ['normal','shiny','caught','owner','pending']){
 const page=await browser.newPage({viewport:{width:390,height:844},timezoneId:'Asia/Shanghai'});
 const errors=[];
 page.on('pageerror',e=>errors.push(e.stack.slice(0,290)));
 await page.route('**/*',r=>{
  let p=new URL(r.request().url()).pathname;
  if(p==='/')return r.fulfill({contentType:'text/html',body:'<!doctype html><html><body><div id="screen-adventure" class="active"></div><div id="tabs"><button id="chapter-btn">进度</button><button data-screen="adventure">冒险</button></div><div id="screen-map"><button class="mp-restart" data-restart="55">重开</button></div><div id="modal-root"></div></body></html>'});
  if(/^\/(?:data\/)?[\w.-]+\.(js|css|json)$/.test(p)&&fs.existsSync('chrome'+p))return r.fulfill({path:'chrome'+p});
  r.abort();
 });
 await page.clock.install({time:new Date("2026-12-20T23:15:00+08:00")});
 await page.goto('http://127.0.0.1:'+server.address().port+'/');
 await page.evaluate(mode=>{
 const sub=[],store={};
 window.browser={runtime:{id:'simulation',getURL:x=>location.origin+'/'+x,getManifest:()=>({version:'1.2.2'}),sendMessage:async()=>({}),onMessage:{addListener(){}}},storage:{onChanged:{addListener(f){sub.push(f)}},local:{get:async k=>Object.fromEntries([].concat(k).map(key=>[key,store[key]])),set:async values=>{Object.assign(store,values);for(const f of sub)f(Object.fromEntries(Object.entries(values).map(([k,v])=>[k,{newValue:v}])),'local')},remove:async()=>{}}}};
 const team=[308,4,7,12,15,25];
 const s=window.state={trainer:{id:45,since:123},adv:{chapter:83,capture:{shiny:false},unlocked:101,nodes:[{name:'Route 204',type:'wild'}],node:0},mons:team.map(id=>({uid:id,id,level:88,rank:4})),team,stats:{battles:100},mega:{g:{venusaurite:1,lopunnite:1},s:{venusaurite:1},q:{medichamite:1},qb:{medichamite:100}},wildN:100,elite:{}};
 window.save=b=>{s.stats.battles=b;localStorage.setItem('gachamon-save-v1',JSON.stringify(s))};
 const map=document.querySelector('#screen-map');
 window.visits=[];
 map.insertAdjacentHTML('beforeend','<button class="rg open" data-rg="sinnoh">神奥</button><div id="list"></div><div id="detail"></div>');
 map.querySelector('.rg').onclick=e=>{
   e.target.classList.add('active');
   for(const ci of [55]){
     const b=document.createElement('button');b.className='mp-row';b.dataset.ch=ci;b.textContent='章'+ci;map.querySelector('#list').append(b);
     b.onclick=()=>{
       b.classList.add('sel');
       if(mode==='shiny'&&!window.cleared)s.adv.battle={kind:'wild',enemies:[{shiny:true}]};
       if(mode==='owner')s.trainer.id=46;
       if(mode==='caught')s.dex[47903]=[1,0,0,0];
       save(++s.stats.battles);const go=document.createElement('button');go.className='mp-go';go.dataset.go=ci;go.textContent='前往';map.querySelector('#detail').replaceChildren(go);
       go.onclick=()=>{visits.push(ci);s.adv.chapter=ci;s.adv.nodes=(ci===52?['Route 214','Rive du Lac Courage']:ci===49?['Pré de Floraville']:['Route 217']).map(name=>({name,type:'wild'}));save(101);show(false)};
     };
   }
 };
 s.dex={479:{caught:1},47901:{caught:1},47903:{caught:0}};s.adv.gifts={'rotom-tv':true};window.clicks=0;save(100);
 const show=map=>{document.querySelector('#screen-map').classList.toggle('active',map);document.querySelector('#screen-adventure').classList.toggle('active',!map)};
 document.querySelector('#chapter-btn').onclick=()=>show(true);
 document.querySelector('[data-screen=adventure]').onclick=()=>show(false);
 document.querySelector('.mp-restart').onclick=()=>{
   clicks++;if(window.ignore){show(false);return} s.mega.q.medichamite++;s.mega.qb.medichamite=s.stats.battles;save(s.stats.battles);show(false);
 };
 },mode);
 for(const f of require('../chrome/manifest.json').content_scripts[0].js)await page.addScriptTag({path:'chrome/'+f});

 await page.waitForSelector('[data-a=tgt]');

 await page.waitForSelector('option[value="rotom:47903"]',{state:'attached'});
 await page.selectOption('[data-a=tgt]','rotom:47903');
 await page.evaluate(mode=>{
   if(mode==='pending')state.adv.pending={};
   const button=document.querySelector('[data-a=go]');
   save(111);button.click();
 },mode);
 if(mode!=='normal'){
   await page.waitForTimeout(1600);assert.deepEqual(await page.evaluate(()=>visits),[]);
   if(mode==='owner'||mode==='caught'){console.log('PASS blocked',mode);await page.close();continue}
   await page.evaluate(()=>{window.cleared=true;state.adv.battle=null;state.adv.pending=null;save(112)});
 }
 await page.waitForTimeout(2400);
 const result=await page.evaluate(()=>[visits,state.adv.chapter,clicks,__pcpArMetrics().why,document.querySelector('[data-pcp=autorst]').innerText]);
 console.log(mode,result,errors);assert.deepEqual(result[0],[55]);assert.equal(result[1],55);
 await page.waitForFunction(()=>clicks>0,null,{timeout:8000});
 assert.deepEqual(errors,[]);console.log('PASS 83 → 55 frost reset after two save changes');
 await page.close();
 }
 }finally{server.close();await browser.close()}
})()
