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
 s.dex={479:{caught:1},47901:{caught:1},47903:{caught:0}};s.adv.gifts={'rotom-tv':true};s.money=500000;s.casino={n:{sq:{}}};s.items={coin:11,'razz-berry':2};window.clicks=0;save(100);
 const show=map=>{document.querySelector('#screen-map').classList.toggle('active',map);document.querySelector('#screen-adventure').classList.toggle('active',!map)};
 document.querySelector('#chapter-btn').onclick=()=>show(true);
 document.querySelector('[data-screen=adventure]').onclick=()=>show(false);
 document.querySelector('.mp-restart').onclick=()=>{
   clicks++;if(window.ignore){show(false);return} s.mega.q.medichamite++;s.mega.qb.medichamite=s.stats.battles;save(s.stats.battles);show(false);
 };
 });
 for(const f of require('./chrome/manifest.json').content_scripts[0].js)await page.addScriptTag({path:'chrome/'+f});

 await page.waitForSelector('[data-a=tgt]');
 await page.evaluate(()=>{
 const screen=document.createElement('div');screen.id='screen-casino';screen.dataset.tab='slots';screen.className='active';
 screen.innerHTML='<div id="cs-root"><div class="cs-tabs"></div><div class="cs-slots"><button class="cs-mult">×1</button><button class="cs-start"><span class="cs-betv">2500</span></button></div></div>';
 document.querySelector('#screen-adventure').classList.remove('active');document.body.append(screen);
 const b=screen.querySelector('.cs-start'),m=screen.querySelector('.cs-mult'),ms=[1,5,10,50,100,250];let i=0;
 m.onclick=()=>{i=(i+1)%6;m.textContent='×'+ms[i];b.firstChild.textContent=2500*ms[i]};
 b.onclick=()=>{let k=ms[i]+'x3',sq=state.casino.n.sq,n=sq[k]||0;state.money-=2500*ms[i];state.items.coin+=PCP.slotWin164({seed:state.trainer},ms[i],n);sq[k]=n+1;save(110+ ++clicks)};
 const tab=document.createElement('button');tab.dataset.csTab='pachi';screen.querySelector('.cs-tabs').append(tab);
 tab.onclick=()=>{screen.dataset.tab='pachi';screen.insertAdjacentHTML('beforeend','<div class="cs-pachi"><button class="cs-pqty">1</button><button class="cs-launch"><span class="cs-betv">5</span></button><span class="cs-ballsv">0</span><button class="cs-auto"></button></div>')};
 window.balls=0;window.sales=[];
 const shop=document.createElement('div');shop.id='screen-shop';document.body.append(shop);
 const tabs=document.querySelector('#tabs');
 tabs.insertAdjacentHTML('beforeend','<button data-screen="shop">shop</button><button data-screen="casino">casino</button>');
 tabs.querySelector('[data-screen="shop"]').onclick=()=>{
   screen.classList.remove('active');shop.classList.add('active');
   shop.innerHTML='<button class="on" data-sh-mode="sell"></button>';
   for(const [k,v] of Object.entries(state.items)){
     const row=document.createElement('div');row.className='sh-sell';row.dataset.id=k;
     row.innerHTML='<input class="sh-qty" max="'+v+'"><button class="sell">sell</button>';shop.append(row);
     row.lastChild.onclick=()=>{const qty=+row.firstChild.value;sales.push([k,qty]);state.items[k]-=qty;state.money+=qty*2500;save(200+sales.length)};
   }
 };
 tabs.querySelector('[data-screen="casino"]').onclick=()=>{shop.classList.remove('active');screen.classList.add('active');screen.dataset.tab='slots'};
 
 screen.onclick=e=>{
 if(e.target.matches('.cs-pqty')){const q=e.target.textContent=({1:5,5:10,10:50,50:100,100:1})[e.target.textContent];screen.querySelector('.cs-launch span').textContent=q*5}
 if(e.target.matches('.cs-launch')){balls++;
 if(balls===1){
   const items={'razz-berry':8,'exp-candy-s':1,'exp-candy-m':1,'exp-candy-xl':1,'starf-berry':1,'belue-berry':1,'pinap-berry':1,'thunder-stone':1,'moon-stone':1,'rare-candy':1};
   state.casino.sess={pachi:{items,paid:50}};
   for(const [k,v] of Object.entries(items))state.items[k]=(state.items[k]||0)+v;
   state.items['cheri-berry']=3;
 }
 state.items.coin-=+e.target.firstChild.textContent;save(150+balls)}
 };
 save(101);
 });
 await page.waitForSelector('[data-fast166]',{timeout:7000});
 assert(await page.isChecked('[data-auto222]'));
 assert.match(await page.innerText('[data-time222]'),/预计用时/);
 await page.uncheck('[data-auto222]');assert(!/含弹珠/.test(await page.innerText('[data-time222]')));
 await page.check('[data-auto222]');
 assert(await page.isChecked('[data-loop224]'));
 await page.uncheck('[data-loop224]');assert(!/复投/.test(await page.innerText('[data-time222]')));
 await page.check('[data-loop224]');assert(/复投/.test(await page.innerText('[data-time222]')));
 await page.selectOption('[data-mode225]','quick');assert.match(await page.innerText('[data-sugar225]'),/升级糖/);
 // Original receipt fixture uses the fewest-spin breakdown.
 assert.equal(await page.inputValue('[data-policy213]'),'optimal');
 await page.selectOption('[data-policy213]','split');
 assert.equal(await page.inputValue('[data-policy213]'),'split');
 await page.selectOption('[data-policy213]','fast');
 assert.equal(await page.inputValue('[data-policy213]'),'fast');
 await page.click('[data-fast166]');
 await page.waitForSelector('[data-report222]',{timeout:80000});
 const result=await page.evaluate(()=>[clicks,balls,sales,state.items,document.querySelector('[data-strip166]')?.innerText,document.querySelector('[data-shop224]')?.innerText,document.querySelector('[data-report222]')?.innerText]);
 console.log(result,errors);assert.deepEqual(result[2],[['razz-berry',8],['exp-candy-s',1],['exp-candy-m',1],['moon-stone',1]]);assert.equal(result[3]['razz-berry'],2);assert.equal(result[0],2);assert.match(result[6],/省时收尾.*已核实升级糖 1 颗/);assert.deepEqual(errors,[]);
 }finally{server.close();await browser.close()}
})()