'use strict';
// DEX729_OLD points to the unpacked previous extension. Compare the same synthetic
// box, wild routes and goal. Times include card markup and layout, not image downloads.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const play=require(process.env.PCP_PLAYWRIGHT||'playwright');
const engine=process.env.ENGINE407||'chromium',roots=[path.resolve(process.env.DEX729_OLD||'dist/6.5.76-chrome'),path.resolve(process.env.PCP_PANEL690||'chrome')];
function stock(kind){
  const mons=Array.from({length:1544},(_,i)=>({u:1000+i,i:i%721+1,l:i%100+1,r:i%6,w:'box',
    s:kind==='many'?i<721:i<37?1:0,x:10}));
  return {mons,dexShiny:mons.filter(m=>m.s).map(m=>m.i)};
}
function calls(root,kind,routes){
  const file=fs.readFileSync(path.join(root,'core.js'),'utf8'),match='const evalOne=(mid,rk)=>{';
  assert.equal(file.split(match).length,2);
  const c={console,calls:0};c.self=c;vm.createContext(c);
  vm.runInContext(file.replace(match,match+'globalThis.calls++;'),c);
  vm.runInContext(fs.readFileSync(path.join(root,'vx570-ui.js'),'utf8'),c);
  c.localStorage={getItem:key=>key.startsWith('pcp-shiny-goal679')?'live2':null};
  const D=Object.fromEntries(['species','wild','evo','obtainable'].map(k=>[k,require(path.join(root,'data',k+'.json'))]));
  const s={...stock(kind),seed:{id:'offline',since:42},capture505:{open:Object.keys(D.species.regions)}};
  const read=(r)=>{const z=c.PCP.livingShiny679(r,D).summary;assert.equal(z.live1Have,kind==='many'?721:37)};
  read(s);const cold=c.calls;
  for(let i=0;i<90;i++)read(s);
  const repeat=c.calls-cold;
  for(let i=0;i<10;i++)read({...s,mons:s.mons.map((m,k)=>k===0?{...m,x:m.x+i+1}:m)});
  const fresh10=c.calls-cold-repeat;
  const rows=routes.map(([id,reg,at,left])=>({id,region:{reg,next:{at,left}},shot:{why:'hit',ok:true}}));
  c.calls=0;
  for(let j=0;j<10;j++){
    const html=c.PCP_UI570.livingShinyCard679({...s,mons:s.mons.map((m,k)=>k===0?{...m,x:m.x+j+1}:m)},D,rows);
    assert.equal((html.match(/data-wsearch679=/g)||[]).length,14);
  }
  return {cold,repeat,fresh10,card10:c.calls};
}
async function open(browser,root){
  process.env.PCP_PANEL690=root;delete require.cache[require.resolve('./wild690.ui.cjs')];
  const {page,errors,fixture,tap,loc}=await require('./wild690.ui.cjs')(browser,390,844);
  await fixture('new');
  await page.evaluate(()=>{
    const raw=window.raw729=PCP_UI570.livingShinyCard679;
    PCP_UI570.livingShinyCard679=(s,d,rows,...rest)=>{
      window.routes729=rows.filter(r=>r.shot?.why==='hit'&&r.shot.ok);window.args729=rest;
      return raw(s,d,rows,...rest);
    };
    const live=PCP.livingShiny679;window.walks729=0;
    PCP.livingShiny679=(...args)=>{walks729++;return live(...args)};
  });
  await tap('[data-t=wild]:visible');await loc('.ws-lead').waitFor();
  assert.equal(await page.evaluate(()=>walks729),0,'collapsed collection stays idle');
  await tap('[data-pcp=living-shiny679]>summary');await loc('[data-goal679=live2]').waitFor();
  const routes=await page.evaluate(()=>{
    PCP_UI570.writeShinyGoal679(current690,{goalMode:'live2'});
    const target=document.querySelector('[data-pcp=living-shiny679]');
    const holder=document.createElement('div');target.replaceWith(holder);
    const render=raw729;
    const rows=routes729,rest=args729,data=PCP_APP.data();
    window.bench729=(snap,repeat)=>{
      const s={...current690,...snap},times=[];
      for(let i=0;i<repeat;i++){
        const start=performance.now();
        holder.innerHTML=render(s,data,rows,...rest);
        holder.firstElementChild.open=true;
        if(holder.offsetHeight<30)throw Error('card missing');
        times.push(performance.now()-start);
      }
      return {times,controls:holder.querySelectorAll('[data-wsearch679]').length};
    };
    return rows.map(r=>[r.id,r.region.reg,r.region.next.at,r.region.next.left]);
  });
  return {page,errors,routes};
}
function stats(a){
  a.sort((a,b)=>a-b);
  return [a.length,...[.5,.95].map(f=>+a[Math.ceil(a.length*f)-1].toFixed(3))];
}
(async()=>{
  const browser=await play[engine].launch({headless:true});
  try{
    const pages=[];for(const root of roots)pages.push(await open(browser,root));
    assert.deepEqual(pages[0].routes,pages[1].routes,'identical wild inputs');
    for(const kind of ['few','many']){
      const data=stock(kind),reads=roots.map(root=>calls(root,kind,pages[0].routes));
      assert.equal(reads[1].cold,0);assert.equal(reads[1].repeat,0);assert.equal(reads[1].fresh10,0);
      assert.ok(reads[1].card10<=.8*reads[0].card10);
      const fresh=[[],[]],warm=[[],[]],controls=[0,0];
      for(let i=0;i<12;i++)for(const k of i%2?[1,0]:[0,1]){
        data.mons[0].x=10+i;
        const r=await pages[k].page.evaluate(s=>bench729(s,11),data);
        if(i>=3){fresh[k].push(r.times[0]);warm[k].push(...r.times.slice(1))}
        controls[k]=r.controls;
      }
      console.log(JSON.stringify({engine,kind,routes:pages[0].routes.length,reads,controls,newSnapshot:fresh.map(stats),repeat:warm.map(stats)}));
    }
    for(const {page,errors} of pages){assert.deepEqual(errors,[]);assert.equal(await page.evaluate(()=>saveWrites),0)}
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
