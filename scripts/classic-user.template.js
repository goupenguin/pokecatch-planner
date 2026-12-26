/* Standalone launcher. All executable code and battle data come from this file. */
(async function(){
'use strict';
const page=globalThis;
const active441=()=>document.documentElement.dataset.pcpInst&&!page.dispatchEvent(new Event('pcp-probe441',{cancelable:true}));
if(page.self!==page.top||page.__PCP_USERSCRIPT_3015_STABLE__||active441())return;
page.__PCP_USERSCRIPT_3015_STABLE__=true;
const version='__VERSION__',base=location.origin+'/__pcp_offline__/',nativeFetch=page.fetch.bind(page),NativeWorker=page.Worker;
const compressed='__BUNDLE__';
const binary=Uint8Array.from(atob(compressed),c=>c.charCodeAt(0));
const files=await new Response(new Blob([binary]).stream().pipeThrough(new DecompressionStream('gzip'))).json();
if(active441())return; // An extension can start while the bundle decompresses.
const types={html:'text/html',json:'application/json',js:'text/javascript',css:'text/css',png:'image/png'};
const assets=Object.create(null);
function blob(src,type='text/javascript'){return URL.createObjectURL(new Blob([src],{type}))}
for(const [name,s] of Object.entries(files)){
  if(name.endsWith('.html'))continue;
  const ext=name.split('.').pop();
  assets[name]=blob(ext==='png'?Uint8Array.from(atob(s),c=>c.charCodeAt(0)):s,types[ext]);
}
function local(url){
  const key=String(url?.url||url).replace(base,'').replace(/^\.\//,'').split('?')[0];
  return Object.hasOwn(assets,key)?assets[key]:null;
}
function get(url,opts){return nativeFetch(local(url)||url,opts)}
const header='const files403='+JSON.stringify(assets)+',base403='+JSON.stringify(base)+';\n'+
  'const fetch403=self.fetch.bind(self),import403=self.importScripts.bind(self);\n'+
  'function file403(x){const k=String(x.url||x).replace(base403,"").replace(/^\\.\\//,"").split("?")[0];return Object.hasOwn(files403,k)?files403[k]:null}\n'+
  'self.fetch=(u,o)=>fetch403(file403(u)||u,o);self.importScripts=(...a)=>import403(...a.map(u=>{const f=file403(u);if(!f)throw Error("Unsupported worker file");return f}));self.__PCP_BASE=base403;\n';
function localWorker403(url,candy=false){
  if(String(url).startsWith('blob:'))return new NativeWorker(url);
  const k=String(url).replace(base,'').split('?')[0];
  if(!Object.hasOwn(files,k)||!k.endsWith('.js'))throw Error('Worker missing');
  let text=files[k];
  if(candy&&k==='giant-worker.js')text=text.replace("importScripts('giant-engine.js')","importScripts('candy-engine.js')");
  if(k==='away306.js'){
    const engine=(files['engine-data570.js']||'')+'\n'+files['giant-engine.js'].replace('function Xn(r){const h=un(r);','function Xn(r){Wt=null;const h=un(r);').replace('Rs.type==="victory"&&Oe.battles++','observe306(Rs,qt+r-lt),Rs.type==="victory"&&Oe.battles++');
    text=text.replace("importScripts('giant-engine.js');",()=>engine);
  }
  const script=blob(header+text);
  const w=new NativeWorker(script);
  setTimeout(()=>{try{URL.revokeObjectURL(script)}catch(_){}},15000);
  return w;
}
const event=()=>{const listeners=new Set();return {listeners,addListener:f=>listeners.add(f),removeListener:f=>listeners.delete(f),hasListener:f=>listeners.has(f)}};
const store=Object.create(null),change=event(),messages=event();
let db;
try{
  db=await new Promise((ok,no)=>{
    const req=indexedDB.open('pcp-local-script',1);
    req.onupgradeneeded=()=>req.result.createObjectStore('planner');
    req.onerror=()=>no(req.error);req.onsuccess=()=>ok(req.result);
  });
  await new Promise((ok,no)=>{
    const req=db.transaction('planner').objectStore('planner').openCursor();
    req.onerror=()=>no(req.error);req.onsuccess=()=>{const c=req.result;if(!c)return ok();store[c.key]=c.value;c.continue()};
  });
  if(!Object.keys(store).length)Object.assign(store,JSON.parse(localStorage.getItem('pcp-userscript-store-v1')||'{}'));
}catch{}
function update(changes){
  let tx;
  try{tx=db?.transaction('planner','readwrite').objectStore('planner')}catch{}
  for(const [k,x] of Object.entries(changes)){
    if(x.newValue===undefined){delete store[k];try{tx?.delete(k)}catch{}}
    else {store[k]=x.newValue;try{tx?.put(x.newValue,k)}catch{}}
  }
  queueMicrotask(()=>{for(const fn of change.listeners)try{fn(changes,'local')}catch{}});
}
const localStore={
  async get(q,cb){const out={};for(const k of q==null?Object.keys(store):typeof q==='string'?[q]:Array.isArray(q)?q:Object.keys(q)){
    if(Object.hasOwn(store,k))out[k]=store[k];else if(q&&!Array.isArray(q)&&typeof q==='object')out[k]=q[k]
  }const copy=structuredClone(out);cb?.(copy);return copy},
  async set(o,cb){update(Object.fromEntries(Object.entries(structuredClone(o)).map(([k,v])=>[k,{oldValue:store[k],newValue:v}])));cb?.()},
  async remove(keys,cb){update(Object.fromEntries((Array.isArray(keys)?keys:[keys]).map(k=>[k,{oldValue:store[k]}])));cb?.()}
};
const noop=()=>{},id='pcplanner-userscript',tab={id:1,active:true,url:location.href};
function sendMessage(msg,cb,senderUrl){
  return new Promise(resolve=>{
    let sent=false,wait=false;
    const respond=value=>{if(sent)return;sent=true;if(typeof cb==='function')cb(value);resolve(value)};
    for(const fn of messages.listeners)try{
      const r=fn(msg,{id,tab,url:senderUrl||location.href,frameId:0},respond);
      if(r===true)wait=true;else if(r?.then){wait=true;r.then(x=>{if(x!==undefined)respond(x)},()=>respond())}
    }catch{}
    if(!wait)respond();else if(!sent)setTimeout(respond,45000);
  });
}
const runtime={id,onMessage:messages,onInstalled:event(),onStartup:event(),getManifest:()=>({version,manifest_version:2}),reload:noop,
  getURL:k=>k.endsWith('.png')?assets[k]:base+k,localWorker403,sendMessage};
const api={storage:{local:localStore,onChanged:change},runtime,tabs:{getCurrent:async()=>tab,get:async()=>tab,query:async()=>[tab],create:async()=>null,onActivated:event(),sendMessage:(_,q)=>sendMessage(q)},
  action:{onClicked:event()},browserAction:{onClicked:event()},alarms:{create:noop,clear:async()=>{},getAll:async()=>[],onAlarm:event()},notifications:{create:async()=>null}};
runtime.openPlanner403=(frame,params)=>{
  const hooks=[],ev={addListener(fn){hooks.push(fn);change.addListener(fn)},removeListener(fn){change.removeListener(fn)}};
  const frameApi={...api,storage:{local:localStore,onChanged:ev}};
  const frameEvent=event();
  frameApi.runtime={...runtime,sendMessage:(msg,cb)=>sendMessage(msg,cb,base+'planner.html'),onMessage:{addListener(fn){frameEvent.addListener(fn);messages.addListener(fn)},removeListener(fn){messages.removeListener(fn)}}};
  const off=()=>{for(const fn of hooks)change.removeListener(fn);for(const fn of frameEvent.listeners)messages.removeListener(fn)};
  Object.defineProperty(frame,'_pcpLocal',{configurable:true,value:{api:frameApi,params,localWorker403,get,off}});
  const setup=blob('(()=>{const a=frameElement._pcpLocal;window.browser=a.api;window.chrome=a.api;window.fetch=a.get;window.Worker=a.localWorker403;window.pcpQuery403=a.params;window.addEventListener("pagehide",a.off,{once:true})})()');
  let html=files['planner.html'].replace(/(src|href)="([\w.\/-]+)"/g,(m,attr,k)=>Object.hasOwn(assets,k)?attr+'="'+assets[k]+'"':m);
  html=html.replace('<head>','<head><script src="'+setup+'"></script>');
  frame.addEventListener('load',()=>URL.revokeObjectURL(setup),{once:true});frame.srcdoc=html;
};
__LOCAL_CODE__
})().catch(()=>console.warn('规划器未能载入，请检查浏览器版本和脚本安装情况。'));
