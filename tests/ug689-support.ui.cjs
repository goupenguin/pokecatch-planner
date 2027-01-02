'use strict';
// Offline game. Only initial owned proposals and the extension transport are supplied here.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const play=require(process.env.PCP_PLAYWRIGHT||'playwright');
const {open,inject}=require('./vx633-all-teamswitch-matrix.test.cjs');
const {selected:client}=require('./client673.cjs');
const src=file=>fs.readFileSync(path.join(__dirname,'../chrome/'+file+'.js'),'utf8');
const bg=src('bg');
async function showPanel(game,browser){
  const p=await browser.newPage({serviceWorkers:'block'}),errors=[],results=[];
  try{
    const origin='https://planner.test';
    p.setDefaultTimeout(45000);
    p.on('pageerror',e=>errors.push(e.message));
    await p.route('**/*',route=>{
      const u=new URL(route.request().url()),file=path.join(__dirname,'../chrome',u.pathname);
      if(u.origin===origin&&/^\/(?:data\/)?[\w.-]+\.(?:js|css|html|json)$/.test(u.pathname)&&fs.existsSync(file))
        return route.fulfill({path:file});
      if(route.request().resourceType()==='image')return route.fulfill({contentType:'image/svg+xml',headers:{'Access-Control-Allow-Origin':'*'},
        body:'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 30 30"><circle cx="15" cy="15" r="11" fill="#72adbc"/></svg>'});
      return route.abort();
    });
    await p.exposeFunction('send689',async msg=>{
      const v=await game.evaluate(m=>browser.runtime.sendMessage(m),msg);
      results.push(v);return v;
    });
    await p.addInitScript(()=>{
      const store={},subs=[];
      window.chrome={runtime:{getURL:u=>location.origin+'/'+u,onMessage:{addListener(){}},sendMessage:(m,cb)=>m?.pcp==='readSupport689'?send689(m):cb?.({})},
        storage:{local:{get:(k,cb)=>cb?.(Object.fromEntries([].concat(k||[]).map(v=>[v,store[v]]))),
          set:(data,cb)=>{Object.assign(store,data);cb?.()},remove:(k,cb)=>cb?.()},onChanged:{addListener:fn=>subs.push(fn)}}};
    });
    await p.goto(origin+'/planner.html');
    await p.waitForFunction(()=>window.PCP_APP?.setSnap!=null);
    const snap=await game.evaluate(()=>current689().snapshot);
    await p.evaluate(s=>{s.readAt=Date.now();PCP_APP.setSnap(s,'test689')},snap);
    await p.getByRole('button',{name:'地下派遣',exact:true}).click();
    const card=p.locator('[data-ug-support689]');
    await card.locator('[data-refresh-support689]').waitFor({state:'attached'});
    const note=await card.innerText();
    assert(results.at(-1)?.ok,JSON.stringify([note,errors]));
    // Native fight outcomes can change the first wave. A planned wait
    // must not create rows for a second wave which cannot depart yet.
    const rows=results.at(-1).rows;
    assert(rows.length>=1&&rows.length<=4);
    assert.equal(await card.locator('.remz').count(),rows.length);
    assert(!/LocalName|f:guest/.test(note));
    assert.match(note,/图鉴/);
    assert.doesNotMatch(await p.locator('body').innerText(),/本轮各队|自有队分区参考|全天自有队参考|查看另外.*种配队/);
    assert.deepEqual(await card.locator('[data-ug-current535]').evaluateAll(a=>a.map(e=>+e.dataset.ugCurrent535)),rows.map(r=>r.bay));
    if(Number.isSafeInteger(results.at(-1).sequence)){
      const buttons=card.locator('[data-ug-page745=toggle]');
      assert.equal(await buttons.count(),rows.length);
      await buttons.first().click();
      const layers=card.locator('[data-ug-list745]').first();
      assert((await layers.innerText()).includes((rows[0].bay+1)+' 号位'));
      assert((await layers.innerText()).includes('预计到 '+Math.min(1000,rows[0].floor+1)+' 层'));
      await buttons.first().click();
    }
    if(rows.length>1){
      assert(note.includes('已比较 '+[1,1,2,6,24][rows.length]+' 种出发顺序'));
      assert(note.includes(rows.map(r=>(r.bay+1)+' 号').join(' → ')));
    }
    for(const [width,height] of [[390,844],[820,1180],[1280,800]]){
      await p.setViewportSize({width,height});
      await card.evaluate(el=>{
        el.scrollIntoView({block:'start'});
        const bottom=Math.max(0,...['header','#tabs'].map(q=>{
          const node=document.querySelector(q);
          return node&&['fixed','sticky'].includes(getComputedStyle(node).position)?node.getBoundingClientRect().bottom:0;
        }));
        if(bottom>0)scrollBy(0,-bottom-6);
      });
      const bad=await card.evaluate(r=>[r,...r.querySelectorAll('*')].filter(n=>n.clientWidth&&n.scrollWidth>n.clientWidth+1).map(n=>n.className));
      assert.deepEqual(bad,[]);
      const dir=path.resolve('dist/ug689');
      fs.mkdirSync(dir,{recursive:true});
      await p.screenshot({path:path.join(dir,'support-'+browser.browserType().name()+'-'+width+'.png')});
    }
    await game.evaluate(()=>{window.list689=Cloud.friends.list;Cloud.friends.list=[]});
    await card.locator('[data-refresh-support689]').click();
    await card.getByText('好友列表里没有可用的支援。').waitFor();
    assert.equal(await card.locator('[data-ug-current535]').count(),rows.length);
    assert.doesNotMatch(await card.innerText(),/借入|调到/);
    assert.match(await card.innerText(),/建议用自有队/);
    await game.evaluate(()=>{Cloud.friends.list=list689});
    assert.deepEqual(errors,[]);
    console.log('PASS actual panel',browser.browserType().name(),rows.length,'rows, refresh, 3 viewports',note.slice(0,80));
  }finally{await p.close()}
}
async function support(browser,fixed=false,change='',plates=false,arceus=false){
  const transfer=plates==='transfer',modern=process.env.PCP_CLIENT==='0640';
  const width=390,height=844;
  const page=await open(browser,width,height);
  try{
    await page.evaluate(({fixed,plates,arceus,modern,hash})=>{
      const a=client633,G=a.Game,S=G.S;
      if(fixed){
        if(!a.CONFIG.SOLO||a.Cloud.eggServer!==false)throw Error('unexpected public mode');
        const script=document.createElement('script');script.type='application/json';
        script.src='/bundle/app.'+hash+'.js';document.head.append(script);
      }
      if(arceus)for(const [i,id] of [[10,493],[35,49303],[36,49301],[37,49302],[38,49304]]){
        Object.assign(S.mons[i],{id,shiny:false,level:100,rank:5,reg:'sinnoh'});
      }
      const list=window.Cloud.friends.list.slice(0,4);
      list.forEach((friend,i)=>{
        friend.pts=[0,15,40,79][i];
        friend.lend.forEach((m,j)=>Object.assign(m,{shiny:true,sb:20-2*i,level:100,rank:5}));
      });
      S.fl.fp={guest3:[1,list[3].since]};
      S.fl.used={'f:guest3:p0':1,'f:guest3:old':1,'f:guest1:p0':1};
      S.under.extra=3;S.under.next.push('ancient');
      // With the new loot table, sequence 3 optimally delays three bays.
      // Use a four-bay first wave for this dispatch and panel fixture.
      if(modern)S.under.n=2;
      if(plates){
        S.under.n=6;S.seen[493]=1;
        if(plates==='transfer'){
          // These original trios can improve the batch by freeing one
          // member in bay 4 even though its own run loses four floors.
          Object.assign(S.under,{n:2,best:170,next:['dark','ancient','crystal','flooded']});
          Object.assign(S.trainer,{id:1,since:2});
          const ids=[64602,373,716,248,381,445,376,483,130,149,382,384];
          S.mons=S.mons.slice(0,22);
          S.mons.forEach((m,j)=>{
            if(j<10){m.level=1;return}
            Object.assign(m,{id:ids[j-10],rank:5,level:100,shiny:(j-10)%3===1});
          });
          for(const [i,f] of list.entries())
            f.lend=i===1||i===3?[{...f.lend[0],u:'p1',id:i===3?445:248,shiny:true,sb:12}]:[];
        }
        S.travel={to:['kanto','johto','hoenn','sinnoh','unova','kalos']};
        // The fixture replaces the trainer after Game.load. Native travel
        // also opens each recorded region on the story table.
        for(const r of a.STORY.REGIONS)if(S.travel.to.includes(r.key))r.open=true;
        if(!a.STORY.regionUnlocked('sinnoh',S.adv))throw Error('region was not opened');
        S.under.plates=Object.fromEntries(Object.keys(a.CONFIG.UNDERGROUND.LOOT.PLATES).slice(1).map(k=>[k,1]));
        if(!a.Underground.arceusOut())throw Error('plate pool expected');
      }
      // Let the client restore unlocked story badges before measuring a stable roster.
      void a.Adventure.state;
      window.screen633='underground';
      a.Cloud.friends.test?.(list);
      window.Cloud={friends:{list,loaded:true,isTest:true}};
      window.Game=G;
      a.App.refresh=()=>a.Screens.underground.render();
      document.querySelector('#screen-raid').classList.remove('active');
      document.querySelector('#screen-underground').classList.add('active');
      a.Screens.underground.enter();a.Screens.underground.render();G.save();
      window.messages689=[];
      const api=window.browser;
      api.runtime.onMessage={addListener:f=>messages689.push(f),removeListener(){}};
      const exchange=(m,url)=>new Promise((resolve,reject)=>{
        let wait=false;
        for(const f of messages689)if(f(m,{id:api.runtime.id,url},resolve)===true)wait=true;
        if(!wait)resolve(undefined);
      });
      api.tabs={query:async()=>[{id:1,active:true}],sendMessage:async(_,q)=>exchange(q,location.href)};
      api.runtime.sendMessage=async q=>q.pcp==='readSupport689'?exchange(q,api.runtime.getURL('planner.html')):{};
      window.requests689=[];
      const post=Worker.prototype.postMessage;
      Worker.prototype.postMessage=function(msg,...args){
        if(msg?.jobs?.some(x=>x.job?.lend440))requests689.push(msg.jobs.map(({job:j})=>({
          bay:j.bay,turns:j.turns689,offers:j.lend440.offers.map(o=>[o.u,o.bonus,o.sb,o.taste]),
          modern:!!msg.snap.client640&&!!msg.snap.under.rules640,forms:msg.snap.god736?.faces?.length,
          leak:/LocalName|f:guest|guest[0-9]/.test(JSON.stringify(msg))
        })));
        return post.call(this,msg,...args);
      };
    },{fixed,plates,arceus,modern,hash:client?.hash.slice(0,10)||'a1d85fb417'});
    await inject(page,s=>s
      .replace('window.batch633=async()=>{',transfer?"window.batch633=async()=>{ugPreference='depth';ugStartPref602=150;":
        plates==='goal'?"window.batch633=async()=>{ugPreference='plate';":'window.batch633=async()=>{')
      .replace("const rows=['dark','crystal','volcanic'].map",transfer?
        "const rows=['dark','ancient','crystal','flooded'].map":"const rows=['dark','crystal','volcanic','ancient'].map")
      .replace('return {b,bay,start:1,team',transfer?'return {b,bay,start:150,team':'return {b,bay,start:1,team')
      .replace("await batch8('prepare');",`
        window.status689=()=>({busy:ugBatch.busy,note:note8});
        window.offer689={pcp:'readSupport689',owner:offer8.owner,day:offer8.day,stamp:offer8.stamp,goal:offer8.goal,rows};
        // A native repaint may clear the injected preview during the async
        // oracle replay. Supply the same synthetic offer at the prepare event.
        const fixture689=offer8;
        window.prepare689=async()=>{offer8=fixture689;await batch8('prepare');return {ok:ugBatch.job?.prepared,note:note8,picks:ugBatch.job?.rows.map(r=>({bay:r.bay,team:r.team,bonus:r.guest?.bonus,fixed:r.fixed252}))}};
        window.current689=()=>({snapshot:snapshot20(),stamp:PCP.ugRoster(undergroundSnap106(snapshot20())).stamp(),fl:snapshot20()?.ugLend440,owner:PCP.ugOwner(snapshot20())});
        return offer689;`)
      );
    const bgCode=bg.slice(bg.indexOf('B.runtime.onMessage.addListener',bg.indexOf('// The game tab owns its live')),bg.indexOf('// PLAN678/PLAN679: Route'));
    assert(bgCode.includes('pageSupport689'));
    await page.addScriptTag({content:'(()=>{const B=window.browser,bgSwallow588=console.error;'+bgCode+'})();'});
    await page.evaluate(()=>batch633());
    if(plates==='goal')assert.equal(await page.evaluate(()=>offer689.goal),'plate');
    const audit=await page.evaluate(()=>({same:current689().stamp===offer689.stamp,counts:Object.values(current689().fl?.counts||{}).sort(),leak:JSON.stringify(current689().snapshot).includes('ugLend440')}));
    assert.deepEqual(audit,{same:true,counts:[1,2],leak:false});
    const run=()=>page.evaluate(()=>browser.runtime.sendMessage(offer689));
    const before=await page.evaluate(()=>saved633().eventTeams);
    const result=await run();
    const requests=await page.evaluate(()=>requests689.flat());
    assert(result?.ok,JSON.stringify({result,requests:requests.length,errors:page.errors}));
    assert(!/guest|LocalName|trainer|seed|f:|lend440-/.test(JSON.stringify(result)));
    assert.equal(result.rows.length,4);
    assert.equal(result.sequence,fixed?(transfer?2:plates?6:modern?2:3):null);
    assert.equal(result.checked689,fixed?24:undefined);
    assert(requests.every(r=>r.turns===(fixed?4:undefined)));
    assert.equal(result.borrow,result.rows.flatMap(r=>r.mons).filter(m=>m.borrowed).length);
    // One plate remains. If the owned batch already finds it, borrowing
    // cannot improve this objective. Never require an unnecessary loan.
    if(plates==='goal'&&modern)assert.equal(result.borrow,0);
    if(transfer||change==='withdraw'||change==='taste')assert(result.borrow>0);
    assert.equal(requests.length,4);
    if(fixed)assert(requests.every(r=>r.modern===modern));
    if(arceus)assert(requests.every(r=>r.forms===5));
    assert(requests.every(r=>!r.leak&&r.offers.length===(transfer?2:10)));
    assert.deepEqual([...new Set(requests[0].offers.map(o=>o[1]))].sort((a,b)=>a-b),transfer?[6,15]:[0,6,10,15]);
    if(transfer){
      assert(result.rows.every(r=>r.start===150),'the pinned transfer reference is manual from 150');
      if(modern)assert.match(result.transferNote689,/1 号队借宠后，队员调到 2 号队。4 号队借宠后，队员调到 3 号队/);
      else assert.match(result.transferNote689,/4 号队借宠后，队员调到 2 号队/);
      // The public client itself clears a different number of floors in
      // one baseline fight on SpiderMonkey. Replay it on this same engine.
      const before=await page.evaluate(async()=>{
        const {Game:G,Underground:U}=client633;
        let floors=0;
        for(const [i,row] of offer689.rows.entries()){
          const party=row.team.map(u=>G.getMon(u));
          floors+=(await U.simulate(party,U.themeOf(row.b),row.start,G.S.under.n+i)).floors;
        }
        return floors;
      });
      assert.equal(result.gain,result.rows.reduce((n,r)=>n+r.floor,0)-before);
      assert.deepEqual(result.rows.map(r=>[r.bay,r.floor]),modern?[[2,299],[3,280],[1,269],[0,260]]:[[0,288],[3,293],[2,249],[1,280]]);
    }
    assert.equal(result.rows.flatMap(r=>r.mons).filter(m=>m.borrowed&&m.bonus===15).length<=1,true);
    assert.deepEqual(await run(),result);
    assert.equal(await page.evaluate(()=>requests689.flat().length),4,'unchanged panel revisits must reuse worker results');
    assert.deepEqual(await page.evaluate(()=>saved633().eventTeams),before);
    assert.equal((await page.evaluate(()=>browser.runtime.sendMessage({...offer689,owner:'wrong'}))).ok,false);
    assert.equal((await page.evaluate(()=>browser.runtime.sendMessage({...offer689,stamp:'stale'}))).ok,false);
    if(fixed&&!change&&!plates&&!arceus){
      const savedBefore=await page.evaluate(()=>saved633().eventTeams);
      await showPanel(page,browser);
      assert.deepEqual(await page.evaluate(()=>saved633().eventTeams),savedBefore);
      const again=await run();
      assert.deepEqual(again,result);
    }
    const already=await page.evaluate(()=>requests689.flat().length);
    const prepared=await page.evaluate(()=>prepare689());
    assert(prepared.ok,JSON.stringify(prepared));
    const saved=await page.evaluate(()=>saved633().eventTeams);
    assert.deepEqual(prepared.picks.map(r=>r.bay),result.rows.map(r=>r.bay));
    if(fixed){
      const order=await page.locator('[data-order689]').first().textContent();
      assert(order.includes(result.rows.map(r=>(r.bay+1)+' 号').join(' → ')),order);
      if(!change&&!plates)assert.notDeepEqual(result.rows.map(r=>r.bay),[0,1,2,3]);
    }
    for(const r of prepared.picks){
      assert.deepEqual(saved['under:'+r.bay],r.team);
      const p=result.rows.find(p=>p.bay===r.bay);
      assert.equal(r.bonus,p.mons.find(m=>m.borrowed)?.bonus);
    }
    if(transfer){
      assert.equal(prepared.picks[1].team.includes('m20'),false);
      assert(prepared.picks[modern?0:3].team.includes('m20'));
      if(modern)assert(prepared.picks[2].team.includes('m12'));
      const note=page.locator('[data-joint535] [data-transfer689]').first();
      for(const [width,height] of [[1280,800],[820,1180],[390,844]]){
        await page.setViewportSize({width,height});
        await note.scrollIntoViewIfNeeded();
        assert.equal(await note.textContent(),result.transferNote689);
        assert(await note.evaluate(n=>n.clientWidth>0&&n.scrollWidth<=n.clientWidth+1));
        const dir=path.resolve('dist/ug689');
        fs.mkdirSync(dir,{recursive:true});
        await page.screenshot({path:path.join(dir,'transfer-'+browser.browserType().name()+'-'+width+'.png')});
      }
    }
    const all=prepared.picks.flatMap(r=>r.team);
    assert.equal(new Set(all).size,12);
    assert.equal(all.filter(u=>u.startsWith('f:')).length,result.borrow);
    if(arceus)assert.equal(all.filter(u=>['m10','m35','m36','m37','m38'].includes(u)).length,1);
    assert(!all.includes('f:guest3:p0')&&!all.includes('f:guest1:p0'));
    assert(all.filter(u=>u.startsWith('f:guest3:')).length<=1);
    assert.equal(await page.evaluate(()=>requests689.flat().length),already,'prepare reuses the preview after checking live cards');
    if(change){
      await page.evaluate(({change,picks})=>{
        const G=client633.Game;
        if(change==='withdraw')Cloud.friends.list=[];
        if(change==='sequence')G.S.under.n++;
        if(change==='plates')G.S.under.plates[Object.keys(client633.CONFIG.UNDERGROUND.LOOT.PLATES)[0]]=1;
        if(change==='xp')G.getMon(picks[0].team.find(u=>!u.startsWith('f:'))).xp++;
        if(change==='taste'){
          const guest=picks.flatMap(r=>r.team).find(u=>u.startsWith('f:')).split(':');
          Cloud.friends.list.find(f=>f.uid===guest[1]).lend.find(m=>m.u===guest[2]).taste={h:'atk',up:{spa:20}};
        }
        G.save();
      },{change,picks:prepared.picks});
      await page.locator('[data-batch8=send]').first().click();
      await page.waitForFunction(()=>!status689().busy,null,{timeout:30000});
      const end=await page.evaluate(()=>({...status689(),n:saved633().under.sent}));
      assert.equal(end.n,0,JSON.stringify(end));
      assert.match(end.note,/变化|核对|出发|核实/);
      assert.deepEqual(page.errors,[]);
      console.log('PASS',browser.browserType().name(),change,end.note);
      return;
    }
    if(fixed){
      const checked=await page.evaluate(async rows=>{
        const a=client633,G=a.Game,U=a.Underground,S=G.S,out=[];
        for(let i=0;i<rows.length;i++){
          const r=rows[i],party=S.eventTeams['under:'+r.bay].map(u=>G.getMon(u));
          const real=await U.simulate(party,U.themeOf(r.b),r.start,S.under.n+i);
          out.push([r.bay,r.floor,real.floors]);
        }
        return out;
      },result.rows);
      console.log('Replays',JSON.stringify(checked));
      for(const [bay,expected,actual] of checked)assert.equal(actual,expected,JSON.stringify(checked));
      const old=await page.evaluate(()=>Object.keys(saved633().fl.used));
      await page.locator('[data-batch8=send]').first().click();
      await page.waitForFunction(()=>!status689().busy,null,{timeout:30000});
      const got=await page.evaluate(()=>{
        const {under,fl}=saved633();
        return {...status689(),sent:under.sent,n:under.n,used:Object.keys(fl.used),
          slots:under.slots.map(x=>[x.bay,x.team,x.res.floors,Math.round((x.fb||0)*100)])};
      });
      assert.equal(got.sent,4,JSON.stringify(got));
      assert.equal(got.n,result.sequence+4);
      assert.deepEqual(got.slots,prepared.picks.map((r,i)=>[r.bay,r.team,result.rows[i].floor,r.bonus||0]));
      assert.deepEqual(got.used.sort(),[...old,...all.filter(u=>u.startsWith('f:'))].sort());
      if(plates){
        const actual=await page.evaluate(()=>client633.Game.S.under.slots.map(x=>{
          const l=client633.Underground.lootSum(x,x.res.floors);
          return [l.money,l.shards,l.geodes,l.plates.length,l.fossils.length];
        }));
        let left=1;
        for(const [i,row] of prepared.picks.entries()){
          const f=row.fixed,l=f.loot,v=l.totals252;
          assert.equal(f.platesLeft689,left);
          assert.deepEqual([v.money,v.shards,l.geo,v.plate,v.fossil],actual[i],'actual drop on trip '+(i+1));
          left-=v.plate;
        }
        assert.equal(left,0);
        if(transfer)assert.deepEqual(actual.map(r=>r[3]),[0,1,0,0]);
        else assert.equal(actual[0][3],1,'the first team depleted the pool');
        console.log('PASS final plate and three further drops',browser.browserType().name(),JSON.stringify(actual));
      }
      console.log('PASS four native receipts',browser.browserType().name(),JSON.stringify(got.slots.map(([b,t,n,f])=>[b,n,f])));
    }
    assert(!page.errors.length,page.errors.join('\n'));
    console.log('PASS',browser.browserType().name(),width,JSON.stringify({borrow:result.borrow,gain:result.gain,workers:requests.length}));
  }finally{await page.close()}
}
(async()=>{
  for(const name of process.argv.slice(2).length?process.argv.slice(2):['chromium','firefox']){
    const b=await play[name].launch({headless:true});
    try{
      if(process.env.PCP_CLIENT==='0640')await support(b,true,'',false,true);
      await support(b,true,'','transfer');
      if(process.env.PCP_PLATES_ONLY==='transfer')continue;
      await support(b,true,'','goal');
      if(process.env.PCP_PLATES_ONLY==='goal')continue;
      await support(b,true,'',true);await support(b,true,'plates',true);
      if(process.env.PCP_PLATES_ONLY)continue;
      await support(b);await support(b,true);
      for(const change of ['withdraw','sequence','xp','taste'])await support(b,true,change);
    }finally{await b.close()}
  }
})().catch(e=>{console.error(e);process.exitCode=1});
