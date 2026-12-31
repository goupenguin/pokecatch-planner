const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const path=require('node:path'),root=path.resolve(__dirname,'..');
const src=fs.readFileSync(path.join(root,'chrome/app.js'),'utf8');
new vm.Script(src);
function part(a,b){const i=src.indexOf(a),j=src.indexOf(b,i);assert(i>=0&&j>i);return src.slice(i,j)}
assert.match(src,/function render\(\)\{(?:[^\n]*\n){0,5}\s*stopBlocAuto\(\);/);
assert(src.includes('if(blocId)blocCard({bid:+blocId},true);'));
let events={},workers=[],timers=new Map(),serial=0,writes=0,paints=0;
function timer(fn,ms){timers.set(++serial,{fn,ms});return serial}
const clear=id=>timers.delete(id);
const env=vm.createContext({console,TAB:'bloc',BOPEN:'7',SNAP:{mons:[],id:1},D:{},CFST:{},TWST:{},giantJob:null,
  document:{hidden:false,querySelector:()=>null,addEventListener:(k,f)=>events[k]=f},
  window:{PCB:{}},PCB:{ready:()=>true},PCP:{ugOwner:s=>s.id,eventSignature:s=>s.id,blocTaste81:()=>1,ugDate:()=>0,eventDaily:()=>({used:0})},
  Worker:class{constructor(){workers.push(this)}postMessage(m){this.msg=m}terminate(){this.dead=true}},
  setTimeout:timer,setInterval:timer,clearTimeout:clear,clearInterval:clear,
  localStorage:{getItem:()=>null,setItem:()=>writes++},esc:String,
  $:()=>({set textContent(t){paints++}}),flushSnapSave(){},scheduleVisible(){},render(){run('stopBlocAuto()')}});
function run(s){return vm.runInContext(s,env)}
run(part('const BLOC_TASTE=', 'function banCard(')+part('function blocKey462','  if(r.err)return '+ '`<div class="hero-mini"')+'}\n'+
 part('let fullRun=null,extraRun=', 'function showFullRun(')+src.split('\n').find(l=>l.startsWith('let LASTCSIG=')));
function visible(v){env.document.hidden=!v;events.visibilitychange()}
function start(manual=false){run('blocCard({bid:7},'+manual+')');return workers.at(-1)}
function done(w){w.onmessage({data:{t:'done',key:w.msg.key,r:{ok:true}}})}
for(const [name,action] of [['fold',()=>{env.BOPEN='';env.render()}],['tab',()=>{env.TAB='home';env.render()}],['hide',()=>visible(false)],['switch',()=>{env.BOPEN='8';env.render()}]]){
 const old=start();action();assert(old.dead,name);assert.equal(timers.size,0);
 env.BOPEN='7';env.TAB='bloc';visible(true);const fresh=start();
 old.onmessage({data:{t:'progress',key:old.msg.key,label:'stale'}});done(old);old.onerror();
 assert.equal(writes,0);assert.equal(run('BLOCPROG'),'排队中');assert.equal(run('BLOCBUSY'),fresh.msg.key);
 fresh.onerror();assert.equal([...timers.values()][0].ms,1500);
 visible(false);assert.equal(timers.size,0);visible(true);
}
const w=start();assert.equal(start(true),w);
run('extraRun={bloc:7};watchExtras()');const tick=[...timers.values()].find(t=>t.ms===1000).fn;
env.TAB='home';env.BOPEN='';env.render();visible(false);assert(!w.dead);
const before=paints;tick();assert.equal(paints,before);assert(![...timers.values()].some(t=>t.ms===1000));
w.onerror();[...timers.values()][0].fn();const retry=workers.at(-1);assert.notEqual(w,retry);
done(w);assert.equal(writes,0);done(retry);assert.equal(writes,1);assert.equal(paints,before);
visible(true);assert.equal(paints,before+1);assert.equal(run('extraRun'),null);
run('BLOCC={}');const changed=start(true);changed.onerror();env.SNAP.id++;const n=workers.length;
[...timers.values()][0].fn();assert.equal(workers.length,n);
console.log('PASS fold/tab/hide/switch, stale callbacks, retry cancellation, manual promotion and retry, hidden monitor, snapshot change');
