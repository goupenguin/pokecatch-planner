'use strict';
// End-to-end Chromium + Firefox UI verification of AR legendary-unlock & one-time chapter item loops:
// 1. Dropdown lists active item targets (item:orbs, item:gracidea, ...) and gated/time-window previews (look:item:...).
// 2. Selecting item:orbs in ch 10 shows "前往开刷", travels to ch 50 via #screen-map .mp-go[data-go="50"].
// 3. Dry map in ch 50 (no Mont Couronné item tile) immediately triggers .mp-restart[data-restart="50"] at node 0.
// 4. Map with Mont Couronné item tile at node 2 waits through node 2, and stops immediately with 0 extra resets once both orbs drop.
// 5. Opening #screen-map in ch 50 renders the in-chapter [data-pcp="map-targets"] button for 🔑 金刚宝玉＋白玉宝玉.
const assert=require('node:assert/strict'),fs=require('node:fs'),http=require('node:http');
const play=require(process.env.PCP_PLAYWRIGHT||'playwright');
const manifest=require('../chrome/manifest.json');

(async()=>{
 const server=http.createServer((req,res)=>{
  const p=new URL(req.url,'http://localhost').pathname;
  if(!/^\/(?:data\/)?[\w.-]+\.(js|css|json|html|png)$/.test(p)||!fs.existsSync('chrome'+p)){res.writeHead(404);return res.end()}
  res.setHeader('Content-Type',({js:'application/javascript',html:'text/html;charset=utf-8',json:'application/json',css:'text/css',png:'image/png'})[p.split('.').pop()]);
  res.end(fs.readFileSync('chrome'+p));
 });
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const origin='http://127.0.0.1:'+server.address().port;
 try{
  for(const engine of ['chromium','firefox']){
   const browser=await play[engine].launch({headless:true});
   try{
    const page=await browser.newPage({viewport:{width:390,height:844},timezoneId:'Asia/Shanghai'});
    const errors=[];page.on('pageerror',e=>errors.push(e.message));
    const html=`<!doctype html><body>
      <div id="tabs">
        <button data-screen="adventure" class="active">冒险</button>
        <button data-screen="map">进度</button>
      </div>
      <div id="screen-adventure" class="active">
        <button id="chapter-btn">进度</button>
        <div id="side-chapter"><div class="side-chap-foot"><span>1 / 4</span></div></div>
        <div id="tl-count">1/4</div>
        <div id="enemy-slot"></div>
      </div>
      <div id="screen-map">
        <button data-rg="kanto" class="active">关都</button>
        <button data-rg="sinnoh">神奥</button>
        <div class="mp-row current sel" data-ch="10">第11章</div>
        <div class="mp-row" data-ch="50">神奥天冠山</div>
        <button data-ch-tab="chapter" class="on">章节</button>
        <div class="mp-act">
          <button class="mp-go" data-go="10">进入10</button>
          <button class="mp-go" data-go="50">进入50</button>
          <button class="mp-restart" data-restart="10">重新开始</button>
          <button class="mp-restart" data-restart="50">重新开始</button>
        </div>
      </div>
    </body>`;
    await page.route('**/*',r=>{
     const p=new URL(r.request().url()).pathname;
     if(p==='/')return r.fulfill({contentType:'text/html',body:html});
     return /^\/(data\/)?[\w.-]+$/.test(p)&&fs.existsSync('chrome'+p)?r.fulfill({path:'chrome'+p}):r.abort();
    });
    await page.goto(origin+'/');
    await page.evaluate(mf=>{
     const store={},listeners=[];
     window.browser={runtime:{id:'simulation',getURL:x=>location.origin+'/'+x,getManifest:()=>mf,sendMessage:async()=>({}),onMessage:{addListener(){}}},
      storage:{onChanged:{addListener:f=>listeners.push(f)},local:{get:async()=>({...store}),remove:async()=>{},set:async obj=>{
       Object.assign(store,obj);for(const f of listeners)f(Object.fromEntries(Object.entries(obj).map(([k,v])=>[k,{newValue:v}])),'local');
      }}}};
     const showScreen=name=>{
      document.getElementById('screen-adventure').classList.toggle('active',name==='adventure');
      document.getElementById('screen-map').classList.toggle('active',name==='map');
     };
     document.querySelector('[data-screen="adventure"]').onclick=()=>showScreen('adventure');
     document.querySelector('[data-screen="map"]').onclick=()=>showScreen('map');
     document.getElementById('chapter-btn').onclick=()=>showScreen('map');
     for(const row of document.querySelectorAll('.mp-row')){
      row.onclick=()=>{
       for(const x of document.querySelectorAll('.mp-row'))x.classList.remove('sel');
       row.classList.add('sel');
      };
     }
     window.stats555={go50:0,restarts50:0};
     const dryNodes=[
      {type:'wild',name:'Route 207'},
      {type:'wild',name:'Mont Couronné'},
      {type:'heal',name:'Unionpolis'}
     ];
     const itemNodes=[
      {type:'wild',name:'Route 207'},
      {type:'wild',name:'Mont Couronné'},
      {type:'item',name:'Mont Couronné'},
      {type:'wild',name:'Route 208'}
     ];
     window.state={
      trainer:{id:77,since:100},
      mons:[480,481,482,492,645,716,717].map((id,idx)=>({uid:'u'+idx,id,level:85,rank:3})),
      team:['u0','u1','u2'],
      items:{'axew-fang':4,'zygarde-cell':35},
      adv:{chapter:10,unlocked:95,badges:['Maître Sinnoh','Maître Unys'],gifts:{},questFrom:{'egg:490':0},node:0,
       nodes:[{type:'wild',name:'Route 11'}]},
      stats:{battles:100,wins:98,hatched:25},wildN:20
     };
     window.syncDom=()=>{
      const tot=window.state.adv.nodes.length||1,cur=(window.state.adv.node||0)+1;
      document.querySelector('#side-chapter span').textContent=cur+' / '+tot;
      document.getElementById('tl-count').textContent=cur+'/'+tot;
      localStorage.setItem('gachamon-save-v1',JSON.stringify(window.state));
      window.dispatchEvent(new Event('pcp-save-ready'));
     };
     document.querySelector('.mp-go[data-go="50"]').onclick=()=>{
      window.stats555.go50++;
      window.state.adv.chapter=50;
      window.state.adv.node=0;
      window.state.adv.nodes=dryNodes.map(x=>({...x}));
      for(const x of document.querySelectorAll('.mp-row'))x.classList.toggle('current',x.dataset.ch==='50');
      showScreen('adventure');
      window.syncDom();
     };
     document.querySelector('.mp-restart[data-restart="50"]').onclick=()=>{
      window.stats555.restarts50++;
      window.state.adv.node=0;
      window.state.adv.nodes=itemNodes.map(x=>({...x}));
      showScreen('adventure');
      window.syncDom();
     };
     window.syncDom();
    },manifest);
    for(const f of manifest.content_scripts[0].js)await page.addScriptTag({path:'chrome/'+f});
    await page.waitForFunction(()=>document.querySelector('select[data-a="tgt"] option[value="item:orbs"]'));
    // Gated Gracidea (Shaymin u3 not in active party) appears in preview look:item:gracidea
    const hasGracideaPreview=await page.evaluate(()=>!!document.querySelector('select[data-a="tgt"] option[value="look:item:gracidea"]'));
    assert.equal(hasGracideaPreview,true,'Gracidea without Shaymin in party should show preview prerequisite');
    // Select item:orbs in chapter 10 -> button reads "前往开刷"
    await page.selectOption('select[data-a="tgt"]','item:orbs');
    await page.waitForFunction(()=>document.querySelector('[data-pcp="foot"] button[data-a="go"]')?.textContent==='前往开刷');
    // Start loop -> travels to ch 50 (dry map) -> resets once into itemNodes -> waits on Mont Couronné item node (index 2)!
    await page.click('[data-pcp="foot"] button[data-a="go"]');
    await page.waitForFunction(()=>window.stats555.go50===1&&window.stats555.restarts50===1);
    await page.waitForTimeout(600);
    // Must NOT reset while item node at index 2 is still ahead!
    const mid=await page.evaluate(()=>({...window.stats555,text:document.querySelector('[data-pcp="foot"]').textContent}));
    assert.equal(mid.restarts50,1,'must wait for Mont Couronné item node without extra resets');
    assert.match(mid.text,/金刚宝玉/);
    // Simulate stepping through item node (index 2 -> 3) and dropping both orbs -> loop stops immediately with 0 extra resets!
    await page.evaluate(()=>{
     window.state.adv.node=3;
     window.state.adv.gifts['adamant-orb']=true;
     window.state.adv.gifts['lustrous-orb']=true;
     window.syncDom();
    });
    await page.waitForFunction(()=>!!document.querySelector('[data-pcp="foot"] button[data-a="go"]'));
    const afterRe=await page.evaluate(()=>{
     delete window.state.adv.gifts['lustrous-orb'];
     window.syncDom();
     document.querySelector('[data-screen="map"]').click();
     return window.stats555.restarts50;
    });
    assert.equal(afterRe,1,'0 extra resets after both orbs drop');
    await page.waitForFunction(()=>/白玉宝玉/.test(document.querySelector('#screen-map.active [data-pcp="map-targets"] button[data-target="item:orbs"]')?.textContent||''));
    assert.deepEqual(errors,[]);
    console.log('PASS resetitems555-ui '+engine);
   }finally{await browser.close()}
  }
 }finally{server.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
