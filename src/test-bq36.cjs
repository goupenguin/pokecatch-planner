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
 await page.evaluate(()=>{
   window.Worker=class{postMessage(){}terminate(){}};
   const old=browser.runtime.sendMessage;
   window.asks=[];
   browser.runtime.sendMessage=async m=>{
     if(m.pcp!=='bossPlan')return old(m);
     asks.push([m.bid,m.elite,m.size]);
     if(window.swap&&asks.length===1){state.trainer.id++;save(105)}
     return {ok:1,owner:m.owner,team:state.team,win:1};
   };
   document.body.insertAdjacentHTML('beforeend','<button data-lz-team="717" style="position:fixed;top:300px;z-index:2147483647">选队</button><div id="evt-pick"><div id="evt-pick-head"><h2>精英 ✦ 对 伊裴尔塔尔</h2><div class="evt-leg"><img data-id="717"></div><span class="evt-legends">传说 1/1</span></div><div id="evt-team">'+state.team.map((u,i)=>'<div class="slot" '+(i<5?'data-uid="'+u+'"':'')+'>格</div>').join('')+'</div><input id="evt-search"><div id="evt-pc"><div class="pc-cell" data-uid="25">皮卡丘</div></div></div>');
   document.querySelector('[data-lz-team]').onclick=()=>document.querySelector('#evt-pick').classList.add('open');
   let src;
   document.querySelector('.pc-cell').onpointerdown=e=>src=e.currentTarget.dataset.uid;
   document.addEventListener('pointerup',e=>{
     if(!src)return;
     const slot=document.querySelector('#evt-team .slot:last-child'),r=slot.getBoundingClientRect();
     if(e.clientY<r.top||e.clientY>r.bottom)return;
     slot.dataset.uid=src;src=null;state.eventTeams={'zone:717':state.team};save(101);
   });
 });
 for(const f of require('../chrome/manifest.json').content_scripts[0].js)await page.addScriptTag({path:'chrome/'+f});
 await page.evaluate(s=>window.swap=s,!!process.env.SWAP);
 await page.click('[data-lz-team]',{timeout:3000});
 if(process.env.RETRY)await page.click('[data-retry97]',{timeout:2500});
 // Cross the shared worker timeout and verify that the recovered snapshot does not trigger a second team.
 await page.waitForTimeout(4100);
 const result=await page.evaluate(()=>[asks,document.querySelector('.pm-chip')?.textContent]);
 console.log(result,errors);
 assert.deepEqual(errors,[]);
 if(process.env.SWAP){assert(!!result[0].length);assert.equal(await page.locator('#evt-team .slot[data-uid]').count(),5);return}
 assert.deepEqual(result[0],[[717,true,6]]);assert.equal(await page.locator('#evt-team .slot[data-uid]').count(),6);assert.match(result[1],/已核对出战队伍/);
 if(process.env.QUIET)assert.equal(await page.evaluate(()=>__pcpEconomy110()),true);
 }finally{await browser.close()}
 if(!process.env.SWAP&&!process.env.RETRY&&!process.env.QUIET){
   for(const mode of ['QUIET','SWAP','RETRY']){
     require('node:child_process').execFileSync(process.execPath,[__filename],{
        env:{...process.env,[mode]:'1'},stdio:'inherit',timeout:35000
     });
   }
 }
})().catch(e=>{console.error(e);process.exitCode=1});
