'use strict';
// Isolated, verified Game/EventTeam. No live network or player data.
const assert=require('node:assert/strict');
const {open,inject}=require('./vx633-all-teamswitch-matrix.test.cjs');
const pw=require(process.env.PCP_PLAYWRIGHT||'playwright');
const own=Array.from({length:6},(_,i)=>'m'+(20+i)),g='f:guest5:p0',other='f:guest7:p1';
const ins=(a,i,v)=>a.toSpliced(i,0,v),replace=(a,i,v)=>a.with(i,v);
function cases(){
 let rows=[];
 const add=(tag,before,after,opts={})=>rows.push({tag,before,after,...opts});
 add('empty',[],own);add('same',own,own);add('reversed',own.slice().reverse(),own);
 add('one',own,replace(own,2,'m26'));add('two',own,[...own.slice(0,2),'m26','m27',...own.slice(4)]);
 add('all',own,[...own.map((_,j)=>'m'+(j+8))]);
 add('retained-middle',[g,...own.slice(0,5)],ins(own.slice(0,5),2,g));
 add('move-last',ins(own.slice(0,5),2,g),[...own.slice(0,5),g]);add('change-owner',[g,...own.slice(0,5)],[...own.slice(0,5),other]);
 add('from-pc',own,replace(own,2,g));add('to-pc',replace(own,2,g),own);
 add('search',own,replace(own,5,'m7'),{query:'abc99'});add('lend-tab',[],[...own.slice(0,5),g],{lend:true});
 for(let a=0;a<6;a++)for(let b=0;b<6;b++)if(a!==b){
   add('guest-'+a+'-'+b,ins(own.slice(0,5),a,g),ins(own.slice(0,5),b,g),{limit:1});
 }
 return rows;
}
async function setup(page){
 await inject(page,src=>src.replace('async function doSetEventTeam(', 'window.test633.doSetEventTeam=doSetEventTeam;async function doSetEventTeam('));
 await page.waitForFunction(()=>window.test633?.ready());
 await page.evaluate(()=>{
  const a=client633,E=a.Game,key='zone:73831';
  window.trace677=[];
  document.addEventListener('pointerdown',e=>{const c=e.target.closest('#evt-team .slot,#evt-pc .pc-cell,#evt-lend .pc-cell');if(c)trace677.push(c.dataset.uid)},true);
  window.run677=async({before,after,tag,query,lend,abortAfter,removeGuest})=>{
    const S=E.S,offers=a.FriendLend.offers();
    window.case633={own:after,loans:[],size:6};window.screen633='raid';
    const local=new Map();
    for(const u of [...before,...after])if(u.startsWith('f:')){
     const m=offers.find(m=>m.uid===u);
     if(!m)throw Error('fixture missing guest');
     if(before.includes(u))S.fl.copies[u]=m;
     local.set(u,{u,i:m.id,l:m.level,r:m.rank,s:+!!m.shiny,bonus:15,borrowed:true,selected:before.includes(u),group:PCP.inputHash(u.split(':')[1])});
    }
    S.eventTeams[key]=before.slice();E.save();test633.refresh();
    const cfg={key,zone:73831,size:6,elite:1,label:'Raid',cap:100,legends:1,borrow:a.FriendLend.stepBorrow(null,'hoenn')};
    a.EventTeam.open(73831,cfg);
    const picker=document.querySelector('#evt-pick.open'),search=picker.querySelector('#evt-search');
    if(lend)picker.querySelector('#evt-seg [data-tab=lend]').click();
    if(query){search.value=query;search.dispatchEvent(new Event('input',{bubbles:true}))}
    const read=()=>Array.from(picker.querySelectorAll('#evt-team > .slot'),el=>el.dataset.uid||'').filter(Boolean);
    await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
    const initial=read(),ids=after.map(u=>local.get(u)?.i||S.mons.find(m=>m.uid===u).id);
    const loan=local.size?{local,day:S.fl.day,rule:PCC.BOSSRULE.mega,tab:lend?'lend':'pc'}:null;
    trace677.length=0;let err='',start=performance.now();
    if(removeGuest){
      const friend=window.Cloud.friends.list.find(f=>f.uid===removeGuest);
      friend.lend=[];
      for(const tile of picker.querySelectorAll('#evt-lend [data-uid^="f:'+removeGuest+':"]'))tile.remove();
    }
    try{
     const result=await test633.doSetEventTeam(key,6,after,ids,ids.map(i=>E.DEX[i].name),()=>{},{picker,friend472:loan,check:()=>{if(abortAfter&&trace677.length>=abortAfter)throw Error('cancelled');if(!picker.isConnected||!picker.matches('.open'))throw Error('closed')}});
     if(!result.ok)err=result.msg;
    }catch(e){err=e.message}
    const ms=Math.round(performance.now()-start);
    const r={tag,err,initial,after,actual:read(),saved:saved633().eventTeams[key],active:E.zoneTeam(73831),taps:trace677.slice(),ms,query:search.value};
    picker.querySelector('[data-evt-close]').click();window.case633=null;
    return r;
  };
 });
}
async function exercise(browser,width,height,list){
 const page=await open(browser,width,height);
 try{
  await setup(page);
  let failures=0;
  for(const c of list){
   const r=await page.evaluate(c=>run677(c),c);
   const ok=!r.err&&JSON.stringify(r.initial)===JSON.stringify(c.before)&&[r.actual,r.saved,r.active].every(a=>JSON.stringify(a)===JSON.stringify(c.after));
   if(c.query)assert.equal(r.query,c.query);
   if(c.limit!=null)assert.ok(r.taps.length<=c.limit,c.tag+' '+r.taps);
   if(!ok){failures++;console.log('FAIL',JSON.stringify(r))}
   else console.log('PASS',browser.browserType().name(),width,c.tag,r.taps.length,r.ms);
  }
  assert.deepEqual(page.errors,[]);assert.equal(failures,0);
 }finally{await page.close()}
}
module.exports={setup,cases,exercise};
if(require.main===module)(async()=>{
 for(const engine of (process.env.ENGINE407?[process.env.ENGINE407]:['chromium','firefox'])){
  const browser=await pw[engine].launch({headless:true});
  try{for(const [w,h] of [[390,844],[820,1180],[1280,800]])await exercise(browser,w,h,cases())}
  finally{await browser.close()}
 }
})().catch(e=>{console.error(e);process.exitCode=1});
