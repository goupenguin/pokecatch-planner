'use strict';
// Offline public client. Only the native team editor opens. No start buttons are permitted.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
process.env.PCP_CLIENT='0640';
process.env.BOX515='18';
const setup=require('./heat515.ui.cjs'),play=require(process.env.PCP_PLAYWRIGHT||'playwright');
const dir=process.env.PCP_QA_736;
const roster=[248,473,461,464,471,131,149,373,445,376,130,212,230,65,9,3,6,68,493,49317];
// Use the production background planner and worker, replacing extension message transport only.
async function installBossTransport(page){
  const bg=fs.readFileSync(path.resolve(process.env.CHROME515||'chrome','bg.js'),'utf8');
  const start=bg.indexOf(bg.includes('function writeCalc884(')?'// Single writer for the derived results':'async function bossPlan(m,req){'),end=bg.indexOf('try{B.runtime.onMessage.addListener',start);
  assert(start>=0&&end>start);
  await page.addScriptTag({url:'https://pokecatch-online.app/compute.js'});
  await page.addScriptTag({content:`(()=>{
    const B=window.browser,BG_REV=1,BG_PAUSED=false,BG_W_CALC={},bgActive=async()=>true;
    const P=async keys=>({...await B.storage.local.get(keys),pcpSnap:window.snap736()});
    const bgSwallow588=(tag,e)=>{throw e};
    let ready;
    async function calcData(){
      ready??=Promise.all(['species','boss','xp','taste','evo','live','bloc','moves'].map(async f=>[f,await (await fetch('/data/'+f+'.json')).json()])).then(rows=>PCJ.setData(Object.fromEntries(rows)));
      return ready;
    }
    const runWorker588=(_,req,m)=>new Promise((resolve,reject)=>{
      const w=new Worker('/worker.js');
      w.onmessage=({data})=>{
        if(data.t!=='done'&&data.t!=='fail')return;
        w.terminate();resolve(data.res);
      };
      w.onerror=e=>{w.terminate();reject(Error(e.message))};
      w.postMessage({...m,gen:1});
    });
    ${bg.slice(start,end)}
    window.plans736=[];
    const other=B.runtime.sendMessage;
    B.runtime.sendMessage=async m=>{
      if(m.pcp!=='bossPlan')return other(m);
      const record={bid:m.bid,mode:m.mode575};
      plans736.push(record);
      try{
        const res=await bossPlan(m,{deadline:m.deadline||Date.now()+28000});
        Object.assign(record,{team:res.team,err:res.err,ok:res.ok});
        return res;
      }catch(e){record.err=String(e);throw e}
    };
  })();`});
}
module.exports={installBossTransport,initWorld736:init};
function init(state){
  const now=Date.now();
  // Use the last 18:00 Paris boundary at least three hours before the fixture.
  const clock=new Intl.DateTimeFormat('en-GB',{timeZone:'Europe/Paris',hour:'2-digit',hourCycle:'h23'});
  let first=Math.floor((now-3*36e5)/36e5)*36e5;
  while(+clock.format(first)!==18)first-=36e5;
  const ed={n:1,hp:3000000,dealt:700000,boost:[1.25,1.25,1.25]};
  if(state!=='first'){
    ed.fallAt=now-7200000;ed.dealt=ed.hp;
    if(state!=='normal'){
      ed.s2={at:now-5400000,hp:900000,dealt:320000,types:['fire','fairy',null],hpx:[2,3,1.45,1.65]};
      if(state!=='second'){ed.s2.fallAt=now-120000;ed.s2.dealt=ed.s2.hp;ed.s2.types[2]='water'}
    }
  }
  localStorage.setItem('pc-wb-snap',JSON.stringify({first,ed,at:now}));
  if(window.forbidden736)return;
  window.forbidden736=[];
  for(const k of ['pointerdown','click'])document.addEventListener(k,e=>{
    const button=e.target.closest('[data-wb-atk],[data-wbz-go],[data-wbz-elite],[data-wb-choose],#evt-go,[data-trade],[data-raid-go],[data-lz-go],[data-mr-go]');
    if(button){forbidden736.push(button.outerHTML.slice(0,100));e.preventDefault();e.stopImmediatePropagation()}
  },true);
}
async function prepare(page,state){
  await page.evaluate(({state,roster})=>{
    const {Game:G,WorldBoss:W}=real440,s=G.S;
    const day=(W.second()||W.state()).day||0;
    const used=i=>Object.fromEntries(Array.from({length:6},(_,j)=>['m'+(i*6+j+1),1]));
    s.wb={ed:1,day,n:1,used:used(0),s2:{ed:1,day,n:1,used:used(1)}};
    if(!['first','normal'].includes(state))s.wb.caught=1;
    const t=state==='chroma'?5:4;
    s.elite={493:{t,ed:1,got:{},r:{t,ats:{}}}};
    s.mons=roster.map((id,i)=>({...G.makeMon(id,100,{shiny:true}),rank:5,uid:'m'+(i+1)}));
    s.team=s.mons.slice(0,6).map(m=>m.uid);
    s.eventTeams={'zone:493':s.team.slice()};
    s.adv.badges.push(real440.CONFIG.RAID.UNLOCK);
    G.save();
    // The offline fixture has no app boot. Use its screen dispatcher, preserving the official renderer.
    real440.App.show=window.visit515;
    real440.Screens.raid.open('wb');
    if(state==='unknown'){
      // Preserve the open native editor's edition while the planner sees an incomplete refresh.
      const snap=JSON.parse(localStorage.getItem('pc-wb-snap'));
      snap.ed.s2.types[2]=null;localStorage.setItem('pc-wb-snap',JSON.stringify(snap));
    }
  },{state,roster});
  const inject=page.addScriptTag.bind(page);
  page.addScriptTag=async opt=>{
    if(path.basename(opt.path||'')!=='game.js')return inject(opt);
    const src=fs.readFileSync(opt.path,'utf8'),mark='function solve161(pk){';
    assert(src.includes(mark));
    const probe=`window.snap736=snapshot20;window.picker736=()=>{
      const s=snapshot20(),f=cur?.f,r=cur?.rec;
      return {world:s?.world736,ready:!!s?.client640&&!!SP,target:opening?.target,done:opening?.done,
        running:opening?.running,message:opening?.message,k:f?.k,bid:f?.bid,mode:f?.mode575,issue:f?.issue,
        waiting:f?.waiting,label:f?.label,reason:f?.reason,team:r?.team,dmg:r?.dmg,win:r?.win};
    };`;
    return inject({content:src.replace(mark,probe+mark)});
  };
}
async function run(browser,state){
  const engine=browser.browserType().name(),shield=['first','second'].includes(state);
  const probe=async p=>{
    p.setDefaultTimeout(11000);
    try{
      await p.waitForFunction(()=>window.picker736?.().ready);
      if(!shield)await installBossTransport(p);
      if(state==='second')await p.locator('[data-wbz-shield]').click();
      const selector=shield?'[data-wb-pick]':'[data-wbz-team]';
      const entry=p.locator('button.btn'+selector).first();
      await entry.evaluate(el=>el.scrollIntoView({block:'center'}));
      await entry.click();
      await p.locator('#evt-pick.open').waitFor();
      await p.waitForFunction(()=>picker736().k);
      await p.waitForFunction(()=>picker736().team?.length===6||picker736().issue||window.plans736?.at(-1)?.err,null,{timeout:30000});
      if(state!=='unknown')await p.waitForFunction(()=>picker736().done&&!picker736().running||window.plans736?.at(-1)?.err,null,{timeout:16000});
      const a=await p.evaluate(()=>picker736());
      assert.equal(a.bid,493);
      assert.equal(a.target,shield?'wb':'zone:493');
      if(shield){
        const expected=await p.evaluate(second=>{
          const W=real440.WorldBoss,s=second?W.second():W.state(),team=W.autoTeam(s);
          return {uids:team.map(m=>String(m.uid)),dmg:W.plan(team,s.boost,.5,s).dmg,used:Object.keys(W.mine(s).used),left:W.left(s)};
        },state==='second');
        assert.equal(a.k,'world');assert.equal(a.world.two,state==='second');
        assert.deepEqual(a.world.used,expected.used);
        assert.equal(a.world.left,expected.left);
        assert.deepEqual(a.team.map(String),expected.uids);
        assert.equal(a.dmg,expected.dmg);
      }else if(state==='unknown'){
        assert.match(a.issue,/尚未全部揭晓/);assert.equal(a.team,undefined);assert.equal(a.waiting,true);
      }else{
        assert.equal(a.k,'boss');
        assert.equal(a.mode.tier,state==='normal'?0:5);assert.equal(a.mode.chroma,state==='chroma');
        assert(!a.team.some(u=>['m19','m20'].includes(u)));
      }
      if(state!=='unknown'){
        if(a.message?.includes('保留当前队')){
          const manual=p.locator('.pm-chip [data-pcp-resume="1"]');
          await manual.click();
          await p.waitForFunction(()=>picker736().done&&!picker736().running&&!picker736().message?.includes('保留当前队'));
        }
        const result=await p.evaluate(()=>{
          const a=picker736(),key=a.target;
          return {message:a.message,slots:[...document.querySelectorAll('#evt-team > .slot')].map(el=>el.dataset.uid),
            native:real440.Game.S.eventTeams[key],stored:JSON.parse(localStorage.getItem(real440.CONFIG.SAVE_KEY)).eventTeams[key]};
        });
        await p.waitForFunction(()=>document.querySelector('.pm-chip')?.textContent.includes('已核对出战队伍'));
        assert.match(result.message,/已核对出战队伍/);
        if(!shield)assert((await p.locator('.pm-chip').innerText()).includes(a.mode.label),'wrong picker phase '+state);
        assert.deepEqual(result.slots,a.team);assert.deepEqual(result.native,a.team);assert.deepEqual(result.stored,a.team);
      }
      assert.deepEqual(await p.evaluate(()=>forbidden736),[]);
      if(state==='unknown'){
        const stops=await p.evaluate(()=>({calls:plans736.length,slots:[...document.querySelectorAll('#evt-team > .slot')].map(el=>el.dataset.uid),
          saved:JSON.parse(localStorage.getItem(real440.CONFIG.SAVE_KEY)).eventTeams['zone:493']}));
        assert.equal(stops.calls,0);assert.deepEqual(stops.slots,['m1','m2','m3','m4','m5','m6']);assert.deepEqual(stops.saved,stops.slots);
        assert(!/胜率.*%/.test(await p.locator('.pm-chip').innerText()));
      }
      for(const [width,height] of [[390,844],[820,1180],[1280,800]]){
        await p.setViewportSize({width,height});
        await p.evaluate(async()=>{
          const active=document.querySelector('#evt-pick');
          await Promise.all(active.getAnimations({subtree:true}).filter(a=>a.effect?.getComputedTiming().endTime<900).map(a=>a.finished.catch(()=>{})));
          await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve())));
        });
        const layout=await p.evaluate(()=>{
          const els=[...document.querySelectorAll('.pm-chip,#evt-team,#evt-pick-head')];
          const collision=[],chip=document.querySelector('.pm-chip'),toggle=chip?.querySelector('[data-pcp-min]');
          if(!toggle)collision.push('missing toggle');
          else{
            const b=toggle.getBoundingClientRect(),walker=document.createTreeWalker(chip,NodeFilter.SHOW_TEXT);
            for(let node=walker.nextNode();node;node=walker.nextNode()){
              if(!node.textContent.trim()||toggle.contains(node))continue;
              const r=new Range();r.selectNodeContents(node);
              if([...r.getClientRects()].some(t=>t.right>b.left+1&&t.left<b.right-1&&t.top<b.bottom-1&&t.bottom>b.top+1))
                collision.push('toggle overlaps '+node.textContent);
            }
          }
          return collision.concat(els.filter(el=>el.clientWidth&&(el.scrollWidth>el.clientWidth+2||el.getBoundingClientRect().left< -2||
            el.getBoundingClientRect().right>innerWidth+2)).map(el=>[el.id||el.className,el.clientWidth,el.scrollWidth]));
        });
        if(dir){fs.mkdirSync(dir,{recursive:true});await p.screenshot({path:path.join(dir,'picker-'+state+'-'+engine+'-'+width+'.png')})}
        assert.deepEqual(layout,[],engine+' '+state+' '+width+' '+JSON.stringify(layout));
      }
      console.log('PASS WORLD736 picker',engine,state,a.team?.join(',')||a.issue);
    }catch(e){
      console.error(engine,state,await p.evaluate(()=>({open:real440.WorldBoss.open(),ready:real440.WorldBoss.ready(),plans:window.plans736,official:real440.WorldBoss.state(),pcp:window.picker736?.(),head:document.querySelector('#evt-pick-head')?.innerText,screen:document.querySelector('#screen-raid')?.innerText.slice(-420),chip:document.querySelector('.pm-chip')?.innerText,forbidden736})));
      throw e;
    }
  };
  await setup(browser,390,probe,p=>prepare(p,state),p=>p.addInitScript(init,state));
}
if(require.main===module)(async()=>{
  for(const engine of ['chromium','firefox']){
    const browser=await play[engine].launch({headless:true});
    try{for(const state of (process.env.CASE736||'first,second,normal,elite,chroma,unknown').split(','))await run(browser,state)}
    finally{await browser.close()}
  }
})().catch(e=>{console.error(e);process.exitCode=1});
