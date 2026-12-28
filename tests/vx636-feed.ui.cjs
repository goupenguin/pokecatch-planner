'use strict';
// Offline A/B. Run in isolation, e.g. node tests/vx636-feed.ui.cjs 390 mixed exp rare.
const fs=require('node:fs'),cp=require('node:child_process'),assert=require('node:assert/strict');
process.env.PCP_PUBLIC_APP||='dist/public-0635b-app.js';
const run=require('./candy514.ui.cjs');
const ref=process.env.REF636||'eeae037f';
const base=cp.execFileSync('git',['show',ref+':chrome/game.js'],{encoding:'utf8',maxBuffer:16e6,windowsHide:true});
const current=fs.readFileSync('chrome/game.js','utf8');
function instrument(src){
  src=src.replace('const modalObs=observe588(window.MutationObserver,()=>{',
    'const modalObs=observe588(window.MutationObserver,records=>{if(perf636.begin&&!perf636.end)perf636.records+=records.length;')
    .replace('const cardObs=observe588(window.MutationObserver,muts=>{',
      '$&if(perf636.begin&&!perf636.end)perf636.records+=muts.length;');
  src=src.replace('const pre=read503(view,rules)||read503(view,rules,true);',
    '$&perf636.pre={step:stepIdx,k,rawSame:liveRaw===job.fastRaw,hasPre:!!pre,stateSame:pre?.state===state,stockSame:!!sameStock(pre),progress:!!pre&&atLeast503(pre.cur,cur),cfg:config===reserve429,disabled:b.disabled,hidden:b.hidden,connected:b.isConnected,count:btnCounts[k]?.textContent,expected:stock[k],sameId:target440(view.card)===view.identity,planned:cur,actual:pre?.cur};');
  for(const [match,add] of [
    ['async function run503(view){','window.perf636.begin=performance.now();'],
    ['function finish503(view,message=\'\'){','if(view?.job){perf636.end=performance.now();perf636.fast=view.job.fastHits||0;perf636.message=message}'],
    ['function read503(view,rules,allowDrift=false){','perf636.reads++;'],
    ['function doses503(input,line,rules,useRare){','perf636.plans++;'],
    ['function replan556(cur,stock,line,rules,useRare){','perf636.replans++;'],
    ['const known=PCP.skills98?.rows;','if(perf636.begin&&!perf636.end)perf636.skillScans++;'],
    ['saveRaw=raw;const job={type:\'save\',',''],
    ['function paint185(view){','if(view?.job)perf636.paint++;']
  ]){
    assert.ok(src.includes(match),match);
    src=src.replace(match,add?match+add:'if(perf636.begin)perf636.saves.push(why);'+match);
  }
  return src;
}
function prepare({kind,size}){
  const a=real440,E=a.Game,s=E.S,m=E.getMon(2);
  if(kind==='rare'){m.rank=3;m.level=78;m.xp=E.xpForNext(78,m)-1500;s.items={'exp-candy-s':650,'rare-candy':25}}
  if(kind==='nested'){
    // Save properties need not be in their creation order. A nested field
    // preceding uid used to send every receipt through a full-box parse.
    const uid=m.uid;delete m.uid;m.bonusTest={status:{label:'sample } {'}};m.uid=uid;
  }
  if(kind==='prefix')s.mons.unshift({...s.mons[2],uid:22});
  s.candyRare=kind!=='exp';
  const fill={...E.makeMon(1,60,{shiny:false}),rank:3,reg:'kanto'};
  for(let j=s.mons.length;j<size;j++)s.mons.push({...fill,uid:1000+j});
  E.save();a.Screens.team.render();
  const d=window.perf636={clicks:[],kinds:[],frames:[],saves:[],native:0,button:0,reads:0,plans:0,replans:0,paint:0,large:0,hitChecks:0,hitMs:0,skillScans:0};
  d.size=s.mons.length;d.records=0;d.bytes=localStorage.getItem('gachamon-save-v1').length;
  const parse=JSON.parse,orig=E.useItem,click=HTMLButtonElement.prototype.click;
  const hit=document.elementFromPoint;
  document.elementFromPoint=function(...args){
    const t=performance.now(),r=hit.apply(this,args);
    if(d.begin&&!d.end){d.hitChecks++;d.hitMs+=performance.now()-t}
    return r;
  };
  JSON.parse=function(txt,...args){if(d.begin&&!d.end&&typeof txt==='string'&&txt.length>50000)d.large++;return parse.call(this,txt,...args)};
  HTMLButtonElement.prototype.click=function(...args){
    const t=performance.now(),r=click.apply(this,args);
    if(d.begin&&!d.end&&this.classList.contains('dc-candy'))d.button+=performance.now()-t;
    return r;
  };
  E.useItem=function(...args){
    const t=performance.now(),r=orig.apply(this,args);
    d.native+=performance.now()-t;
    if(r){d.clicks.push(t);d.kinds.push(args[1])}
    if(kind==='drift'&&d.clicks.length===5){
      E.gainXp(m,1000000);E.save();
    }
    return r;
  };
  requestAnimationFrame(function frame(){if(!d.end){if(d.begin)d.frames.push(performance.now());requestAnimationFrame(frame)}});
}
async function measure(kind,src){
  let result;
  await run('long',{prepare,prepareArg:{kind,size:Number(process.env.BOX636)||1544},content:instrument(src),probe:async page=>{
    const btn=page.locator('[data-pcp=feed503]');
    await btn.tap();
    await page.waitForFunction(()=>perf636.end&&perf636.saves.includes('feed576'),null,{timeout:30000});
    result=await page.evaluate(()=>{
      const d=perf636,m=real440.Game.getMon(2);
      const times=xs=>xs.slice(1).map((t,i)=>t-xs[i]).sort((a,b)=>a-b),q=(xs,p)=>+(xs[Math.max(0,Math.ceil(xs.length*p)-1)]||0).toFixed(2);
      const dt=times(d.clicks),frames=times([d.begin,...d.frames,d.end]);
      return {size:d.size,bytes:d.bytes,ms:+(d.end-d.begin).toFixed(2),clicks:d.clicks.length,
        p50:q(dt,.5),p95:q(dt,.95),max:q(dt,1),maxFrame:q(frames,1),native:+d.native.toFixed(2),button:+d.button.toFixed(2),
        reads:d.reads,fast:d.fast,large:d.large,paint:d.paint,plans:d.plans,replans:d.replans,calls:work440.calls,saves:d.saves,records:d.records,
        hitChecks:d.hitChecks,hitMs:+d.hitMs.toFixed(2),skillScans:d.skillScans,pre:d.pre,
        state:{level:m.level,xp:m.xp,stock:real440.Game.S.items,kinds:d.kinds,message:d.message}};
    });
    const {state,...stats}=result;
    console.log(process.env.ENGINE407||'chromium',kind,src===base?ref:'candidate',JSON.stringify(stats));
    assert.equal(stats.plans,1);assert.equal(stats.replans,kind==='drift'?1:0);assert.equal(stats.calls,0);
    assert.deepEqual(stats.saves,['feed576']);
    assert.equal(state.level,kind==='exp'?73:100,JSON.stringify({...state,kinds:state.kinds.length}));
    if(kind!=='drift')assert.equal(stats.clicks,kind==='rare'?23:kind==='exp'?77:104);
    if(src!==base){
      assert.equal(stats.hitChecks,0);assert.equal(stats.skillScans,0);
      assert.equal(stats.fast,stats.clicks-(kind==='drift'?1:0));
      assert.ok(stats.large<=(kind==='drift'?2:1));
    }
  }});
  return result;
}
(async()=>{
  const kinds=process.argv.slice(3);
  for(const kind of kinds.length?kinds:['mixed','exp','rare']){
    const pairs=[];
    for(let i=0;i<(+process.env.REPEAT636||1);i++){
      const prev=i%2?[current,base]:[base,current];
      const a=await measure(kind,prev[0]);if(process.env.BASELINE636)break;
      const b=await measure(kind,prev[1]);assert.deepEqual(a.state,b.state,'identical order, XP, level and inventory');
      pairs.push(i%2?[b,a]:[a,b]);
    }
    if(pairs.length){
      const med=(i,k)=>pairs.map(p=>p[i][k]).sort((a,b)=>a-b)[pairs.length>>1];
      const summary=Object.fromEntries(['ms','p95','max','maxFrame','native','button','large','fast','records'].map(k=>[k,[med(0,k),med(1,k)]]));
      if(kind==='mixed'||kind==='exp'){
        assert.ok(med(0,'records')>0,'baseline observer was instrumented');
        assert.ok(med(1,'records')<=med(0,'records')*.1,'avoid redundant card and modal records');
      }
      console.log('PASS',kind,JSON.stringify(summary),(med(0,'ms')/med(1,'ms')).toFixed(2)+'x');
    }
  }
})().catch(err=>{console.error(err);process.exitCode=1});
