const assert=require('assert');
const fs=require('fs');
const vm=require('vm');
const source=fs.readFileSync(require('path').join(__dirname,'wake-lock.js'),'utf8');
class Target {
  constructor(){this.listeners=new Map()}
  addEventListener(type,fn,opts){const list=this.listeners.get(type)||[];list.push({fn,once:!!(opts&&opts.once)});this.listeners.set(type,list)}
  removeEventListener(type,fn){this.listeners.set(type,(this.listeners.get(type)||[]).filter(x=>x.fn!==fn))}
  dispatchEvent(e){for(const x of [...(this.listeners.get(e.type)||[])]){if(x.once)this.removeEventListener(e.type,x.fn);x.fn(e)}}
}
function setup(wakeLock,hidden=false){
  const window=new Target(),document=new Target(),nodes=[];
  document.hidden=hidden;document.createElement=()=>({style:{},setAttribute(){},remove(){this.removed=true}});
  document.documentElement={appendChild:n=>nodes.push(n)};
  const context=vm.createContext({window,document,navigator:wakeLock?{wakeLock}:{},Event:class {constructor(type){this.type=type}},Promise});
  return {window,document,nodes,run:()=>vm.runInContext(source,context)};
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
  console.log('wake-lock lifecycle: PASS');
})().catch(e=>{console.error(e);process.exitCode=1});
