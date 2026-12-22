'use strict';
const {chromium}=require('playwright'),fs=require('fs'),assert=require('assert/strict'),path=require('path'),https=require('https');
const chromeBin=process.env.CHROMIUM_PATH||'/usr/bin/google-chrome';
const ROOT=path.resolve(__dirname,'..');
function get(url){
  return new Promise((resolve,reject)=>{
    https.get(url,res=>{
      if(res.statusCode>=300&&res.statusCode<400&&res.headers.location)return get(res.headers.location).then(resolve,reject);
      const chunks=[];res.on('data',c=>chunks.push(c));res.on('end',()=>resolve(Buffer.concat(chunks).toString('utf8')));
    }).on('error',reject);
  });
}
function bootHtml(boot){
  const i=boot.indexOf('d=`');
  const j=boot.indexOf('`,a=document',i+3);
  assert.ok(i>=0&&j>i,'boot html');
  return boot.slice(i+3,j);
}
const HUBS={
  wild:[],
  mega:['超级石','图鉴'],
  plan:['先培养谁','毕业最优解'],
  fight:['糖果工厂','宝可方块','地下通道','对战塔','传说首领','团体战','联盟','主线'],
  daily:['培育屋','交换','游戏城','巨人洞窟','总览','收获'],
  other:['设置与原版','倒计时提醒']
};
const TABKEY={
  '超级石':'mega','图鉴':'dex','先培养谁':'lv','毕业最优解':'best',
  '糖果工厂':'candy','宝可方块':'bloc','地下通道':'ug','对战塔':'tower','传说首领':'bosses','团体战':'raids','联盟':'league','主线':'story',
  '培育屋':'breed','交换':'trade','游戏城':'casino','巨人洞窟':'giant','总览':'home','收获':'gain',
  '设置与原版':'other','倒计时提醒':'rem'
};
async function openGame(browser,viewport,css,html){
  const page=await browser.newPage({viewport,timezoneId:'Asia/Shanghai'});
  page.setDefaultTimeout(15000);
  const errs=[];
  page.on('pageerror',e=>errs.push(e.message));
  await page.route('**/*',r=>{
    const u=new URL(r.request().url());
    if(u.pathname==='/'||u.pathname==='/index.html'){
      return r.fulfill({contentType:'text/html; charset=utf-8',body:`<!doctype html><html class="px" lang="zh-Hans"><head><meta charset="utf-8"><style>${css}</style></head><body>${html}</body></html>`});
    }
    const p=u.pathname.replace(/^\//,'');
    if(/^(data\/)?[\w.-]+$/.test(p)&&fs.existsSync(path.join(ROOT,'chrome',p)))return r.fulfill({path:path.join(ROOT,'chrome',p)});
    return r.abort();
  });
  await page.addInitScript(()=>{
    const store={};
    window.browser={runtime:{id:'local',getURL:x=>location.origin+'/'+x,getManifest:()=>({version:'3.1.2'}),sendMessage:async()=>({}),onMessage:{addListener(){}}},storage:{local:{get:async k=>typeof k==='string'?{[k]:store[k]}:store,set:async o=>Object.assign(store,o),remove:async()=>{}},onChanged:{addListener(){}}}};
    window.__pcpTestStore=store;
  });
  await page.goto('http://localhost/');
  await page.evaluate(()=>{
    document.querySelectorAll('#tabs [data-screen]').forEach(btn=>{
      btn.addEventListener('click',()=>{
        document.querySelectorAll('#tabs [data-screen]').forEach(b=>b.classList.toggle('active',b===btn));
        document.querySelectorAll('.screen').forEach(s=>s.classList.toggle('active',s.id==='screen-'+btn.dataset.screen));
      });
    });
    document.querySelectorAll('#tabs .nav-grp-h').forEach(h=>{
      h.addEventListener('click',()=>{
        const grp=h.parentElement;
        if(grp.dataset.grp==='hitech')return;
        const phone=window.innerWidth<=640;
        if(phone){
          document.querySelectorAll('#tabs .nav-grp.sheet').forEach(el=>{if(el!==grp)el.classList.remove('sheet')});
          grp.classList.toggle('sheet');
        }else{
          const open=grp.classList.toggle('open');
          h.setAttribute('aria-expanded',String(open));
          const inn=grp.querySelector('.nav-grp-in');
          if(inn)inn.inert=!open;
        }
      });
    });
  });
  const manifest=JSON.parse(fs.readFileSync(path.join(ROOT,'chrome/manifest.json'),'utf8'));
  for(const f of manifest.content_scripts[0].js)await page.addScriptTag({path:path.join(ROOT,'chrome',f)});
  await page.waitForSelector('#tabs .nav-grp[data-grp="hitech"] .nav-grp-h');
  await page.evaluate(()=>{
    const mons=[445,149,373,376,530,385,6,9,3,130].map((id,j)=>({id,uid:j+1,level:47+j,rank:0}));
    const s=PCP.slim({trainer:{since:111,id:27},adv:{unlocked:101,chapter:1,node:0,nodes:[{type:'wild',name:'Route 1'}]},mons,team:[1,2,3,4,5,6],mega:{},elite:{},wildN:100},{});
    Object.assign(s,{under:{extra:3,sent:2,slots:[],day:PCP.ugDate(),next:['flooded','dark'],best:40,used:{},regionBlocked:[],gems:{}},eggs:[{id:172,hatchAt:Date.now()+600000}],casino:{coins:20,sq:{},gauge:0,mys:0,push:{k:0,mc:0,gg:0}}});
    s.mons.push({u:20,i:25,l:18,r:0,w:'pension'});
    window.__pcpTestStore.pcpSnap=s;
    window.dispatchEvent(new Event('pcp-save-ready'));
  });
  await page.waitForTimeout(400);
  return {page,errs};
}
async function expandHitech(page){
  const phone=page.viewportSize().width<=640;
  if(!phone){
    const act=page.locator('#tabs .nav-grp[data-grp="activities"] .nav-grp-h');
    if(await act.count()){
      const open=await page.locator('#tabs .nav-grp[data-grp="activities"]').evaluate(el=>el.classList.contains('open'));
      if(!open)await act.click();
    }
  }
  const grp=page.locator('#tabs .nav-grp[data-grp="hitech"]');
  if(phone){
    if(!await grp.evaluate(el=>el.classList.contains('sheet')))await grp.locator('.nav-grp-h').click();
  }else if(!await grp.evaluate(el=>el.classList.contains('open'))){
    await grp.locator('.nav-grp-h').click();
  }
  await page.waitForTimeout(280);
}
async function clickNav(page,nav){
  await expandHitech(page);
  const btn=page.locator('#tabs [data-pcp-nav="'+nav+'"]');
  await btn.scrollIntoViewIfNeeded();
  const hit=await btn.evaluate(el=>{
    const r=el.getBoundingClientRect();
    const top=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);
    return {ok:!!top?.closest?.('[data-pcp-nav="'+el.dataset.pcpNav+'"]'),top:top?.outerHTML?.slice(0,80)||'',rect:{t:r.top,b:r.bottom,h:r.height}};
  });
  assert.equal(hit.ok,true,nav+' hit-test '+JSON.stringify(hit));
  await btn.click();
  await page.waitForSelector('#screen-hitech.active iframe[data-pcp=panel]');
}
async function feedSnap(page){
  const pf=page.frames().find(f=>f.url().includes('planner.html'));
  assert.ok(pf,'planner frame');
  await pf.waitForFunction(()=>!!window.PCP_APP);
  await pf.evaluate(()=>{
    const mons=[445,149,373,376,530,385,6,9,3,130].map((id,j)=>({id,uid:j+1,level:47+j,rank:0}));
    const s=PCP.slim({trainer:{since:111,id:27},adv:{unlocked:101,chapter:1,node:0,nodes:[{type:'wild',name:'Route 1'}]},mons,team:[1,2,3,4,5,6],mega:{},elite:{},wildN:100},{});
    Object.assign(s,{under:{extra:3,sent:2,slots:[],day:PCP.ugDate(),next:['flooded','dark'],best:40,used:{},regionBlocked:[],gems:{}},travelTo:['kanto']});
    PCP_APP.setSnap(s,'样例');
  });
  await pf.waitForFunction(()=>document.querySelector('#main')&&!document.querySelector('#main .busy')&&!/还没有存档数据/.test(document.querySelector('#main').innerText||'')&&document.querySelector('#main').innerText.trim().length>8);
  return pf;
}
function overlap(a,b){
  return a.left<b.right-1&&a.right>b.left+1&&a.top<b.bottom-1&&a.bottom>b.top+1;
}
(async()=>{
  const boot=fs.existsSync('/tmp/pokecatch-bundle/boot.js')?fs.readFileSync('/tmp/pokecatch-bundle/boot.js','utf8'):await get('https://pokecatch-online.app/boot.js');
  const css=fs.existsSync('/tmp/pokecatch-bundle/app.css')?fs.readFileSync('/tmp/pokecatch-bundle/app.css','utf8'):await get('https://pokecatch-online.app/bundle/app.55b3d82dd5.css');
  const html=bootHtml(boot);
  const shotDir=fs.existsSync('/opt/cursor/artifacts')?'/opt/cursor/artifacts':'/tmp/pcp-nav312';
  fs.mkdirSync(shotDir,{recursive:true});
  const browser=await chromium.launch({executablePath:chromeBin,args:['--no-sandbox']});
  try{
    for(const vp of [{width:1280,height:800,name:'desktop'},{width:820,height:1180,name:'tablet'},{width:390,height:844,name:'phone'}]){
      const {page,errs}=await openGame(browser,{width:vp.width,height:vp.height},css,html);
      await clickNav(page,'other');
      let pf=await feedSnap(page);
      await page.evaluate(()=>document.querySelector('#screen-hitech iframe[data-pcp=panel]')?.contentWindow?.postMessage({pcp:'jump',to:'other'},'*'));
      await pf.locator('[data-legacy319]').waitFor({timeout:12000});
      const settings=await pf.evaluate(()=>({
        text:document.getElementById('main')?.innerText||'',
        err:/这一页算的时候出错了/.test(document.getElementById('main')?.innerText||''),
        switches:document.querySelectorAll('#main .switch319').length,
        labels:[...document.querySelectorAll('#main .switch319 button')].map(b=>b.textContent.trim())
      }));
      assert.equal(settings.err,false,vp.name+' other error');
      assert.match(settings.text,/打开经典原版/);
      assert.equal(settings.switches,1,vp.name+' other double nav');
      assert.deepEqual(settings.labels,HUBS.other);
      await page.screenshot({path:path.join(shotDir,'nav312-'+vp.name+'-other.png'),fullPage:false});
      for(const [hub,labels] of Object.entries(HUBS)){
        await clickNav(page,hub);
        const frame=await feedSnap(page);
        if(hub==='daily'){
          await frame.waitForFunction(()=>document.getElementById('main')?.dataset?.page==='home');
          const opened=await frame.evaluate(()=>{
            const main=document.getElementById('main');
            const sw=main.querySelector(':scope > .switch319');
            const r=sw?.getBoundingClientRect();
            return {scrollTop:main.scrollTop,swTop:r?.top??-1,visible:!!sw&&r.top>=0&&r.bottom>0};
          });
          assert.equal(opened.scrollTop,0,vp.name+' daily open scroll '+opened.scrollTop);
          assert.equal(opened.visible,true,vp.name+' daily open tabs hidden '+JSON.stringify(opened));
        }
        const jumpTo=hub==='plan'?'lv':hub==='fight'?'candy':hub==='daily'?'breed':hub==='other'?'other':hub;
        await page.evaluate(to=>document.querySelector('#screen-hitech iframe[data-pcp=panel]')?.contentWindow?.postMessage({pcp:'jump',to},'*'),jumpTo);
        await frame.waitForFunction(page=>document.getElementById('main')?.dataset?.page===page, jumpTo);
        if(hub==='daily'){
          const daily=await frame.evaluate(()=>{
            const main=document.getElementById('main');
            const sw=main.querySelector(':scope > .switch319');
            const r=sw?.getBoundingClientRect();
            return {scrollTop:main.scrollTop,swTop:r?.top??-1,visible:!!sw&&r.top>=0&&r.bottom>0};
          });
          assert.equal(daily.scrollTop,0,vp.name+' daily scroll '+daily.scrollTop);
          assert.equal(daily.visible,true,vp.name+' daily tabs hidden '+JSON.stringify(daily));
        }
        if(!labels.length){
          const n=await frame.locator('#main .switch319').count();
          assert.equal(n,0,vp.name+' wild extra nav');
        }else{
          await frame.locator('#main .switch319 button',{hasText:labels[0]}).waitFor({timeout:12000});
          const info=await frame.evaluate(()=>{
            const rows=[...document.querySelectorAll('#main .switch319')];
            const buttons=rows.flatMap(r=>[...r.querySelectorAll('button')].map(b=>{
              const box=b.getBoundingClientRect();
              return {t:b.textContent.trim(),box:{left:box.left,right:box.right,top:box.top,bottom:box.bottom}};
            }));
            return {rows:rows.length,labels:buttons.map(b=>b.t),buttons,text:document.getElementById('main')?.innerText||'',err:/这一页算的时候出错了/.test(document.getElementById('main')?.innerText||'')};
          });
          assert.equal(info.err,false,vp.name+' '+hub+' error '+info.text.slice(0,80));
          assert.equal(info.rows,1,vp.name+' '+hub+' rows '+info.rows);
          assert.deepEqual(info.labels,labels,vp.name+' '+hub+' labels');
          const tops=info.buttons.map(b=>Math.round(b.box.top));
          assert.ok(Math.max(...tops)-Math.min(...tops)<=4,vp.name+' '+hub+' wrapped '+tops.join(','));
          for(let i=0;i<info.buttons.length;i++)for(let j=i+1;j<info.buttons.length;j++){
            assert.equal(overlap(info.buttons[i].box,info.buttons[j].box),false,vp.name+' '+hub+' overlap '+info.buttons[i].t+'/'+info.buttons[j].t);
          }
          for(const label of labels){
            await frame.waitForFunction(name=>{
              const btn=[...document.querySelectorAll('#main .switch319 button')].find(b=>b.textContent.trim()===name);
              return !!(btn&&btn.isConnected);
            }, label);
            await frame.locator('#main .switch319 button').filter({hasText:new RegExp('^'+label+'$')}).click();
            await frame.waitForFunction(page=>document.getElementById('main')?.dataset?.page===page, TABKEY[label]);
            const pageInfo=await frame.evaluate(()=>{
              const main=document.getElementById('main');
              const sw=main.querySelector(':scope > .switch319');
              const cards=[...main.querySelectorAll(':scope > .card, :scope > section, :scope > .next105, :scope > .switch319')].map(el=>{
                const r=el.getBoundingClientRect();
                return {t:(el.innerText||'').slice(0,24),box:{left:r.left,right:r.right,top:r.top,bottom:r.bottom},h:r.height,sw:el.classList.contains('switch319')};
              }).filter(x=>x.h>8);
              const others=cards.filter(x=>!x.sw);
              return {
                first:main.firstElementChild===sw,
                swTop:sw?.getBoundingClientRect().top||0,
                minOther:others.length?Math.min(...others.map(x=>x.box.top)):9999,
                pad:parseFloat(getComputedStyle(main).paddingTop)||0,
                rows:main.querySelectorAll('.switch319').length,
                err:/这一页算的时候出错了/.test(main.innerText||''),
                text:main.innerText.slice(0,60),
                cards,overflow:document.documentElement.scrollWidth>document.documentElement.clientWidth+2
              };
            });
            assert.equal(pageInfo.err,false,vp.name+' '+label+' error');
            assert.equal(pageInfo.first,true,vp.name+' '+label+' switch319 not first');
            assert.ok(pageInfo.swTop<=pageInfo.minOther+1,vp.name+' '+label+' switch below cards '+pageInfo.swTop+'/'+pageInfo.minOther);
            assert.ok(pageInfo.pad<160,vp.name+' '+label+' hud pad '+pageInfo.pad);
            const cover=await page.evaluate(()=>{
              const hud=document.querySelector('[data-pcp=minbar]');
              const iframe=document.querySelector('#screen-hitech iframe[data-pcp=panel]');
              const sw=iframe?.contentDocument?.querySelector('#main > .switch319');
              if(!hud||!sw)return {ok:true};
              const hr=hud.getBoundingClientRect(),sr=sw.getBoundingClientRect(),ir=iframe.getBoundingClientRect();
              const swTop=ir.top+sr.top;
              const swBottom=ir.top+sr.bottom,swLeft=ir.left+sr.left,swRight=ir.left+sr.right;
              const overlap=hr.bottom>swTop+2&&hr.top<swBottom-2&&hr.right>swLeft+2&&hr.left<swRight-2;
              return {ok:!overlap||getComputedStyle(hud).visibility==='hidden',hudBottom:hr.bottom,swTop};
            });
            assert.equal(cover.ok,true,vp.name+' '+label+' HUD covers tabs '+JSON.stringify(cover));
            assert.ok(pageInfo.rows<=1,vp.name+' '+label+' stacked nav '+pageInfo.rows);
            assert.equal(pageInfo.overflow,false,vp.name+' '+label+' overflow');
            for(let i=0;i<pageInfo.cards.length;i++)for(let j=i+1;j<pageInfo.cards.length;j++){
              const a=pageInfo.cards[i].box,b=pageInfo.cards[j].box;
              const stacked=a.bottom<=b.top+2||b.bottom<=a.top+2;
              assert.ok(stacked||!overlap(a,b),vp.name+' '+label+' card overlap');
            }
            await page.screenshot({path:path.join(shotDir,'nav312-'+vp.name+'-'+TABKEY[label]+'.png'),fullPage:false});
          }
        }
      }

      await page.evaluate(()=>{
        document.querySelectorAll('.screen.active').forEach(el=>el.classList.remove('active'));
        document.getElementById('screen-pension')?.classList.add('active');
        document.getElementById('screen-team')?.classList.add('active');
        document.getElementById('screen-casino')?.classList.add('active');
      });
      await page.waitForTimeout(1800);
      const helpers=await page.evaluate(()=>{
        const vis=sel=>{
          const el=document.querySelector(sel);
          if(!el)return {exists:false};
          const cs=getComputedStyle(el);
          return {exists:true,hidden:el.hidden,display:cs.display,visibility:cs.visibility};
        };
        const slot=document.querySelector('#team-slots .slot');
        if(slot)slot.setAttribute('data-pcp-native-score','潜 1');
        const list=document.createElement('div');
        list.dataset.pcpNativeScoreList='1';
        list.textContent='评分列表';
        document.getElementById('team-slots')?.append(list);
        const eggs=document.querySelector('[data-pcp=eggs171]')||(()=>{const d=document.createElement('details');d.dataset.pcp='eggs171';d.innerHTML='<summary>下一颗蛋</summary><div>刺刺耳皮丘</div>';document.querySelector('#screen-pension .pen-panel, #screen-pension')?.append(d);return d})();
        const fold=document.querySelector('[data-pcp=team-eta-fold]')||(()=>{const d=document.createElement('details');d.dataset.pcp='team-eta-fold';d.innerHTML='<summary>练级详情</summary>';document.getElementById('screen-team')?.append(d);return d})();
        const strip=document.querySelector('#screen-casino [data-strip166]')||(()=>{const d=document.createElement('div');d.dataset.strip166='1';d.textContent='摇老虎机';document.getElementById('screen-casino')?.append(d);return d})();
        return {
          eggs:vis('[data-pcp=eggs171]'),
          fold:vis('[data-pcp=team-eta-fold]'),
          strip:vis('#screen-casino [data-strip166]'),
          helper:vis('[data-pcp=casino-helper]'),
          score:slot?getComputedStyle(slot,'::after').content:'',
          list:vis('#team-slots > [data-pcp-native-score-list]')
        };
      });
      await page.waitForTimeout(1700);
      const after=await page.evaluate(()=>{
        const vis=sel=>{
          const el=document.querySelector(sel);
          if(!el)return {exists:false};
          const cs=getComputedStyle(el);
          return {exists:true,hidden:!!el.hidden,display:cs.display,visibility:cs.visibility,text:(el.innerText||'').slice(0,40)};
        };
        let slots=document.getElementById('team-slots');
        if(!slots){
          slots=document.createElement('div');
          slots.id='team-slots';
          document.getElementById('screen-team')?.append(slots);
        }
        let slot=slots.querySelector('.slot');
        if(!slot){
          slot=document.createElement('div');
          slot.className='slot';
          slot.textContent='1';
          slots.append(slot);
        }
        slot.setAttribute('data-pcp-native-score','潜 1');
        if(!slots.querySelector('[data-pcp-native-score-list]')){
          const list=document.createElement('div');
          list.dataset.pcpNativeScoreList='1';
          list.textContent='评分列表';
          slots.append(list);
        }
        return {
          eggs:vis('[data-pcp=eggs171]'),
          fold:vis('[data-pcp=team-eta-fold]'),
          strip:vis('#screen-casino [data-strip166]'),
          helper:vis('[data-pcp=casino-helper]'),
          list:vis('#team-slots > [data-pcp-native-score-list]'),
          score:slot.getAttribute('data-pcp-native-score')||'',
          scoreDisplay:getComputedStyle(slot).display,
          after:getComputedStyle(slot,'::after').content
        };
      });
      for(const key of ['eggs','fold','strip','list']){
        assert.equal(after[key].exists,true,vp.name+' missing '+key);
        assert.equal(after[key].hidden,false,vp.name+' hidden '+key);
        assert.notEqual(after[key].display,'none',vp.name+' display none '+key);
      }
      assert.equal(after.score,'潜 1',vp.name+' score badge');
      assert.notEqual(after.scoreDisplay,'none',vp.name+' slot hidden');
      assert.match(String(after.after),/潜 1/,vp.name+' score badge css');
      await clickNav(page,'other');
      pf=await feedSnap(page);
      await page.evaluate(()=>document.querySelector('#screen-hitech iframe[data-pcp=panel]')?.contentWindow?.postMessage({pcp:'jump',to:'other'},'*'));
      await pf.locator('[data-legacy319]').click();
      await page.waitForSelector('iframe[data-pcp=panel]:not([data-native])',{timeout:12000});
      assert.deepEqual(errs,[]);
      await page.close();
      console.log('PASS',vp.name);
    }
  }finally{
    await browser.close();
  }
})().catch(e=>{console.error(e);process.exitCode=1});
