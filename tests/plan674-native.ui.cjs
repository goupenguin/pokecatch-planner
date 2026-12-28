'use strict';
// Local game with a fixture map entry and computed-result fixtures. The
// planner button, iframe handshake, native picker, drag, save and reply are real.
const assert=require('node:assert/strict'),path=require('node:path');
const pw=require(process.env.PCP_PLAYWRIGHT||'playwright');
const {open,inject}=require('./vx633-all-teamswitch-matrix.test.cjs');
const {body}=require('./plan674-boss-list.ui.cjs');
const host='https://pokecatch-online.app';
const expected=['m0','m1','m2','m3','m4','m6'];
async function run(browser){
  const p=await open(browser,1280,800);
  p.setDefaultTimeout(16000);
  let frame;
  try{
    await p.evaluate(()=>{
      const a=client633,s=a.Game.S;
      s.mons=s.mons.slice(0,16).map((m,i)=>({...m,id:[248,473,461,464,471,131,409,142,376,149,9,130,229,3,429,65][i],
        level:100,rank:5}));
      const away=[5,10,11].map(i=>s.mons[i]);
      s.mons=s.mons.filter(m=>!away.includes(m));
      s.under.slots=[{mons:away,bay:0,start:Date.now(),end:Date.now()+3600000,theme:'dark',from:1,res:{at:[1],floors:1}}];
      const src=s.mons[1];
      s.candy={...a.CandyRun.state(),run:{day:a.CandyRun.dayKey(),type:'ice',mons:[{...src,uid:'c:'+src.uid,src:src.uid}]}};
      s.team=['m0','m1','m2','m3','m4','m7'];
      s.eventTeams={'zone:145':['m2','m3','m4','m1','m0','m7']};
      a.Game.save();
      window.screen633='map';
      document.querySelector('#screen-raid').classList.remove('active');
      document.querySelector('#screen-map').classList.add('active');
      const el=document.createElement('button');
      el.dataset.lzTeam='145';el.textContent='Edit';
      document.querySelector('#map-root').append(el);
      window.trace674={opens:0,sent:[],go:0};
      el.onclick=()=>{trace674.opens++;a.EventTeam.open(145,{key:'zone:145',zone:145,size:6,cap:100,label:'Raid'})};
      addEventListener('message',e=>{if(e.data?.pcp==='set-team')trace674.sent.push(e.data.uids)});
      document.addEventListener('click',e=>{if(e.target.closest('#evt-go,[data-zone],[data-mr-go]'))trace674.go++},true);
    });
    await inject(p);
    await p.route(host+'/planner.html*',r=>r.fulfill({path:path.resolve(process.env.CHROME515||'chrome','planner.html')}));
    await p.route(host+'/app.js*',r=>r.fulfill({contentType:'text/javascript',body}));
    await p.addInitScript(version=>{
      if(parent===window)return;
      window.browser={runtime:{id:'offline633',getManifest:()=>({version}),getURL:f=>location.origin+'/'+f,
        sendMessage:async()=>({}),onMessage:{addListener(){}}},storage:{local:{get:async()=>({}),
        set:async()=>{},remove:async()=>{}},onChanged:{addListener(){}}}};
    },require(path.resolve(process.env.CHROME515||'chrome','manifest.json')).version);
    await p.locator('[data-pcp=btn]').evaluate(b=>b.click());
    frame=await (await p.waitForSelector('iframe[data-pcp=panel][data-health=ok]')).contentFrame();
    await frame.waitForFunction(()=>window.PCP_APP?.data()?.moves);
    const snap=await p.evaluate(()=>test633.snapshot());
    const before=await p.evaluate(()=>saved633().eventTeams['zone:145']);
    await frame.evaluate(()=>{
      PCP_APP.fixture674();
      window.replies674=[];
      addEventListener('message',e=>{if(e.data?.pcp==='set-team-st'&&e.data.done)
        replies674.push({ok:e.data.ok,msg:e.data.msg})});
    });
    for(const valid of [false,true]){
      const draft=await frame.evaluate(({s,valid})=>{
        if(!valid)s.seed={...s.seed,id:'retired-test-profile'};
        return probe674.native674(s);
      },{s:snap,valid});
      assert.match(draft.title,/25(?:\.0+)?%/);
      assert.match(draft.visible,/战槌龙/);assert.match(draft.copy,/战槌龙/);
      assert.doesNotMatch(draft.copy,/拉普拉斯/);
      assert.deepEqual(draft.uids,expected);
      await frame.locator('#pcp-boss-setteam').click();
      await frame.waitForFunction(n=>replies674.length===n,valid?2:1);
      const receipt=await frame.evaluate(()=>({...replies674.at(-1),display:document.querySelector('#pcp-boss-setmsg')?.textContent}));
      assert.equal(receipt.ok,valid,receipt.msg);
      assert(receipt.display?.includes(receipt.msg),receipt.display||receipt.msg);
      if(!valid){
        assert.match(receipt.msg,/切换|变化|换号/);
        assert.deepEqual(await p.evaluate(()=>saved633().eventTeams['zone:145']),before);
        assert.equal(await p.evaluate(()=>trace674.opens),0);
      }else assert.match(receipt.msg,/已核对顺序，未开战/);
    }
    const state=await p.evaluate(()=>({
      ...trace674,slots:[...document.querySelectorAll('#evt-team > .slot')].map(n=>n.dataset.uid),
      saved:saved633().eventTeams['zone:145'],actual:client633.Game.zoneTeam(145).slice(),
      under:saved633().under.slots[0].mons.map(m=>m.uid),main:saved633().team
    }));
    assert.equal(state.opens,1);assert.equal(state.go,0);
    assert.deepEqual(state.sent,[expected,expected]);
    for(const key of ['slots','saved','actual'])assert.deepEqual(state[key],expected,key);
    assert.deepEqual(state.under,['m5','m10','m11']);
    assert.deepEqual(state.main,['m0','m1','m2','m3','m4','m7']);
    assert.deepEqual(p.errors,[]);
    console.log('PASS',browser.browserType().name(),'stale owner blocked, 25% reserve -> picker, save, actual and receipt. No battle');
  }catch(e){
    console.error(p.errors,await p.evaluate(()=>[window.trace674,window.test633?.status()]),
      await frame?.evaluate(()=>[window.replies674,document.querySelector('#pcp-boss-setmsg')?.textContent]));
    throw e;
  }finally{await p.close()}
}
(async()=>{
 for(const name of ['chromium','firefox']){
  const b=await pw[name].launch({headless:true});
  try{await run(b)}finally{await b.close()}
 }
})().catch(e=>{console.error(e);process.exitCode=1});
