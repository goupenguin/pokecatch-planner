// Offline DOM and counter regression. No live account, actions or draws.
'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict'),{chromium}=require('playwright');
const game=fs.readFileSync(__dirname+'/game.js','utf8');
const fragment=game.slice(game.indexOf('  let meter30='),game.indexOf('  function paintLive30('));
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']});
 try{
 const page=await browser.newPage({viewport:{width:320,height:740}});
 await page.setContent('<div data-pcp="minbar"><div class="pcp-mini-copy"></div></div>');
 await page.addScriptTag({path:__dirname+'/core.js'});
 const rows=await page.evaluate(({fragment,L})=>{
  const state=new Function('L',`
    let S=null,AR={},paused=false,pureAFK=false;
    const cnt=(s,k,sh)=>s.mega[sh?'s':'g']?.[k]||0;
    const owner179=s=>s.trainer.id,parsedSave=()=>S;
    window.__pcpFarmNow=()=>({LIVE:L,F:null});
    window.__pcpStoneCondition=()=>({ok:true});
    PCP.predictSpot=PCP.predictGem=PCP.mkRoll=()=>{throw Error('unexpected draw')};
    ${fragment}
    return (s,a)=>{S=s;AR=a;liveStone30()};
  `)(L);
  const out=[];
  for(const r of L.spots){
   const key=r.gem,[reg,nm]=r.at.split(':');
   const home=+Object.keys(L.ch).find(i=>L.ch[i][1]===reg&&Object.hasOwn(L.ch[i][2],nm));
   const s={adv:{chapter:home,unlocked:101,nodes:[{name:nm}]},team:r.team,stoneParty:r.team.map(id=>({id,uid:id})),trainer:{id:7,since:8},stats:{battles:100},mega:{q:{[key]:34},qd:{[key]:34},qb:{[key]:100}}};
   const a={on:true,home105:home,owner105:7,x:{kind:'spot',tag:key,gems:[key]}};
   const read=()=>{
    state(s,a);
    const m=document.querySelector('[data-pcp="stone-live"]');
    const b=m?.querySelector('[role=progressbar]');
    return b?[b.getAttribute('aria-label'),+b.getAttribute('aria-valuenow'),+b.getAttribute('aria-valuemax'),m.innerText,document.querySelector('[data-pcp="mini-stone"]')?.textContent,b.getBoundingClientRect().width]:null;
   };
   const start=read();s.stats.battles=107;const mid=read();
   s.adv.chapter=83;const unrelated=read();a.trip={key,home,id:7,since:8};const trip=read();
   s.stats.battles=115;const due=read();s.adv.chapter=home;
   s.mega.qb[key]=115;s.mega.q[key]++;s.mega.qd[key]++;const reroll=read();
   s.adv.nodes.push({find:{gem:key}});const pickup=read();
   s.adv.nodes.pop();s.trainer.id=9;const other=read();
   out.push({key,start,mid,unrelated,trip,due,reroll,pickup,other});
  }
  return out;
 },{fragment,L:require('./data/live.json')});
 assert.equal(rows.length,6);
 for(const r of rows){
  const name=require('./data/live.json').gz[r.key].replace('进化石','石');
  assert(r.start,r.key+' missing');
  assert.deepEqual(r.start.slice(0,3),[name,67.8,100]);assert(r.start[5]>150);
  assert.equal(r.mid[1],68.6);assert.match(r.mid[4],/约228场/);
  assert.match(r.mid[3],/1\.5%/);assert.equal(r.unrelated,null);assert.equal(r.trip[1],68.6);
  assert.equal(r.due[1],69.5);assert.equal(r.reroll[1],r.due[1]);assert.equal(r.pickup[1],100);assert.match(r.pickup[3],/第 2 格/);
  assert.equal(r.other,null);
 }
 console.log('PASS 6 map stones, counters, giant cave, pickup and trainer guards');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
