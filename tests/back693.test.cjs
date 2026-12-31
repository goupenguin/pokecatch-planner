'use strict';
// Exercise the actual return links with tab reads stalled until after the
// last tap. No real tabs, browser storage or navigation are involved.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const file=name=>fs.readFileSync(path.join(process.env.CHROME515||'chrome',name),'utf8');
const origin='https://pokecatch-online.app/';
const source=file('away310.js');
const timerCode=source.slice(0,source.indexOf('if(/^(moz|chrome)-extension:'));
assert(timerCode.includes('async function extensionAway677'));
async function open(mode){
  const nodes=new Map(),el=()=>({style:{},hidden:false,before(){},removeAttribute(){},setAttribute(){}});
  let now=Date.now(),tick,onVisible;
  const doc={hidden:false,createElement:el,addEventListener(name,fn){if(name==='visibilitychange')onVisible=fn},querySelector(key){
    if(!nodes.has(key))nodes.set(key,el());
    return nodes.get(key);
  }};
  const view={navigator:{onLine:true},closed:false,document:doc,addEventListener(){},setTimeout(fn){tick=fn},clearTimeout(){tick=null}};
  const link=doc.querySelector('a'),click=()=>link.onclick({preventDefault(){}});
  link.hidden=true;link.click=click;
  const game={id:12,windowId:2,url:origin,active:false,status:'complete'};
  const timer={id:18,windowId:2,active:true,status:'complete'};
  const s={reads:0,stops:0,moves:[],closes:[],navigations:0,games:[game],game,timer,view,link,click};
  s.writes={h1:0,strong:0,'#info':0};
  for(const k of Object.keys(s.writes)){
    let text;
    Object.defineProperty(doc.querySelector(k),'textContent',{get(){return text},set(v){text=v;s.writes[k]++}});
  }
  s.step=()=>{const fn=tick;tick=null;now+=1000;assert(fn);fn()};
  s.setVisible=v=>{doc.hidden=!v;onVisible();return !!tick};
  const wait=async()=>{s.reads++;await s.block;if(s.reject)throw Error('temporary failure')};
  const tabs={
    getCurrent:async()=>({...timer}),
    get:async id=>{await wait();return {...(id===12?game:timer)}},
    query:async()=>{await wait();return s.games.map(x=>({...x}))},
    update:async(id,m)=>{assert.equal(m.active,true);s.moves.push(id);if(s.updateError)throw Error('cannot focus');timer.active=false;game.active=true},
    remove:async id=>{s.closes.push(id)},
    sendMessage:async(id,msg)=>{assert.equal(id,12);assert.equal(msg.op,'stop');s.stops++}
  };
  const location={protocol:'chrome-extension:',hash:'#12,5,'+'0'.repeat(36)+',0'+(mode==='live'?',keep':''),
    replace(url){assert.equal(url,origin);s.navigations++}};
  const ctx=vm.createContext({...view,window:view,browser:{tabs},location,Date:class extends Date{static now(){return now}},
    sessionStorage:{getItem:key=>key==='end677'&&mode==='restored'?JSON.stringify({end:now+60000,balls:1}):null,setItem(){}}});
  if(mode==='timer'){
    location.hash='#12,5,'+(now+60000);
    vm.runInContext(file('away309.js'),ctx);
  }else{
    vm.runInContext(timerCode,ctx);
    if(mode==='script'){
      await ctx.runAway677({timer:true,limit:5,view,back:async()=>{await wait();s.moves.push(12)}});
    }else{
      const done=ctx.extensionAway677();
      if(mode==='live'){
        await new Promise(ok=>setImmediate(ok));
        doc.querySelector('button').onclick();
      }
      await done;
    }
  }
  assert.equal(link.hidden,false);
  s.burst=async(count,interruption)=>{
    let resume;
    s.block=new Promise(ok=>{resume=ok});
    const taps=Array.from({length:count},()=>click());
    if(interruption)interruption();
    resume();await Promise.all(taps);
  };
  return s;
}
(async()=>{
  const results=[];
  for(const mode of ['timer','script','restored','live']){
    const s=await open(mode);
    await s.burst(8);
    const row={mode,reads:s.reads,moves:s.moves.length,closes:s.closes.length};
    results.push(row);console.log('burst',JSON.stringify(row));
    assert(s.moves.every(id=>id===12)&&s.closes.every(id=>id===18));
    assert.equal(s.stops,Number(mode==='live'));
  }
  for(const row of results){
    assert.equal(row.moves,1,row.mode+' should select the game once');
    assert.equal(row.closes,Number(row.mode==='live'));
    assert.equal(row.reads,row.mode==='live'?3:1);
  }
  for(const mode of ['timer','restored','script']){
    const s=await open(mode),doc=s.view.document;
    let blocked=0;
    for(const repeat of [false,true])s.link.onkeydown({key:'Enter',repeat,preventDefault(){blocked++}});
    assert.equal(blocked,1);
    for(let i=0;i<59;i++)s.step();
    console.log('countdown',mode,JSON.stringify(s.writes));
    assert.equal(s.writes.strong,60);
    assert.equal(s.writes.h1,1);
    assert.equal(s.writes['#info'],Number(mode!=='timer'));
    if(mode!=='timer'){
      s.view.navigator.onLine=false;await s.click();
      assert.match(doc.querySelector('#info').textContent,/连接网络/);
    }
    s.step();
    assert.equal(doc.querySelector('strong').textContent,mode==='script'?'04:00':'00:00');
    assert.equal(s.writes.h1,mode==='script'?1:2);
    if(mode!=='timer')assert.match(doc.querySelector('#info').textContent,/连接网络/);
    assert.equal(s.setVisible(false),false);
    assert.equal(s.setVisible(true),mode==='script');
    s.view.navigator.onLine=true;await s.click();
    assert.deepEqual(s.moves,[12]);
  }
  for(const mode of ['timer','script','restored','live']){
    const hidden=await open(mode);
    hidden.view.document.hidden=true;
    await hidden.burst(3);
    assert.equal(hidden.reads,0);assert.deepEqual(hidden.moves,[]);
    if(mode==='script')continue;
    const left=await open(mode);
    await left.burst(3,()=>{left.view.document.hidden=true});
    assert.deepEqual(left.moves,[]);assert.deepEqual(left.closes,[]);assert.equal(left.navigations,0);
  }
  for(const mode of ['timer','restored','live','script']){
    const s=await open(mode);s.reject=true;await s.burst(3);
    assert.deepEqual(s.moves,[]);assert.deepEqual(s.closes,[]);
    s.reject=false;await s.burst(3);assert.deepEqual(s.moves,[12]);
  }
  for(const mode of ['timer','restored','live']){
    const s=await open(mode);s.updateError=true;await s.burst(4);
    assert.deepEqual(s.moves,[12]);assert.deepEqual(s.closes,[]);
    s.updateError=false;await s.click();assert.deepEqual(s.moves,[12,12]);
    assert.equal(s.closes.length,Number(mode==='live'));
  }
  for(const mode of ['restored','script']){
    const s=await open(mode);s.view.navigator.onLine=false;await s.burst(4);
    assert.equal(s.reads,0);s.view.navigator.onLine=true;await s.click();assert.deepEqual(s.moves,[12]);
  }
  const stale=await open('timer');
  stale.game.url='https://invalid.invalid/';await stale.burst(4);
  assert.deepEqual(stale.moves,[]);assert.equal(stale.link.hidden,true);
  const cold=await open('restored');cold.games=[];await cold.burst(8);
  assert.equal(cold.navigations,1);assert.deepEqual(cold.moves,[]);
  for(const mode of ['restored','live']){
    const multi=await open(mode);multi.games.unshift({...multi.game,id:42});await multi.burst(4);
    assert.deepEqual(multi.moves,[]);assert.deepEqual(multi.closes,[]);assert.equal(multi.navigations,0);
    if(mode==='restored'){
      multi.step();assert.match(multi.view.document.querySelector('#info').textContent,/多个游戏页/);
    }
    multi.games.shift();await multi.click();assert.deepEqual(multi.moves,[12]);
  }
  const key=await open('live');
  key.link.onkeydown({key:'Enter',repeat:true,preventDefault(){}});
  await new Promise(ok=>setImmediate(ok));assert.equal(key.reads,0);
  key.link.onkeydown({key:' ',repeat:false,preventDefault(){}});
  await new Promise(ok=>setImmediate(ok));assert.deepEqual(key.moves,[12]);assert.deepEqual(key.closes,[18]);
  console.log('PASS BACK693 return, cancellation, retry, offline, keyboard, ambiguity and late visibility');
})().catch(e=>{console.error(e);process.exitCode=1});
