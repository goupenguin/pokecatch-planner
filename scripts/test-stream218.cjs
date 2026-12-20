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
 const page=await browser.newPage({viewport:{width:390,height:844},timezoneId:'Asia/Shanghai'});
 const errors=[];
 page.on('pageerror',e=>errors.push(e.stack.slice(0,290)));
 await page.route('**/*',r=>{
  let p=new URL(r.request().url()).pathname;
  if(p==='/')return r.fulfill({contentType:'text/html',body:'<!doctype html><html><body><div id="screen-adventure" class="active"></div><div id="tabs"><button id="chapter-btn">进度</button><button data-screen="adventure">冒险</button></div><div id="screen-map"><button class="mp-restart" data-restart="52">重开</button></div><div id="modal-root"></div></body></html>'});
  if(/^\/(?:data\/)?[\w.-]+\.(js|css|json)$/.test(p)&&fs.existsSync('chrome'+p))return r.fulfill({path:'chrome'+p});
  r.abort();
 });
 await page.clock.install({time:new Date("2026-12-16T22:15:00+08:00")});
 await page.goto('http://127.0.0.1:'+server.address().port+'/');
 await page.evaluate(()=>{
 const sub=[],store={};
 window.browser={runtime:{id:'simulation',getURL:x=>location.origin+'/'+x,getManifest:()=>({version:'1.2.2'}),sendMessage:async()=>({}),onMessage:{addListener(){}}},storage:{onChanged:{addListener(f){sub.push(f)}},local:{get:async k=>Object.fromEntries([].concat(k).map(key=>[key,store[key]])),set:async values=>{Object.assign(store,values);for(const f of sub)f(Object.fromEntries(Object.entries(values).map(([k,v])=>[k,{newValue:v}])),'local')},remove:async()=>{}}}};
 const team=[308,4,7,12,15,25];
 const s=window.state={trainer:{id:45,since:123},adv:{chapter:52,capture:{shiny:false},unlocked:101,nodes:[{name:'Route 204',type:'wild'}],node:0},mons:team.map(id=>({uid:id,id,level:88,rank:4})),team,stats:{battles:100},mega:{g:{venusaurite:1,lopunnite:1},s:{venusaurite:1},q:{medichamite:1},qb:{medichamite:100}},wildN:100,elite:{}};
 window.save=b=>{s.stats.battles=b;localStorage.setItem('gachamon-save-v1',JSON.stringify(s))};
 const map=document.querySelector('#screen-map');
 window.visits=[];
 map.insertAdjacentHTML('beforeend','<button class="rg open" data-rg="unova">合众</button><div id="list"></div><div id="detail"></div>');
 map.querySelector('.rg').onclick=e=>{
   e.target.classList.add('active');
   for(const ci of [83]){
     const b=document.createElement('button');b.className='mp-row';b.dataset.ch=ci;b.textContent='章'+ci;map.querySelector('#list').append(b);
     b.onclick=()=>{
       b.classList.add('sel');const go=document.createElement('button');go.className='mp-go';go.dataset.go=ci;go.textContent='前往';map.querySelector('#detail').replaceChildren(go);
       go.onclick=()=>{visits.push(ci);s.adv.chapter=ci;s.adv.nodes=(ci===52?['Route 214','Rive du Lac Courage']:ci===49?['Pré de Floraville']:['Square Paisible']).map(name=>({name,type:'wild'}));save(101);show(false)};
     };
   }
 };
 s.dex={479:{caught:1},47901:{caught:1},47903:{caught:0}};s.adv.gifts={'rotom-tv':true};s.money=25000;s.casino={n:{sq:{}}};s.items={coin:11};window.clicks=0;save(100);
 const show=map=>{document.querySelector('#screen-map').classList.toggle('active',map);document.querySelector('#screen-adventure').classList.toggle('active',!map)};
 document.querySelector('#chapter-btn').onclick=()=>show(true);
 document.querySelector('[data-screen=adventure]').onclick=()=>show(false);
 document.querySelector('.mp-restart').onclick=()=>{
   clicks++;if(window.ignore){show(false);return} s.mega.q.medichamite++;s.mega.qb.medichamite=s.stats.battles;save(s.stats.battles);show(false);
 };
 });
 for(const f of require('../chrome/manifest.json').content_scripts[0].js)await page.addScriptTag({path:'chrome/'+f});

 await page.waitForSelector('[data-a=tgt]');
 await page.evaluate(()=>{
 const screen=document.createElement('div');screen.id='screen-casino';screen.dataset.tab='slots';screen.className='active';
 screen.innerHTML='<div id="cs-root"><div class="cs-tabs"></div><div class="cs-slots"><button class="cs-mult">×1</button><button class="cs-start"><span class="cs-betv">2500</span></button></div></div>';
 document.querySelector('#screen-adventure').classList.remove('active');document.body.append(screen);
 const b=screen.querySelector('.cs-start'),m=screen.querySelector('.cs-mult'),ms=[1,5,10,50,100,250];let i=0;
 m.onclick=()=>{i=(i+1)%6;m.textContent='×'+ms[i];b.firstChild.textContent=2500*ms[i]};
 window.stops216=0;
 b.onclick=()=>{if(m.disabled){if(++stops216===3)m.disabled=false;return}
 m.disabled=true;setTimeout(()=>m.disabled=false,3000);let k=ms[i]+'x3',sq=state.casino.n.sq,n=sq[k]||0;state.money-=2500*ms[i];state.items.coin+=PCP.slotWin164({seed:state.trainer},ms[i],n);sq[k]=n+1;save(110+ ++clicks)};
 const tab=document.createElement('button');tab.dataset.csTab='pachi';screen.querySelector('.cs-tabs').append(tab);
 tab.onclick=()=>{screen.dataset.tab='pachi';screen.insertAdjacentHTML('beforeend','<div class="cs-pachi"><button class="cs-pqty">1</button><button class="cs-launch"><span class="cs-betv">5</span></button><span class="cs-ballsv">0</span><button class="cs-auto"></button></div>')};
 window.balls=0;
 screen.onclick=e=>{
 if(e.target.matches('.cs-pqty')){const q=e.target.textContent=({1:5,5:10,10:50,50:100,100:1})[e.target.textContent];screen.querySelector('.cs-launch span').textContent=q*5}
 if(e.target.matches('.cs-launch')){const c=state.casino;
   const v=screen.querySelector('.cs-ballsv');
   if(v.textContent!=='0'||c.free||c.fly?.length>109||c.balls!==(c.fly?.length||0)&&balls)throw Error('unsafe overlap');
   if(c.fly?.length>2)window.early=true;
   const id=++balls;
   if(+e.target.firstChild.textContent!==500)throw Error('wrong batch');
   state.items.coin-=500;
   c.balls=(c.balls||0)+100;
   v.textContent='100';
   const settle=n=>{
     const before=c.fly.length;
     c.fly=c.fly.filter(x=>x.n<=100*id||x.n>100*id+n);
     c.balls-=before-c.fly.length;
   };
   setTimeout(()=>{
     c.fly=[...(c.fly||[]),...Array.from({length:100},(_,j)=>({n:100*id+j+1}))];
     v.textContent='0';
     if(window.block)c.free=1;
     save(210+id);
   },2000);
   setTimeout(()=>{settle(98);save(220+id)},3400);
   setTimeout(()=>{
     settle(100);delete c.free;
     c.sess??={pachi:{items:{}}};
     const k='rare-candy',items=c.sess.pachi.items;
     items[k]=(items[k]||0)+1;state.items[k]=(state.items[k]||0)+1;
     save(170+id)
   },5600);
   save(150+2*balls)}
 };
 save(101);
 });
 await page.waitForSelector('[data-fast166]',{timeout:7000});
 assert(await page.isChecked('[data-auto222]'));
 assert.match(await page.innerText('[data-time222]'),/预计用时/);
 await page.uncheck('[data-auto222]');assert(!/含弹珠/.test(await page.innerText('[data-time222]')));
 await page.check('[data-auto222]');
 // Original receipt fixture uses the fewest-spin breakdown.
 assert.equal(await page.inputValue('[data-policy213]'),'optimal');
 await page.selectOption('[data-policy213]','split');
 assert.equal(await page.inputValue('[data-policy213]'),'split');
 await page.selectOption('[data-policy213]','fast');
 assert.equal(await page.inputValue('[data-policy213]'),'fast');
 await page.evaluate(block=>{window.block=block;state.items.coin=2501;save(108)},!!process.env.BLOCK);
 await page.waitForTimeout(1800);
 const start216=Date.now();await page.click('[data-fast166]');
 if(process.env.CANCEL){
   await page.waitForFunction(()=>balls===2);
   await page.click('[data-fast166]');
   await page.waitForTimeout(6100);
   const final=await page.evaluate(()=>[clicks,balls,state.items.coin,state.casino.balls,state.items['rare-candy']]);
   console.log('cancel',final,errors);
   assert.deepEqual(final,[1,2,1501,0,2]);assert.deepEqual(errors,[]);
   return;
 }
 await page.waitForSelector('[data-report222]',{timeout:65000});
 const result=await page.evaluate(()=>[clicks,balls,document.querySelector('[data-strip166]')?.innerText,document.querySelector('[data-report222]')?.innerText,state.items.coin]);
 console.log('elapsed',Date.now()-start216);
 assert.equal(await page.evaluate(()=>stops216),3);
 assert.deepEqual(await page.evaluate(()=>[!!window.early,state.items['rare-candy'],state.casino.balls]),[!process.env.OLD&&!process.env.BLOCK,5,0]);
 assert.match(result[3],/已核实升级糖 5 颗/);
 console.log(result,errors);assert.deepEqual([result[0],result[1],result[4]],[1,5,1]);assert.deepEqual(errors,[]);
 }finally{server.close();await browser.close()}
})()