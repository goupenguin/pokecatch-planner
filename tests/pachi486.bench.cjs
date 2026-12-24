'use strict';
// Alternate both builds inside the same browser. Reopen a removed preview so
// both sides end each step showing the same counters, prizes and launch number.
const fs=require('node:fs'),assert=require('node:assert/strict'),play=require(process.env.PCP_PLAYWRIGHT||'playwright');
async function setup(browser,base){
  const p=await browser.newPage({viewport:{width:390,height:844}});
  const file=n=>fs.readFileSync(base+'/chrome/'+n,'utf8'),g=file('game.js');
  const section=(a,b)=>g.slice(g.indexOf(a),g.indexOf(b,g.indexOf(a)));
  await p.setContent('<main id="screen-casino" class="active" data-tab="pachi"><div id="cs-root"><div class="cs-tabs"></div></div></main>');
  await p.addScriptTag({content:file('core.js')});
  await p.evaluate(src=>{
    const dead=()=>false,paused=false,pureAFK=false,shop438=null,push425=null,manual166=null,pending169=null,
      casinoBatch164=()=>null,candyOwns166=()=>false,NativeObserver=MutationObserver,saveApplied=1,saveSequence=1;
    let saveSnapshot,calls=0,previews=0,shots=0;
    const wrap=(name,f)=>{const old=PCP[name];PCP[name]=(...a)=>{f();return old(...a)}};
    wrap('casinoAnalyze',()=>calls++);wrap('prizePreview221',()=>previews++);wrap('pachiRecovery446',()=>shots++);
    const render=eval('(()=>{'+src+';return render})()');
    const raw={trainer:{id:1,since:2},adv:{unlocked:84},travel:{to:['johto','hoenn','sinnoh','unova','kalos']},casino:{stage:0,gauge:5,got:[],shotN:600,n:{mys:6},sess:{pachi:{balls:20,mid:1,items:{'rare-candy':2}}}}};
    saveSnapshot=PCP.slim(raw);render();
    const host=document.querySelector('[data-game425=pachi]'),toggle=()=>host.querySelector('[data-pcp-cs-toggle]'),btn=()=>host.querySelector('button:last-of-type:not([data-pcp-cs-toggle])');
    window.replay=mode=>{
      if(toggle().getAttribute('aria-expanded')==='true')toggle().click();
      saveSnapshot=PCP.slim(raw);render();
      if(mode!=='folded')toggle().click();
      if(mode==='forecast')btn().click();
      let clicks=0;
      calls=previews=shots=0;
      const c=saveSnapshot.casino,start=performance.now();
      for(let i=1;i<=200;i++){
        c.shotN++;c.coins=i;if(i%10===0)c.mys++;
        if(mode==='same'){c.shotN--;c.mys=6}
        render();
        if(mode==='forecast'&&!host.textContent.includes('按触发次数')){btn().click();clicks++}
      }
      const ms=performance.now()-start;
      if(mode!=='folded'&&(!host.textContent.includes(mode==='same'?'601 球':'801 球')||!host.textContent.includes(mode==='same'?'第 7 次':'第 27 次')))throw Error('stale');
      if(mode==='forecast'&&!host.textContent.includes('801. '))throw Error('wrong shot');
      return {ms,calls,previews,shots,clicks};
    };
  },section('  function sugar225','  function batch166')+section('  let preview105=0;',"  watchScreen('screen-casino'"));
  return p;
}
(async()=>{
  for(const engine of ['chromium','firefox']){
    const b=await play[engine].launch({headless:true});
    try{
      const pair=[await setup(b,process.argv[2]||'dist/base486'),await setup(b,'.')];
      for(const mode of ['folded','same','progress','forecast']){
        const list=[[],[]];
        for(let r=0;r<9;r++)for(const j of r%2?[1,0]:[0,1]){
          const x=await pair[j].evaluate(m=>window.replay(m),mode);
          if(r>=2)list[j].push(x);
        }
        const [a,z]=list.map(xs=>xs.sort((a,b)=>a.ms-b.ms)[3]);
        if(mode==='forecast'){assert.equal(a.clicks,200);assert.equal(z.clicks,0);assert.equal(z.previews,20);assert.equal(z.shots,200)}
        if(mode==='progress')assert.equal(z.calls,0);
        console.log(engine,mode,JSON.stringify([a,z]));
      }
    }finally{await b.close()}
  }
})().catch(e=>{console.error(e);process.exitCode=1});
