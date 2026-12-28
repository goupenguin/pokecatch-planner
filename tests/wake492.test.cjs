// Extended from tests/archive/test-wake-lock.cjs against the shipped content script.
const assert=require('assert');
const fs=require('fs');
const vm=require('vm');
const source=fs.readFileSync(require('path').join(__dirname,'../chrome/wake-lock.js'),'utf8');
class Target {
  constructor(){this.listeners=new Map()}
  addEventListener(type,fn,opts){const list=this.listeners.get(type)||[];list.push({fn,once:!!(opts&&opts.once)});this.listeners.set(type,list)}
  removeEventListener(type,fn){this.listeners.set(type,(this.listeners.get(type)||[]).filter(x=>x.fn!==fn))}
  dispatchEvent(e){for(const x of [...(this.listeners.get(e.type)||[])]){if(x.once)this.removeEventListener(e.type,x.fn);x.fn(e)}}
}
function setup(wakeLock,hidden=false){
  const window=new Target(),document=new Target(),nodes=[];
  document.hidden=hidden;document.createElement=()=>({style:{},setAttribute(){},remove(){this.removed=true}});
  document.documentElement={dataset:{},appendChild:n=>{nodes.push(n);n.isConnected=true}};
  let stamp=0;
  const chrome={runtime:{id:'test'}};
  const context=vm.createContext({window,document,chrome,performance:{now:()=>stamp},navigator:wakeLock?{wakeLock}:{},Event:class {constructor(type){this.type=type}preventDefault(){this.defaultPrevented=true}},Promise});
  return {window,document,nodes,chrome,advance:ms=>stamp+=ms,run:()=>vm.runInContext(source,context)};
}
function lock(){const s=new Target();s.released=false;s.release=()=>{s.released=true;s.dispatchEvent({type:'release'});return Promise.resolve()};return s}
const flush=async()=>{for(let i=0;i<8;i++)await Promise.resolve()};
(async()=>{
  const unsupported=setup(null);unsupported.run();assert.match(unsupported.nodes[0].textContent,/不支持/);assert.equal(unsupported.nodes[0].style.display,'block');
  const rejected=setup({request:()=>Promise.reject(Error('denied'))});rejected.run();await flush();assert.match(rejected.nodes[0].textContent,/拒绝/);
  let calls=0,pending=[];const env=setup({request:type=>{assert.equal(type,'screen');calls++;return new Promise(resolve=>pending.push(resolve))}});
  env.run();assert.equal(calls,1);
  env.document.hidden=true;env.document.dispatchEvent({type:'visibilitychange'});
  env.document.hidden=false;env.document.dispatchEvent({type:'visibilitychange'});assert.equal(calls,1);
  const stale=lock();pending.shift()(stale);await flush();assert(stale.released);assert.equal(calls,2);
  const active=lock();pending.shift()(active);await flush();assert.equal(active.released,false);assert.equal(env.nodes[0].style.display,'none');
  env.document.hidden=true;env.document.dispatchEvent({type:'visibilitychange'});assert(active.released);
  env.document.hidden=false;env.document.dispatchEvent({type:'visibilitychange'});assert.equal(calls,3);
  const revoked=lock();pending.shift()(revoked);await flush();revoked.dispatchEvent({type:'release'});assert.equal(calls,4);
  const revokedAgain=lock();pending.shift()(revokedAgain);await flush();revokedAgain.dispatchEvent({type:'release'});assert.equal(calls,4);assert.match(env.nodes[0].textContent,/中断/);
  env.document.hidden=true;env.document.dispatchEvent({type:'visibilitychange'});env.document.hidden=false;env.document.dispatchEvent({type:'visibilitychange'});assert.equal(calls,5);
  env.run();assert(env.nodes[0].removed);assert.equal(calls,6);
  const old=lock();pending.shift()(old);await flush();assert(old.released);
  const current=lock();pending.shift()(current);await flush();assert(!current.released);
  let latest=current;
  for(let i=0;i<3;i++){
    const old=calls;
    env.advance(1800000);
    latest.dispatchEvent({type:'release'});
    assert.equal(calls,old+1);
    latest=lock();pending.shift()(latest);await flush();
  }
  env.window.dispatchEvent({type:'pagehide',persisted:true});assert(latest.released);
  env.window.dispatchEvent({type:'pageshow'});env.window.dispatchEvent({type:'focus'});
  assert.equal(pending.length,1);
  const delayed=lock();env.window.dispatchEvent({type:'pagehide'});pending.shift()(delayed);
  await flush();assert(delayed.released);
  let n=0;
  const x=setup({request:async()=>{n++;throw Error('denied')}});
  x.run();await flush();
  for(let i=0;i<20;i++){x.window.dispatchEvent({type:'focus'});await flush()}
  for(let i=0;i<20;i++){x.window.dispatchEvent({type:'pointerdown',isTrusted:false});await flush()}
  assert.equal(n,2);
  for(let i=0;i<20;i++){x.window.dispatchEvent({type:'keydown',isTrusted:true});await flush()}
  assert.equal(n,3);
  // Repeated denials should respect the same retry budget without repainting the same warning.
  let attempts=0;
  const deny=setup({request:async()=>{attempts++;throw Error('denied')}});
  deny.run();await flush();
  const status=deny.nodes[0],writes={text:0,display:0};
  for(const [obj,key,kind] of [[status,'textContent','text'],[status.style,'display','display']]){
    let value=obj[key];
    Object.defineProperty(obj,key,{get(){return value},set(v){value=v;writes[kind]++}});
  }
  for(let i=0;i<10;i++){
    deny.document.hidden=true;deny.document.dispatchEvent({type:'visibilitychange'});
    deny.document.hidden=false;deny.document.dispatchEvent({type:'visibilitychange'});await flush();
    deny.window.dispatchEvent({type:'focus'});await flush();
    deny.window.dispatchEvent({type:'pointerdown',isTrusted:true});await flush();
  }
  assert.equal(attempts,31);
  assert.match(status.textContent,/拒绝/);
  assert.equal(status.style.display,'block');
  assert.deepStrictEqual(writes,{text:0,display:0});
  const activeLocks=[];
  const y=setup({request:async()=>{const k=lock();activeLocks.push(k);return k}});
  y.document.documentElement.dataset.pcpInst='A';
  y.window.addEventListener('pcp-probe441',e=>e.preventDefault());
  y.run();await flush();y.run();await flush();assert.equal(activeLocks.length,1);
  y.document.documentElement.dataset.pcpInst='B';y.run();await flush();
  assert(activeLocks[0].released);assert.equal(activeLocks.length,2);
  y.chrome.runtime.id='';y.window.dispatchEvent({type:'pagehide'});
  assert(activeLocks[1].released);
  y.window.dispatchEvent({type:'pageshow'});assert.equal(activeLocks.length,2);
  assert(y.nodes.every(node=>node.removed));
  for(const [k,v] of y.window.listeners)if(k!=='pcp-probe441')assert.equal(v.length,0,k);
  assert.equal(y.document.listeners.get('visibilitychange').length,0);
  console.log('PASS wake status, long lock, short releases, denial, hidden, BFCache, replacement and shutdown');
})().catch(e=>{console.error(e);process.exitCode=1});
