'use strict';
// Offline only. The real client handles each native button. Hold only its
// synthetic save acknowledgement to exercise both async delivery paths.
const assert=require('node:assert/strict'),fs=require('node:fs'),cp=require('node:child_process');
const run=require('./candy514.ui.cjs'),engine=process.env.ENGINE407||'chromium';
const from=process.env.REF646||'79fcd0a7';
const baseline=cp.execFileSync('git',['show',from+':chrome/game.js'],{encoding:'utf8',maxBuffer:16e6,windowsHide:true});
const candidate=fs.readFileSync('chrome/game.js','utf8');
function prepare(mode){
  const game=real440.Game,state=game.S,base={...game.makeMon(1,60,{shiny:false}),rank:3,reg:'kanto'};
  for(let i=state.mons.length;i<1544;i++)state.mons.push({...base,uid:1000+i});
  state.candyRare=false;game.save();real440.Screens.team.render();
  const set=Storage.prototype.setItem,click=HTMLButtonElement.prototype.click;
  localStorage.setItem('pcp-render74','lite');
  const stats=window.receipts646={sent:0,acks:0,early:0,times:[],delays:0,sweeps:0,after:0};
  const timer=window.setTimeout;
  window.setTimeout=function(fn,ms,...args){
    if(ms===40&&String(fn).includes('syncAnimations')){
      if(feeding)stats.sweeps++;
      if(stats.end)stats.after++;
    }
    return timer.call(this,fn,ms,...args);
  };
  let feeding=false;
  HTMLButtonElement.prototype.click=function(...args){
    if(!this.classList.contains('dc-candy'))return click.apply(this,args);
    if(stats.sent!==stats.acks)stats.early++;
    stats.sent++;stats.times.push(performance.now());feeding=true;
    try{return click.apply(this,args)}finally{feeding=false}
  };
  Storage.prototype.setItem=function(key,raw){
    if(!feeding||key!=='gachamon-save-v1')return set.call(this,key,raw);
    const release=()=>{set.call(this,key,raw);stats.acks++};
    if(mode==='micro')queueMicrotask(release);
    else if(mode==='task')setTimeout(release,0);
    else if(mode==='lost'&&stats.sent===5)return;
    else release();
  };
}
async function measure(mode,src){
  let result;
  const content=src.replace('async function run503(view){','$&receipts646.started=performance.now();')
    .replace("function finish503(view,message=''){","$&if(view?.job){receipts646.end=performance.now();receipts646.message=message}")
    .replace('await wait(12);','{receipts646.delays++;await wait(12);}');
  await run('long',{content,prepare,prepareArg:mode,probe:async page=>{
    await page.locator('[data-pcp=feed503]').tap();
    await page.waitForFunction(()=>receipts646.end,null,{timeout:18000});
    result=await page.evaluate(()=>{
      const m=real440.Game.getMon(2),s=receipts646;
      const gaps=s.times.slice(1).map((t,i)=>t-s.times[i]).sort((a,b)=>a-b);
      return {sent:s.sent,acks:s.acks,early:s.early,delays:s.delays,sweeps:s.sweeps,after:s.after,ms:Math.round(s.end-s.started),
        p95:+gaps[Math.floor(gaps.length*.95)].toFixed(1),
        state:[m.level,m.xp,real440.Game.S.items,at440.map(x=>x[2]),s.message]};
    });
    assert.equal(result.early,0,'one outstanding dose at most');
    if(src===candidate){
      assert.equal(result.sweeps,0,'no animation timer for individual doses');
      assert(result.after>=1,'restore visual checks after feeding stops');
    }else assert.equal(result.sweeps,result.sent,'baseline: check every native click');
    if(mode==='lost'){
      assert.equal(result.sent,5);assert.equal(result.acks,4);
      assert.match(result.state.at(-1),/未确认扣糖/);
      assert(result.ms>=950&&result.delays<=82,'bounded late receipt checks');
    }else{
      assert.equal(result.sent,77);assert.equal(result.acks,77);
      assert.equal(result.state[0],73);assert.equal(result.state[2]['rare-candy'],232);
    }
  }});
  return result;
}
(async()=>{
  const modes=process.argv.slice(3);
  for(const mode of modes.length?modes:['micro','task','sync','lost']){
    const rounds=+process.env.REPEAT646||1,pairs=[];
    for(let i=0;i<rounds;i++){
      const values=[];
      for(const src of i%2?[candidate,baseline]:[baseline,candidate])values.push(await measure(mode,src));
      if(i%2)values.reverse();
      assert.deepEqual(values[0].state,values[1].state,'identical XP, order, stock and completion');
      pairs.push(values);
    }
    const med=(i,k)=>pairs.map(p=>p[i][k]).sort((a,b)=>a-b)[rounds>>1];
    const stats=Object.fromEntries(['ms','p95','delays','sweeps'].map(k=>[k,[med(0,k),med(1,k)]]));
    console.log(engine,mode,JSON.stringify(stats));
    if(mode==='micro'){
      assert.equal(med(0,'delays'),77);
      assert.equal(med(1,'delays'),0,'do not wait a fixed timer for an already queued receipt');
    }
  }
})().catch(e=>{console.error(e);process.exitCode=1});
