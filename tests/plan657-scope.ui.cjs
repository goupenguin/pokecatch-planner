'use strict';
// Exercise the actual nested content script. Test hooks expose existing functions
// in the synthetic page only. Never flatten the scopes into a shared VM.
const assert=require('node:assert/strict'),fs=require('node:fs'),run=require('./page407.cjs');
const engine=process.env.ENGINE407||'chromium';
async function prepare407(page,kind){
  const inject=page.addScriptTag.bind(page);
  page.addScriptTag=opts=>{
    if(opts.path!=='chrome/game.js')return inject(opts);
    let s=fs.readFileSync(opts.path,'utf8');
    const expose=(mark,hook)=>{
      assert.equal(s.split(mark).length,2,mark);
      s=s.replace(mark,()=>hook+'\n'+mark);
    };
    expose('function watchTick(){',`
      window.probe657={
        watch(){lastUserInput583=monoNow583()-180000;syncWatch();return [watchPeriod,deepIdleActive583]},
        secondary(){
          const old=pureAFK;
          pureAFK=true;tabOwner.leave();
          wildFastTimer=automation212.start('lock',60000,()=>{});
          try{watchTick();return [!!wildFastTimer,watchPeriod]}
          finally{pureAFK=old;tabOwner.enter();syncWatch()}
        }
      };
    `);
    expose('function roamOwner222(S){',`
      probe657.idle=()=>{
        const snapshot={wildLock,wildLockRec,wildData,wildPace,wildNav,hunt,huntBusy,wildPending84,travelling,pilot7,pureAFK};
        const watch=probe657.watch;
        try{
          wildData=wildData||{ch:[]};
          // The default profile can already have a live hunt. Isolate each state.
          hunt=null;huntBusy=false;wildLock=null;wildNav=false;wildPending84=false;travelling=false;pilot7=null;
          const result={free:watch()};
          wildLock={ci:77777,nm:'Route 1'};
          wildLockRec={status:'free',left:600,wait:580};wildPace={ms:2500};
          result.far=watch();
          wildLockRec.wait=72;result.close=watch();
          pureAFK=true;result.closeQuiet=watch();pureAFK=false;
          wildLockRec.wait=580;wildLockRec.left=43;result.enter=watch();
          wildLockRec.left=600;wildPace.ms=400;result.fast=watch();
          wildPace.ms=2500;wildLockRec.status='handoff';result.transfer=watch();
          wildLockRec=null;result.refresh=watch();
          wildLock=null;hunt={pending:true};result.hunt=watch();hunt=null;
          wildNav=true;result.nav=watch();wildNav=false;
          huntBusy=true;result.busy=watch();huntBusy=false;
          wildPending84=true;result.pending=watch();wildPending84=false;
          travelling=true;result.travel=watch();travelling=false;
          pilot7={on:true,end:Date.now()+3600000,nextMap:Date.now()+50000};result.deadline=watch();
          pilot7=null;result.recovered=watch();
          return result;
        }finally{
          ({wildLock,wildLockRec,wildData,wildPace,wildNav,hunt,huntBusy,wildPending84,travelling,pilot7,pureAFK}=snapshot);
          lastUserInput583=monoNow583();syncWatch();
        }
      };
    `);
    expose('  async function pumpTick(S,effNode){',`
      probe657.pump=async()=>{
        const RealDate=window.Date;
        const S={adv:{chapter:92,unlocked:101,node:0,nodes:[{type:'wild',name:'Route 16'},{type:'wild',name:'Route 16'}]}};
        let seen=0;const count=()=>seen++;document.addEventListener('click',count,true);
        try{
          window.Date=class extends RealDate{getHours(){return 23}};
          await pumpTick(S,0);const running=AR.why;
          S.adv.node=2;
          S.adv.battle={kind:'wild',enemies:[{id:25,shiny:true}]};
          await pumpTick(S,2);
          const stop=AR.why;
          S.adv.chapter=1;
          const crossing=pcpPumpPlan(S,{night:true,shinyNow:true});
          return [running,stop,seen,crossing];
        }finally{window.Date=RealDate;document.removeEventListener('click',count,true)}
      };
    `);
    expose('  function legLines(F,S,b){',`
      probe657.legend=()=>legLines({},mock,mock.adv.battle).map(r=>r.txt).join(' ');
      probe657.record=(wins,total)=>{const h=LEG['150:150'];h.w92=wins;h.n92=total};
      probe657.card=()=>{bossLive201();return document.querySelector('[data-pcp="boss-live"]')?.textContent};
    `);
    return inject({content:s});
  };
  if(kind==='boss'||kind==='pity')await page.evaluate(isPity=>{
    mock.adv.zone={id:150,foe:150,tries:1};
    mock.adv.battle={kind:'boss',zone:150,enemies:[{id:150,uid:'boss1',maxHp:400,hp:300}]};
    mock.stats.wins=3;mock.road=[1,2,3,4,5,6];mock.eventTeams['zone:150']=mock.road;
    mock.legTries={150:isPity?250:2};store161();
    window.eval657=0;window.chosen657=[];
    const send=browser.runtime.sendMessage;
    browser.runtime.sendMessage=async msg=>{
      if(msg?.pcp==='bossEval'){eval657++;chosen657.push(JSON.stringify(msg));return {win:.875}}
      return send(msg);
    };
    document.getElementById('screen-adventure').classList.add('active');
  },kind==='pity');
}
async function scenario(kind,width=390,height=844){
  await run(async(page,errors)=>{
    const initial=await page.evaluate(()=>localStorage.getItem('gachamon-save-v1'));
    if(kind==='boss'||kind==='pity'){
      await page.evaluate(()=>probe657.legend());
      await page.waitForFunction(()=>eval657>0,null,{timeout:3500});
      await page.waitForFunction(()=>!!document.querySelector('[data-pcp=minbar]'),null,{timeout:3500});
      const out=await page.evaluate(()=>{
        const text=probe657.legend();
        try{return {text,card:probe657.card(),count:eval657,inputs:chosen657}}
        catch(error){return {text,err:String(error)}}
      });
      assert(!out.err,JSON.stringify(out));
      assert.match(out.text,/估胜 87\.5%/);assert.doesNotMatch(out.text,/读不出来/);
      assert.match(out.card,/估胜 87\.5%/);assert.match(out.card,/剩余体力 75%/);
      assert.equal(out.count,1,JSON.stringify(out));
      assert.ok(out.text.includes('本轮已投 '+(kind==='pity'?250:2)+' 球'),out.text);
      assert.ok(out.card.includes('投球 '+(kind==='pity'?250:2)+' 次'),out.card);
      for(const s of [out.text,out.card]){
        assert.match(s,/投球序号待同步/);
        assert.doesNotMatch(s,/50% 约|90% 约|独立估算/);
        assert(s.includes(kind==='pity'?'1.28%':'1.18%'),s);
      }
      if(process.env.PCP_SHOTS657)await page.screenshot({path:require('path').join(process.env.PCP_SHOTS657,kind+'657-'+engine+'-'+width+'.png')});
      const [mixed,low]=await page.evaluate(()=>[[3,5],[0,10]].map(([w,n])=>{
        probe657.record(w,n);
        return [probe657.legend(),probe657.card()];
      }));
      for(const t of [...mixed,...low]){
        assert.match(t,/投球序号待同步/);
        assert.doesNotMatch(t,/50% 约|90% 约|独立估算/);
      }
      for(const t of low)assert.match(t,/低于估胜/);
    }else if(kind==='pump'){
      const [run,stop,clicks,crossing]=await page.evaluate(()=>probe657.pump());
      assert.match(run,/16号道路/);assert.match(stop,/异色/);assert.equal(clicks,0);
      assert.equal(crossing.act,'wait');assert.match(crossing.why,/异色/);
    }else if(kind==='secondary'){
      const [hasLock,period]=await page.evaluate(()=>probe657.secondary());
      assert.equal(hasLock,false);assert(period>0);
    }else{
      const x=await page.evaluate(()=>probe657.idle());
      for(const k of ['free','far','recovered'])assert(x[k][1]&&x[k][0]>=15000,JSON.stringify(x));
      for(const k of ['close','closeQuiet','enter','fast','transfer','refresh','hunt','nav','busy','pending','travel','deadline']){
        assert.deepEqual(x[k],[1000,false],k+' '+JSON.stringify(x));
      }
    }
    assert.equal(await page.evaluate(()=>localStorage.getItem('gachamon-save-v1')),initial);
    assert.deepEqual(errors,[]);console.log('PASS',engine,kind,width);
  },{width,height,economy:false,mini:false,prepare407:page=>prepare407(page,kind)});
}
(async()=>{
  const args=process.argv.slice(2);
  for(const k of args.length?args:['idle','secondary','pump','boss','pity']){
    try{
      await scenario(k);
      if((k==='boss'||k==='pity')&&process.env.PCP_SHOTS657){await scenario(k,820,1180);await scenario(k,1280,800)}
    }catch(e){console.error('FAIL',k,e);process.exitCode=1}
  }
})();
