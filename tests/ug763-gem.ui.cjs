'use strict';
// Synthetic local openings on the public client, including stale stock before dispatch.
const assert=require('node:assert/strict');
const play=require(process.env.PCP_PLAYWRIGHT||'playwright');
const {selected}=require('./client673.cjs');
const {open,inject}=require('./vx633-all-teamswitch-matrix.test.cjs');
async function check(browser,own,kind,mutate){
  const p=await open(browser,390,844);
  p.setDefaultTimeout(24000);
  try{
    await p.evaluate(({hash,own})=>{
      const a=client633,G=a.Game,S=G.S;
      const script=document.createElement('script');script.type='application/json';script.src='/bundle/app.'+hash+'.js';document.head.append(script);
      const list=Cloud.friends.list.slice(0,1);
      list[0].pts=15;list[0].lend=[{u:'p0',id:248,level:95,rank:4,shiny:false}];
      Object.assign(S.trainer,{id:'yield-test',since:12});
      S.mons=S.mons.slice(0,13);
      S.mons.forEach((m,i)=>Object.assign(m,{level:i<10?1:100,rank:i<10?0:5,xp:0,shiny:false,...(i<10?{}:{id:[445,149,373][i-10]})}));
      S.eventTeams={};
      Object.assign(S.under,{sent:0,n:977,best:392,top:392,extra:0,next:['ossuary'],opened:[0,0,0,0,0],geodes:[0,0,0,0,own]});
      S.travel={to:['kanto','johto','hoenn','sinnoh','unova','kalos']};
      for(const r of a.STORY.REGIONS)if(S.travel.to.includes(r.key))r.open=true;
      void a.Adventure.state;
      window.screen633='underground';
      a.Cloud.friends.test?.(list);window.Cloud={friends:{list,loaded:true,isTest:true}};window.Game=G;
      a.App.refresh=()=>a.Screens.underground.render();
      document.querySelector('#screen-raid').classList.remove('active');
      document.querySelector('#screen-underground').classList.add('active');
      a.Screens.underground.enter();a.Screens.underground.render();G.save();
      window.debug763={workers:[],output:[],choices:[]};
      const post=Worker.prototype.postMessage;
      Worker.prototype.postMessage=function(m,...args){
        if(m?.jobs?.some(x=>x.job?.lend440)){
          const s=m.snap;
          debug763.workers.push([s.ugGoal,s.ugGem745,s.localUnder689,s.client640,s.under.opened4,s.under.geodes[4],s.under.seq,m.jobs[0].job.lend440.offers.length]);
          this.addEventListener('message',({data:d})=>{if(d?.t==='done')debug763.output.push([d.res?.gem745?.state,d.res?.gem745?.own,d.res?.gem745?.hits?.[0],d.res?.borrow440?.after?.floor,d.res?.borrow440?.planned?.floor]);});
        }
        return post.call(this,m,...args);
      };
    },{hash:selected.hash.slice(0,10),own});
    await inject(p,src=>src.replace('window.batch633=async()=>{',`window.batch633=async()=>{
      ugPreference='mega';ugGem745='dragon';priorityFriends633={groups:[PCP.inputHash('guest0')],mode:'prefer',labels:{}};
      const orig=PCP.jointDepartures689;
      PCP.jointDepartures689=(p,used,opts)=>{
        const winner=orig(p,used,opts);
        debug763.choices.push([opts.goal,opts.gem745?.state,opts.gem745?.own,winner.borrow,winner.geodes763,winner.earned763]);
        return winner;
      };`)
      .replace("const rows=['dark','crystal','volcanic'].map","const rows=['ossuary'].map")
      .replace("return {b,bay,start:1,team","return {b,bay,start:150,team")
      .replace("await batch8('prepare');",`
        const preview=await previewUnified568(offer8,s,species,null,true);
        debug763.preview=preview?.byBay.get(0)?.value;
        window.status763=()=>({note:note8,busy:busy8});
        await batch8('prepare');
        return {prepared:ticket8?.prepared,note:note8,head:ticket8?.rows[0]?.value,floor:ticket8?.rows[0]?.floor,debug:debug763};
      `));
    const result=await p.evaluate(()=>batch633());
    assert.equal(result.prepared,true);
    const expected=own===6?1:0;
    assert.equal(result.debug.preview,expected);
    assert.equal(result.head,expected);
    assert.equal(result.floor,expected?190:189);
    assert.equal(result.debug.workers.length,1);
    assert.equal(result.debug.output[0][0],'local');
    assert.equal(result.debug.output[0][1],own);
    assert.equal(result.debug.choices.length,2);
    assert(result.debug.choices.every(c=>c[3]===1-expected&&c[4]===expected&&c[5]===expected));
    if(mutate)await p.evaluate(key=>{const g=client633.Game;g.S.under[key][4]++;g.save()},mutate);
    await p.locator('[data-batch8=send]').first().click();
    await p.waitForFunction(()=>!status763().busy);
    const sent=await p.evaluate(()=>{
      const {under}=saved633(),x=under.slots[0];
      return {note:status763().note,n:under.n,sent:under.sent,floor:x?.res.floors,geo:x&&client633.Underground.lootSum(x,x.res.floors).geodes[4],loan:x?.team.some(u=>u.startsWith('f:'))};
    });
    console.log(kind,own,mutate||'send',sent.sent,sent.geo,sent.loan);
    if(mutate){
      assert.equal(sent.n,977);
      assert.equal(sent.sent,0);
      assert.match(sent.note,/晶洞库存或开洞顺序已变化/);
      assert.deepEqual(p.errors,[]);
      return;
    }
    assert.equal(sent.n,978);
    assert.equal(sent.sent,1);
    assert.equal(sent.floor,result.floor);
    assert.equal(sent.geo,expected);
    assert.equal(sent.loan,!expected);
    assert.deepEqual(p.errors,[]);
  }finally{await p.close()}
}
(async()=>{
  for(const e of process.argv.slice(2).length?process.argv.slice(2):['chromium','firefox']){
    const b=await play[e].launch({headless:true});
    try{
      for(const own of [6,5,7])await check(b,own,e);
      for(const key of ['geodes','opened'])await check(b,6,e,key);
    }finally{await b.close()}
  }
})().catch(err=>{console.error(err);process.exitCode=1});
