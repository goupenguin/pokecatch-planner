'use strict';
// Multiple independent planner realms, one extension store, no saved game.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict'),test=require('node:test');
const read=f=>fs.readFileSync(path.resolve(__dirname,'../chrome/'+f+'.js'),'utf8'),key='pcpCalcCache026';
const clone=structuredClone,tick=()=>new Promise(r=>setImmediate(r));
const code=read('bg'),marker=code.indexOf('// Single writer for the derived results');
async function lab(callback=false){
  const db={},listeners=[],stats={active:0,max:0,writes:0,reads:0,messages:[],errors:[]};
  const get=async k=>{stats.reads++;const o=clone(db);await tick();if(stats.offline)throw Error('busy');return o};
  const set=async p=>{
    assert.deepEqual(Object.keys(p),[key]);
    stats.writes++;stats.max=Math.max(stats.max,++stats.active);
    await tick();stats.active--;
    if(stats.deny)throw Error('rejected');
    if(stats.quota){stats.quota--;throw Error('QUOTA_BYTES')}
    const old=clone(db[key]);db[key]=clone(p[key]);
    for(const fn of listeners)fn({[key]:{oldValue:old,newValue:clone(db[key])}},'local');
  };
  let listener;
  const rt={id:'test',getURL:f=>'extension://test/'+f,onMessage:{addListener:f=>listener=f},
    sendMessage(m){stats.messages.push(clone(m));return new Promise(resolve=>{
      const r=listener?.(m,{id:'test',url:rt.getURL('planner.html')+'?tk=test'},resolve);
      if(!r)resolve();
    })}};
  const wrap=f=>callback?(x,done)=>{f(x).then(done,e=>{rt.lastError=e;done();delete rt.lastError})}:f;
  const B={runtime:rt,storage:{local:{get:wrap(get),set:wrap(set)},onChanged:{addListener:f=>listeners.push(f)}}};
  const api={[callback?'chrome':'browser']:B};
  const bg={B,...api,console,TextEncoder,structuredClone,bgSwallow588:t=>stats.errors.push(t)};
  if(marker>=0)vm.runInNewContext(code.slice(marker,code.indexOf('async function bossPlan(',marker))+'\nthis.write884=writeCalc884;',bg);
  async function page(){
    const p={...api,console,PCP_NAMES:{biome:{}},PCPD:{swallow:t=>stats.errors.push(t)},setTimeout:()=>1,clearTimeout(){},structuredClone};
    p.window=p;
    vm.runInNewContext(read('cache').replace('G.PCP_CACHE=Cache;','G.PCP_CACHE=Cache;G.onMsg=onMsg;G.flush=flushStore;'),p);
    await p.PCP_CACHE.ready();
    p.add=(k,tag=k,v=k)=>p.onMsg({data:{t:'done',tag,key:k,res:{v}}});
    return p;
  }
  const a=await page(),b=await page();
  const settle=async()=>{for(let i=0;i<12;i++)await tick()};
  return {a,b,db,stats,page,settle,write:bg.write884,spoof:m=>listener?.(m,{id:'test',url:'https://pokecatch-online.app/'},()=>{})};
}
for(const callback of [false,true])test('overlapping panel and background results survive, '+(callback?'callback':'promise'),async()=>{
  const {a,b,db,stats,page,settle,write,spoof}=await lab(callback);
  a.add('one','ugday');b.add('two','boss|12');
  await Promise.all([a.flush(),b.flush()]);await settle();
  assert.deepEqual(Object.keys(db[key].byKey).sort(),['one','two']);
  assert.equal(stats.max,1);
  assert.equal(a.PCP_CACHE.get('two').res.v,'two');assert.equal(b.PCP_CACHE.get('one').res.v,'one');
  b.add('three','story|a');
  await Promise.all([b.flush(),write({byKey:{four:{tag:'boss|44',res:{v:4},at:Date.now()}},byTag:{'boss|44':'four'}})]);
  await settle();
  const c=await page();
  assert.equal(c.PCP_CACHE.get('four').res.v,4);
  assert.equal(c.PCP_CACHE.get('three').res.v,'three');
  assert.equal(stats.messages.at(-1).pcp,'calcWrite884');
  assert.deepEqual(Object.keys(stats.messages.at(-1).delta.byKey),['three'],'do not resend unrelated rows');
  const before=stats.writes;
  spoof(stats.messages.at(-1));await settle();assert.equal(stats.writes,before);
  a.PCP_CACHE.invalidateAll();await a.flush();await settle();
  assert.equal(Object.keys(db[key].byKey).length,0);
  assert.equal(Object.keys(b.PCP_CACHE.byKey).length,0);
  await write(stats.messages[0].delta);await settle();
  assert.equal(Object.keys(db[key].byKey).length,0,'an old page must not revive cleared results');
});
test('failures preserve memory and prior results, later flush retries, quota relief keeps the newest entry',async()=>{
  const {a,b,db,stats,settle}=await lab();
  a.add('one');await a.flush();await settle();
  stats.deny=true;a.add('two');await a.flush();await settle();stats.deny=false;
  assert(a.PCP_CACHE.get('two'));assert(!db[key].byKey.two);assert(stats.errors.length);
  b.add('other');await b.flush();await settle();
  assert(a.PCP_CACHE.get('two'));await a.flush();await settle();
  assert.deepEqual(Object.keys(db[key].byKey).sort(),['one','other','two']);
  stats.offline=true;a.add('four');await a.flush();await settle();stats.offline=false;
  assert(!db[key].byKey.four);await a.flush();await settle();assert(db[key].byKey.four);
  stats.quota=1;a.add('last');await a.flush();await settle();assert(db[key].byKey.last);
  assert(Object.values(db[key].byTag).every(k=>Object.hasOwn(db[key].byKey,k)));
});
test('bounded retention, no evicted tag references and no stale replacement of a better row',async()=>{
  const {a,db,write,settle}=await lab();
  for(let i=0;i<315;i++)a.add('k'+i,'boss|'+i);
  await a.flush();await settle();
  assert(Object.keys(db[key].byKey).length<=256);assert(db[key].byKey.k314);
  assert(Object.values(db[key].byTag).every(k=>Object.hasOwn(db[key].byKey,k)));
  await write({byKey:{k314:{at:1,tag:'boss|314',res:{v:'old'}}},byTag:{'boss|314':'k314'}});
  assert.equal(db[key].byKey.k314.res.v,'k314');
});
test('reopening a populated planner sends one changed row rather than the whole collection',async()=>{
  const {a,db,stats,settle}=await lab();
  for(let i=0;i<120;i++)a.add('u'+i,'ug|'+i,'x'.repeat(340));
  await a.flush();await settle();
  a.add('last','ug|last','x'.repeat(340));await a.flush();await settle();
  const old=JSON.stringify(db[key]).length,delta=JSON.stringify(stats.messages.at(-1)).length;
  assert.equal(Object.keys(db[key].byKey).length,121);
  assert(delta<old/10);
  console.log('panel transfer',old,delta);
});
