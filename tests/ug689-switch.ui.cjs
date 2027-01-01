'use strict';
// Use a complete public client and in-memory accounts. Measure the switch
// separately from the advisor. The common fixture supplies event proposals.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const pw=require(process.env.PCP_PLAYWRIGHT||'playwright'),root=process.cwd();
const sp=require('../chrome/data/species.json').sp;
const tools=dir=>{
  const entry=require.resolve('./vx633-all-teamswitch-matrix.test.cjs');
  delete require.cache[entry];
  try{process.chdir(dir);return require(entry)}finally{process.chdir(root)}
};
const runs=[['candidate',tools(root)]];
if(process.env.PCP_BASE689)runs.unshift(['reference',tools(path.resolve(process.env.PCP_BASE689))]);
async function sample(browser,which,h,round){
  const engine=browser.browserType().name(),p=await h.open(browser,390,844);
  try{
    p.setDefaultTimeout(25000);
    const count=await p.evaluate(ids=>{
      const a=client633,g=a.Game;
      void a.Adventure.state;
      const mons=g.S.mons,own=new Set(mons.map(m=>m.id+'_'+Number(!!m.shiny)));
      for(const shiny of [false,true])for(const id of ids){
        if(mons.length>=1544||!g.DEX[id]||own.has(id+'_'+Number(shiny)))continue;
        mons.push({uid:'extra'+mons.length,id,rank:mons.length%6,level:80+mons.length%21,xp:0,shiny});
      }
      g.save();return mons.length;
    },Object.keys(sp).map(Number));
    assert(count>=1500);
    await h.inject(p,src=>src
      .replace('async function doSetEventTeam(',`async function doSetEventTeam(...args689){
        const t=window.metric689;if(!t)return impl689(...args689);
        const start=performance.now();t.calls++;
        try{return await impl689(...args689)}finally{t.fill+=performance.now()-start}
      }
      async function impl689(`)
      .replace('async function doSetTeam(',`async function doSetTeam(...args689){
        const t=window.metric689;if(!t)return partyImpl689(...args689);
        const start=performance.now();t.calls++;
        try{return await partyImpl689(...args689)}finally{t.fill+=performance.now()-start}
      }
      async function partyImpl689(`));
    await p.evaluate(()=>{
      const g=client633.Game,save=g.save,parse=JSON.parse,get=Storage.prototype.getItem;
      const key=client633.CONFIG.SAVE_KEY;
      g.save=function(...args){
        const t=window.metric689;if(!t)return save.apply(this,args);
        t.saves++;const a=performance.now();
        try{return save.apply(this,args)}finally{t.saveMs+=performance.now()-a}
      };
      Storage.prototype.getItem=function(k){
        const t=window.metric689;
        if(k!==key||!t)return get.call(this,k);
        const a=performance.now(),out=get.call(this,k);t.readMs+=performance.now()-a;t.reads++;return out;
      };
      // Count the independent test receipt separately from page and planner work.
      const verify=window.saved633;
      let testing=false;
      window.saved633=function(...args){
        testing=true;
        try{return verify.apply(this,args)}finally{testing=false}
      };
      JSON.parse=function(s,...args){
        const t=window.metric689;
        if(!t||s?.length<75000)return parse.call(this,s,...args);
        const a=performance.now(),out=parse.call(this,s,...args);
        if(out?.trainer&&out?.mons){if(testing)t.external++;else t.inApp++;t.parses++;t.parseMs+=performance.now()-a}
        return out;
      };
      const legal=PCC.teamLegal;
      PCC.teamLegal=function(...args){
        const t=window.metric689;if(t)t.legal++;
        return legal.apply(this,args);
      };
      addEventListener('pointerdown',e=>{
        if(window.metric689&&e.target.closest?.('#evt-team .slot,#evt-pc .pc-cell,#evt-lend .pc-cell,#pc-grid .pc-cell,#team-slots .slot'))metric689.moves++;
      },true);
      addEventListener('input',e=>{
        if(window.metric689&&['evt-search','pc-search'].includes(e.target.id))metric689.searches++;
      },true);
      addEventListener('click',e=>{
        if(window.metric689&&e.target.closest?.('#evt-go,[data-ug-go],[data-cr-go],[data-bb-go],#evt-opt,[data-league],[data-zone],[data-wb-atk],[data-mr-go],[data-mr-hb-go],[data-raid-go],[data-f15-go]'))metric689.unsafe++;
      },true);
    });
    const cdp=engine==='chromium'?await p.context().newCDPSession(p):null;
    if(cdp)await cdp.send('Performance.enable');
    const stats=async()=>cdp?Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics
      .filter(m=>['TaskDuration','ScriptDuration','LayoutDuration','RecalcStyleDuration'].includes(m.name))
      .map(m=>[m.name,m.value*1000])):{};
    const report=[];
    const rows=[...h.cases,h.daily,{key:'party'}];
    for(const c of rows){
      if(process.env.PCP_CASE689&&!new RegExp(process.env.PCP_CASE689).test(c.key))continue;
      const world=h.isWorld633(c);
      if(world)await h.prepareWorld633(p,c);
      const initial=await stats();
      await p.evaluate(()=>window.metric689={calls:0,fill:0,external:0,inApp:0,moves:0,searches:0,reads:0,readMs:0,parses:0,parseMs:0,legal:0,saves:0,saveMs:0,unsafe:0});
      const start=performance.now();
      if(c.key==='party'){
        const r=await h.party(p);
        assert(r.result.ok,JSON.stringify(r.result));
        assert.deepEqual(r.saved,r.wanted);assert.deepEqual(r.slots,r.wanted);
      }else if(world){
        await h.runWorld633(p,c);
      }else{
        await h.scene(p,c);
        if(c.manual)await p.locator('[data-pcp-resume="1"]').first().tap();
        await h.receipt(p,c);
      }
      const wall=performance.now()-start;
      const t=await p.evaluate(()=>{const r=metric689;window.metric689=null;return r});
      const end=await stats();
      // World capture checks the initial offer and the final saved order.
      assert.equal(t.unsafe,0);
      assert.equal(t.external,world&&c.key==='zone:493'?2:1);
      assert.equal(t.external+t.inApp,t.parses);
      for(const k in end)t[k]=end[k]-initial[k];
      const line={which,engine,round,key:c.key,count,wall,...t};
      for(const k in line)if(Number.isFinite(line[k]))line[k]=+line[k].toFixed(2);
      report.push(line);
      if(process.env.PCP_LOG689)fs.appendFileSync(process.env.PCP_LOG689,JSON.stringify(line)+'\n');
      console.log('PASS',engine,which,c.key,'ms',Math.round(line.fill),'moves',line.moves,'reads',line.reads,'parses',line.parses,'searches',line.searches,'legal',line.legal);
      if(c.key!=='party')await h.close(p);
    }
    assert(report.length);assert.deepEqual(p.errors,[]);
  }finally{await p.close()}
}
(async()=>{
  for(const engine of process.env.ENGINE407?[process.env.ENGINE407]:['chromium','firefox']){
    const b=await pw[engine].launch({headless:true});
    try{
      for(let i=1;i<=Number(process.env.PCP_ROUNDS689||1);i++)
        for(const [which,h] of i%2?runs:runs.slice().reverse())await sample(b,which,h,i);
    }finally{await b.close()}
  }
})().catch(e=>{console.error(e);process.exitCode=1});