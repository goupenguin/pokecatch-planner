'use strict';
// Public game code, blocked network and a synthetic trainer. Only the starting
// recommendation is supplied here. The worker, editors and expedition are real.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const pw=require(process.env.PCP_PLAYWRIGHT||'playwright');
const {open,inject}=require('./vx633-all-teamswitch-matrix.test.cjs');
const client=require('./client673.cjs').selected;
assert.equal(client?.version,'0.6.41','supply the pinned 0.6.41 client');
async function setup888(page,mode){
  await page.evaluate(({hash,mode})=>{
    const a=client633,G=a.Game,S=G.S;
    const tag=document.createElement('script');tag.type='application/json';tag.src='/bundle/app.'+hash+'.js';document.head.appendChild(tag);
    const friends=Cloud.friends.list.slice(0,1);
    friends[0].lend=[{u:'p0',id:74451,rank:5,level:100,shiny:true}];
    a.Cloud.friends.test?.(friends);window.Cloud={friends:{list:friends,loaded:true,isTest:true}};window.Game=G;
    Object.assign(S.trainer,{id:411,since:5});
    const weak=['empty','weak'].includes(mode);
    if(mode!=='empty')for(let id=1;id<=721;id++)S.dex[id]={shiny:1,caught:1};
    S.mons=S.mons.slice(0,13);
    S.mons.forEach((m,j)=>{
      if(j<10){m.level=1;return}
      Object.assign(m,{id:[130,149,248][j-10],level:weak?80:100,rank:weak?1:4,shiny:false,xp:0,reg:'kanto'});
    });
    Object.assign(S.under,{n:weak?2:8,top:260,next:['volcanic'],extra:0,sent:0,slots:[],used:{}});
    S.eventTeams={'under:0':['m10','m11','m12']};
    S.travel={to:['kanto','johto','hoenn','sinnoh','unova','kalos']};
    for(const r of a.STORY.REGIONS)if(S.travel.to.includes(r.key))r.open=true;
    void a.Adventure.state;
    window.screen633='underground';a.App.refresh=()=>a.Screens.underground.render();
    document.querySelector('#screen-raid').classList.remove('active');
    document.querySelector('#screen-underground').classList.add('active');
    a.Screens.underground.enter();a.Screens.underground.render();G.save();
    window.run888={mode,calls:0,go:0,ids:0};
    const post=Worker.prototype.postMessage;
    Worker.prototype.postMessage=function(msg,...args){
      for(const {job} of msg?.jobs||[])if(job?.lend440){
        run888.input=[msg.snap.ugStart,!!msg.snap.client640,!!job.fixed252,job.lend440.offers.length];
        run888.calls++;run888.ids+=Number(/LocalName|f:guest|guest[0-9]/.test(JSON.stringify(msg)));
      }
      return post.call(this,msg,...args);
    };
    document.addEventListener('click',e=>{if(e.target.closest('[data-ug-go]'))run888.go++},true);
  },{hash:client.hash.slice(0,10),mode});
}
module.exports={setup888};
async function run(browser,mode,w=390,h=844){
 const page=await open(browser,w,h);
 try{
  await setup888(page,mode);
  await inject(page,s=>s.replace('window.batch633=async()=>{',`window.batch633=async()=>{
      ugPreference='mega';ugStartPref602=run888.mode==='manual'?1:0;`)
    .replace("const rows=['dark','crystal','volcanic'].map","const rows=['volcanic'].map")
    .replace("await batch8('prepare');",`
      const fixture=offer8;
      window.state888=()=>({note:note8,busy:ugBatch.busy,ready:ugBatch.job?.prepared,goal:offer8?.goal,
        from:+document.querySelector('[data-ug-from="0"]')?.value,
        selected:saved633().eventTeams['under:0'],sent:saved633().under.sent,
        rows:ugBatch.job?.rows.map(r=>[r.bay,r.start,r.floor,r.guest?.bonus,r.value]),...run888});
      window.prepare888=async()=>{offer8=fixture;await batch8('prepare');return state888()};
      return {goal:fixture.goal,day:fixture.day,fixed:s.localUnder689,seq:s.under.seq};
    `));
  const input=await page.evaluate(()=>batch633());
  assert.equal(input.goal,'mega');assert(input.fixed);assert.equal(input.seq,['empty','weak'].includes(mode)?2:8);
  const out=await page.evaluate(()=>prepare888());
  console.log('PREPARED',mode,JSON.stringify(out));
  assert.deepEqual(out.input,[mode==='manual'?1:0,true,true,1]);
  assert.equal(out.calls,1);
  assert.equal(out.ready,true);assert.equal(out.ids,0);assert.equal(out.sent,0);assert.equal(out.go,0);
  assert.equal(out.rows.length,1);
  const [bay,start,floor,bonus]=out.rows[0];
  assert.equal(bay,0);assert.equal(out.from,start);
  if(['manual','empty','weak'].includes(mode)){
    assert.equal(start,1);
    assert.equal(bonus,undefined);
    assert.deepEqual(out.selected,['m10','m11','m12']);
  }
  else{
    assert.equal(start,150);
    assert.equal(bonus,15);
    assert.equal(out.selected.filter(u=>u.startsWith('f:')).length,1);
  }
  const real=await page.evaluate(async start=>{
    const {Game:G,Underground:U}=client633;
    const team=G.S.eventTeams['under:0'].map(u=>G.getMon(u));
    const result=await U.simulate(team,U.themeOf('volcanic'),start,G.S.under.n);
    const held=G.getMon('f:guest0:p0'),own=[G.getMon('m10'),G.getMon('m11')];
    const at150=await U.simulate([...own,held],U.themeOf('volcanic'),150,G.S.under.n);
    return [result.floors,U.lootSum({res:result},result.floors).geodes[4],at150.floors,U.lootSum({res:at150},at150.floors).geodes[4]];
  },start);
  const weak=['empty','weak'].includes(mode);
  assert.deepEqual(real.slice(0,2),[floor,out.rows[0][4]],'selected floors and mega geodes must match the public client');
  assert.equal(real[1],start===150?1:0);
  assert.deepEqual(real.slice(2),weak?[mode==='empty'?149:159,0]:[249,1],'same loan with different dex and ranks');
  const send=page.locator('[data-batch8=send]').first();
  if(process.env.PCP_SHOTS){
    fs.mkdirSync(process.env.PCP_SHOTS,{recursive:true});
    await send.scrollIntoViewIfNeeded();
    await page.screenshot({path:path.join(process.env.PCP_SHOTS,'ug888-'+browser.browserType().name()+'-'+mode+'-'+w+'.png')});
  }
  if(mode==='account')await page.evaluate(()=>{const G=client633.Game;G.S.trainer.id++;G.save()});
  if(mode==='changed')await page.evaluate(()=>{document.querySelector('[data-ug-from="0"]').value='1'});
  if(await send.isVisible())await send.click();
  await page.waitForFunction(()=>!state888().busy,null,{timeout:30000});
  const result=await page.evaluate(()=>({state:state888(),slots:saved633().under.slots.map(s=>[s.bay,s.from||1,s.res?.floors]),
    edited:document.querySelectorAll('.ug-bay[data-bay="0"] [data-ug-slot]').length}));
  console.log('AFTER',mode,JSON.stringify(result));
  if(['account','changed'].includes(mode)){
    assert.equal(result.state.go,0);assert.equal(result.slots.length,0);
  }else{
    assert.equal(result.state.go,1);assert.equal(result.state.sent,1);
    assert.deepEqual(result.slots,[[0,start,floor]]);
    assert.equal(result.edited,0,'in-flight bays have no editable slots');
  }
  assert.deepEqual(page.errors,[]);
  console.log('PASS',browser.browserType().name(),w,mode,start,floor);
 }catch(error){
  console.error(await page.evaluate(()=>[window.state888?.(),window.test633?.status()]).catch(()=>null));
  throw error;
 }finally{await page.close()}
}
if(require.main===module)(async()=>{
 const b=await pw[process.env.ENGINE407||'chromium'].launch({headless:true});
 try{
  const modes=process.argv.slice(2);
  for(const mode of modes.length?modes:['auto','manual','empty','weak','account','changed'])await run(b,mode);
  if(!modes.length)for(const [w,h] of [[820,1180],[1280,800]])await run(b,'auto',w,h);
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
